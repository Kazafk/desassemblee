# Quiz « Qui l'a dit ? »

Page : `docs/presidentielle/quiz/` · données : `docs/presidentielle/data/quiz.json` (générées, ne pas éditer à la main).

- `build.py` : citations sérieuses (liste `C`) ; vérifie chaque texte mot pour mot contre la page source, puis écrit le JSON et la page.
- `croustillantes.py` : petites phrases (`C2`).
- `pires.py` : « la pire » de chaque candidat (`C3`), avec le champ `reaction` (qui a réagi, issue judiciaire).
- `page.html` : gabarit de la page ; `__DONNEES__` est remplacé par le JSON.

Règles : même protocole que `data/presidentielle/PROTOCOLE.md`. Texte lu mot pour mot dans la source, daté ; coupes faites par la source seulement, et montrées ; un message de réseau social seulement s'il est rapporté par un média identifié ; aucune attribution contestée ; propos des registres racisme et antisémitisme seulement s'ils figurent sur la fiche du candidat, avec leur issue judiciaire. « La pire » = la phrase qui a suscité la réaction la plus documentée, jamais un jugement du site.

Les pages sources téléchargées ne sont pas versionnées (droits d'auteur, poids) : `build.py` les lit dans `/tmp/src` ou dans un dossier d'archives `.gz` (variable `SOURCES`).

    python3 -I data/presidentielle/quiz/build.py
