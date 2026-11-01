// ==========================
// Progression en pourcentage
// ==========================
// Utilise depart, fin, vacances et d() définis dans case.js.

function lendemain(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
}

// Découpe l'année en périodes : cours -> vacances -> cours -> ... -> été
let periodes = [];
let debutCours = depart;
for (let [debut, finVac, nom] of vacances) {
    periodes.push({ type: "cours", debut: debutCours, fin: debut, nom: nom });
    periodes.push({ type: "vacances", debut: debut, fin: lendemain(finVac), nom: nom });
    debutCours = lendemain(finVac);
}
periodes.push({ type: "cours", debut: debutCours, fin: fin, nom: "d'été" });

// Partie entière en grand, décimales en plus petit (classe .decimales)
function formatPourcent(p) {
    p = Math.min(100, Math.max(0, p));
    let [entier, decimales] = p.toFixed(4).split(".");
    return `${entier}<span class="decimales">,${decimales} %</span>`;
}

function formatDate(date) {
    return date.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
}

let pourcentAnnee = document.getElementById("pourcentAnnee");
let barreAnnee = document.getElementById("barreAnnee");
let labelPeriode = document.getElementById("labelPeriode");
let pourcentPeriode = document.getElementById("pourcentPeriode");
let barrePeriode = document.getElementById("barrePeriode");
let detailPeriode = document.getElementById("detailPeriode");
let blocPeriode = document.getElementById("blocPeriode");

function updateProgression() {
    let now = new Date();

    // Année entière
    let pAnnee = (now - depart) / (fin - depart) * 100;
    pourcentAnnee.innerHTML = formatPourcent(pAnnee);
    barreAnnee.style.width = Math.min(100, Math.max(0, pAnnee)) + "%";

    // Période en cours
    let periode = periodes.find(p => now >= p.debut && now < p.fin);
    if (!periode) {
        labelPeriode.textContent = now < depart ? "La rentrée n'a pas encore eu lieu" : "Année scolaire terminée, bonnes vacances !";
        pourcentPeriode.textContent = "";
        barrePeriode.style.width = now < depart ? "0%" : "100%";
        detailPeriode.textContent = "";
        return;
    }

    let p = (now - periode.debut) / (periode.fin - periode.debut) * 100;
    pourcentPeriode.innerHTML = formatPourcent(p);
    barrePeriode.style.width = p + "%";
    blocPeriode.classList.toggle("en-vacances", periode.type === "vacances");

    let derniere = new Date(periode.fin - JOUR_MS);
    if (periode.type === "vacances") {
        labelPeriode.textContent = `Vacances ${periode.nom} complétées à`;
        detailPeriode.textContent = `Du ${formatDate(periode.debut)} au ${formatDate(derniere)} · reprise le ${formatDate(periode.fin)}`;
    } else {
        labelPeriode.textContent = `Période scolaire avant les vacances ${periode.nom}`;
        detailPeriode.textContent = `Du ${formatDate(periode.debut)} au ${formatDate(derniere)} · à 100 %, c'est les vacances !`;
    }
}

setInterval(updateProgression, 1000);
updateProgression();
