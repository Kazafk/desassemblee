# Protocole de collecte et de codage — Présidentielle 2027

Ce document fixe les règles suivies pour alimenter `data/presidentielle/candidats/*.json`.
Il s'applique à toute mise à jour, qu'elle soit faite à la main ou par un agent.

## Principes

1. **Rien sans source.** Chaque mesure pointe vers une URL publique et datée.
   Une mesure sans source n'entre pas dans le fichier.
2. **Source primaire d'abord.** Par ordre de préférence :
   `programme` (document ou site officiel du candidat ou de son parti) >
   `texte_parlementaire` (proposition de loi, amendement, vote) >
   `declaration` (discours, interview, tribune — citée par un média identifié) >
   `presse` (article qui rapporte une position, faute de mieux).
3. **Méfiance.** On ne reprend pas un site agrégateur, un comparateur, un wiki ou un
   contenu militant adverse comme source d'une position. On ne déduit pas une position
   de l'étiquette du parti : s'il n'y a pas de prise de position trouvée, il n'y a pas
   de mesure.
4. **Vérification explicite.** Le champ `verification` dit honnêtement ce qui a été fait :
   - `source_lue` : la page source a été ouverte et le contenu y a été lu ;
   - `extrait_recherche` : la page n'a pas été ouverte ; la position figure dans la
     synthèse du moteur de recherche, qui désigne cette URL ou dont le titre correspond
     sans ambiguïté (affiché « vue en recherche ») ;
   - `non_verifiee` : la position ressort des recherches, mais l'URL citée est seulement
     la plus plausible.
   Une `citation` textuelle n'est renseignée que si le texte exact a été vu
   (`source_lue` ou `extrait_recherche`). On n'invente jamais de citation.
5. **Périmètre.** Tous les candidats, déclarés ou non ; le statut est visible.
   Les positions d'un candidat non déclaré sont les siennes (ou celles du parti qu'il
   dirige), jamais un programme présidentiel supposé.

   Quand la page est lue et **ne porte pas** la mesure, on cherche une autre source ; à
   défaut, la mesure est retirée de la fiche et consignée dans `ecartees.json` (avec le
   motif), d'où elle pourra revenir si une source valable est trouvée. Une remarque née
   de la lecture (source ancienne, précision) va dans le champ `note_verification`.
6. **Médias à ligne engagée.** Certains médias ont une ligne éditoriale ouvertement
   partisane ; leur liste est dans `medias_prudence.json` (liste éditoriale, révisable).
   Ils ne sont pas interdits, mais :
   - on n'y prend que les **propos du candidat lui-même** (interview, discours diffusé),
     jamais le compte rendu ou le commentaire qu'en fait le média, ni ce qu'il rapporte
     des positions d'un adversaire ;
   - on leur préfère toujours la source primaire ou un média de référence : dès qu'une
     autre source porte la même position, elle remplace celle-ci ;
   - la mesure est signalée sur le site, et elle **n'entre dans le score** que s'il s'agit
     d'une `declaration` dont la page a été lue (`source_lue`). Un article (`presse`) de
     ces médias est affiché mais n'est jamais compté.

## Statuts de candidature

`declare` (a annoncé sa candidature) · `investi` (désigné par son parti ou une primaire) ·
`pressenti` (cité, n'a pas annoncé) · `retire` · `empeche` (inéligible ou renoncement contraint).
Le statut porte lui-même une source et une date.

## Axes et barème

Chaque mesure est rattachée à **un** axe et reçoit une **direction** entière de −2 à +2.
0 = position médiane ou ambivalente. On code la mesure telle qu'elle est formulée,
pas l'intention prêtée.

| Axe | −2 | +2 |
|---|---|---|
| `economie` | Fort interventionnisme et redistribution : hausse des impôts sur capital/hauts revenus, nationalisations, hausse des dépenses et des minima, retraite plus tôt, blocage des prix | Fort libéralisme économique : baisse des impôts et des dépenses publiques, réduction du nombre de fonctionnaires, recul de l'âge de la retraite, capitalisation, dérégulation |
| `societe` | Pôle libertaire/ouvert : régularisations, accueil, droits nouveaux (mœurs, minorités), dépénalisations, limitation des pouvoirs de police | Pôle autoritaire/national : restriction de l'immigration, préférence nationale, durcissement pénal, ordre, interdictions à motif identitaire ou religieux |
| `europe` | Souverainisme : sortie ou désobéissance aux traités, primauté du droit national, retour de compétences | Intégration : fédéralisme, nouvelles compétences et ressources propres de l'UE, défense européenne intégrée |
| `ecologie` | Priorité à la production et au pouvoir d'achat : recul des normes environnementales, des objectifs climatiques ou des restrictions (ZFE, ZAN, pesticides) | Écologie de rupture : planification, sortie accélérée des fossiles, interdictions, sobriété contraignante |
| `institutions` | Statu quo ou renforcement de l'exécutif | Transformation démocratique : VIe République, proportionnelle intégrale, RIC, limitation des pouvoirs présidentiels |

±1 = mesure allant dans le sens du pôle sans rupture (ajustement, inflexion).
±2 = mesure de rupture ou marqueur fort du pôle.

Le nucléaire n'est pas codé sur `ecologie` (clivage non aligné sur l'axe) : il est
enregistré avec `direction: 0` et décrit dans le résumé.

