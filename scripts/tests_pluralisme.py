"""
Chapitre III : tests de la règle 5 sur la grille v3 (data/pluralisme/GRILLE.md et GRILLE_v3.md).
Brouillon : rien n'est publié sur le site.

  Test 1  accord entre codeurs (repris de codage/accord_<leg>.json)
  Test 2  validité externe : Spearman entre les notes 2017-2018 et V-Party 2017
  Test 3  indépendance au statut majorité / opposition
  Test 4  robustesse : retirer une entrée du dictionnaire ou une décision du Conseil
  Test 5  précision : intervalle à 95 % par bootstrap (1 000 tirages) plus étroit que 0,5

Entrées : sorties de notes_pluralisme.py (notes_v3_brouillon.json), extraits/cle_<leg>.jsonl,
extraits/mots_seances_<leg>.json (scripts/mots_seances_pluralisme.py), codage/final_<leg>.csv,
votes/censures.json, scrutins publics AN, V-Party (paquet vdemdata, fichier vparty.RData).
Sortie : notes/tests_v3_brouillon.json

Dépendance : pyreadr (lecture du fichier R).
V-Party : https://raw.githubusercontent.com/vdeminstitute/vdemdata/master/data/vparty.RData

Usage : python scripts/tests_pluralisme.py --vparty chemin/vparty.RData
"""
import argparse
import csv
import json
import random
import sys
import zipfile
from collections import defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import extraits_pluralisme as E  # noqa: E402
import notes_pluralisme as N  # noqa: E402

D = E.DOSSIER
TIRAGES = 1000
GRAINE = 20261223
PROPOS = ("C1b", "C2b", "C3a", "C4b")
# Groupe parlementaire (15e) -> identifiant V-Party (v2paid) du parti correspondant en 2017
VPARTY = {"LAREM": 5857, "LR": 1595, "FI": 5858, "NG": 1478, "SOC": 1478, "GDR": 1251, "MODEM": 213}


def charger():
    """Extraits codés, avec leur séance, et mots par séance et par groupe."""
    ex = []
    mots = {}
    for leg in N.LEGS:
        cle = {}
        with open(D / "extraits" / f"cle_{leg}.jsonl", encoding="utf-8") as f:
            for line in f:
                e = json.loads(line)
                cle[e["id"]] = e
        with open(D / "codage" / f"final_{leg}.csv", encoding="utf-8-sig") as f:
            for r in csv.DictReader(f, delimiter=";"):
                e = cle[r["id"]]
                ex.append({"leg": leg, "crit": r["critere"], "g": e["groupe"], "an": e["date"][:4],
                           "seance": e["seance"], "entrees": e["entrees"],
                           "oui": r["final"] == "oui"})
        mots[leg] = json.loads((D / "extraits" / f"mots_seances_{leg}.json").read_text(encoding="utf-8"))
    return ex, mots


def taux_propos(ex, mots, exclure=None):
    """taux[crit][(leg, g, an)] = oui pour 10 000 mots, None sous le volume minimal ou si trop rare."""
    oui = defaultdict(int)
    for e in ex:
        if e["oui"] and not (exclure and e["entrees"] == [exclure]):
            oui[(e["crit"], e["leg"], e["g"], e["an"])] += 1
    vol = defaultdict(int)
    for leg, seances in mots.items():
        for s in seances.values():
            for g, m in s["mots"].items():
                vol[(leg, g, s["date"][:4])] += m
    _, rares = N.propos()
    t = defaultdict(dict)
    for (leg, g, an), m in vol.items():
        for c in PROPOS:
            ok = not rares[(leg, c)] and m >= N.MOTS_MIN
            t[c][(leg, g, an)] = oui.get((c, leg, g, an), 0) / m * 10_000 if ok else None
    return t


def bornes(t, etalonnage=("15", "17")):
    b = {}
    for c, d in t.items():
        v = [x for (leg, _, _), x in d.items() if leg in etalonnage and x is not None]
        b[c] = 1.5 * max(v) if v and max(v) > 0 else None
    return b


def propos_de(crit):
    """Indicateur de propos du critère (C3a pour C3, le second indicateur ailleurs)."""
    return next(i for i in N.CRITERES[crit] if i in PROPOS)


def note_critere(crit, k, notes, propos_note):
    """Moyenne des indicateurs disponibles ; les indicateurs hors propos viennent de notes_v3."""
    ind = notes.get("|".join(k), {}).get(crit, {}).get("indicateurs", {})
    vals = [(i, x["note"]) for i, x in ind.items() if i not in PROPOS and x.get("note") is not None]
    if propos_note is not None:
        vals.append(("propos", propos_note))
    if not vals or all(i in N.SANCTIONS for i, _ in vals):
        return None
    return sum(v for _, v in vals) / len(vals)


