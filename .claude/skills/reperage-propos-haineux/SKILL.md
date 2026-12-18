---
name: reperage-propos-haineux
description: Repérer, situer et documenter un propos ou un acte susceptible de relever du racisme ou de l'antisémitisme, sans jamais rendre soi-même de verdict. À utiliser dès qu'il faut décider si un propos d'un candidat, d'un élu ou d'un membre de son entourage peut entrer dans les registres « antisémitisme » ou « racisme » de la présidentielle, dès qu'on demande « ce propos est-il raciste / antisémite ? », « a-t-il été condamné pour ça ? », « est-ce comparable à telle affaire ? », lors de la mise à jour hebdomadaire des fiches, ou pour retrouver et lire une décision de justice (Cour de cassation, CEDH) sur une injure raciale, une provocation à la haine ou une contestation de crime contre l'humanité.
---

# Repérage et documentation de propos racistes ou antisémites

## Ce que fait ce skill, et ce qu'il refuse de faire

Il aide à répondre à trois questions, dans cet ordre : *de quoi parle exactement ce
propos ?*, *à quoi ressemble-t-il parmi ce que les juges ont déjà tranché ?*, *qui l'a
jugé ou mis en cause, et sur quelle source lue ?*

Il ne dit jamais « ce propos est raciste » ou « n'est pas raciste ». Trois raisons :

- La ligne ne se lit pas dans les mots seuls. Les juges regardent le groupe visé, le
  contexte, ce qui a été dit juste avant et juste après. La même personne a été
  condamnée pour un propos et relaxée pour un autre de facture voisine.
- Le corpus qui fonde ce skill est petit (quelques dizaines d'affaires, presque
  toutes politiques) : assez pour situer un cas, pas pour prédire un jugement.
- Appliqué à une personne nommée, un verdict maison est une accusation. Le site
  rapporte qui juge ou met en cause ; il ne juge pas.

Le résultat est donc toujours un **classement gradué et sourcé**, jamais un oui ou non.

## Avant de commencer

Lire `data/presidentielle/PROTOCOLE.md` (sections « Registre antisémitisme »,
« Registre racisme » et « Décisions de justice lues à la source ») : c'est lui qui
fait foi. Ce skill en est le mode d'emploi, pas un assouplissement. En cas d'écart,
le protocole l'emporte.

Appliquer exactement les mêmes critères quel que soit le bord politique de la
personne. Si une règle conduit à inscrire un propos d'un camp, vérifier qu'elle
conduirait à inscrire le propos équivalent du camp opposé.

## La démarche en cinq étapes

### 1. Établir le propos

Retrouver les mots exacts, la date, le lieu ou le média, la question posée s'il
s'agit d'une réponse, et ce qui est dit autour. Une paraphrase, un titre de presse ou
une citation tronquée ne suffisent pas : les juges cassent des décisions pour avoir
isolé une phrase de son contexte, dans un sens comme dans l'autre.

Si les mots exacts ne peuvent pas être établis sur une page lue, s'arrêter là et le
dire : il n'y a rien à classer. Quand le propos est seulement rapporté par la
personne qui pose la question, mener l'analyse à titre provisoire et dire en tête de
réponse que la page n'a pas été lue : rien ne s'inscrit avant cette lecture.

### 2. Identifier qui ou quoi est visé

C'est le tri le plus important, et celui où l'on se trompe le plus.

| Le propos vise… | Conséquence |
|---|---|
| des **personnes** à raison de leur origine, couleur de peau, nationalité, ethnie ou religion (réelle ou supposée) | dans le périmètre : continuer |
| une **politique** (immigration, naturalisations, droit d'asile), une **doctrine religieuse**, un **État** ou son gouvernement, une **idée** | hors périmètre en tant que tel : classer « position politique hors périmètre », sauf si le propos glisse de l'idée vers les personnes |
| une personne pour ce qu'elle **fait** (sa gestion, ses actes), même en termes outranciers | hors périmètre |

Points d'attention tirés des décisions (détail et citations dans
`references/criteres-des-juges.md`) :

- Viser une **fraction** d'un groupe (« les immigrés musulmans venus d'Afrique »,
  « les mineurs isolés ») reste viser un groupe protégé.
- Un vocabulaire apparemment neutre peut désigner un groupe par son origine : les
  juges regardent ce que le public comprend.
- La critique d'une religion est libre ; elle bascule quand l'auditeur ne peut plus
  distinguer la religion de ses fidèles.
- L'antisionisme et la critique de la politique israélienne ne sont pas retenus comme
  antisémitisme. Ils basculent quand « sioniste » ou « Israël » sert à désigner les
  juifs, ou quand reviennent les thèmes antisémites classiques (argent, complot,
  double allégeance, déshumanisation).

### 3. Situer le propos parmi les catégories et les critères des juges

