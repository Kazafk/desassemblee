# Quiz « Qui l'a dit ? »

Page : `docs/presidentielle/quiz/` · données : `docs/presidentielle/data/quiz.json` (générées, ne pas éditer à la main).

- `build.py` : citations sérieuses (liste `C`) ; vérifie chaque texte mot pour mot contre la page source, puis écrit le JSON et la page.
- `croustillantes.py` : petites phrases (`C2`).
- `pires.py` : « la pire » de chaque candidat (`C3`), avec le champ `reaction` (qui a réagi, issue judiciaire).
- `grandcontinent.py` : citations des six entretiens présidentiels de Benjamin Morel au Grand Continent (`C4`, décembre 2026), avec leur `ton`. Articles réservés aux abonnés : vérifiées sur le texte des copies PDF (`gc_<slug>.txt` dans les sources). Un candidat peut avoir plusieurs citations d'un même niveau : leurs ids prennent `-2`, `-3`…
- `page.html` : gabarit de la page (plateau façon jeu télé : chrono de 20 s, points selon la vitesse, séries) ; `__DONNEES__` est remplacé par le JSON.
- Deux modes : « tous les candidats » et « candidats principaux » (soutenus par un parti qui a un groupe à l'Assemblée nationale, champ `groupe_an` des fiches ; drapeau `principal` dans le JSON).
- `HORS_FICHES` (dans `build.py`) : candidats déclarés présents dans le jeu sans fiche sur le site (Francis Lalanne, Sylvain Durif) ; pas de lien « fiche » pour eux.

## Mise à jour hebdomadaire
Chaque lundi, la tâche planifiée « Contrôle hebdomadaire du site » cherche les nouvelles citations, relance `build.py` et ouvre une PR à valider.

Règles : même protocole que `data/presidentielle/PROTOCOLE.md`. Texte lu mot pour mot dans la source, daté ; coupes faites par la source seulement, et montrées ; un message de réseau social seulement s'il est rapporté par un média identifié ; aucune attribution contestée ; propos des registres racisme et antisémitisme seulement s'ils figurent sur la fiche du candidat, avec leur issue judiciaire. « La pire » = la phrase qui a suscité la réaction la plus documentée, jamais un jugement du site.

Les pages sources téléchargées ne sont pas versionnées (droits d'auteur, poids) : `build.py` les lit dans `/tmp/src` ou dans un dossier d'archives `.gz` (variable `SOURCES`).

    python3 -I data/presidentielle/quiz/build.py
