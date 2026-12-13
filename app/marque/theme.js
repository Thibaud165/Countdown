/* thibaud.site : clair ou sombre. Le même choix sur tous les sites thibaud.site, et gardé sur le compte.
   À charger dans <head>, SANS defer : le thème est posé avant le premier affichage (pas de flash).
     <script src="marque/theme.js"></script>
   Bouton : n'importe quel élément avec l'attribut data-theme-bouton (voir exemple.html, icônes lune et soleil).

   Comment ça marche
   - Choix = "light-<heure>" ou "dark-<heure>" (heure du clic, en secondes). Pas de choix = suit le système.
   - Cookie ts_theme posé sur tout thibaud.site : un clic sur un site vaut pour tous les autres dans ce navigateur.
   - Compte : un cadre caché (https://auth.thibaud.site/photo/theme-relais) lit et écrit le choix sur le compte
     thibaud.site de la personne connectée. Relu au plus toutes les 10 minutes (cookie ts_theme_lu) ; le choix le
     plus récent gagne, d'un côté comme de l'autre. Personne de connecté : seul le cookie compte.
   - Un site ajouté ici doit aussi être ajouté au relais (liste HOTES de theme-relais.js et frame-ancestors) et
     autoriser le cadre dans sa CSP : frame-src https://auth.thibaud.site.
   API : window.thibaudTheme.theme() -> "light" | "dark" ; .basculer() ; .choisir("dark", fondu) ; .quandChange(fn) ;
   évènement "thibaud-theme" sur document. */
