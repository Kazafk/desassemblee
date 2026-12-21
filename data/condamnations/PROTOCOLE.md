# Registre « condamnations et affaires judiciaires » — protocole

Version 2, validée par Florent le 21/12/2026. Elle intègre ses
décisions du 21/12/2026 : rattachement des faits antérieurs pour un fondateur, toutes
les condamnations sans distinction, aucune limite dans le temps, affaires en cours
incluses et suivies chaque semaine. Les points marqués **[hypothèse]** restent à
confirmer.

## Objet

Recenser, pour chaque parti politique, les décisions de justice pénales qui concernent
le parti lui-même (personne morale), ses dirigeants, ses élus, ses collaborateurs
(staff) et ses prestataires. Comme les registres « antisémitisme » et « racisme », ce
n'est **pas un axe noté** : personne n'y est classé, rien n'entre dans un score, et le
site ne qualifie rien lui-même. Il rapporte ce qu'une juridiction a décidé, à quelle
date et à quel stade.

Ce registre diffère des deux autres sur un point : il est **organisé par parti** et non
par candidat. Il vit donc dans ses propres fichiers (`data/condamnations/`), pas dans les
fiches candidats.

## Règles

1. **Seule la justice qualifie.** Une entrée repose sur une décision d'une juridiction
   (tribunal, cour d'appel, Cour de cassation, Cour de justice de la République, CEDH)
   ou sur un acte de l'autorité judiciaire. Les **affaires en cours** entrent dès que la
   justice vise nommément la personne : enquête ouverte par un parquet, garde à vue,
   perquisition, information judiciaire, mise en examen, renvoi devant un tribunal,
   procès. Une plainte ou un signalement seuls, ou une enquête de presse sans suite
   judiciaire, n'entrent pas. Les sanctions internes d'un parti, les décisions de la Haute autorité
   pour la transparence ou de la CNCCFP n'entrent pas **[hypothèse]**.

2. **L'état de la procédure est toujours affiché, en clair.** Chaque entrée porte un
   `etat` parmi :
   - `condamnation_definitive` : plus aucun recours en droit français (pourvoi rejeté,
     désistement, délai expiré **et** une source le dit) ;
   - `condamnation_frappee_d_appel` / `condamnation_frappee_de_pourvoi` : un recours
     suspensif est formé ; la personne reste présumée innocente ;
   - `condamnation_non_definitive` : décision rendue, recours possible ou non connu ;
   - `condamnation_premiere_instance_sans_appel_annonce` : la personne a annoncé ne
     pas faire appel, mais aucune source ne confirme le caractère définitif ;
   - affaires en cours : `enquete_ouverte`, `garde_a_vue`, `mise_en_examen`,
     `renvoi_devant_tribunal`, `proces_en_cours`, `delibere_attendu`, avec la présomption
     d'innocence rappelée dans le texte et la prochaine échéance connue
     (`prochaine_echeance`) ;
   - `relaxe` / `acquittement`, `non_lieu`, `prescription`, `classement` : décisions
     favorables, inscrites **au même titre** que les condamnations.
   Le champ `definitif` vaut `true` seulement si une source lue le dit. À défaut :
   `null`, jamais une déduction. Le site affiche les états non définitifs à part, avec la
   mention « présumé(e) innocent(e) tant qu'une décision définitive n'est pas rendue ».

3. **Le parcours complet, pas seulement la dernière décision.** Le champ `parcours`
   liste chaque étape connue (date, juridiction, issue, peine). Avant d'écrire, on
   cherche l'issue la plus récente. Une décision favorable intervenue après une
   condamnation remplace l'état affiché le jour même où elle est connue.

4. **Rattachement au parti au moment des faits.** L'entrée est rattachée au parti dont
   la personne relevait **à la date des faits**, pas à son parti actuel (exemple :
   Éric Woerth, trésorier de la campagne UMP de 2007, aujourd'hui député Renaissance,
   est rattaché à LR/UMP). Le rôle est établi par une source (`role_etabli_par`) ; un
   rôle seulement supposé (`a_etablir`) rend l'entrée **non publiable**.
   Sources admises pour le rôle : la décision (`decision`), un article de presse
   (`source_presse`) ou une **fiche officielle** datée (`source_officielle` : fiche de
   l'Assemblée nationale ou du Sénat, du Parlement européen, Journal officiel), citée
   mot pour mot comme un article (décision de Florent du 21/12/2026). Le groupe
   parlementaire vaut rattachement au parti qui le forme (groupe RPR → RPR, groupe UMP
   → UMP) ; une fiche qui ne couvre pas la date des faits ne suffit pas. Rôles admis :
   - le parti lui-même (personne morale) et ses micro-partis ;
   - dirigeant national ou local, élu ou candidat investi par le parti ;
   - collaborateur rémunéré par le parti, un groupe ou un élu du parti, ou membre
     officiel d'une équipe de campagne (staff) ;
   - prestataire : entreprise ou dirigeant d'entreprise ayant fourni le parti ou ses
     campagnes **dans l'affaire en cause**.
   Un simple adhérent, un sympathisant, un membre de la famille n'entrent pas.
   Un parti qui a changé de nom (FN → RN, UMP → LR) est affiché sous son nom actuel,
   l'ancien nom étant précisé : un changement de nom ne vaut pas absolution, tout
   l'historique du FN reste au RN, celui de l'UMP (et du RPR) à LR.
   **Fondateurs et chefs de parti** : leurs condamnations antérieures à la fondation ou
   à leur prise de tête sont aussi rattachées au parti (décision de Florent, exemple
   d'Éric Zemmour et de Reconquête), avec la mention `anterieur_au_parti: true` pour que
   le lecteur voie la date. **[hypothèse]** Pour les autres élus, on garde le parti au
   moment des faits ; une condamnation antérieure à l'adhésion figure sous l'ancien
   parti, ou sous « sans parti » avec renvoi vers le parti actuel.

5. **Toutes les condamnations, sans distinction.** Pour un élu, un candidat ou un
   dirigeant, toute décision pénale entre, quelle qu'en soit la nature (décision de
   Florent : un élu se doit d'être exemplaire). Aucune mention ne distingue les affaires
   « privées ». Le site propose seulement des **filtres par typologie** (champ
   `categorie`) : probité, financement politique, fraude fiscale, violences, violences
   sexuelles et sexistes, haine et discrimination, atteinte à l'autorité de l'État,
   diffamation et injure, routière, autre.
   Le staff et les prestataires sont inclus eux aussi, quelle que soit l'affaire
   (décision de Florent du 21/12/2026, par déontologie) ; le lien exact avec le parti
   est toujours indiqué (« assistant parlementaire du député X », « prestataire de la
   campagne Y ») et la réaction du parti ou de l'élu employeur est rapportée quand elle
   est connue. Une personne sans mandat n'est nommée que si la presse lue la nomme en
   entier ; sinon elle est désignée par sa fonction.

6. **Source lue et citation exacte, sans exception.** Mêmes règles que les registres
   existants : chaque entrée porte au moins une `citation` mot pour mot d'une page
   téléchargée, qui établit la décision et son stade. Médias admis : ceux des registres
   existants (franceinfo, Public Sénat, ICI, LCP, sites de la justice et du Parlement).
   Les médias de `medias_prudence.json`, réseaux sociaux, blogs et sites militants ne
   sont pas admis. Une décision lue dans son texte intégral (DILA, HUDOC) se cite dans
   `decisions`, avec la règle d'anonymisation du protocole général.

7. **Pas de tiers privés.** On ne nomme jamais une victime, un plaignant particulier ni
   un tiers privé (ils sont désignés par leur qualité : « son épouse », « un chef
   d'entreprise »). Pas d'adresse, pas de détails médicaux ou familiaux.

8. **Même méthode pour tous les partis.** Le registre est constitué parti par parti,
   avec les mêmes requêtes (nom du parti + « condamné », « mis en examen », « relaxé »,
   « définitivement »), sur les mêmes sources, sur la même période. On consigne les
   recherches faites pour chaque parti, y compris celles qui n'ont rien donné.
   **Affichage** (décision de Florent) : un graphique place chaque parti sur l'axe
   gauche-droite de Désassemblée (dernier score issu des votes à l'Assemblée) et affiche
   son total d'entrées, filtrable par stade de procédure et par typologie. Un parti dont
   la collecte n'est pas faite affiche « à collecter », jamais zéro ; un parti sans
   score mesuré (Reconquête) est signalé par un repère creux. Le graphique rappelle
   qu'un total dépend aussi de la taille et de l'ancienneté du parti.

9. **Aucune limite dans le temps.** On remonte aussi loin que les sources lues le
   permettent (décision de Florent). Seule exception, imposée par la loi : une
   condamnation **amnistiée** n'est pas rappelée (article 133-11 du code pénal) ; une
   condamnation réhabilitée est signalée comme telle. Je recommande un avis de juriste
   sur ce point avant publication.

10. **Réponse de la personne.** La défense ou la réaction de la personne est cherchée et
    rapportée (`reponse`), avec sa source. Toute personne citée peut signaler une erreur
    via les issues du dépôt ; une correction est faite dans les 48 h et reste visible
    dans l'historique. **[hypothèse]**

11. **Suivi.** Chaque lundi, la tâche planifiée « Contrôle hebdomadaire du site »
    reprend toutes les entrées non définitives et toutes les affaires en cours :
    nouvelle décision, appel, pourvoi, audience ou délibéré, et cherche les affaires
    nouvelles, parti par parti, avec les mêmes requêtes. Les échéances connues sont
    tenues dans `prochaine_echeance`. `verifie_le` dit la
    date de la dernière vérification. Un registre vide pour un parti veut dire que rien
    de sourçable n'a été trouvé, pas qu'il n'existe rien.

## Format

```json
{
  "id": "parti-affaire-personne",
  "personne": "Prénom Nom ou nom du parti",
  "type_personne": "personne_physique | personne_morale",
  "rattachement": {
    "parti": "slug du parti (partis.json)",
    "role_au_moment_des_faits": "texte court",
    "role_etabli_par": "decision | source_presse | source_officielle | a_etablir",
    "periode_des_faits": "2004-2016 ou date ISO, ou null"
  },
  "affaire": "Nom usuel de l'affaire",
  "infractions": ["qualifications retenues ou poursuivies"],
  "categorie": "probite | financement_politique | fraude_fiscale | violences | violences_sexuelles | haine_discrimination | atteinte_autorite | diffamation_injure | routiere | autre",
  "anterieur_au_parti": false,
  "prochaine_echeance": {"date": "2027-03-04", "objet": "audience de la Cour de cassation"},
  "etat": "voir règle 2",
  "definitif": true,
  "parcours": [{"date": "2026-07-07", "juridiction": "Cour d'appel de Paris",
                "issue": "condamnation", "peine": "texte ou null"}],
  "resume": "Faits et décisions, sans adjectif.",
  "reponse": "Défense de la personne, ou null",
  "citations": [{"texte": "passage exact", "source": {"url": "…", "titre": "…",
                 "editeur": "…", "type": "presse | texte_officiel", "date": "…"}}],
  "decisions": [],
  "a_verifier": ["points ouverts ; une entrée avec un rôle « a_etablir » n'est pas publiée"],
  "verifie_le": "2026-12-21"
}
```

Les entrées étudiées puis écartées vont dans `ecartees` avec leur motif, comme
`ecartees.json` pour les mesures.

## Fichiers et publication

- `data/condamnations/registre.json` : partis (`partis`), entrées (`entrees`) et entrées
  écartées avec leur motif (`ecartees`). Un parti porte `collecte` (`faite`, `partielle`,
  `a_faire`) et, s'il n'a pas de score mesuré, une `position_manuelle` motivée.
- `scripts/build_condamnations.py` valide le registre (champs obligatoires, états
  autorisés, `definitif` cohérent avec l'état, médias interdits, sources https) et écrit
  `docs/justice/data/registre.json`. Une entrée dont le rôle est `a_etablir` n'est pas
  publiée : elle est seulement comptée comme « en cours de vérification ».
- La position de chaque parti est le dernier score gauche-droite issu des votes à
  l'Assemblée (`docs/data/scores.json`) ; elle suit donc les mises à jour hebdomadaires.
- `docs/justice/` affiche les totaux par parti sur l'axe, les filtres par stade et par
  typologie, et la fiche de chaque entrée avec sa source.
