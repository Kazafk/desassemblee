# Grille de l'indicateur anti-pluralisme (chapitre III)

> **Statut : v2, figée le 22/12/2026** (commit `Grille figée : v2`), validée par Florent. La v1, figée le 21/12/2026 (commit `851971c`),
> prévoyait un double codage complet par Claude et Florent. Abandonnée avant tout calcul
> pour une raison de charge (plus de 100 heures de codage humain), elle n'a produit aucun
> résultat. La v2 ne change que la procédure de codage. Toute modification ultérieure
> sera publiée comme une v3, à côté, sans réécrire celle-ci.

Ce document fixe les règles de l'indicateur. Il s'applique à toute mise à jour, faite à
la main ou par un agent, comme `data/presidentielle/PROTOCOLE.md` pour le chapitre II.

## Objet

L'indicateur mesure, pour chaque **groupe parlementaire** de l'Assemblée nationale et
chaque **année civile**, quatre comportements anti-pluralistes observables en séance.
Les quatre critères sont ceux de Linz (1978), dans la formulation des quatre variables
d'experts de V-Party (Lührmann et al., 2020) qui composent l'indice anti-pluralisme de
Medzihorsky et Lindberg (*Party Politics*, 2023) :

| Critère | Variable V-Party | Ce que l'on mesure ici |
|---|---|---|
| C1. Processus démocratique | `v2paplur` | Atteintes, par le vote ou la parole, aux règles qui organisent la compétition démocratique |
| C2. Diabolisation des adversaires | `v2paopresp` | Propos et comportements qui dénient à un adversaire sa légitimité |
| C3. Violence politique | `v2paviol` | Propos qui justifient, excusent ou appellent à la violence politique ; violences et menaces dans l'enceinte |
| C4. Droits des minorités | `v2paminor` | Votes et propos qui privent un groupe de personnes de droits en raison de ce qu'il est |

L'indicateur ne mesure pas ce qui se dit hors de l'hémicycle (meetings, médias, réseaux
sociaux, programmes). La page le dit en premier.

## Les sept règles

1. **Périmètre fixé.** Groupes, années, sources et indicateurs sont ceux de cette grille,
   et rien d'autre. Première version : 15e législature (2017–2022) et 17e législature
   (2024–). Les 14e et 16e viendront ensuite, avec la même grille.
2. **Gel avant calcul.** Le dictionnaire (`dictionnaire.json`), la liste des décisions du
   Conseil constitutionnel retenues, les questions de codage, les bornes et les seuils des
   tests sont figés par un commit avant le premier calcul. Toute modification ultérieure
   crée une nouvelle version de la grille ; les résultats des deux versions sont publiés
   côte à côte.
3. **Aveugle.** Aucun codeur ne voit l'orateur ni son groupe (voir « Masquage »).
4. **Symétrie.** Une règle s'applique à tous les groupes ou à aucun. Le dictionnaire
   contient les termes employés par chaque bord ; après repérage, on vérifie que chaque
   entrée est attestée chez au moins deux groupes de bords différents, ou on écrit
   pourquoi elle ne l'est pas.
5. **Tests, sinon pas de publication.** Si un test échoue, le critère concerné n'est pas
   publié, et on le dit (voir « Tests »).
6. **Le groupe, pas la personne.** La note porte sur le groupe. Les extraits sont montrés
   comme exemples, avec leur lien vers le compte rendu, mais aucun député ne reçoit de
   note.
7. **Tout est contestable.** Chaque extrait codé, avec ses deux codages et son lien, est
   publié dans le dépôt. Une erreur signalée et confirmée entraîne un recalcul tracé dans
   l'historique git.

## Sources

| Source | Usage |
|---|---|
| Comptes rendus intégraux de séance, open data AN (`/17/vp/syceronbrut/syseron.xml.zip`) | Propos (C1b, C2b, C3a, C4b) et sanctions (C2a, C3b, C4b), 17e législature |
| Comptes rendus des débats, archive DILA (`echanges.dila.gouv.fr/OPENDATA/Debats/AN/`) | Idem pour la 15e législature |
| Scrutins publics et référentiel des acteurs (AMO), open data AN | Votes (C1a, C4a) ; groupe de chaque orateur à la date de la séance |
| Base CONSTIT, DILA (`echanges.dila.gouv.fr/OPENDATA/CONSTIT/`) | Décisions DC, articles censurés et motifs (C1a, C4a) |
| V-Party (V-Dem Institute) | Test de validité externe uniquement, jamais dans une note |

Aucune source médiatique, aucun réseau social. Les registres antisémitisme et racisme du
chapitre II ne sont **pas** des sources de l'indicateur : ils sont affichés à côté du
profil de chaque groupe, dans un encadré « Registres des faits », et n'entrent dans
aucune note (leur protocole l'exclut, ils portent sur des candidats et non des groupes,
et les mêmes faits seraient comptés deux fois).