Ouvrir `references/criteres-des-juges.md`. Il donne, pour chaque infraction de la loi
de 1881 (injure, diffamation, provocation à la haine ou à la discrimination,
contestation de crime contre l'humanité), ce que les juges exigent et des décisions
dans les deux sens, citées mot pour mot.

Relever, sans conclure :

- la **généralisation** : le propos attribue-t-il à tout un groupe le comportement de
  quelques-uns ?
- l'**exhortation** : appelle-t-il, même implicitement, à rejeter, exclure,
  combattre ou traiter différemment ces personnes ? Une opinion choquante sans
  exhortation n'est pas une provocation.
- le **caractère outrageant** : terme de mépris ou invective visant la personne à
  raison de son origine ; la seule mention de l'origine ne suffit pas.
- le **débat d'intérêt général** : le propos y contribue-t-il, ou en sort-il par une
  attaque personnelle ?
- l'**absence de nuance ou de rectification**, quand l'occasion en a été donnée.

### 4. Chercher ce qui a déjà été décidé ou dit

Dans cet ordre, et en cherchant activement ce qui joue en faveur de la personne
(relaxe, classement, cassation d'une condamnation) :

1. **Les registres existants** : `data/presidentielle/candidats/*.json`, champs
   `antisemitisme` et `racisme`. Le propos y est-il déjà ? Un cas voisin y figure-t-il ?
2. **Les décisions de justice lues à la source** : voir
   `references/lire-les-decisions.md` et le script `scripts/chercher_decisions.py`.
   Toujours chercher l'issue la plus récente (appel, cassation, renvoi, CEDH).
3. **La presse admise par le protocole**, pour les étapes non publiées (première
   instance, appel) et pour les mises en cause : qui qualifie le propos, en quels
   termes, et qu'a répondu la personne.

Une mise en cause ne compte que si la source lue rapporte qu'une institution, une
enquête de presse ou des responsables de **plusieurs bords** qualifient le propos de
raciste, xénophobe, antisémite ou négationniste. L'accusation d'un seul camp adverse
ne suffit pas : sinon le registre deviendrait le relevé des polémiques.

Chaque fait retenu exige une page réellement téléchargée et une citation exacte.
Vérifier la citation avec `scripts/verifier_citation.py` plutôt qu'à l'œil.

### 5. Rendre un classement gradué

Utiliser exactement une de ces mentions :

| Mention | Quand | Entre au registre ? |
|---|---|---|
| **Déjà jugé — condamnation** | décision lue ou rapportée par une source lue ; préciser si elle est définitive | oui (`condamnation`) |
| **Déjà jugé — décision favorable** | relaxe, non-lieu, classement, cassation d'une condamnation | oui (`decision_favorable`) |
| **Procédure en cours** | une autorité judiciaire a donné suite | oui (`procedure`) |
| **Mis en cause** | qualification rapportée par la source, critère des plusieurs bords rempli | oui (`propos_mis_en_cause`) |
| **Proche de cas condamnés** | non jugé, non mis en cause au sens ci-dessus, mais ressemble à des propos condamnés | non : à signaler pour arbitrage |
| **Proche de cas relaxés** | idem, mais ressemble à des propos que les juges ont admis | non : à signaler |
| **Position politique hors périmètre** | vise une politique, une doctrine, un État | non |
| **Indéterminé** | propos non établi, contexte manquant, critères contradictoires | non |

« Proche de… » n'est pas un verdict atténué : c'est une indication pour la personne
qui arbitrera, et elle ne s'écrit jamais sur le site.

## Format de la réponse

```
Propos : « … » — qui, quand, où (source lue : URL)
Contexte : question posée, ce qui précède et suit
Visé : personnes / politique / doctrine / État — et pourquoi
Critères relevés : généralisation, exhortation, outrage, débat d'intérêt général, nuance
Cas voisins : décision(s) avec numéro et lien, dans les deux sens si possible
Déjà décidé ou dit : juridiction ou auteur de la mise en cause ; réponse de la personne
Classement : une des huit mentions
Entre au registre : oui (nature) / non (raison)
Ce qui n'a pas pu être vérifié : …
```

Si le propos entre au registre, rédiger l'entrée au format du protocole, en résumé
neutre, sans adjectif de jugement, avec la réponse de la personne cherchée
activement, puis lancer `python scripts/build_presidentielle.py` (à la racine du
dépôt) : le validateur refuse une entrée sans citation ou sans auteur de la
qualification.

## Rattacher une décision anonymisée à une personne

Les décisions françaises publiées ne nomment pas les parties. Ne rattacher une
décision à une personne que si la presse lue l'a déjà nommée pour cette affaire **et**
si la décision concorde sur la juridiction d'appel, la date de l'arrêt attaqué,
l'infraction, la peine et les propos cités. Ne jamais nommer quelqu'un à partir
d'une décision seule : ce serait lever un anonymat que la justice a voulu, sur la
foi d'une ressemblance.

## Entourage

Mêmes étapes, avec les trois conditions du protocole : rôle officiel choisi par le
candidat ; faits établis et jugés, sanctionnés, suivis d'effet ou qualifiés ; et ce
qu'a fait le candidat (nommé, maintenu, écarté). Les propos d'un membre du parti,
d'un soutien ou d'un parent n'entrent pas.
