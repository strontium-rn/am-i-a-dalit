"""Merge the per-page transcriptions in data/raw/ into src/data/surnames.json.

Run:  python3 -I scripts/build_data.py
"""
import json
import pathlib
import re
import unicodedata

ROOT = pathlib.Path(__file__).resolve().parent.parent
RAW = sorted((ROOT / "data" / "raw").glob("pages_*.json"))
OUT = ROOT / "src" / "data" / "surnames.json"

PDF_URL = (
    "https://giwmscdnone.gov.np/media/pdf_upload/"
    "%E0%A4%A6%E0%A4%B2%E0%A4%BF%E0%A4%A4%20%E0%A4%B8%E0%A4%AE%E0%A5%81%E0%A4%A6%E0%A4%BE%E0%A4%AF%E0%A4%95%E0%A5%8B%20"
    "%E0%A4%AA%E0%A4%B0%E0%A4%BF%E0%A4%AD%E0%A4%BE%E0%A4%B7%E0%A4%BE%20%E0%A4%B0%20%E0%A4%A5%E0%A4%B0%20"
    "%E0%A4%B8%E0%A5%82%E0%A4%9A%E0%A5%80%E0%A4%95%E0%A4%B0%E0%A4%A3%20%E0%A4%B8%E0%A4%AE%E0%A5%8D%E0%A4%AC%E0%A4%A8%E0%A5%8D%E0%A4%A7%E0%A5%80_mp1a5vb.pdf"
)

REGIONS = {
    "Hill Dalit": ("Hill Dalit", "पहाडी दलित"),
    "Madhesi Dalit": ("Madhesi Dalit", "मधेसी दलित"),
}

# Gazette group order and display titles. (region, number, title, title_ne_short, full heading, shared)
GROUPS = [
    ("Hill Dalit", 1, "Vishwakarma", "विश्वकर्मा", False),
    ("Hill Dalit", 2, "Pariyar", "परियार", False),
    ("Hill Dalit", 3, "Mijar", "मिजार", False),
    ("Hill Dalit", 4, "Badi", "वादी", False),
    ("Hill Dalit", 5, "Gandharva", "गन्धर्व", False),
    ("Hill Dalit", 6, "Chyame", "च्यामे", False),
    ("Hill Dalit", 7, "Pode", "पोडे", False),
    ("Hill Dalit", 8, "Shared with non-Dalit surnames", "गैर दलितसँग मिल्ने थर", True),
    ("Madhesi Dalit", 1, "Chamar", "चमार", False),
    ("Madhesi Dalit", 2, "Musahar", "मुसहर", False),
    ("Madhesi Dalit", 3, "Dusadh", "दुसाध", False),
    ("Madhesi Dalit", 4, "Tatma", "तत्मा", False),
    ("Madhesi Dalit", 5, "Khatwe", "खत्वे", False),
    ("Madhesi Dalit", 6, "Dhobi", "धोबी", False),
    ("Madhesi Dalit", 7, "Bantar", "बाँतर", False),
    ("Madhesi Dalit", 8, "Kori", "कोरी", False),
    ("Madhesi Dalit", 9, "Dom", "डोम", False),
    ("Madhesi Dalit", 10, "Khatik", "खटिक", False),
    ("Madhesi Dalit", 11, "Natuwa", "नटुवा", False),
    ("Madhesi Dalit", 12, "Dhandi", "ढाँडी", False),
    ("Madhesi Dalit", 13, "Chidimar", "चिडिमार", False),
    ("Madhesi Dalit", 14, "Kakaihiya", "ककैहिया", False),
    ("Madhesi Dalit", 15, "Kalar", "कलर", False),
    ("Madhesi Dalit", 16, "Dhanka", "धन्का", False),
    ("Madhesi Dalit", 17, "Pasi", "पासी", False),
    ("Madhesi Dalit", 18, "Mestar", "मेस्तर", False),
    ("Madhesi Dalit", 19, "Sarbhang", "सरभङ्ग", False),
    ("Madhesi Dalit", 20, "Uraon", "उरौव", False),
    ("Madhesi Dalit", 21, "Shared with non-Dalit surnames", "गैर दलितसँग मिल्ने थर", True),
]

DEVA_DIGITS = "०१२३४५६७८९"


def nfc(s):
    return unicodedata.normalize("NFC", s.strip())


def group_key(region, community_ne):
    """Map a raw entry to a GROUPS row by its Devanagari community name."""
    if "गैर दलित" in community_ne:
        return (region, "shared")
    return (region, nfc(community_ne))


lookup = {}
for region, num, title, ne_short, shared in GROUPS:
    key = (region, "shared") if shared else (region, nfc(ne_short))
    lookup[key] = (region, num)

