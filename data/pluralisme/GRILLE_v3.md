# Grille de l'indicateur anti-pluralisme, v3 (chapitre III)

> **Statut : v3, figée le 23/12/2026** (commit `Grille figée : v3`), validée par Florent
> le 22/12/2026 (principe) et le 23/12/2026 (sanctions gardées dans la note). Toute
> modification ultérieure sera publiée comme une v4, à côté. La v3 reprend la v2 (`GRILLE.md`, figée le 22/12/2026)
> mot pour mot, sauf les trois points ci-dessous. La v2 n'est pas réécrite et ses notes
> restent calculées et publiées à côté (`notes/notes_v2_brouillon.json`).

## Pourquoi une v3, et ce qu'elle a de fragile

Les trois changements ont été décidés **après avoir vu les premières notes calculées avec
la v2**. Ce n'est pas l'ordre normal : une règle choisie en connaissant ses effets peut
servir, même sans le vouloir, à obtenir le résultat attendu. Pour que chacun puisse en
juger, nous publions les deux calculs côte à côte, avec ce qui a motivé chaque
changement.

## Changements par rapport à la v2

### 1. Période d'étalonnage : 15e et 17e législatures réunies

- **v2.** 1 = une fois et demie le taux le plus élevé observé sur un groupe-année de la
  15e législature.
- **v3.** Même règle, mais la période d'étalonnage couvre la 15e **et** la 17e
  législature (séances jusqu'au 18/12/2026). Les bornes sont ensuite figées et ne
  bougent plus pour les années suivantes.
- **Ce qui l'a motivé.** En v2, la borne de C2b (propos) vaut 0,20 propos diabolisant
  pour 10 000 mots. En 17e, 8 groupes-années la dépassent et sont bloqués à 1, ce qui
  empêche de les distinguer. En v2, C4b (propos) et C2a (sanctions) n'ont aucune borne :
  la 15e compte trop peu de propos C4b pour être mesurée, et aucune sanction pour un
  motif de la grille.
- **Conséquence.** Les hausses entre la 15e et la 17e restent visibles dans les taux
  bruts, publiés avec les notes, mais pas dans l'échelle elle-même.

### 2. Votes (C1a, C4a) : seules les censures liées au pluralisme comptent

La liste de motifs de la v2 a fait entrer, lue à la lettre, des censures de pure
organisation des pouvoirs publics. La v3 la resserre :

- **C1a garde** : libertés d'expression et de communication, de réunion, de
  manifestation, d'association ; pluralisme des courants d'idées et d'opinions ;
  sincérité du scrutin, égalité devant le suffrage ; indépendance et impartialité de la
  justice.
- **C4a garde** : les censures d'une différence de traitement fondée sur l'origine, la
  nationalité, la situation de séjour ou la religion ; le droit d'asile.
- **Sont écartés** : séparation des pouvoirs entre Parlement et Gouvernement ou entre loi
  et règlement (art. 20, 21, 34, 37 de la Constitution) ; accessibilité et intelligibilité
  de la loi ; droits de la défense, recours effectif et procédure pénale ; égalité
  fiscale, territoriale ou entre catégories professionnelles ; mesures de sûreté visant
  des personnes condamnées ou suspectées.
- Le rattachement de chaque disposition est dans `votes/censures.json`, champ
  `criteres_v3` (le champ `criteres` garde la lecture v2).
- **Effet.** 11 scrutins éligibles au lieu de 22. C4a n'a plus aucun scrutin. C1a
  n'atteint le minimum de 5 scrutins qu'en 2019.

### 3. Publication : seuls les critères mesurables sont affichés

- Un critère sans note publiable (trop rare, volume insuffisant, sanctions seules,
  aucune borne, ou test de la règle 5 échoué) est affiché « pas mesurable avec les
  données actuelles », avec la raison. Aucun chiffre partiel n'est montré à sa place.
- Avec les données du 18/12/2026, cela laisse **C2** (diabolisation de l'adversaire) en
  15e et en 17e. C4 se calcule en 17e, mais sur 4 propos retenus seulement ; il reste
  soumis aux tests 2 à 5 avant toute publication.

### Effet des sanctions sur la note C2 (explication, pas un changement de règle)

La note C2 est la moyenne de deux indicateurs : les propos (C2b) et les sanctions
disciplinaires (C2a). Les sanctions pour un motif de la grille sont très rares : la
plupart des groupes-années n'en ont aucune et reçoivent 0 sur C2a. Ce 0 entre dans la
moyenne, si bien qu'**un groupe sans sanction voit sa note C2 divisée à peu près par deux
par rapport à sa seule note de propos**. Un 0 sur C2a veut dire « aucune sanction
prononcée », pas « aucune diabolisation ». Les deux indicateurs sont publiés à côté de la
note, pour que chacun voie d'où elle vient. Florent a choisi le 23/12/2026 de garder les
sanctions dans la note pour l'instant ; les afficher à part reste possible dans une
version suivante.

## Ce qui ne change pas

Tout le reste de la v2 : critères, dictionnaire, consignes et règles de décision du
codage, règle « trop rare », volumes minimaux, interdiction de noter un critère sur les
seules sanctions, moyenne des indicateurs, incertitude par bootstrap, cinq tests.
