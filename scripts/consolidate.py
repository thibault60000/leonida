#!/usr/bin/env python3
"""Fusionne data/raw/*.json en data/gta6.json : normalise, déduplique, valide."""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "data" / "raw"
OUT = ROOT / "data" / "gta6.json"

ITEM_FILES = ["missables", "vehicles", "weapons", "heists", "mysteries", "collectibles"]
CATEGORIES = {"vehicle", "weapon", "heist", "mystery", "collectible", "missable",
              "side-mission", "activity", "property", "outfit", "other"}
CONF_RANK = {"high": 3, "medium": 2, "low": 1}

# Doublons repérés entre fichiers (id doublon -> id canonique), vérifiés à la main.
ALIASES = {
    "pilot-pete-the-last-mile": "pilot-pete-last-mile-deliveries",
    "magazine-ashes-of-glory": "book-ashes-of-glory-key-lento",
    "magazine-body-copy": "book-body-copy-key-lento",
    "magazine-children-of-wizard-wang": "book-children-of-wizard-wang-gellhorn",
    "book-foiled-belville-g8": "book-foiled-belville",
    "magazine-lethal-by-design": "book-lethal-by-design-key-lento",
    "book-off-the-hook-key-lento-g8": "book-off-the-hook-key-lento",
    "magazine-orca-a-whole-different-animal": "book-orca-a-whole-different-animal-key-lento",
    "magazine-passion-bc": "book-passion-b-c-bayside",
    "magazine-two-pricks-in-the-bush": "book-two-pricks-in-the-bush-bayside",
    "kenton-wreck-urca-de-cinco-torres": "underwater-urca-de-cinco-torres",
    "kenton-wreck-urca-de-santa-sierra": "underwater-urca-de-santa-sierra",
    "donnies-hl-38-revolver": "donnies-hl-38",
    "montys-1992-pistol": "montys-1922",
    "pilot-petes-kz-59": "petes-kz-59",
    "ultimate-crest-kayak": "ultimate-edition-enduro-kayak",
    "ultimate-dinka-enduro": "ultimate-edition-enduro-kayak",
}

# Préfixes de nom pour distinguer des entrées homonymes mais différentes.
NAME_PREFIX = {"big-bank-job-": "Big Bank Job (vault) – ", "bank-job-": "Bank Job – "}


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", (s or "").lower()).strip("-")


def as_list(v):
    if v is None:
        return []
    return v if isinstance(v, list) else [v]


def to_int(v):
    if v is None or isinstance(v, bool):
        return None
    if isinstance(v, (int, float)):
        return int(v)
    m = re.sub(r"[^\d.]", "", str(v))
    try:
        return int(float(m)) if m else None
    except ValueError:
        return None


def normalize(e, origin, warnings):
    e = dict(e)
    e["name"] = (e.get("name") or "").strip()
    e["id"] = slug(e.get("id") or e["name"])
    for pre, label in NAME_PREFIX.items():
        if e["id"].startswith(pre) and not e["name"].startswith(label):
            e["name"] = label + e["name"]
            break
    e["id"] = ALIASES.get(e["id"], e["id"])
    cat = (e.get("category") or "other").lower().strip()
    if cat not in CATEGORIES:
        warnings.append(f"{origin}:{e['id']} catégorie inconnue '{cat}' -> other")
        cat = "other"
    e["category"] = cat
    e["origin"] = origin
    for k in ("chapter_from", "missable_chapter"):
        e[k] = to_int(e.get(k))
    e["value_usd"] = to_int(e.get("value_usd"))
    e["missable"] = bool(e.get("missable"))
    loc = e.get("location") or {}
    if isinstance(loc, str):
        loc = {"description": loc}
    e["location"] = {k: loc.get(k) for k in ("region", "area", "description", "coords", "map_url")}
    for k in ("prerequisites", "steps", "rewards", "sources"):
        e[k] = [x for x in as_list(e.get(k)) if x]
    imgs = []
    for im in as_list(e.get("images")):
        if isinstance(im, str):
            im = {"url": im}
        if im.get("url", "").startswith("http"):
            imgs.append(im)
    e["images"] = imgs
    if e.get("confidence") not in CONF_RANK:
        e["confidence"] = "low"
    if not e["sources"]:
        warnings.append(f"{origin}:{e['id']} sans source")
    return e