(function () {
  'use strict';
  var root = document.documentElement;
  var sys = window.matchMedia('(prefers-color-scheme: dark)');
  var calme = window.matchMedia('(prefers-reduced-motion: reduce)');
  var VALEUR = /^(light|dark)-([0-9]{10})$/;
  var hote = location.hostname;
  var surDomaine = /(^|\.)thibaud\.site$/.test(hote);
  var RELAIS = 'https://auth.thibaud.site';
  var COULEUR = { light: '#f9fafc', dark: '#0d0f15' };
  var ecouteurs = [];

  /* ---------- cookies partagés par tous les sites thibaud.site ---------- */
  function lireCookie(nom) {
    var m = document.cookie.match(new RegExp('(?:^|; )' + nom + '=([^;]*)'));
    return m ? decodeURIComponent(m[1]) : null;
  }
  function poserCookie(nom, valeur, age) {
    document.cookie = nom + '=' + valeur + '; Path=/; Max-Age=' + age + '; SameSite=Lax' + (surDomaine ? '; Domain=thibaud.site; Secure' : '');
  }
  function choix() { var v = lireCookie('ts_theme'); return v && VALEUR.test(v) ? v : null; }
  function heure(v) { return v ? +v.split('-')[1] : 0; }
  function voulu() { var c = choix(); return c ? c.split('-')[0] : (sys.matches ? 'dark' : 'light'); }
  function garder(v) { poserCookie('ts_theme', v, 34560000); }

  /* ---------- affichage ---------- */
  function boutons(t) {
    var l = t === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre';
    var b = document.querySelectorAll('[data-theme-bouton]');
    for (var i = 0; i < b.length; i++) { b[i].setAttribute('aria-label', l); b[i].title = l; }
    var m = document.querySelectorAll('meta[name="theme-color"]');
    for (var j = 0; j < m.length; j++) { m[j].removeAttribute('media'); m[j].content = COULEUR[t]; }
  }
  function peindre() {
    var t = voulu();
    var change = root.dataset.theme !== t;
    root.dataset.theme = t;
    boutons(t);
    if (change) {
      for (var i = 0; i < ecouteurs.length; i++) { try { ecouteurs[i](t); } catch (e) {} }
      try { document.dispatchEvent(new CustomEvent('thibaud-theme', { detail: t })); } catch (e) {}
    }
  }
  /* La page passe d'un thème à l'autre en fondu (un seul geste), sans les transitions de chaque élément. */
  function appliquer(fondu) {
    if (root.dataset.theme === voulu()) return;
    if (!fondu || calme.matches || !document.startViewTransition || document.visibilityState !== 'visible') { peindre(); return; }
    root.classList.add('bascule');
    var fin = function () { requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.remove('bascule'); }); }); };
    document.startViewTransition(peindre).finished.then(fin, fin);
  }
  root.dataset.theme = voulu();

  /* ---------- le compte, par le relais d'auth.thibaud.site ---------- */
  var cadre = null, pret = null, attente = {}, numero = 0;
  function relais() {
    if (pret) return pret;
    pret = new Promise(function (ok, ko) {
      cadre = document.createElement('iframe');
      cadre.src = RELAIS + '/photo/theme-relais?o=' + encodeURIComponent(hote);
      cadre.hidden = true; cadre.tabIndex = -1; cadre.title = 'Thème du compte';
      cadre.setAttribute('aria-hidden', 'true');
      var minute = setTimeout(function () { ko(new Error('relais')); }, 10000);
      window.addEventListener('message', function (ev) {
        if (ev.origin !== RELAIS || !cadre || ev.source !== cadre.contentWindow) return;
        var d = ev.data;
        if (!d || d.source !== 'theme-relais') return;
        if (d.type === 'pret') { clearTimeout(minute); ok(); return; }
        if (d.type === 'reponse' && attente[d.id]) { attente[d.id](d); delete attente[d.id]; }
      });
      (document.body || root).appendChild(cadre);
    });
    pret.catch(function () { if (cadre) cadre.remove(); cadre = null; pret = null; });
    return pret;
  }
  function compte(type, valeur) {
    if (!surDomaine) return Promise.resolve(null);
    return relais().then(function () {
      return new Promise(function (ok) {
        var id = ++numero;
        attente[id] = ok;
        setTimeout(function () { if (attente[id]) { delete attente[id]; ok(null); } }, 10000);
        cadre.contentWindow.postMessage({ source: 'theme-site', type: type, id: id, valeur: valeur }, RELAIS);
      });
    }).catch(function () { return null; });
  }
  /* Le plus récent gagne : celui du compte est ramené ici, celui d'ici est envoyé au compte. */
  function synchroniser() {
    if (!surDomaine || lireCookie('ts_theme_lu')) return;
    poserCookie('ts_theme_lu', '1', 600);
    compte('lire').then(function (r) {
      if (!r || !r.ok || !r.connecte) return;
      var ici = choix(), la = r.valeur && VALEUR.test(r.valeur) ? r.valeur : null;
      if (la && heure(la) > heure(ici)) { garder(la); appliquer(true); }
      else if (ici && heure(ici) > heure(la)) compte('ecrire', ici);
    });
  }

  /* ---------- choix de la personne ---------- */
  /* fondu = false : le site fait sa propre animation, par exemple document.startViewTransition(() => thibaudTheme.choisir('dark', false)) */
  function choisir(t, fondu) {
    if (t !== 'light' && t !== 'dark') return;
    var v = t + '-' + Math.floor(Date.now() / 1000);
    garder(v);
    poserCookie('ts_theme_lu', '1', 600);
    if (fondu === false) peindre(); else appliquer(true);
    compte('ecrire', v);
  }
  function basculer() { choisir(root.dataset.theme === 'dark' ? 'light' : 'dark', true); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-theme-bouton]');
    if (b) { e.preventDefault(); basculer(); }
  });
  sys.addEventListener('change', function () { appliquer(true); });
  /* Un choix fait sur un autre site (autre onglet) : appliqué en revenant ici. */
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { appliquer(false); synchroniser(); } });
  window.addEventListener('pageshow', function () { appliquer(false); });
  document.addEventListener('DOMContentLoaded', function () { boutons(root.dataset.theme); });
  window.addEventListener('load', function () { setTimeout(synchroniser, 400); });

  window.thibaudTheme = {
    theme: function () { return root.dataset.theme; },
    basculer: basculer,
    choisir: choisir,
    quandChange: function (fn) { if (typeof fn === 'function') ecouteurs.push(fn); }
  };
})();