def notes_recalculees(t, b, notes):
    out = {}
    for crit in N.CRITERES:
        p = propos_de(crit)
        for k in {k for d in t.values() for k in d} | {tuple(x.split("|")) for x in notes}:
            x = t.get(p, {}).get(k)
            pn = None if x is None or not b.get(p) else min(1.0, x / b[p])
            out[(crit, k)] = note_critere(crit, k, notes, pn)
    return out


def rangs(n):
    """Rang (1 = note la plus haute) de chaque groupe, par critère, législature et année."""
    par = defaultdict(list)
    for (crit, (leg, g, an)), v in n.items():
        if v is not None:
            par[(crit, leg, an)].append((g, v))
    r = {}
    for k, l in par.items():
        for g, v in l:
            r[(k[0], k[1], g, k[2])] = 1 + sum(1 for _, w in l if w > v + 1e-12)
    return r


def spearman(x, y):
    def rk(v):
        o = sorted(range(len(v)), key=lambda i: v[i])
        r = [0.0] * len(v)
        i = 0
        while i < len(o):
            j = i
            while j + 1 < len(o) and v[o[j + 1]] == v[o[i]]:
                j += 1
            for m in range(i, j + 1):
                r[o[m]] = (i + j) / 2 + 1
            i = j + 1
        return r
    a, b = rk(x), rk(y)
    ma, mb = sum(a) / len(a), sum(b) / len(b)
    num = sum((p - ma) * (q - mb) for p, q in zip(a, b))
    den = (sum((p - ma) ** 2 for p in a) * sum((q - mb) ** 2 for q in b)) ** 0.5
    return num / den if den else None


def positions_votes():
    """Positions 1/0 de chaque groupe sur chaque scrutin éligible v3, par critère."""
    cens = json.loads((D / "votes" / "censures.json").read_text(encoding="utf-8"))
    besoin = defaultdict(set)
    for d in cens["dispositions"]:
        for s in d["scrutins"]:
            for c in d.get("criteres_v3", []):
                besoin[s["uid"]].add((c, d["decision"]))
    organes = {}
    zf = zipfile.ZipFile(E.RAW / "amo30.zip")
    for n in zf.namelist():
        if "/organe/" in n:
            o = json.loads(zf.read(n))["organe"]
            if o.get("codeType") == "GP":
                organes[o["uid"]] = o.get("libelleAbrev") or ""
    pos = []  # (crit, decision, uid, leg, g, an, 1/0)
    for leg in N.LEGS:
        z = zipfile.ZipFile(E.RAW / f"scrutins_{leg}.zip")
        for n in z.namelist():
            uid = Path(n).stem
            if uid not in besoin:
                continue
            s = json.loads(z.read(n))["scrutin"]
            for g in E.as_list(s["ventilationVotes"]["organe"]["groupes"]["groupe"]):
                dv = (g.get("vote") or {}).get("decompteVoix") or {}
                p, c = int(dv.get("pour") or 0), int(dv.get("contre") or 0)
                a = int(dv.get("abstention") or dv.get("abstentions") or 0)
                if p + c + a == 0:
                    continue
                m = (p - c) / (p + c + a)
                for crit, dec in besoin[uid]:
                    pos.append((crit, dec, uid, leg, organes.get(g["organeRef"], "?"),
                                s["dateScrutin"][:4], 1 if m > 0.3 else 0))
    return pos


