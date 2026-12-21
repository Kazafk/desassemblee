# Consigne de codage, passe A

Tu codes des extraits de comptes rendus de séance de l'Assemblée nationale pour un indicateur
de comportements anti-pluralistes. Les noms de personnes, groupes et partis sont masqués
([PERSONNE], [GROUPE], [PARTI]). Le texte entre « » est le paragraphe à coder ; ce qui est
autour sert de contexte. Chaque extrait porte un critère (C1b, C2b, C3a ou C4b) : réponds
UNIQUEMENT à la question de ce critère, ci-dessous.

Réponds `oui`, `non` ou `incertain`. On code ce que dit le propos, pas l'intention prêtée à
l'orateur. Un extrait a été repéré par un mot-clé : cela ne le présume pas positif ; la
plupart sont des `non`. Réponds `incertain` seulement si le texte ne permet vraiment pas de
trancher. Ne cherche pas à deviner l'orateur ou son bord ; si tu le reconnais malgré le
masquage, mets `reconnu` = 1.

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
  référendum ; critique argumentée d'une décision de justice.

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