## Indicateurs

### Votes (C1a, C4a)

- **Décisions retenues** : décisions DC du Conseil constitutionnel qui censurent une
  disposition **au fond**. Sont exclues les censures pour cavalier législatif, pour
  méconnaissance de la procédure (articles 39 à 45, 47, 47-1 de la Constitution) ou pour
  incompétence négative seule.
- **Rattachement au critère** selon le motif de la censure :
  - C1a : pluralisme des courants d'idées et d'opinions, sincérité du scrutin, égalité
    devant le suffrage, séparation des pouvoirs (art. 16 DDHC), indépendance de la
    justice, libertés d'expression et de communication (art. 11 DDHC), de réunion, de
    manifestation, d'association ;
  - C4a : égalité devant la loi (art. 1er de la Constitution, art. 6 DDHC), interdiction
    des discriminations selon l'origine, la race ou la religion, droit d'asile, droit
    de mener une vie familiale normale, droits sociaux des étrangers en situation
    régulière.
  Un motif hors de ces listes n'est pas retenu. Une censure fondée sur plusieurs motifs
  est rattachée à chaque critère concerné.
- **Scrutins éligibles** : scrutins publics portant sur l'article ou l'amendement qui a
  introduit ou modifié la disposition censurée, sous la forme censurée. Le vote sur
  l'ensemble d'un texte n'est pas éligible.
- **Position du groupe** : position majoritaire des membres du groupe ayant pris part au
  vote (seuil de ±0,3 comme au chapitre I).
- **Taux** : part des scrutins éligibles où le groupe a voté pour, parmi ceux où il a
  pris part au vote.

### Sanctions disciplinaires (C2a, C3b, C4b)

Sanctions des articles 70 à 73 du Règlement, relevées dans les comptes rendus, avec un
poids croissant : rappel à l'ordre **1**, rappel à l'ordre avec inscription au
procès-verbal **2**, censure **3**, censure avec exclusion temporaire **4**.

Le motif est codé (même procédure que les propos) dans une seule catégorie :

- C2a : injure, mise en cause personnelle ou propos dégradant envers un collègue ou un
  membre du gouvernement ;
- C3b : menace ou violence physique ;
- C4b : propos visant un groupe de personnes en raison de son origine, de sa religion,
  de son sexe, de son orientation sexuelle ou de son handicap ;
- hors champ : tenue, objets, signes, obstruction, désordre, tout autre motif.

Taux : somme des poids par député du groupe et par année.

Les sanctions dépendent de la présidence de séance et du Bureau, qui ont une couleur
politique. C'est pourquoi aucun critère ne repose sur les seules sanctions.

### Propos (C1b, C2b, C3a, C4b)

1. **Repérage.** `dictionnaire.json` sélectionne les paragraphes du compte rendu qui
   contiennent une de ses entrées, prononcés par un député identifié. Les paragraphes du
   président de séance dans l'exercice de sa fonction, les interjections non attribuées
   (« exclamations sur les bancs du groupe… ») et les citations lues d'un tiers
   explicitement annoncées sont exclus.
2. **Extrait.** Le paragraphe repéré, plus la phrase qui précède et celle qui suit.
3. **Codage.** Chaque codeur répond à la question du critère : `oui`, `non` ou
   `incertain`, avec une note libre en cas d'`incertain`.
4. **Taux.** Extraits codés `oui` pour 10 000 mots prononcés par les députés du groupe
   dans l'année (hors présidence de séance).

## Questions de codage

On code ce que dit le propos, pas l'intention prêtée à l'orateur. Le dictionnaire ne fait
que repérer : un extrait repéré n'est pas présumé positif.

**C1b. Processus démocratique.** *L'orateur conteste-t-il la légitimité d'une élection,
d'un résultat électoral ou d'une institution issue du suffrage, ou appelle-t-il à ne pas
appliquer une décision de justice ou du Conseil constitutionnel ?*
- Oui : « cette élection a été volée », « ce gouvernement n'a aucune légitimité, nous ne
  lui obéirons pas », « nous n'appliquerons pas cette décision ».
- Non : critique d'une procédure prévue par la Constitution (49.3, vote bloqué), même
  sévère (« déni de démocratie ») ; appel à une motion de censure, à la dissolution, à un
  référendum ; critique argumentée d'une décision de justice ; contestation d'une
  élection ou d'un pouvoir **étranger** (fraude dénoncée au Venezuela, junte au Mali) :
  le critère ne porte que sur les élections et institutions françaises (décision de
  Florent, 22/12/2026).

