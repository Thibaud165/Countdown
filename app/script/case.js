// ==========================
// Dates importantes
// ==========================
// Format lisible : d(année, mois, jour)
// -> le mois va de 1 à 12 (janvier = 1, décembre = 12), PAS besoin de +1 !

function d(year, month, day) {
    return new Date(year, month - 1, day);
}

const JOUR_MS = 1000 * 60 * 60 * 24;

let depart = d(2026, 9, 1);  // 1er septembre 2026 (rentrée) = jour n°1
let fin    = d(2027, 7, 3);  // 3 juillet 2027 (début des vacances d'été)

// ==========================
// Vacances scolaires — Zone A (2026-2027)
// ==========================
// Il suffit d'indiquer la 1re et la DERNIÈRE date de chaque vacance
// (donc la veille de la reprise), puis son nom tel qu'il s'écrit après "Vacances ".
// Les numéros de cases sont calculés tout seuls.

let vacances = [
    [d(2026, 10, 17), d(2026, 11, 1),  "de la Toussaint"],  // reprise 2 nov
    [d(2026, 12, 19), d(2027, 1, 3),   "de Noël"],          // reprise 4 janv
    [d(2027, 2, 20),  d(2027, 3, 7),   "d'hiver"],          // reprise 8 mars
    [d(2027, 4, 10),  d(2027, 4, 25),  "de printemps"],     // reprise 26 avr
];

// ==========================
// Calcul des numéros de cases
// ==========================
// Le 1er septembre = jour n°1. On convertit chaque date en numéro de jour.

function numeroJour(date) {
    return Math.round((date - depart) / JOUR_MS) + 1;
}

let specialIndexes = [];
for (let [debut, finVac] of vacances) {
    for (let i = numeroJour(debut); i <= numeroJour(finVac); i++) {
        specialIndexes.push(i);
    }
}

// ==========================
// Calcul des jours
// ==========================

let maintenant = new Date();

let JoursActuel  = Math.floor((maintenant - depart) / JOUR_MS);
let JoursRestant = Math.ceil((fin - maintenant) / JOUR_MS);
let JoursTotal   = Math.ceil((fin - depart) / JOUR_MS);

// Prochaines vacances = première vacance dont le début est encore à venir
let prochaine = vacances.find(v => v[0] > maintenant) || [fin, fin, "d'été"];
let prochainesVacances = prochaine[0];
let JoursVacance = Math.ceil((prochainesVacances - maintenant) / JOUR_MS);

// ==========================
// Affichage compteur jours
// ==========================

document.getElementById("compteurJours").textContent = JoursRestant;
document.getElementById("compteurJoursTotal").textContent = JoursTotal;
document.getElementById("compteurJoursVacance").textContent = JoursVacance;
document.getElementById("nomVacance").textContent = prochaine[2];

// ==========================
// Cases spéciales
// ==========================

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function createCases() {
    let container = document.getElementById("box-case");

    for (let i = 1; i <= 306; i++) {
        let div = document.createElement("div");
        div.classList.add("case");
        div.dataset.jour = i;

        if (specialIndexes.includes(i)) {
            div.classList.add("special");
            div.classList.add("active");
        }

        if (i <= JoursActuel) {
            div.classList.add("passer");
        }

        container.appendChild(div);
        await sleep(5);
    }
}

createCases();

// ==========================
// Info-bulle au survol d'une case
// ==========================

let bulle = document.createElement("div");
bulle.id = "bulle";
document.body.appendChild(bulle);

function dateDuJour(numero) {
    return new Date(depart.getFullYear(), depart.getMonth(), depart.getDate() + numero - 1);
}

function vacanceDe(date) {
    return vacances.find(([debut, finVac]) => date >= debut && date <= finVac);
}

let container = document.getElementById("box-case");

container.addEventListener("mouseover", (event) => {
    let c = event.target.closest(".case");
    if (!c) return;

    let numero = Number(c.dataset.jour);
    let date = dateDuJour(numero);
    let texte = date.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    texte = texte.charAt(0).toUpperCase() + texte.slice(1);

    let details = [];
    if (numero === JoursActuel + 1) details.push("Aujourd'hui");
    let vac = vacanceDe(date);
    if (vac) details.push(`Vacances ${vac[2]}`);
    if (date >= fin) details.push("Vacances d'été");
    if (details.length === 0) details.push(`Jour ${numero}`);

    bulle.innerHTML = `<strong>${texte}</strong><span>${details.join(" · ")}</span>`;
    bulle.classList.add("visible");
});

container.addEventListener("mousemove", (event) => {
    let x = event.clientX + 16;
    let y = event.clientY + 16;
    // éviter que la bulle sorte de l'écran
    if (x + bulle.offsetWidth > window.innerWidth - 8) x = event.clientX - bulle.offsetWidth - 16;
    if (y + bulle.offsetHeight > window.innerHeight - 8) y = event.clientY - bulle.offsetHeight - 16;
    bulle.style.left = x + "px";
    bulle.style.top = y + "px";
});

container.addEventListener("mouseout", (event) => {
    if (!event.relatedTarget || !event.relatedTarget.closest(".case")) {
        bulle.classList.remove("visible");
    }
});
