"""Construit le jeu de citations du quiz et vérifie chaque texte contre la page source téléchargée.

Usage : python3 -I build.py
Lit les pages sources dans /tmp/src, sinon dans les archives sources/*.gz (dossier SOURCES, par défaut
sources/ à côté de ce fichier ou /mnt/project-files/quiz-citations/sources).
Dans le dépôt (data/presidentielle/quiz/), écrit docs/presidentielle/data/quiz.json et docs/presidentielle/quiz/index.html ;
ailleurs, écrit citations.json et maquette.html à côté de ce fichier.
"""
import os, html, json, re, sys, pathlib

ICI = pathlib.Path(__file__).resolve().parent
SRC = pathlib.Path("/tmp/src")
GZ = pathlib.Path(os.environ.get("SOURCES") or (ICI / "sources" if (ICI / "sources").exists() else "/mnt/project-files/quiz-citations/sources"))
DANS_DEPOT = (ICI.parents[2] / "docs" / "presidentielle").is_dir() if len(ICI.parents) > 2 else False
REPO = ICI.parents[2] if DANS_DEPOT else pathlib.Path(os.environ.get("DEPOT", "/home/user/desassemblee"))
OUT = REPO / "docs/presidentielle/data/quiz.json" if DANS_DEPOT else ICI / "citations.json"
PAGE = REPO / "docs/presidentielle/quiz/index.html" if DANS_DEPOT else ICI / "maquette.html"
AUJOURDHUI = __import__("datetime").date.today().isoformat()


def page_text(name):
    p = SRC / name
    if p.exists():
        t = p.read_text(encoding="utf-8", errors="replace")
    else:
        import gzip
        t = gzip.open(GZ / (name + ".gz"), "rt", encoding="utf-8", errors="replace").read()
    if name.endswith(".txt"):
        return t
    t = re.sub(r"(?is)<(script|style|noscript)[^>]*>.*?</\1>", " ", t)
    t = re.sub(r"(?s)<[^>]+>", " ", t)
    return html.unescape(t)


def norm(s):
    s = s.replace("’", "'").replace("‘", "'").replace("\u00a0", " ").replace("\u202f", " ")
    s = s.replace("«", '"').replace("»", '"').replace("“", '"').replace("”", '"')
    s = re.sub(r"-\s*\n\s*", "", s)  # césure des PDF
    s = s.replace("\u00ad", "")
    s = re.sub(r"\s+", " ", s)
    return s.strip().lower()


