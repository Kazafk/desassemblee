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


## Règles de décision (v3, prioritaires sur ce qui précède)

Ces règles tranchent les cas où deux codeurs divergeaient le plus souvent. Elles
s'appliquent avant toute autre considération.

**Incertain.** Réponds `incertain` uniquement si le passage est trop fragmentaire pour savoir
de quoi ou de qui il parle (texte tronqué, interjection isolée dont on ne peut pas même
deviner l'objet). Un propos dont tu hésites seulement sur la gravité doit être tranché
`oui` ou `non` selon les règles ci-dessous. Une interjection dont la cible est inconnue
mais dont le contenu est clair se code d'après son contenu (« Fascistes ! » lancé dans
l'hémicycle = `oui` pour C2b ; « Et le goulag ? » sans qualification de quiconque = `non`).

**C1b.**
- Dire d'un gouvernement, d'un ministre ou d'une politique qu'il est « illégitime » parce
  qu'il est minoritaire, a perdu les élections, gouverne par 49.3 ou n'a pas de majorité :
  `non`. C'est un jugement politique sur un pouvoir régulièrement nommé, pas un refus du
  processus démocratique.
- `oui` seulement si le passage affirme que le vote ou le résultat a été truqué, volé ou
  falsifié (fraude, bourrage, « élection volée »), appelle à ne pas reconnaître ou à ne
  pas obéir aux autorités issues du vote, ou appelle à ne pas appliquer une décision de
  justice ou du Conseil constitutionnel.
- « Hold-up électoral », « coup d'État », « dictature » employés pour critiquer des
  alliances, des désistements, une procédure ou une décision : `non`, sauf si le passage
  dit en toutes lettres que le résultat est faux ou qu'il ne faut pas s'y soumettre.

**C2b.**
- Un adversaire politique français (élu, groupe, parti, gouvernement, ministre) qualifié
  de fasciste, nazi, néo-nazi, pétainiste, collabo, stalinien, islamo-gauchiste,
  complice du terrorisme ou de l'islamisme, traître à la patrie ou à la nation, ennemi du
  peuple, agent de l'étranger : `oui`, y compris dans une interjection, une question
  rhétorique ou un sous-entendu transparent (« vous savez ce que sont vos amis »).
- Le même mot appliqué à une mesure, un texte ou une proposition (« une mesure
  stalinienne », « un programme carbo-fasciste ») : `oui` s'il est clairement prêté à
  l'adversaire qui la porte (« le fascisme que vous proposez ») ; `non` s'il ne qualifie
  que la mesure dans une critique de politique.
- « Trahison » ou « traître » au sens de promesse non tenue, de changement de camp,
  d'électeurs ou de classe sociale trahis : `non`. `oui` seulement pour la trahison de la
  nation ou de la patrie.
- Le mot repris pour le rejeter, le citer ou le condamner (« je ne vous traiterai pas de
  fascistes », « vous nous traitez de fascistes ») : `non`. Le mot visant une
  organisation, un régime ou un groupe étranger, ou des groupuscules violents désignés
  comme tels : `non`.
- « Fossoyeurs de la démocratie », « racistes », « voyous », « délinquants
  constitutionnels » : `non` (critique ou insulte qui n'entre pas dans la liste).

**C4b.**
- « Submersion », « invasion », « immigration massive », « grand remplacement »
  employés pour parler de flux migratoires ou de politique migratoire : `non`, même si le
  ton est alarmiste, tant que le passage ne dit rien de la nature des personnes.
- `oui` si le passage attribue à un groupe défini par son origine, sa nationalité, sa
  religion (etc.) un comportement ou une nature en bloc (criminels, violeurs,
  inassimilables, menace pour la nation par ce qu'ils sont), présente le « grand
  remplacement » comme un fait en cours, ou demande de priver ce groupe de droits pour
  cette seule caractéristique.
- Mesure fondée sur la nationalité ou le titre de séjour (priorité nationale, droit du
  sol, titres) : `non`, sauf si le passage la justifie par la nature du groupe visé.
- « Racaille », « ensauvagement » sans groupe d'origine désigné : `non`.