def merge(a, b):
    """Fusionne b dans a (même id)."""
    for k in ("prerequisites", "steps", "rewards", "sources"):
        a[k] = a[k] + [x for x in b[k] if x not in a[k]]
    seen = {i["url"] for i in a["images"]}
    a["images"] += [i for i in b["images"] if i["url"] not in seen]
    for k, v in b.items():
        if a.get(k) in (None, "", [], {}) and v not in (None, "", [], {}):
            a[k] = v
    for k, v in b["location"].items():
        if not a["location"].get(k) and v:
            a["location"][k] = v
    a["missable"] = a["missable"] or b["missable"]
    if CONF_RANK[b["confidence"]] > CONF_RANK[a["confidence"]]:
        a["confidence"] = b["confidence"]
    if len(set(a["sources"])) >= 2 and a["confidence"] == "low":
        a["confidence"] = "medium"
    a["origin"] = ",".join(sorted(set(a["origin"].split(",") + b["origin"].split(","))))
    return a


def load(name, default):
    p = RAW / name
    return json.loads(p.read_text()) if p.exists() else default


# Hôtes dont les images refusent l'affichage hors de leur site (testé le 27/11/2026).
BLOCKED_HOSTS = {"www.gtabase.com", "www.gta6heists.com"}


def host(url):
    return url.split("/")[2] if url.count("/") >= 2 else ""


def loose(s):
    s = (s or "").lower().replace("1992", "1922")
    return re.sub(r"[^a-z0-9]", "", re.sub(r"'s\b", "", s))


def enrich_images(items, markers, warnings):
    """Retire les images bloquées, ajoute les captures des marqueurs Game8 et les images trouvées en plus."""
    by_name = {}
    for m in markers:
        if m.get("image"):
            by_name.setdefault(loose(m["name"]), []).append(m)
    extra = {}
    for f in sorted(RAW.glob("images_extra_*.json")):
        try:
            for k, v in json.loads(f.read_text()).items():
                extra.setdefault(ALIASES.get(k, k), []).extend(v)
        except json.JSONDecodeError as err:
            warnings.append(f"JSON invalide {f.name}: {err}")
    for e in items.values():
        imgs = [i for i in e["images"] if host(i["url"]) not in BLOCKED_HOSTS
                and not re.search(r"\.(mp4|webm|mov)", i["url"])]
        seen = {i["url"] for i in imgs}
        cands = list(extra.get(e["id"], []))
        if e["category"] != "collectible" or not imgs:
            for m in by_name.get(loose(e["name"]), []):
                for u in m.get("images") or [m["image"]]:
                    cands.append({"url": u, "caption": f"Emplacement : {m.get('area') or ''}".strip(" :"),
                                  "source": m.get("source_url")})
        for i in cands:
            if isinstance(i, dict) and str(i.get("url", "")).startswith("http") \
                    and host(i["url"]) not in BLOCKED_HOSTS and i["url"] not in seen \
                    and not re.search(r"\.(mp4|webm|mov)", i["url"]):
                imgs.append(i)
                seen.add(i["url"])
        e["images"] = imgs


def apply_i18n(items, chapters, warnings):
    tr = load("i18n_fr.json", {})
    if not tr:
        warnings.append("i18n_fr.json absent : noms laissés en anglais")
    names, missions = tr.get("items", {}), tr.get("missions", {})
    subs, chap = tr.get("subcategories", {}), tr.get("chapters", {})
    for e in items.values():
        e["name_en"] = e["name"]
        e["name_fr"] = names.get(e["id"]) or e.get("name_fr") or e["name"]
        e["subcategory_fr"] = subs.get(e.get("subcategory") or "", e.get("subcategory"))
        e["missable_after_fr"] = missions.get(e.get("missable_after") or "", e.get("missable_after"))
    for c in chapters:
        c["title_fr"] = chap.get(str(c["chapter"])) or c.get("title")
        c["main_missions_fr"] = [missions.get(m, m) for m in c.get("main_missions", [])]
        for p in c.get("points_of_no_return", []):
            p["mission_fr"] = missions.get(p["mission"], p["mission"])
    missing = [e["id"] for e in items.values() if tr and e["id"] not in names]
    if missing:
        warnings.append(f"{len(missing)} fiches sans traduction (ex: {missing[:3]})")

    # Dans les textes français, « Tourist Trap » devient « Attrape-touristes (Tourist Trap) ».
    # Noms d'un seul mot (Moses, Sunset…) : seulement entre guillemets, pour ne pas toucher aux personnages.
    pairs = sorted(((en, fr) for en, fr in missions.items()
                    if fr and fr != en and len(en) < 40 and not re.search(r"[()«»]", en)),
                   key=lambda p: -len(p[0]))
    if not pairs:
        return
    multi = {en: fr for en, fr in pairs if " " in en}
    single = {en: fr for en, fr in pairs if " " not in en}
    rx_multi = re.compile(r"(?<![\w(])(" + "|".join(map(re.escape, multi)) + r")(?![\w)])") if multi else None
    rx_single = re.compile(r"([«\"'“] ?)(" + "|".join(map(re.escape, single)) + r")( ?[»\"'”])") if single else None

    def fr_text(s):
        if not isinstance(s, str):
            return s
        if rx_multi:
            s = rx_multi.sub(lambda m: f"{multi[m.group(1)]} ({m.group(1)})", s)
        if rx_single:
            s = rx_single.sub(lambda m: f"{m.group(1)}{single[m.group(2)]} ({m.group(2)}){m.group(3)}", s)
        return s

    for e in items.values():
        for k in ("steps", "prerequisites", "rewards"):
            e[k] = [fr_text(x) for x in e[k]]
        e["notes"] = fr_text(e.get("notes"))
        e["location"]["description"] = fr_text(e["location"].get("description"))
    for c in chapters:
        for p in c.get("points_of_no_return", []):
            p["consequences"] = [fr_text(x) for x in p["consequences"]]