# Chaque entrée : le texte affiché, et les morceaux qui doivent figurer mot pour mot
# dans la page source (le texte affiché peut porter une coupe déjà faite par la source,
# notée (...) ou […], ou un mot restitué entre crochets).
C = [
 dict(slug="nathalie-arthaud", fichier="arthaud.html",
  texte="Alors, s’il faut se saisir du sujet de l’immigration comme ils le disent tous, c’est pour dire une chose et une seule : à bas les barbelés, les traques, les expulsions ! A bas l’Europe-forteresse !",
  preuve=["Alors, s’il faut se saisir du sujet de l’immigration comme ils le disent tous, c’est pour dire une chose et une seule : à bas les barbelés, les traques, les expulsions ! A bas l’Europe-forteresse !"],
  date="2026-05-24", annee="2026", accord=None,
  cadre="Discours de clôture de la fête de Lutte ouvrière",
  contexte="Discours prononcé le dimanche de la fête annuelle de Lutte ouvrière, publié en brochure le 28 mai. « Ils », ce sont les autres candidats, à qui elle reproche de reprendre le thème de l’immigration. La phrase suivante réclame la « régularisation de tous les sans-papiers ».",
  source=dict(url="https://www.lutte-ouvriere.org/portail/brochures/fete-lutte-ouvriere-2026-discours-nathalie-arthaud-dimanche-194655.html",
   titre="Fête de Lutte ouvrière 2026 : discours de Nathalie Arthaud (dimanche)", editeur="Lutte ouvrière", type="declaration", date="2026-05-28")),
 dict(slug="francois-asselineau", fichier="asse.html",
  texte="Je suis le candidat du Frexit.",
  preuve=["\"Je suis le candidat du Frexit\""],
  date="2017-04-10", annee="2017", accord="m",
  cadre="Meeting de campagne présidentielle",
  contexte="Au Grand Palais de Lille, devant environ 1 500 personnes, pendant la campagne de 2017. Il propose alors de sortir de l’Union européenne par l’article 50 et de l’Otan par l’article 13 « dès mon installation à l’Elysée ».",
  source=dict(url="https://www.publicsenat.fr/actualites/politique/presidentielle-asselineau-s-estime-seul-candidat-du-frexit-58556",
   titre="Présidentielle: Asselineau s’estime seul « candidat du Frexit »", editeur="Public Sénat (AFP)", type="presse", date="2017-04-10")),
 dict(slug="gabriel-attal", fichier="attal.txt",
  texte="Dès le plus jeune âge, il faut en revenir à un principe clair : « tu casses, tu répares ; tu salis, tu nettoies ; tu défies l’autorité, on t’apprend à la respecter » !",
  preuve=["Dès le plus jeune âge, il faut en revenir à un principe clair : « tu casses, tu répares ; tu salis, tu nettoies ; tu défies l’autorité, on t’apprend à la respecter » !"],
  date="2024-01-30", annee="2024", accord=None,
  cadre="Discours à l’Assemblée nationale",
  contexte="Déclaration de politique générale du Premier ministre devant l’Assemblée nationale. La phrase conclut un passage sur la révision de l’échelle des sanctions dans les établissements scolaires ; le compte rendu note que les députés de la majorité se lèvent pour applaudir.",
  source=dict(url="https://questions.assemblee-nationale.fr/dyn/16/comptes-rendus/seance/session-ordinaire-de-2023-2024/deuxieme-seance-du-mardi-30-janvier-2024.pdf",
   titre="Compte rendu intégral, 2e séance du mardi 30 janvier 2024", editeur="Assemblée nationale", type="texte_parlementaire", date="2024-01-30")),
 dict(slug="olivier-becht", fichier="becht.html",
  texte="Je suis lucide, je ne suis pas le favori ni une star des plateaux télé, mais j'ai la légitimité de tous mes mandats.",
  preuve=["Je suis lucide, je ne suis pas le favori ni une star des plateaux télé, mais j'ai la légitimité de tous mes mandats."],
  date="2026-09-24", annee="2026", accord="m",
  cadre="Annonce de candidature, journal télévisé régional",
  contexte="Le jour où il annonce sa candidature, sur le perron d’une mairie qu’il a dirigée, puis sur le plateau d’ICI Alsace TV. Il énumère ensuite ses mandats de maire, conseiller départemental et député.",
  source=dict(url="https://france3-regions.franceinfo.fr/grand-est/haut-rhin/je-suis-lucide-je-ne-suis-pas-le-favori-olivier-becht-depute-du-haut-rhin-declare-sa-candidature-a-l-election-presidentielle-3422486.html",
   titre="« Je suis lucide, je ne suis pas le favori », Olivier Becht, député du Haut-Rhin, déclare sa candidature à l'élection présidentielle", editeur="France 3 Grand Est", type="presse", date="2026-09-24")),
 dict(slug="nicolas-dupont-aignan", fichier="nda.html",
  texte="Allez voter ou arrêtez de vous plaindre et allez à l'échafaud.",
  preuve=["\"Allez voter ou arrêtez de vous plaindre et allez à l'échafaud\""],
  date="2019-05-21", annee="2019", accord=None,
  cadre="Campagne des élections européennes",
  contexte="À cinq jours des élections européennes de 2019, en plein mouvement des gilets jaunes, il appelle les abstentionnistes à voter, tout en affirmant ne pas vouloir « récupérer » le mouvement.",
  source=dict(url="https://www.publicsenat.fr/actualites/politique/nicolas-dupont-aignan-allez-voter-ou-arretez-de-vous-plaindre-141352",
   titre="Nicolas Dupont-Aignan: « Allez voter ou arrêtez de vous plaindre »", editeur="Public Sénat (AFP)", type="presse", date="2019-05-21")),
 dict(slug="anasse-kazib", fichier="kazib.html",
  texte="[…] une candidature ouvrière, communiste et révolutionnaire à la présidentielle.",
  preuve=["vouloir présenter \"une candidature ouvrière, communiste et révolutionnaire à la présidentielle\""],
  date="2026-06-01", annee="2026", accord=None,
  cadre="Clip d’annonce de candidature",
  contexte="Dans le clip qui annonce sa candidature, il dit vouloir présenter « une candidature ouvrière, communiste et révolutionnaire ». Seul ce fragment est cité par la source ; le début de la phrase n’est pas rapporté.",
  source=dict(url="https://www.franceinfo.fr/elections/presidentielle/presidentielle-2027-le-cheminot-anasse-kazib-annonce-sa-candidature_8040020.html",
   titre="Le cheminot Anasse Kazib annonce sa candidature à la présidentielle 2027", editeur="franceinfo (AFP)", type="presse", date="2026-06-01")),
 dict(slug="david-lisnard", fichier="lisnard2.html",
  texte="Aujourd'hui, le Code du travail protège surtout le chômage, j'ai l'impression !",
  preuve=["\"Aujourd'hui, le Code du travail protège surtout le chômage, j'ai l'impression !\""],
  date="2026-12-10", annee="2026", accord=None,
  cadre="Grand entretien télévisé",
  contexte="Invité de « L’Heure de vérité » sur France 2. Il propose de réécrire le droit du travail, et assume la vidéo d’avril 2026 où il passait le Code du travail à la broyeuse pour dénoncer l’excès de normes.",
  source=dict(url="https://www.franceinfo.fr/elections/le-code-du-travail-protege-surtout-le-chomage-estime-david-lisnard-dans-l-heure-de-verite-sur-france-2_8324235.html",
   titre="Le Code du travail « protège surtout le chômage », estime David Lisnard dans « L'Heure de vérité » sur France 2", editeur="franceinfo", type="presse", date="2026-12-10")),
 dict(slug="jean-luc-melenchon", fichier="melen_sd.html",
  texte="[…] notre première tâche législative sera, dès le début du mandat, une loi pour démanteler ces trusts médiatico-culturels.",
  preuve=["En cas de victoire, \"notre première tâche législative sera, dès le début du mandat, une loi pour démanteler ces trusts médiatico-culturels \""],
  date="2026-06-07", annee="2026", accord=None,
  cadre="Premier grand meeting de campagne présidentielle",
  contexte="À Saint-Denis, devant près de 26 000 personnes selon La France insoumise. La phrase, introduite par « En cas de victoire », suit une longue charge contre les milliardaires propriétaires de médias et de maisons d’édition.",
  source=dict(url="https://www.franceinfo.fr/elections/presidentielle/presidentielle-2027-la-primaire-est-finie-lance-jean-luc-melenchon-au-reste-de-la-gauche-pour-son-premier-meeting-de-campagne-a-saint-denis_8049131.html",
   titre="Présidentielle 2027 : « La primaire est finie », lance Jean-Luc Mélenchon au reste de la gauche pour son premier meeting de campagne à Saint-Denis", editeur="franceinfo (AFP)", type="presse", date="2026-06-07")),
 dict(slug="marine-le-pen", fichier="lepen1.html",
  texte="Contre la droite du fric et la gauche du fric, je suis la candidate du peuple.",
  preuve=["« contre la droite du fric et la gauche du fric, je suis la candidate du peuple »"],
  date="2017-02-05", annee="2017", accord="f",
  cadre="Lancement de campagne présidentielle",
  contexte="Premiers mots de son discours de clôture des « assises présidentielles » du Front national à Lyon, devant environ 5 000 personnes. Elle y oppose les « patriotes » aux « mondialistes ».",
  source=dict(url="https://www.publicsenat.fr/actualites/politique/patriotes-contre-mondialistes-marine-le-pen-lance-sa-campagne-a-lyon-54258",
   titre="« Patriotes » contre « mondialistes », Marine Le Pen lance sa campagne à Lyon", editeur="Public Sénat", type="presse", date="2017-02-05")),
 dict(slug="edouard-philippe", fichier="philippe.html",
  texte="Vous avez dit que vous étiez un homme de gauche (...) Il se trouve que je suis moi-même un homme de droite.",
  preuve=["\"Vous avez dit que vous étiez un homme de gauche (...) Il se trouve que je suis moi-même un homme de droite (...)."],
  date="2017-05-15", annee="2017", accord="m",
  cadre="Passation de pouvoirs",
  contexte="Dans la cour de Matignon, le jour de sa nomination comme Premier ministre, en s’adressant à son prédécesseur Bernard Cazeneuve. Il poursuit : l’intérêt général « doit guider l’engagement des élus ». La coupe (...) est celle de la source.",
  source=dict(url="https://www.publicsenat.fr/actualites/politique/edouard-philippe-se-revendique-homme-de-droite-60642",
   titre="Édouard Philippe se revendique « homme de droite »", editeur="Public Sénat (AFP)", type="presse", date="2017-05-15")),
 dict(slug="florian-philippot", fichier="philippot.html",
  texte="Je dis aux Britanniques : « Quand vous quitterez cette maison de fous, qui est l'Union européenne, si vous décidez de la quitter, laissez la porte ouverte parce que nous allons bientôt l'emprunter. »",
  preuve=["Je dis aux Britanniques : 'Quand vous quitterez cette maison de fous, qui est l'Union européenne, si vous décidez de la quitter, laissez la porte ouverte parce que nous allons bientôt l'emprunter"],
  date="2016-02-19", annee="2016", accord=None,
  cadre="Entretien radio",
  contexte="Invité de franceinfo, alors vice-président du Front national, quatre mois avant le référendum britannique sur la sortie de l’Union européenne. Il a depuis fondé Les Patriotes.",
  source=dict(url="https://www.franceinfo.fr/replay-radio/l-interview-politique/philippot-aux-britanniques-quand-vous-quitterez-cette-maison-de-fous-laissez-la-porte-ouverte_1776825.html",
   titre="Philippot aux Britanniques : « Quand vous quitterez cette maison de fous, laissez la porte ouverte »", editeur="franceinfo", type="declaration", date="2016-02-19")),
 dict(slug="dominique-de-villepin", fichier="villepin.html",
  texte="Et c'est un vieux pays, la France, d'un vieux continent comme le mien, l'Europe, qui vous le dit aujourd'hui, qui a connu les guerres, l'occupation, la barbarie.",
  preuve=["Et c'est un vieux pays, la France, d'un vieux continent comme le mien, l'Europe, qui vous le dit aujourd'hui, qui a connu les guerres, l'occupation, la barbarie."],
  date="2003-02-14", annee="2003", accord=None,
  cadre="Discours devant une instance internationale",
  contexte="Au Conseil de sécurité des Nations unies, comme ministre des Affaires étrangères de Jacques Chirac, pour s’opposer à une intervention militaire en Irak. La phrase précédente appelle à « donner la priorité au désarmement dans la paix ».",
  note="Texte lu dans un article de franceinfo ; à confronter au procès-verbal officiel de la séance (S/PV.4707), que l’environnement de travail n’a pas pu ouvrir.",
  source=dict(url="https://www.franceinfo.fr/politique/jacques-chirac/avec-le-proche-orient-chirac-a-renoue-avec-la-politique-arabe-de-de-gaulle_3633041.html",
   titre="Au Proche-Orient, Chirac a renoué avec la « politique arabe » de de Gaulle", editeur="franceinfo", type="presse", date="2019-09-26")),
 dict(slug="eric-zemmour", fichier="zemmour.html",
  texte="Il n’est plus temps de réformer la France mais de la sauver.",
  preuve=["« Il n’est plus temps de réformer la France mais de la sauver »"],
  date="2021-11-30", annee="2021", accord=None,
  cadre="Vidéo d’annonce de candidature",
  contexte="Vidéo diffusée sur ses réseaux sociaux pour officialiser sa première candidature à la présidentielle, avec une mise en scène calquée sur l’appel du 18 juin 1940.",
  source=dict(url="https://www.publicsenat.fr/actualites/politique/eric-zemmour-officialise-sa-candidature-a-l-election-presidentielle-191429",
   titre="Éric Zemmour officialise sa candidature à l’élection présidentielle", editeur="Public Sénat", type="presse", date="2021-11-30")),
 dict(slug="delphine-batho", fichier="batho.html",
  texte="La décroissance ce n'est pas les Amish ni la lampe à huile, la décroissance c'est d'abord une issue de secours mais aussi un projet de société positif.",
  preuve=["\"La décroissance ce n'est pas les Amish ni la lampe à huile, la décroissance c'est d'abord une issue de secours mais aussi un projet de société positif\""],
  date="2021-09-10", annee="2021", accord=None,
  cadre="Entretien radio",
  contexte="Sur franceinfo, alors candidate à la primaire écologiste. Elle répond à Emmanuel Macron, qui avait raillé en 2020 le « modèle Amish » des opposants à la 5G.",
  source=dict(url="https://www.franceinfo.fr/politique/eelv/primaire-eelv/video-presidentielle-2022-la-decroissance-ce-n-est-pas-les-amish-assure-delphine-batho_4766571.html",
   titre="Présidentielle 2022 : « La décroissance, ce n'est pas les Amish », assure Delphine Batho", editeur="franceinfo", type="declaration", date="2021-09-10")),
 dict(slug="raphael-glucksmann", fichier="glucks.html",
  texte="Il n'y [a] pas d'avenir politique pour la gauche sans romantisme. On ne peut pas avoir un discours de gestionnaires, avec des éléments de langage rédigés par des cabinets comptables.",
  preuve=["\"Il n'y pas d'avenir politique pour la gauche sans romantisme. On ne peut pas avoir un discours de gestionnaires, avec des éléments de langage rédigés par des cabinets comptables"],
  date="2019-03-29", annee="2019", accord=None,
  cadre="Meeting de campagne",
  contexte="À Clermont-Ferrand, comme tête de la liste soutenue par le PS aux élections européennes de 2019. Le mot « a », absent de la dépêche (coquille), est restitué entre crochets.",
  source=dict(url="https://www.publicsenat.fr/actualites/politique/a-clermont-ferrand-la-premiere-reunion-publique-de-glucksmann-attise-curiosite-et",
   titre="A Clermont-Ferrand, la première réunion publique de Glucksmann attise curiosité et sympathie", editeur="Public Sénat (AFP)", type="presse", date="2019-03-29")),
 dict(slug="bruno-retailleau", fichier="retailleau.html",
  texte="J’ai trois priorités : rétablir l’ordre, la seconde rétablir l’ordre, la troisième rétablir l’ordre […] Quand il n’y a pas d’ordre, c’est la liberté qui est menacée.",
  preuve=["« J’ai trois priorités : rétablir l’ordre, la seconde rétablir l’ordre, la troisième rétablir l’ordre […] Quand il n’y a pas d’ordre, c’est la liberté qui est menacée »"],
  date="2024-09-23", annee="2024", accord=None,
  cadre="Passation de pouvoirs",
  contexte="En prenant ses fonctions de ministre de l’Intérieur, devant les cadres du ministère, à la suite de Gérald Darmanin. La coupe […] est celle de la source.",
  source=dict(url="https://www.publicsenat.fr/actualites/politique/bruno-retailleau-nouveau-ministre-de-linterieur-promet-le-retablissement-de-lordre-et-la-fermete",
   titre="Bruno Retailleau, nouveau ministre de l’Intérieur, promet « le rétablissement de l’ordre » et la « fermeté »", editeur="Public Sénat", type="presse", date="2024-09-23")),
 dict(slug="fabien-roussel", fichier="roussel3.html",
  texte="Plus de RSA, plus de débat sur les allocations au chômage, un travail et un salaire pour tous, moi, c’est l’horizon que je souhaite construire.",
  preuve=["\"Plus de RSA, plus de débat sur les allocations au chômage, un travail et un salaire pour tous, moi, c’est l’horizon que je souhaite construire\""],
  date="2022-09-09", annee="2022", accord=None,
  cadre="Fête populaire de rentrée",
  contexte="À la Fête de l’Humanité, où il oppose « la gauche du travail » à « celle des allocations ». La formule a provoqué la colère de ses alliés de la Nupes ; il a dit ensuite assumer ses propos.",
  source=dict(url="https://www.franceinfo.fr/politique/fete-de-lhumanite-fabien-roussel-jette-un-froid-au-sein-de-lanupesen-parlant-de-la-gauche-desallocations_5353951.html",
   titre="Fête de l’Humanité : Fabien Roussel jette un froid au sein de la Nupes en parlant de « la gauche des allocations »", editeur="franceinfo", type="presse", date="2022-09-10")),
 dict(slug="jordan-bardella", fichier="bardella.html",
  texte="Si demain, je suis en capacité d'être nommé à Matignon et que je n'ai pas de majorité absolue (...) et bien, je refuserai d'être nommé.",
  preuve=["\"Si demain, je suis en capacité d'être nommé à Matignon et que je n'ai pas de majorité absolue (...) et bien, je refuserai d'être nommé\""],
  date="2024-06-18", annee="2024", accord="m",
  cadre="Entretien télévisé",
  contexte="Sur France 2, pendant la campagne des législatives anticipées de 2024, alors que le RN était en tête des sondages. La coupe (...) et la graphie « et bien » sont celles de la source.",
  source=dict(url="https://www.franceinfo.fr/elections/legislatives/legislatives-2024-jordan-bardella-refusera-d-etre-nomme-a-matignon-sans-majorite-absolue_6613278.html",
   titre="Législatives 2024 : Jordan Bardella « refusera d'être nommé » à Matignon sans majorité absolue", editeur="franceinfo", type="presse", date="2024-06-19")),
 dict(slug="xavier-bertrand", fichier="bertrand.html",
  texte="Je ne reconnais plus ma famille politique, alors j'ai décidé de la quitter.",
  preuve=["\"Je ne reconnais plus ma famille politique, alors j'ai décidé de la quitter\""],
  date="2017-12-11", annee="2017", accord=None,
  cadre="Entretien télévisé",
  contexte="Sur France 2, au lendemain de l’élection de Laurent Wauquiez à la tête des Républicains, il annonce quitter « définitivement » le parti en dénonçant ses « dérives ».",
  source=dict(url="https://www.publicsenat.fr/actualites/politique/xavier-bertrand-annonce-son-depart-des-republicains-80685",
   titre="Xavier Bertrand annonce son départ des Républicains", editeur="Public Sénat (AFP)", type="presse", date="2017-12-11")),
 dict(slug="francois-hollande", fichier="hollande.html",
  texte="Mon véritable adversaire n'a pas de nom, pas de visage, pas de parti, il ne se présentera jamais comme candidat, il ne sera pas élu, mais pourtant il gouverne. Cet adversaire, c'est le monde de la finance.",
  preuve=["Mon véritable adversaire n'a pas de nom, pas de visage, pas de parti, il ne se présentera jamais comme candidat, il ne sera pas élu, mais pourtant il gouverne. Cet adversaire, c'est le monde de la finance\""],
  date="2012-01-22", annee="2012", accord=None,
  cadre="Premier grand meeting de campagne présidentielle",
  contexte="Au Bourget, devant quelque 20 000 personnes, pendant la campagne qu’il remportera en mai 2012. La phrase est souvent citée réduite à sa dernière partie.",
  source=dict(url="https://www.franceinfo.fr/france/pourquoi-francois-hollande-a-reussi-son-premier-grand-meeting-de-campagne_53641.html",
   titre="Pourquoi François Hollande a réussi son premier grand meeting de campagne", editeur="franceinfo", type="presse", date="2012-01-23")),
 dict(slug="jean-lassalle", fichier="lassalle.html",
  texte="Je suis le candidat qui connaît mieux la France dans ses plis et ses replis.",
  preuve=["\" Je suis le candidat qui connaît mieux la France dans ses plis et ses replis \""],
  date="2017-04-10", annee="2017", accord="m",
  cadre="Entretien radio",
  contexte="Sur franceinfo, à treize jours du premier tour de 2017, au lendemain d’un meeting à Saint-Denis. Il se présente comme « l’homme qu’on dit rural » qui « comprend toutes les Frances ».",
  source=dict(url="https://www.franceinfo.fr/replay-radio/8h30-aphatie/jean-lassalle-jai-la-certitude-que-je-serai-le-prochain-president_2117601.html",
   titre="Jean Lassalle : « J’ai la certitude que je serai le prochain président »", editeur="franceinfo", type="declaration", date="2017-04-10")),
 dict(slug="teddy-riner", verifie_le="2026-12-29", fichier="r_lcp.html",
  texte="Est-ce être fou que de refuser l'hypocrisie d'un système où ceux qui se lèvent tôt, qui bossent dur, qui respectent les règles, n'en peuvent plus de payer pour tout le monde ?",
  preuve=["Est-ce être fou que de refuser l'hypocrisie d'un système où ceux qui se lèvent tôt, qui bossent dur, qui respectent les règles, n'en peuvent plus de payer pour tout le monde ?"],
  date="2026-11-09", annee="2026", accord=None, cadre="Vidéo d'annonce de candidature",
  contexte="Dans la vidéo, publiée sur les réseaux sociaux, où le judoka annonce sa candidature. Il promet aussi de « sortir du carcan figé des 35 heures, mais sans le remettre en question ».",
  source=dict(url="https://lcp.fr/actualites/retraites-salaires-securite-que-propose-teddy-riner-pour-la-presidentielle-444935",
   titre="Retraites, salaires, sécurité : que propose Teddy Riner pour la présidentielle ?", editeur="LCP", type="presse", date="2026-11-10")),
 dict(slug="natacha-polony", verifie_le="2026-12-29", fichier="n_meeting.html",
  texte="Je suis la candidate, avec vous, de cette civilisation à la française.",
  preuve=["Je suis la candidate, avec vous, de cette civilisation à la française"],
  date="2026-12-12", annee="2026", accord="f", cadre="Meeting",
  contexte="Lors de son premier meeting de campagne, à Paris, où elle s'indigne de « la disparition du bien commun ». Elle se réclame de la « gauche républicaine » et du « gaullisme social ».",
  source=dict(url="https://www.franceinfo.fr/elections/direct-emmanuel-macron-attendu-samedi-en-guadeloupe-pour-inaugurer-un-centre-hospitalier-universitaire_8326398.html",
   titre="Présidentielle 2027 : « Je suis la candidate de cette civilisation à la française », lance Natacha Polony lors de son premier meeting de campagne", editeur="franceinfo", type="presse", date="2026-12-12")),
 dict(slug="francis-lalanne", verifie_le="2026-12-29", fichier="l_loire.html",
  texte="Je pense qu'il n'y a pas plus intelligent que le peuple, parce qu'un individu est moins intelligent que cent personnes.",
  preuve=["je pense qu'il n'y a pas plus intelligent que le peuple, parce qu'un individu est moins intelligent que cent personnes"],
  date="2026-10-28", annee="2026", accord=None, cadre="Meeting",
  contexte="Au Coteau (Loire), devant une centaine de personnes, pour défendre une démocratie plus directe. Il propose « de sortir de la République pour créer la première démocratie de l'Histoire du monde ».",
  source=dict(url="https://france3-regions.franceinfo.fr/auvergne-rhone-alpes/loire/presidentielle-2027-on-propose-de-creer-la-premiere-democratie-au-monde-francis-lalanne-tente-de-se-frayer-une-place-dans-le-debat-public-3440997.html",
   titre="Présidentielle 2027 : « On propose de créer la première démocratie au monde », Francis Lalanne tente de se frayer une place dans le débat public", editeur="France 3 Auvergne-Rhône-Alpes", type="presse", date="2026-10-29")),
]