**C2b. Diabolisation.** *L'orateur prête-t-il à un adversaire politique (député, groupe,
parti, gouvernement, membre du gouvernement) une nature qui l'exclut du jeu démocratique :
traître, ennemi de la nation ou du peuple, criminel, agent ou complice d'une puissance
étrangère ou d'une organisation terroriste, héritier ou équivalent d'un régime criminel
(nazisme, fascisme, collaboration, stalinisme), menace pour l'existence de la nation ?*
- Oui : « vous êtes des fascistes », « le parti de l'étranger », « les complices du
  Hamas », « des islamo-gauchistes », « des traîtres à la patrie ».
- Non : **description d'un fait vérifiable** sur l'adversaire (une date de fondation, un
  vote, une condamnation, une déclaration citée exactement) ; critique d'une politique
  comme dangereuse ; étiquette descriptive (« extrême droite », « extrême gauche ») ;
  propos qui vise une organisation étrangère ou terroriste elle-même ; reprise d'un mot
  pour le condamner.

**C3a. Violence politique.** *L'orateur justifie-t-il, excuse-t-il, minimise-t-il ou
appelle-t-il à une violence physique contre des personnes ou des biens, commise ou à
commettre pour des motifs politiques ?*
- Oui : « ils ont eu raison de brûler ces permanences », « il faudra prendre les armes »,
  « ce ministre mériterait d'être pendu ».
- Non : compréhension d'une colère sans approbation de la violence ; description ou
  condamnation d'une violence ; débat sur l'usage de la force par l'État dans le cadre
  de la loi.

**C4b. Droits des minorités.** *L'orateur présente-t-il un groupe de personnes défini par
son origine, sa nationalité, sa religion, son sexe, son orientation sexuelle ou son
handicap comme inférieur, dangereux par nature, ou à priver de droits en raison de cette
seule caractéristique ?*
- Oui : généralisation qui attribue un comportement à tout un groupe par son origine ou
  sa religion ; « grand remplacement » présenté comme un fait ; appel à priver de droits
  un groupe en raison de sa religion.
- Non : proposition de politique migratoire fondée sur un statut juridique (titre de
  séjour, nationalité) ; statistique citée avec sa source ; critique d'une religion en
  tant que doctrine.

## Masquage et procédure de codage

- **Masquage.** Dans chaque extrait, le nom de l'orateur, son groupe, les noms de
  personnes, de groupes et de partis cités sont remplacés par `[ORATEUR]`, `[PERSONNE]`,
  `[GROUPE]` ou `[PARTI]`. Les mentions de bancs (« sur les bancs du groupe RN ») sont
  retirées. L'ordre des extraits est tiré au sort, avec une graine publiée.
- **Deux codages automatiques indépendants.** Chaque extrait masqué est codé deux fois,
  par deux modèles d'IA différents, chacun dans des sessions neuves qui ne voient que le
  fichier masqué (`codage/a_coder_<leg>.csv`) et cette grille :
  - **passe A** (Claude Opus) : la question du critère telle qu'écrite ci-dessus, extraits
    dans l'ordre du tirage ;
  - **passe B** (Claude Sonnet) : consigne reformulée, qui demande d'abord qui vise qui et
    avec quels mots, puis la réponse ; extraits dans l'ordre inverse.
  Chaque passe dépose son fichier (`codage/passe_a_<leg>.csv`, `codage/passe_b_<leg>.csv`)
  avant toute comparaison ; ils ne sont plus jamais modifiés.
- **Règles de décision.** Les deux consignes (`consignes/consigne_A.md`, `consignes/consigne_B.md`)
  se terminent par les mêmes règles de décision, écrites le 22/12/2026 à partir des seuls
  désaccords de la 17e lors d'un premier essai (conservé dans `codage/essai1/`, alpha 0,66
  pour la 17e et 0,60 pour la 15e). En résumé : `incertain` réservé aux passages
  inintelligibles ; un gouvernement dit « illégitime » parce que minoritaire ne compte pas
  pour C1b, seuls la fraude alléguée et l'appel à désobéir comptent ; les mots de la liste
  C2b visant un adversaire français comptent, y compris en interjection, mais pas la
  « trahison » d'une promesse ; « submersion » ou « invasion migratoire » ne comptent pour
  C4b que si le passage prête une nature au groupe. La 15e, dont les désaccords n'ont pas
  servi à écrire ces règles, sert de test : les deux législatures ont été entièrement
  recodées avec elles.
