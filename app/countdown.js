/* Countdown : dates de l'année scolaire (zones A, B, C), calculs, info-bulle et réglages.
   Chaque été : changer depart, fin, COMMUNES et ZONES ci-dessous, rien d'autre. */
const JOUR = 864e5;
const d = (a, m, j) => new Date(a, m - 1, j);
const depart = d(2026, 9, 1);
const fin = d(2027, 7, 3);
// Vacances 2026-2027 par zone (source : data.education.gouv.fr, jeu "fr-en-calendrier-scolaire", relevé le 13/12/2026).
// Première et dernière date de chaque vacance (la veille de la reprise). Toussaint et Noël sont communs aux trois zones.
const COMMUNES = [
  [d(2026, 10, 17), d(2026, 11, 1), "de la Toussaint", "Toussaint"],
  [d(2026, 12, 19), d(2027, 1, 3), "de Noël", "Noël"],
];
const ZONES = {
  A: [[d(2027, 2, 13), d(2027, 2, 28), "d'hiver", "Hiver"], [d(2027, 4, 10), d(2027, 4, 25), "de printemps", "Printemps"]],
  B: [[d(2027, 2, 20), d(2027, 3, 7), "d'hiver", "Hiver"], [d(2027, 4, 17), d(2027, 5, 2), "de printemps", "Printemps"]],
  C: [[d(2027, 2, 6), d(2027, 2, 21), "d'hiver", "Hiver"], [d(2027, 4, 3), d(2027, 4, 18), "de printemps", "Printemps"]],
};
let vacances = [];
const FINE = " "; // espace normale entre un nombre et son unité, avec white-space:nowrap sur le conteneur
const TOTAL = Math.round((Date.UTC(fin.getFullYear(), fin.getMonth(), fin.getDate()) - Date.UTC(depart.getFullYear(), depart.getMonth(), depart.getDate())) / JOUR); // 305 jours de la rentrée à la veille de l'été
// nombre de jours de calendrier entre deux dates : on compte en UTC pour que le changement d'heure ne décale rien
// (une division par 24 h faisait basculer les compteurs à 23 h au lieu de minuit tout l'hiver)
const jMidi = (x) => Date.UTC(x.getFullYear(), x.getMonth(), x.getDate());
const ecart = (a, b) => Math.round((jMidi(b) - jMidi(a)) / JOUR);
const numero = (date) => ecart(depart, date) + 1;
const dateDu = (n) => new Date(depart.getFullYear(), depart.getMonth(), depart.getDate() + n - 1);
const lendemain = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
const vacanceDe = (date) => vacances.find(([a, b]) => date >= a && date <= b);
const dateLongue = (date, annee) => date.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", ...(annee ? { year: "numeric" } : {}) }).replace(/^1 /, "1er ").replace(/ 1 /, " 1er ");
const dateCourte = (date) => date.toLocaleDateString("fr-FR", { day: "numeric", month: "long" }).replace(/^1 /, "1er ");
const maj = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const pluriel = (n, mot) => `${n}${FINE}${mot}${n > 1 ? "s" : ""}`;

// l'année découpée en périodes : cours, vacances, cours... jusqu'à l'été
let periodes = [];
function choisirZone(z) {
  vacances = [...COMMUNES, ...(ZONES[z] || ZONES.A)];
  periodes = [];
  let debut = depart;
  for (const [a, b, nom, court] of vacances) {
    periodes.push({ type: "cours", debut, fin: a, nom, court });
    periodes.push({ type: "vacances", debut: a, fin: lendemain(b), nom, court });
    debut = lendemain(b);
  }
  periodes.push({ type: "cours", debut, fin, nom: "d'été", court: "Été" });
}

function etat() {
  const now = new Date();
  const prochaine = vacances.find((v) => v[0] > now) || [fin, fin, "d'été", "Été"];
  const periode = periodes.find((p) => now >= p.debut && now < p.fin);
  const borne = (p) => Math.min(100, Math.max(0, p));
  const s = Math.max(0, Math.floor((fin - now) / 1000));
  return {
    now,
    jour: ecart(depart, now) + 1,
    restant: Math.max(0, ecart(now, fin)),
    prochaine,
    joursVac: ecart(now, prochaine[0]),
    pAnnee: borne(((now - depart) / (fin - depart)) * 100),
    periode,
    pPeriode: periode ? borne(((now - periode.debut) / (periode.fin - periode.debut)) * 100) : 0,
    t: { j: Math.floor(s / 86400), h: Math.floor(s / 3600) % 24, m: Math.floor(s / 60) % 60, s: s % 60 },
  };
}