sys.path.insert(0, str(ICI))
from croustillantes import C2
from pires import C3
from grandcontinent import C4
for e in C: e['ton']='serieux'
for e in C2: e['ton']='croustillant'
for e in C3: e['ton']='pire'
C = C + C2 + C3 + C4  # C4 : entretiens du Grand Continent, ton fixé dans le fichier

ok = True
cand = json.load(open(REPO / "docs/presidentielle/data/candidats.json"))["candidats"]
# Candidats déclarés présents dans le jeu mais sans fiche sur le site (pas de programme relevé).
HORS_FICHES = [
 dict(slug="francis-lalanne", nom="Francis Lalanne", parti_court="France Libre", famille="divers", statut="declare", groupe_an=None, fiche=False,
      statut_source="https://www.franceinfo.fr/elections/presidentielle/presidentielle-2027-le-chanteur-francis-lalanne-officiellement-candidat-premier-meeting-vendredi-a-paris_8153588.html"),
 dict(slug="sylvain-durif", nom="Sylvain Durif", parti_court="SE", famille="divers", statut="declare", groupe_an=None, fiche=False,
      statut_source="https://www.franceinfo.fr/elections/presidentielle/portraits-qui-sont-les-candidats-declares-a-l-election-presidentielle-de-2027_8208032.html"),
]
cand = cand + HORS_FICHES
info = {c["slug"]: c for c in cand}
for e in C:
    t = norm(page_text(e["fichier"]))
    td = norm(page_text(e.get("fichier_depuis", e["fichier"])))
    for p, tt in [(p, t) for p in e["preuve"] + e.get("preuve_reaction", [])] + [(p, td) for p in e.get("preuve_depuis", [])]:
        if norm(p) not in tt:
            ok = False
            print("ÉCHEC", e["slug"], "::", p[:80])
    if e["slug"] not in info:
        ok = False; print("slug inconnu", e["slug"])