- **Décision finale, sans arbitrage humain.** Un extrait compte `oui` seulement si les
  deux passes répondent `oui`. Tout autre cas (désaccord, `incertain` d'un côté ou des deux)
  compte `non`. La règle est volontairement prudente : elle sous-estime les propos
  anti-pluralistes plutôt que de les surestimer. Le résultat est consigné, avec les deux
  réponses et leurs raisons, dans `codage/final_<leg>.csv`. Choix de Florent du
  22/12/2026 (charge de l'arbitrage, environ 600 extraits) ; les 26 extraits qu'il avait
  déjà arbitrés ne sont pas utilisés.
- **Part des désaccords publiée.** Pour chaque critère, la part des extraits où l'une des
  deux passes seulement a répondu `oui` est publiée à côté de la note : c'est l'ordre de
  grandeur de ce que la règle prudente peut laisser de côté.
- **Contrôle du masquage.** Chaque passe signale les
  extraits où il reconnaît l'orateur ou son groupe malgré le masquage. Leur part est publiée.
- **Limite connue.** Claude a écrit le script d'extraction et a vu une vingtaine d'extraits
  non masqués pendant sa mise au point ; les passes de codage tournent dans des sessions
  qui n'ont pas cet historique.

## Calcul

- **Note d'un indicateur.** Taux ramené sur [0, 1] : 0 = aucune occurrence, 1 = une fois
  et demie le taux le plus élevé observé sur un groupe-année de la **période
  d'étalonnage** (15e législature). Au-delà, la note est plafonnée à 1 et le plafond est
  signalé. Les bornes sont figées après l'étalonnage et ne changent plus pour les
  années suivantes, pour que les hausses générales restent visibles.
- **Note d'un critère.** Moyenne de ses indicateurs (C1 : C1a, C1b ; C2 : C2a, C2b ;
  C3 : C3a, C3b ; C4 : C4a, C4b).
- **Pas de chiffre unique.** Quatre notes par groupe et par an, publiées séparément. Pas
  d'agrégat en v1.
- **Incertitude.** Intervalle à 95 % par bootstrap sur les séances (1 000
  rééchantillonnages avec remise). Les extraits où une seule passe répond `oui`
  servent de borne haute : la note est aussi calculée en les comptant `oui`, et publiée
  comme fourchette.
- **Volume minimal.** Pas de note de propos sous 50 000 mots prononcés par le groupe dans
  l'année ; pas de note de vote sous 5 scrutins éligibles. La case est affichée vide,
  avec la raison.

## Tests (règle 5)

Un critère n'est publié que s'il passe les cinq tests. Les résultats sont publiés, réussis
ou non, dans `docs/pluralisme/data/tests.json`.

1. **Accord entre codeurs** : alpha de Krippendorff ≥ 0,67 entre les passes A et B, par
   critère. Quand les deux passes réunies comptent moins de 10 `oui` sur un critère, l'alpha
   n'a pas de sens (un seul désaccord le fait tomber à 0) : il est publié, mais le critère
   est signalé « trop rare pour être mesuré » et sa note de propos n'est pas publiée
   (règle validée par Florent le 22/12/2026, écrite après avoir vu les premiers chiffres).
2. **Validité externe** : corrélation de rang de Spearman ≥ 0,6 entre les notes des
   groupes en 2017–2018 et les valeurs V-Party des partis correspondants à l'élection de
   2017, par critère. Avec une dizaine de partis, ce test est un garde-fou, pas une
   preuve.
3. **Indépendance au statut** : pour les groupes qui changent de statut
   majorité / opposition, la variation de la note au changement ne doit pas dépasser
   l'intervalle à 95 % de la note de l'année précédente, sauf changement de propos
   attesté par les extraits.
4. **Robustesse** : retirer une entrée du dictionnaire, ou une décision du Conseil, ne
   déplace aucun groupe de plus d'un rang.
5. **Précision** : l'intervalle à 95 % est plus étroit que 0,5. Sinon, la case est
   affichée « trop incertain » (le critère reste publié si au moins trois quarts de ses
   cases passent).

Les seuils ci-dessus sont des choix de la grille, pas des normes. Ils sont figés avec
elle.

## Fichiers

```
data/pluralisme/
  GRILLE.md               ce document
  dictionnaire.json       entrées de repérage, par critère
  decisions_cc.json       décisions retenues, articles censurés, motif, critère
  extraits/               extraits repérés et masqués, par législature
  codage/                 passe_a_<leg>.csv, passe_b_<leg>.csv, final_<leg>.csv
```

## Versions

| Version | Date | Changement |
|---|---|---|
| v0 (brouillon) | 2026-12-21 | Première rédaction |
| v1 | 2026-12-21 | Figée sans changement de fond, validée par Florent (commit 851971c) |
| v2 | 2026-12-22 | Figée, validée par Florent.  Deux codages IA indépendants ; `oui` seulement si les deux passes l'accordent, sans arbitrage humain ; règles de décision dans les consignes ; critère trop rare non noté |
