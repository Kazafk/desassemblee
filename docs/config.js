// ============================================================
// DÉSASSEMBLÉE — Réglages partagés par les pages
// Changer une date ici suffit : comptes à rebours et textes suivent.
// ============================================================

window.DESASSEMBLEE = {
  // Ouverture des bureaux de vote, heure de Paris.
  premierTour: "2027-04-18T08:00:00+02:00",
  secondTour:  "2027-05-02T08:00:00+02:00",
};

// Remplit les éléments <span data-date="premierTour"> avec la date en clair.
// data-format="court" omet l'année (« 18 avril »). Le texte écrit dans le HTML
// reste affiché si ce script ne se charge pas.
document.addEventListener("DOMContentLoaded", () => {
  const formats = {
    long:  { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" },
    court: { day: "numeric", month: "long", timeZone: "Europe/Paris" },
  };
  document.querySelectorAll("[data-date]").forEach((el) => {
    const iso = window.DESASSEMBLEE[el.dataset.date];
    if (!iso) return;
    const f = formats[el.dataset.format] || formats.long;
    el.textContent = new Date(iso).toLocaleDateString("fr-FR", f);
  });
});