groups_out = []
for region, num, title, ne_short, shared in GROUPS:
    r_en, r_ne = REGIONS[region]
    full = (
        f"{r_ne} समुदायले प्रयोग गर्ने गैर दलितका थरसँग मिल्ने दलित समुदायका थरहरू"
        if shared
        else f"{ne_short} समुदायले प्रयोग गर्ने थरहरू"
    )
    groups_out.append({
        "id": f"{'H' if region.startswith('Hill') else 'M'}{num}",
        "region": r_en,
        "region_ne": r_ne,
        "number": num,
        "title": title,
        "title_ne_short": ne_short,
        "title_ne": full,
        "shared": shared,
    })
gid = {(g["region"], g["number"]): g["id"] for g in groups_out}

entries, uncertain_keys, notes = [], set(), {}
for f in RAW:
    d = json.loads(f.read_text())
    notes[f.name] = d.get("notes", "")
    for u in d.get("uncertain", []):
        uncertain_keys.add((nfc(u["ne"]), u["serial"]))
    for e in d["entries"]:
        region = e["region"]
        k = group_key(region, e["community_ne"])
        if k not in lookup:
            raise SystemExit(f"unknown group {k} in {f.name}: {e}")
        reg, num = lookup[k]
        ne = nfc(e["ne"])
        en = e["en"].strip()
        variants = [v.strip() for v in e.get("variants", []) if v.strip() and v.strip().lower() != en.lower()]
        if "." in ne:
            # printed abbreviations (e.g. बि.शि = B.K.) should only match abbreviations
            variants = [v for v in variants if len(re.sub(r"[^A-Za-z]", "", v)) <= 4]
        entries.append({
            "en": en,
            "ne": ne,
            "variants": variants,
            "group": gid[(reg, num)],
            "region": REGIONS[reg][0],
            "region_ne": REGIONS[reg][1],
            "serial": int(e["serial"]),
            "pdf_page": int(e["pdf_page"]),
            "gazette_page": int(e["gazette_page"]),
            **({"uncertain": True} if (ne, int(e["serial"])) in uncertain_keys else {}),
        })

# NDC's 2083/08/09 recommendation to suspend 40 surnames. The schedule names
# surnames, not groups, so flag every entry whose spelling matches.
def susp_key(s):
    s = re.sub(r"[\s\u200c\u200dः्]", "", s)
    return s.replace("ी", "ि").replace("ू", "ु").replace("ँ", "ं").replace("ङ", "ं")

SUSP = json.loads((ROOT / "data" / "ndc_suspension_2083-08-09.json").read_text())
susp_map = {}
for i, n in enumerate(SUSP["names"], 1):
    susp_map.setdefault(susp_key(n), []).append(i)
MANUAL = {("H6", 2): [2]}  # schedule "च्याम खलः" = gazette "च्यमखल"
matched = set()
for e in entries:
    items = MANUAL.get((e["group"], e["serial"])) or susp_map.get(susp_key(e["ne"]))
    if items:
        e["ndc_suspend"] = items
        matched.update(items)
assert matched == set(range(1, len(SUSP["names"]) + 1)), set(range(1, 41)) - matched

# sanity: serials contiguous per group
by_group = {}
for e in entries:
    by_group.setdefault(e["group"], []).append(e["serial"])
for g, serials in by_group.items():
    s = sorted(serials)
    assert s == list(range(1, len(s) + 1)), (g, s[:5], len(s))
assert set(by_group) == {g["id"] for g in groups_out}, set(g["id"] for g in groups_out) - set(by_group)

meta = {
    "title_ne": "दलित समुदायको परिभाषा र थर सूचीकरण सम्बन्धी",
    "title_en": "Regarding the definition of the Dalit community and listing of surnames",
    "gazette": "Nepal Rajpatra, Part 5, Vol. 76, No. 36",
    "date_bs": "2083/06/08",
    "date_bs_ne": "२०८३/०६/०८",
    "ministry": "Ministry of Women, Children, Gender and Sexual Minorities and Social Security",
    "signed_by": "Krishna Bahadur Raut, Secretary to the Government of Nepal",
    "ndc_url": "https://ndc.gov.np/content/72/regarding-definition-of-dalit-community-and-list/",
    "pdf_url": PDF_URL,
    "pdf_pages": 11,
    "suspension_source": SUSP["url"],
}

OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(json.dumps({"meta": meta, "groups": groups_out, "entries": entries}, ensure_ascii=False, separators=(",", ":")))
print(f"{len(entries)} entries, {len(groups_out)} groups, {sum('uncertain' in e for e in entries)} uncertain -> {OUT}")
for g in groups_out:
    print(f"  {g['id']:4} {g['title']:32} {len(by_group[g['id']])}")