def publier_resume(res):
    """Résultats des tests pour le site (docs/pluralisme/data/tests.json), sans aucune note
    de groupe : la règle 5 publie les tests, réussis ou non, pas les notes qui échouent."""
    r = {"grille": res["grille"], "conclusion": "Aucun critère ne passe les cinq tests : "
         "aucune note n'est publiée.", "criteres": {}}
    for c in N.CRITERES:
        t1 = {leg: res["test1_accord"][f"{leg}|{propos_de(c)}"] for leg in N.LEGS}
        t2 = res["test2_validite"].get(c, {})
        t4 = res["test4_robustesse"].get(c, {})
        t5 = res["test5_precision"]["par_critere"].get(c)
        r["criteres"][c] = {
            "test1_accord": {f"{leg}e": {"alpha": x["alpha"], "oui_A_plus_B": x["oui_A_plus_B"],
                                         "resultat": x["resultat"]} for leg, x in t1.items()},
            "test2_validite": {k: v for k, v in t2.items() if k != "partis" or isinstance(v, int)}
            | ({"nombre_de_partis": len(t2["partis"])} if isinstance(t2.get("partis"), list) else {}),
            "test3_statut": {"resultat": res["test3_statut"]["resultat"]},
            "test4_robustesse": {k: (None if v == 99 else v) for k, v in t4.items() if k != "cas"}
            | ({"note": "retirer cette décision fait disparaître la note"}
               if t4.get("deplacement_max") == 99 else {})
            | ({"cause": t4["cas"].split(" : ")[0]} if "cas" in t4 else {}),
            "test5_precision": t5 or {"resultat": "sans objet (aucune note)"},
        }
    r["test3_raison"] = res["test3_statut"]["raison"]
    out = Path(__file__).resolve().parent.parent / "docs" / "pluralisme" / "data" / "tests.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(r, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--vparty", required=True, help="vparty.RData du paquet R vdemdata")
    args = ap.parse_args()
    v3 = json.loads((D / "notes" / "notes_v3_brouillon.json").read_text(encoding="utf-8"))
    notes = v3["notes"]
    ex, mots = charger()
    t0 = taux_propos(ex, mots)
    b0 = bornes(t0)
    n0 = notes_recalculees(t0, b0, notes)
    # contrôle : le recalcul retrouve les notes de notes_pluralisme.py
    def ref(k):
        x = notes.get("|".join(k[1]), {}).get(k[0], {}).get("note")
        return -9 if x is None else x
    ecarts = [k for k, v in n0.items() if v is not None and abs(v - ref(k)) > 1e-9]
    assert not ecarts, ecarts[:5]
    r0 = rangs(n0)
    res = {"statut": "brouillon, non publié", "grille": "v3 (figée le 23/12/2026)"}

    # Test 1
    t1 = {}
    for leg in N.LEGS:
        acc = json.loads((D / "codage" / f"accord_{leg}.json").read_text(encoding="utf-8"))
        for c in PROPOS:
            a = acc.get(c, {})
            n_oui = a.get("oui_A", 0) + a.get("oui_B", 0)
            t1[f"{leg}|{c}"] = {"alpha": a.get("alpha"), "oui_A_plus_B": n_oui,
                                "resultat": "trop rare" if n_oui < N.SEUIL_RARE else
                                ("réussi" if (a.get("alpha") or 0) >= 0.67 else "échoué")}
    res["test1_accord"] = t1

    # Test 5 : bootstrap sur les séances (propos) ou sur les scrutins (votes) ; sanctions fixes
    rnd = random.Random(GRAINE)
    oui_seance = defaultdict(int)
    for e in ex:
        if e["oui"]:
            oui_seance[(e["crit"], e["leg"], e["seance"], e["g"])] += 1
    pos = positions_votes()
    t5 = {}
    for (crit, k), v in sorted(n0.items()):
        if v is None:
            continue
        leg, g, an = k
        p = propos_de(crit)
        seances = [u for u, s in mots[leg].items() if s["date"][:4] == an]
        pv = [x[6] for x in pos if x[0] == N.CRITERES[crit][0] and (x[3], x[4], x[5]) == k]
        ind = notes["|".join(k)][crit]["indicateurs"]
        tirs = []
        for _ in range(TIRAGES):
            pn = None
            if t0[p].get(k) is not None and b0.get(p):
                ech = [rnd.choice(seances) for _ in seances]
                m = sum(mots[leg][u]["mots"].get(g, 0) for u in ech)
                o = sum(oui_seance.get((p, leg, u, g), 0) for u in ech)
                pn = min(1.0, o / m * 10_000 / b0[p]) if m else 0.0
            vals = [pn] if pn is not None else []
            for i, x in ind.items():
                if i in PROPOS or x.get("note") is None:
                    continue
                if i in ("C1a", "C4a") and pv:
                    e2 = [rnd.choice(pv) for _ in pv]
                    vals.append(min(1.0, sum(e2) / len(e2) / v3["bornes"][i]))
                else:
                    vals.append(x["note"])
            tirs.append(sum(vals) / len(vals))
        tirs.sort()
        lo, hi = tirs[int(0.025 * TIRAGES)], tirs[int(0.975 * TIRAGES) - 1]
        t5[f"{crit}|{leg}|{g}|{an}"] = {"note": round(v, 3), "ic95": [round(lo, 3), round(hi, 3)],
                                        "largeur": round(hi - lo, 3), "reussi": hi - lo < 0.5}
    par_crit = defaultdict(list)
    for kk, x in t5.items():
        par_crit[kk.split("|")[0]].append(x["reussi"])
    res["test5_precision"] = {
        "cases": t5,
        "par_critere": {c: {"cases": len(l), "reussies": sum(l), "part": round(sum(l) / len(l), 3),
                            "resultat": "réussi" if sum(l) / len(l) >= 0.75 else "échoué"}
                        for c, l in par_crit.items()},
        "limite": "Les sanctions sont tenues fixes (pas de rééchantillonnage) ; les votes sont "
                  "rééchantillonnés par scrutin."}

    # Test 4 : robustesse
    dico = json.loads((D / "dictionnaire.json").read_text(encoding="utf-8"))
    pires = defaultdict(lambda: (0, None))
    for ent in dico["entrees"]:
        eid = ent["id"]
        t = taux_propos(ex, mots, exclure=eid)
        r = rangs(notes_recalculees(t, bornes(t), notes))
        for key, rk in r0.items():
            if key in r and abs(r[key] - rk) > pires[key[0]][0]:
                pires[key[0]] = (abs(r[key] - rk), f"entrée {eid} : {'|'.join(key[1:])}")
    # retirer une décision : seul C1 a une note de vote
    for dec in sorted({x[1] for x in pos}):
        reste = [x for x in pos if x[1] != dec]
        agg = defaultdict(list)
        for x in reste:
            agg[(x[0], x[3], x[4], x[5])].append(x[6])
        n = dict(n0)
        for (crit, k), v in n0.items():
            ind = N.CRITERES[crit][0]
            if ind not in ("C1a", "C4a") or v is None:
                continue
            l = agg.get((ind, *k), [])
            vals = []
            if len(l) >= N.SCRUTINS_MIN:
                vals.append(min(1.0, sum(l) / len(l) / v3["bornes"][ind]))
            for i, x in notes["|".join(k)][crit]["indicateurs"].items():
                if i != ind and x.get("note") is not None and i not in N.SANCTIONS:
                    vals.append(x["note"])
            n[(crit, k)] = sum(vals) / len(vals) if vals else None
        r = rangs(n)
        for key, rk in r0.items():
            d = abs(r[key] - rk) if key in r else 99
            if d > pires[key[0]][0]:
                pires[key[0]] = (d, f"décision {dec} : {'|'.join(key[1:])}"
                                 + (" (note disparaît)" if key not in r else ""))
    res["test4_robustesse"] = {c: {"deplacement_max": d, "cas": cas,
                                   "resultat": "réussi" if d <= 1 else "échoué"}
                               for c, (d, cas) in sorted(pires.items())}
    for c in N.CRITERES:
        res["test4_robustesse"].setdefault(c, {"resultat": "sans objet (aucune note)"})

    # Test 2 : validité externe
    import pyreadr
    vp = pyreadr.read_r(args.vparty)["vparty"]
    # dernière observation jusqu'en 2017 (le PCF n'est codé qu'en 2012 : année gardée dans la sortie)
    vp = (vp[(vp.country_name == "France") & (vp.year <= 2017)].sort_values("year")
          .groupby("v2paid").last())
    var = {"C1": "v2paplur", "C2": "v2paopresp", "C3": "v2paviol", "C4": "v2paminor"}
    t2 = {}
    for crit, col in var.items():
        par = defaultdict(list)
        for (c, (leg, g, an)), v in n0.items():
            if c == crit and leg == "15" and an in ("2017", "2018") and g in VPARTY and v is not None:
                par[VPARTY[g]].append(v)
        ids = sorted(par)
        if len(ids) < 4:
            t2[crit] = {"partis": len(ids), "resultat": "sans objet (moins de 4 partis notés)"}
            continue
        x = [sum(par[i]) / len(par[i]) for i in ids]
        y = [-float(vp.loc[i, col]) for i in ids]  # V-Party : plus haut = plus pluraliste
        rho = spearman(x, y)
        t2[crit] = {"variable": col, "rho": round(rho, 3) if rho is not None else None,
                    "partis": [{"parti": vp.loc[i, "v2pashname"], "note": round(a, 3),
                                col: float(vp.loc[i, col]), "annee_vparty": int(vp.loc[i, "year"])}
                               for i, a in zip(ids, x)],
                    "resultat": "réussi" if rho is not None and rho >= 0.6 else "échoué"}
    res["test2_validite"] = t2

    # Test 3
    res["test3_statut"] = {
        "resultat": "non réalisé",
        "raison": "Le référentiel AN (AMO) donne la position politique déclarée des groupes de la "
                  "15e législature, qui ne change pour aucun groupe ; il ne la donne pas pour la "
                  "17e. Aucun changement de statut n'est donc observable dans les données "
                  "officielles. Il faut une règle pour fixer le statut des groupes en 17e."}

    publier_resume(res)
    (D / "notes" / "tests_v3_brouillon.json").write_text(
        json.dumps(res, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(json.dumps({k: v for k, v in res.items() if k != "test5_precision"}, ensure_ascii=False, indent=1)[:4000])
    print(json.dumps(res["test5_precision"]["par_critere"], ensure_ascii=False))


if __name__ == "__main__":
    main()