print("vérification :", "toutes les citations trouvées mot pour mot" if ok else "ÉCHECS")

actifs = [c for c in cand if c["statut"] != "retire"]
genre_f = {"nathalie-arthaud", "marine-le-pen", "delphine-batho", "natacha-polony"}
out = {
  "meta": {"genere_le": AUJOURDHUI, "n_citations": len(C), "n_candidats": len(actifs),
           "principaux": "Candidats soutenus par un parti qui a un groupe à l'Assemblée nationale (champ groupe_an des fiches).",
           "regle": "Par candidat en lice : au moins une citation sérieuse et une petite phrase et, quand elle existe, « la pire » (réaction documentée la plus forte) ; chaque texte lu mot pour mot dans la page source (date dans verifie_le)."},
  "candidats": [{"slug": c["slug"], "nom": c["nom"], "parti_court": c["parti_court"], "famille": c.get("famille") or "divers",
                  "statut": c["statut"], "genre": "f" if c["slug"] in genre_f else "m",
                  # « Candidats principaux » : soutenus par un parti qui a un groupe à l'Assemblée nationale.
                  "principal": bool(c.get("groupe_an")), "fiche": c.get("fiche", True)} for c in actifs],
  "citations": [],
}
vu_id = {}
for i, e in enumerate(C, 1):
    d = {k: v for k, v in e.items() if k not in ("fichier", "fichier_depuis", "preuve", "preuve_depuis", "preuve_reaction", "verifie_le")}
    base = f"{e['slug']}-{ {'serieux':'q01','croustillant':'q02','pire':'q03'}[e['ton']] }"
    n = vu_id[base] = vu_id.get(base, 0) + 1
    d["id"] = base if n == 1 else f"{base}-{n}"   # plusieurs citations d'un même niveau : -2, -3…
    d["verification"] = "source_lue"
    d["verifie_le"] = e.get("verifie_le", "2026-12-21")
    out["citations"].append(d)
OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
print("écrit", OUT, len(C), "citations pour", len(actifs), "candidats en lice")
missing = [(t, {c["slug"] for c in actifs} - {e["slug"] for e in C if e["ton"]==t}) for t in ("serieux","croustillant","pire")]
gab = (ICI / "page.html").read_text(encoding="utf-8")
PAGE.parent.mkdir(parents=True, exist_ok=True)
PAGE.write_text(gab.replace("__DONNEES__", OUT.read_text(encoding="utf-8").replace("</", "<\\/")), encoding="utf-8")
print("écrit", PAGE)
print("candidats sans citation :", missing or "aucun")
sys.exit(0 if ok else 1)