const pct = (p) => {
  const [e, dcm] = p.toFixed(4).split(".");
  return `${e}<span class="dec">,${dcm}${FINE}%</span>`;
};
const deux = (n) => String(n).padStart(2, "0");
function minuteur(t, mois) {
  const fin = `${deux(t.h)}${FINE}h ${deux(t.m)}${FINE}min ${deux(t.s)}${FINE}s`;
  return mois ? `${Math.floor(t.j / 30)}${FINE}mois ${t.j % 30}${FINE}j ${fin}` : `${t.j}${FINE}j ${fin}`;
}

// un chiffre qui change roule au lieu de sauter
function roule(el, texte) {
  if (el.dataset.v === texte) return;
  const avant = el.dataset.v || "";
  el.dataset.v = texte;
  if (avant.length !== texte.length) {
    el.innerHTML = [...texte].map((c) => `<span class="r">${c}</span>`).join("");
    return;
  }
  [...texte].forEach((c, i) => {
    if (c === avant[i]) return;
    const s = el.children[i];
    s.textContent = c;
    s.classList.remove("go");
    void s.offsetWidth;
    s.classList.add("go");
  });
}

function infoJour(n, e) {
  const date = dateDu(n);
  const vac = vacanceDe(date);
  const lignes = [];
  if (n === e.jour) lignes.push("Aujourd'hui");
  if (date >= fin) lignes.push("Vacances d'été");
  else if (vac) lignes.push(`Vacances ${vac[2]}`);
  if (!lignes.length) lignes.push(`Jour ${n} sur ${TOTAL}`);
  return { date, vac, titre: maj(dateLongue(date, true)), detail: lignes.join(", ") };
}
function classesJour(n, e) {
  const date = dateDu(n);
  return [n < e.jour ? "passe" : "", n === e.jour ? "auj" : "", vacanceDe(date) ? "vac" : "", date >= fin ? "ete" : ""].filter(Boolean).join(" ");
}

// info-bulle : au survol sur ordi, au toucher sur téléphone
function bulleSur(zone) {
  const b = document.createElement("div");
  b.id = "bulle";
  document.body.appendChild(b);
  const montre = (ev) => {
    const c = ev.target.closest("[data-j]");
    if (!c) return;
    const i = infoJour(+c.dataset.j, etat());
    b.innerHTML = `<b>${i.titre}</b>${i.detail}`;
    let x = ev.clientX + 16, y = ev.clientY + 16;
    if (x + b.offsetWidth > innerWidth - 8) x = Math.max(8, ev.clientX - b.offsetWidth - 16);
    if (y + b.offsetHeight > innerHeight - 8) y = ev.clientY - b.offsetHeight - 16;
    b.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
    b.classList.add("vu");
  };
  zone.addEventListener("pointermove", montre);
  zone.addEventListener("pointerdown", montre);
  zone.addEventListener("pointerleave", () => b.classList.remove("vu"));
  addEventListener("scroll", () => b.classList.remove("vu"), { passive: true });
}

// réglages : zone, vacances, mois dans le minuteur (gardés dans le navigateur) ; le thème clair/sombre vient de marque/theme.js
const reglages = Object.assign({ vacances: true, mois: false, zone: "A" }, JSON.parse(localStorage.getItem("countdown") || "{}"));
function appliqueReglages() {
  document.documentElement.classList.toggle("sans-vac", !reglages.vacances);
  choisirZone(reglages.zone);
  const t = document.getElementById("zoneTxt");
  if (t) t.textContent = reglages.zone;
}
appliqueReglages();
addEventListener("DOMContentLoaded", () => {
  appliqueReglages();
  const bouton = document.getElementById("rg"), pan = document.getElementById("reglages");
  const ferme = () => { pan.hidden = true; bouton.setAttribute("aria-expanded", "false"); };
  bouton.addEventListener("click", () => { pan.hidden = !pan.hidden; bouton.setAttribute("aria-expanded", String(!pan.hidden)); });
  addEventListener("keydown", (e) => e.key === "Escape" && ferme());
  addEventListener("pointerdown", (e) => !e.target.closest("#reglages,#rg") && ferme());
  pan.querySelectorAll("input").forEach((i) => {
    i.checked = i.type === "radio" ? reglages.zone === i.value : reglages[i.name];
    i.addEventListener("change", () => {
      if (i.type === "radio") reglages.zone = i.value;
      else reglages[i.name] = i.checked;
      localStorage.setItem("countdown", JSON.stringify(reglages));
      appliqueReglages();
      if (window.rendu) rendu();
    });
  });
});
