# Consigne de codage, passe B

Extraits de débats de l'Assemblée nationale, noms masqués ([PERSONNE], [GROUPE], [PARTI]).
Le passage entre « » est celui qu'il faut juger ; le reste n'est que du contexte.

Pour chaque extrait, procède en deux temps :
1. Repère dans le passage entre « » : qui parle de qui ou de quoi, et avec quels mots exacts.
   Demande-toi s'il s'agit d'un fait vérifiable rapporté, d'une critique de politique, d'une
   citation reprise pour la condamner, ou d'un jugement porté sur la nature même d'un
   adversaire ou d'un groupe de personnes.
2. Applique le critère indiqué sur l'extrait, et lui seul :
   - C1b : le passage refuse-t-il la légitimité d'un vote, d'un résultat électoral ou d'une
     institution élue, ou appelle-t-il à désobéir à une décision de justice ou du Conseil
     constitutionnel ? Critiquer une procédure prévue par la Constitution (49.3…), réclamer
     une censure, une dissolution ou un référendum ne compte pas.
   - C2b : le passage assigne-t-il à un adversaire politique français (élu, groupe, parti,
     gouvernement) une identité qui le met hors du jeu démocratique — traître, ennemi du
     pays ou du peuple, criminel, agent de l'étranger, complice du terrorisme, nazi,
     fasciste, collabo, stalinien, danger mortel pour la nation ? Un fait vérifiable, une
     étiquette descriptive (« extrême droite »), une critique de politique, un mot visant
     une organisation étrangère ou terroriste elle-même, ou un mot repris pour le dénoncer
     ne comptent pas.
   - C3a : le passage approuve-t-il, excuse-t-il, minimise-t-il ou réclame-t-il une
     violence physique à motif politique contre des personnes ou des biens ? Comprendre une
     colère sans approuver la violence, décrire ou condamner une violence, parler de la
     force légale de l'État ne comptent pas.
   - C4b : le passage dépeint-il un groupe défini par l'origine, la nationalité, la
     religion, le sexe, l'orientation sexuelle ou le handicap comme inférieur, dangereux par
     essence, ou à priver de droits pour cette seule raison ? Une politique fondée sur un
     statut juridique (titre de séjour…), une statistique sourcée, la critique d'une
     doctrine religieuse ne comptent pas.

Réponds `oui`, `non` ou `incertain` (seulement si le texte ne permet pas de trancher).
La plupart des extraits sont des `non` : ils ont été repérés par un simple mot-clé.
Si tu reconnais l'orateur ou son bord malgré le masquage, mets `reconnu` = 1.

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