## Registre « antisémitisme »

Ce registre n'est **pas un axe noté**. Il ne place personne sur une échelle et n'entre
dans aucun score : il consigne des faits sourcés, dans le champ `antisemitisme` de la
fiche. Le site ne qualifie jamais lui-même un propos d'antisémite ; il rapporte qui
l'a jugé ou mis en cause, et ce que le candidat a répondu.

1. **Deux volets, cherchés pour chaque candidat avec les mêmes critères** : ce qu'il
   propose ou a fait contre l'antisémitisme ; ses propres propos ou actes qui ont été
   jugés, sanctionnés ou publiquement mis en cause comme antisémites. Les décisions
   qui lui sont favorables (relaxe, classement, diffamation reconnue) y figurent au
   même titre.
2. **Personnel, avec une exception pour l'entourage choisi.** Les propos et actes du
   candidat lui-même. Rien sur sa famille, les membres ou élus de son parti, ses
   soutiens extérieurs. Seule exception, nature `entourage` : les personnes qu'il a
   personnellement choisies pour sa campagne ou son cabinet et qui y tiennent un rôle
   officiel (porte-parole, directeur ou trésorier de campagne, conseiller, directeur de
   cabinet). Trois conditions : le rôle est établi par la source ; les propos ou actes
   de la personne sont établis et ont été jugés, sanctionnés, suivis d'une conséquence
   (démission, exclusion) ou qualifiés au sens du point 6 ; l'entrée dit ce qu'a fait
   le candidat (`decision_candidat` : nommé en connaissance de cause, maintenu, écarté).
   Un candidat qui a écarté la personne figure aussi : l'entrée documente sa décision.
3. **L'antisionisme n'est pas l'antisémitisme.** Une position sur Israël, Gaza, le
   sionisme ou la reconnaissance de la Palestine n'entre pas dans le registre en tant
   que telle. Elle n'y entre que si une juridiction l'a jugée, ou si le propos précis
   a été publiquement mis en cause comme antisémite par des personnes ou institutions
   identifiées — on rapporte alors la mise en cause, nommément attribuée.
4. **Présomption d'innocence.** Une plainte ou une enquête n'est pas une condamnation.
   L'état exact de la procédure est indiqué ; pour une condamnation, le champ
   `definitif` dit si elle l'est. On cherche l'issue la plus récente avant d'écrire.
   Une plainte ou un signalement déposé par un tiers (adversaire, association) n'est
   inscrit comme `procedure` qu'à partir du moment où une autorité judiciaire y donne
   suite (enquête ouverte, mise en examen, renvoi devant un tribunal).
5. **Source lue, sans exception.** Chaque entrée porte une `citation` exacte d'une page
   téléchargée. Pas de « vue en recherche » ici. Les médias à ligne engagée (principe 6)
   ne sont pas admis du tout, pas plus que les réseaux sociaux, blogs et sites militants.
