# Comment coder les extraits

1. Copier `a_coder_17.csv` (puis `a_coder_15.csv`) sous le nom `<votre prénom>_17.csv`,
   par exemple `florent_17.csv`. Ne jamais modifier `a_coder_*.csv`.
2. L'ouvrir dans un tableur (séparateur `;`, encodage UTF-8).
3. Pour chaque ligne, lire la question du critère dans `../GRILLE.md`, section
   « Questions de codage », et remplir la colonne `code` avec `oui`, `non` ou `incertain`.
   En cas d'`incertain`, dire pourquoi dans `note`.
4. Le texte entre « » est le paragraphe repéré ; ce qui est avant et après donne le contexte.
   `[PERSONNE]`, `[GROUPE]` et `[PARTI]` remplacent les noms masqués.
5. Si vous reconnaissez l'orateur ou son groupe malgré le masquage, écrivez `reconnu` dans
   `note` (contrôle du masquage, voir la grille).
6. **Ne pas ouvrir `../extraits/cle_*.jsonl`** avant d'avoir déposé votre codage : ce
   fichier lève l'aveugle (orateur, groupe, date, lien vers le compte rendu).
7. Déposer le fichier terminé (commit), sans regarder le codage de l'autre codeur.
   La comparaison se fait ensuite, et les décisions finales vont dans `final_<leg>.csv`.

Les fichiers ont été produits par `scripts/extraits_pluralisme.py` (grille v1, graine
du tirage publiée dans le script). Les relancer redonne les mêmes extraits dans le même
ordre, en passant `--jusquau` avec la date `seances_jusqu_au` de `../extraits/volumes_<leg>.json` (l'archive de la 17e grossit chaque semaine).