REWARD_RULES = [
    ("argent", r"\$|dollar|cash|liquide|billets|butin"),
    ("arme", r"\barme|pistolet|fusil|smg|couteau|revolver|sniper|lance-|shotgun|mitrail|\b1922\b|kz-59"),
    ("vehicule", r"v[ée]hicule|voiture|\bmoto|\btank\b|\bchar\b|h[ée]lico|avion|bateau|jet\b|growler|thrax"),
    ("bonus", r"sant[ée]|endurance|stamina|focus|capacit[ée]|maximum|max\b|relation"),
    ("trophee", r"troph[ée]e|succ[èe]s"),
    ("tenue", r"tenue|chemise|tatouage|t-shirt|montre|casquette|lunettes|chapeau|style|veste|collier"),
    ("propriete", r"garage|planque|propri[ée]t[ée]"),
    ("progression", r"\+1|collection|\bset\b|100 ?%|progress"),
]
CATEGORY_REWARD = {"weapon": "arme", "vehicle": "vehicule", "outfit": "tenue", "property": "propriete"}


def classify_rewards(e):
    text = " ".join(e["rewards"]).lower()
    kinds = [k for k, rx in REWARD_RULES if re.search(rx, text)]
    if e["value_usd"] and e.get("value_kind") in ("payout", "reward", "sell_value") and "argent" not in kinds:
        kinds.insert(0, "argent")
    own = CATEGORY_REWARD.get(e["category"])
    if own and own not in kinds:
        kinds.insert(0, own)
    e["reward_kinds"] = kinds
    if e["rewards"]:
        e["reward_summary"] = e["rewards"][0]
    elif own:
        e["reward_summary"] = {"arme": "L'arme elle-même", "vehicule": "Le véhicule, à garder",
                               "tenue": "L'objet de style", "propriete": "La propriété"}[own]
    else:
        e["reward_summary"] = None


def main():
    warnings, items = [], {}
    for name in ITEM_FILES:
        p = RAW / f"{name}.json"
        if not p.exists():
            warnings.append(f"manquant: {p.name}")
            continue
        try:
            data = json.loads(p.read_text())
        except json.JSONDecodeError as err:
            warnings.append(f"JSON invalide {p.name}: {err}")
            continue
        for raw in data:
            e = normalize(raw, name, warnings)
            if not e["name"]:
                warnings.append(f"{name}: entrée sans nom ignorée")
                continue
            items[e["id"]] = merge(items[e["id"]], e) if e["id"] in items else e

    chapters = load("chapters.json", [])
    markers = load("map_markers.json", [])

    enrich_images(items, markers, warnings)
    apply_i18n(items, chapters, warnings)
    for e in items.values():
        classify_rewards(e)

    out = {
        "generated_from": ITEM_FILES,
        "chapters": chapters,
        "items": sorted(items.values(), key=lambda e: (e["category"], e["name"])),
        "map_markers": markers,
    }
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=2))

    by_cat = {}
    for e in out["items"]:
        by_cat[e["category"]] = by_cat.get(e["category"], 0) + 1
    print(f"{len(out['items'])} entrées -> {OUT.relative_to(ROOT)}")
    print("par catégorie:", json.dumps(by_cat, ensure_ascii=False))
    print("manquables:", sum(e["missable"] for e in out["items"]),
          "| avec images:", sum(bool(e["images"]) for e in out["items"]),
          "| avec montant:", sum(e["value_usd"] is not None for e in out["items"]),
          "| avec coords:", sum(bool(e["location"].get("coords")) for e in out["items"]),
          "| marqueurs carte:", len(markers))
    for w in warnings:
        print("WARN", w, file=sys.stderr)


if __name__ == "__main__":
    main()