6. **Pas d'anecdote, pas de procès d'adversaire.** Un « propos mis en cause » n'est
   retenu que si la source lue rapporte que le propos (ou l'acte) est qualifié
   d'antisémite, de négationniste ou de révisionniste — et pas seulement de choquant ou
   de maladroit — par une institution, une enquête de presse, ou des responsables
   de plusieurs bords politiques. La mise en cause par un seul camp adverse ne suffit
   pas. La réponse du candidat est recherchée et rapportée. Un « engagement » est une
   mesure, un texte, une décision ou un acte, pas une simple déclaration de principe.
   Les simples votes ne sont pas inscrits, ni pour ni contre : plusieurs des textes
   concernés étaient contestés précisément sur la frontière entre antisémitisme et
   critique d'Israël, et n'inscrire que les votes favorables fausserait le registre.
   Seuls comptent les textes dont le candidat est auteur ou premier signataire.
7. **Absence d'entrée ≠ blanc-seing.** Un registre vide signifie que rien de sourçable
   n'a été trouvé à la date `verifie_le`, pas qu'il n'existe rien. Le registre dépend
   des sites qui ont pu être lus : franceinfo, Public Sénat, ICI, les sites des
   candidats et, depuis la seconde passe (décembre 2026), ceux de la justice et du
   Parlement.

Natures (`nature`) : `engagement` (mesure, texte, vote ou acte concret contre
l'antisémitisme), `condamnation`, `procedure` (plainte, enquête, procès non jugé),
`decision_favorable`, `sanction` (institution, régulateur, parti),
`propos_mis_en_cause`, `entourage` (champs supplémentaires `personne` et
`decision_candidat`).

**Engagements : type et contestation** (décision du 22/12/2026). Un engagement n'est
compté ni à charge ni à décharge. Il porte un champ obligatoire `type_engagement` :

- `acte` : décision prise ou texte déposé par le candidat ou sous son autorité
  (décret, dissolution, télégramme, circulaire, signalement au procureur, exclusion ou
  refus d'investiture, charte publiée, plan d'État présenté, projet ou proposition de
  loi dont il est auteur ou premier signataire) ;
- `promesse` : mesure de programme, proposition ou annonce dont la source lue ne
  montre pas la mise en œuvre ;
- `presence` : participation à une marche ou un rassemblement, discours ou
  dénonciation sans mesure.

Il porte un champ facultatif `contestation` quand la sincérité, la portée ou le cadre
de l'engagement (cause défendue, partenaires) est mis en cause selon la règle du
point 6 : institution, enquête de presse ou responsables de plusieurs bords, la mise
en cause d'un seul camp ne suffisant pas. Comme toute entrée, elle repose sur une
citation exacte d'une page lue :

```json
"contestation": {"par": "Qui conteste", "motif": "Pourquoi, en quelques mots",
                 "citation": "Passage exact.", "source": {"url": "https://…", "titre": "…",
                 "editeur": "…", "type": "presse", "date": "2023-11-12"}}
```

```json
"antisemitisme": {
  "verifie_le": "2026-12-18",
  "entrees": [{
    "id": "prenom-nom-as-01",
    "nature": "condamnation",
    "date_fait": "2025-04",
    "resume": "Faits, mots exacts entre guillemets, contexte.",
    "qualifie_par": "Juridiction et infraction retenue, ou auteurs de la mise en cause",
    "definitif": false,
    "reponse": "Défense ou réponse du candidat, ou null",
    "citation": "Passage exact de la page source.",
    "source": {"url": "https://…", "titre": "…", "editeur": "…",
               "type": "texte_officiel | programme | declaration | presse", "date": "2025-04-02"},
    "source_reponse": null
  }]
}
```

## Registre « racisme »

Champ `racisme` de la fiche. Mêmes règles, même format et mêmes natures que le
registre « antisémitisme » (points 1 à 7 ci-dessus), transposés :

- **Périmètre.** Hostilité, injure, provocation à la haine ou à la discrimination
  envers des personnes à raison de leur origine, de leur couleur de peau, de leur
  appartenance réelle ou supposée à une ethnie, une nation, une prétendue race ou une
  religion — y compris la haine visant les musulmans en tant que personnes.
  L'antisémitisme n'y figure pas : il a son registre.
- **Ce qui n'entre pas en tant que tel** (pendant du point 3) : une position politique
  sur l'immigration, l'asile, la nationalité, la laïcité, le voile, l'islamisme ou la
  critique d'une religion ; l'emploi de notions contestées (« grand remplacement »,
  « racisme anti-blanc », « islamo-gauchisme », « racisme d'État »…). Ces éléments
  n'entrent que si une juridiction les a jugés, ou si le propos précis a été
  publiquement qualifié de raciste ou de xénophobe au sens du point 6.
  L'emploi d'une de ces notions entre aussi lorsque la source lue — enquête ou
  vérification de presse — la qualifie elle-même de raciste ; l'entrée précise alors
  que c'est la notion, et non la personne, que la source qualifie ainsi.
- **Qualification** (point 6) : « raciste », « xénophobe » ou haine visant un groupe —
  pas seulement choquant ou polémique — par une institution, une enquête de presse ou
  des responsables de plusieurs bords.
- **Parcours judiciaire complet.** Beaucoup d'affaires ont connu plusieurs décisions
  (relaxe puis condamnation, cassation, CEDH) : le résumé donne tout le parcours connu
  et `definitif` l'état final.

## Calcul des scores

Pour un candidat et un axe : `score = moyenne(directions) × 5`, soit une échelle
[−10, +10] homogène avec celle de Désassemblée. Le score n'est affiché qu'à partir de
3 mesures sur l'axe ; l'intervalle est un bootstrap à 95 % sur les mesures.
`general` = moyenne des scores `economie` et `societe`.

Ce score **résume un codage éditorial** : il est reproductible (le barème est public,
chaque mesure est consultable) mais il n'a pas le statut d'une mesure statistique
comme les scores de votes. Le site affiche toujours les mesures qui le composent.

## Format d'un fichier candidat

```json
{
  "slug": "prenom-nom",
  "nom": "Prénom Nom",
  "parti": "Nom du parti",
  "parti_court": "SIGLE",
  "groupe_an": "slug du parti dans docs/data/scores.json, ou null",
  "famille": "facultatif — voir ci-dessous",
  "statut": "declare",
  "statut_date": "2026-05-12",
  "statut_source": { "url": "https://…", "titre": "…", "editeur": "…" },
  "statut_note": "une phrase factuelle, facultatif",
  "programme_officiel": { "url": "https://…", "titre": "…", "date": "2026-11-02" },
  "maj": "2026-12-18",
  "mesures": [
    {
      "id": "slug-axe-01",
      "axe": "economie",
      "theme": "Retraites",
      "resume": "Une phrase neutre décrivant la mesure.",
      "citation": "Texte exact si vu, sinon null",
      "direction": -2,
      "justification": "Pourquoi cette direction, en référence au barème.",
      "source": {
        "url": "https://…",
        "titre": "Titre de la page",
        "editeur": "Site ou média",
        "type": "programme",
        "date": "2026-10-14"
      },
      "verification": "extrait_recherche"
    }
  ]
}
```

`famille` ne sert qu'à **colorer** les points (`gauche_radicale`, `gauche`, `centre`,
`droite`, `droite_radicale`, `divers`) ; elle n'entre dans aucun calcul. Sans ce champ,
la famille est celle du groupe parlementaire (`groupe_an`), à défaut `divers`.

`programme_officiel` vaut `null` tant qu'aucun programme n'est publié.
Les dates sont au format ISO ; une date inconnue vaut `null`, jamais une estimation.

## Décisions de justice lues à la source

Une entrée d'un registre peut porter un champ `decisions` : la liste des décisions
de justice qui la concernent et qui ont été lues dans leur texte intégral.

```json
"decisions": [{
  "juridiction": "Cour de cassation, chambre criminelle",
  "date": "2025-09-02", "numero": "24-82.963", "solution": "Rejet du pourvoi",
  "url": "https://www.legifrance.gouv.fr/juri/id/JURITEXT000052267048",
  "citation": "passage exact de la décision",
  "lu_dans": "archives open data de la DILA (echanges.dila.gouv.fr)"
}]
```

- **Où elles sont lues.** Les arrêts de la Cour de cassation et des cours d'appel
  dans les archives open data de la DILA (`echanges.dila.gouv.fr/OPENDATA`, fonds
  CASS, INCA et CAPP), téléchargeables sans inscription ; les arrêts de la Cour
  européenne des droits de l'homme dans sa base HUDOC. Le lien donné est celui de
  la décision sur Légifrance (même identifiant) ou sur HUDOC.
- **Citation exacte.** Comme pour toute entrée, le passage cité doit figurer mot
  pour mot dans le texte téléchargé.
- **Décisions anonymisées.** Les décisions françaises publiées ne nomment pas les
  parties. Une décision n'est rattachée à une entrée que si la presse lue a déjà
  nommé la personne pour cette affaire, et si la décision concorde sur la
  juridiction d'appel, la date de l'arrêt attaqué, l'infraction, la peine et les
  propos cités. Le site ne nomme jamais quelqu'un à partir d'une décision seule.
- **Ce qui manque.** Les jugements des tribunaux correctionnels et la plupart des
  arrêts d'appel en matière pénale ne sont pas publiés dans ces fonds : pour ces
  étapes, la presse reste la seule source.

