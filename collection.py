"""Garment presets. Each recipe produces the same editable script a sewist can type."""
from itertools import product

# Finished length, flat hem, shoulder-to-join and first tier length in cm.
CUTS = [
    ("Shift", 91, 57, None, None),
    ("Trapeze", 103, 86, None, None),
    ("Column maxi", 130, 67, None, None),
    ("Empire", 106, 90, 34, None),
    ("Tea dress", 115, 101, 43, None),
    ("Drop waist", 96, 84, 53, None),
    ("Prairie", 128, 124, 42, 44),
    ("Two-tier mini", 88, 109, 37, 27),
    ("Swing mini", 86, 81, None, None),
    ("Flared maxi", 132, 98, None, None),
    ("Gathered maxi", 133, 106, 44, None),
    ("Ruffle midi", 114, 118, 41, 52),
]
# Name, neckline, sleeve label, seam length and flat cuff.
FINISHES = [
    ("Marina", "boat", "three-quarter", 43, 14),
    ("Iris", "ballet", "short", 16, 16),
    ("Willow", "V", "long", 59, 10),
    ("Hazel", "crew", "short", 24, 17),
    ("Clover", "scoop", "short", 28, 22),
    ("Dahlia", "scoop", "three-quarter", 39, 13),
]


def dresses():
    for cut, finish in product(CUTS, FINISHES):
        shape, length, hem, bodice, tier = cut
        name, neck, sleeve, arm, cuff = finish
        title = f"{name} {shape.lower()}"
        script = (f"A cotton jersey {neck}-neck dress with {sleeve} set-in sleeves. "
                  f"Body chest 94 cm, chest width 53 cm, hem width {hem} cm, dress length {length} cm, "
                  f"shoulder span 42 cm, sleeve length {arm} cm, sleeve opening {cuff} cm, "
                  "neckband width 1.3 cm, hip 100 cm, hip depth 61 cm.")
        if bodice:
            script += f" Bodice length {bodice} cm."
        if tier:
            script += f" Upper tier length {tier} cm."
        yield dict(id=title.lower().replace(' ', '-'), name=title, script=script,
                   note=f"{neck.title()} neck · {length} cm length")


# Example garment dimensions in cm, never applied by changing the preview model.
# Chest circumference, flat chest, flat hem, length, shoulders, sleeve, cuff, band.
TEE_STYLES = [
    ("men", "Harbor crew", "هاربر یقه گرد", "crew", "short", (100, 56, 55, 72, 46, 22, 18, 2)),
    ("men", "Ridge V-neck", "ریج یقه هفت", "V", "short", (94, 51, 50, 69, 44, 20, 17, 1.5)),
    ("men", "Summit long sleeve", "سامیت آستین بلند", "crew", "long", (108, 60, 59, 76, 49, 64, 11, 2)),
    ("men", "Pier relaxed tee", "پیر آزاد", "boat", "three-quarter", (116, 68, 66, 78, 53, 46, 16, 1.7)),
    ("men", "Cedar longline", "بلند سدار", "V", "long", (110, 61, 63, 81, 48, 65, 11, 1.8)),
    ("men", "Cove scoop tee", "کوو یقه گرد باز", "scoop", "short", (90, 50, 49, 66, 42, 18, 16, 1.3)),
    ("men", "Atlas box tee", "آزاد اطلس", "crew", "short", (120, 72, 72, 63, 55, 28, 23, 2.5)),
    ("men", "Reed long sleeve", "رید آستین بلند", "ballet", "long", (98, 53, 52, 70, 45, 61, 10, 1.4)),
    ("men", "Fjord boat tee", "فیورد یقه قایقی", "boat", "long", (104, 60, 58, 73, 47, 62, 12, 1.6)),
    ("men", "Ash V-neck", "اَش یقه هفت", "V", "three-quarter", (126, 71, 73, 77, 54, 47, 17, 2)),
    ("women", "Fern ballet tee", "فرن یقه باله", "ballet", "short", (88, 48, 53, 59, 38, 16, 15, 1.3)),
    ("women", "Rose scoop tee", "رز یقه گرد باز", "scoop", "three-quarter", (100, 56, 60, 66, 42, 41, 13, 1.4)),
    ("women", "Olive long sleeve", "الیو آستین بلند", "V", "long", (106, 58, 62, 69, 44, 58, 10, 1.5)),
    ("women", "Dawn box tee", "داون آزاد", "crew", "short", (96, 57, 57, 54, 43, 24, 19, 2)),
    ("women", "Wren crop tee", "کوتاه رن", "boat", "short", (82, 46, 47, 48, 37, 14, 14, 1.1)),
    ("women", "Sage swing tee", "فون سیج", "crew", "three-quarter", (110, 61, 76, 68, 45, 42, 14, 1.5)),
    ("women", "Aster boat tee", "آستر یقه قایقی", "boat", "long", (98, 54, 57, 61, 41, 56, 10, 1.4)),
    ("women", "Poppy V-neck", "پاپی یقه هفت", "V", "short", (116, 65, 68, 71, 48, 25, 20, 1.7)),
    ("women", "Lily longline", "بلند لیلی", "scoop", "three-quarter", (124, 70, 78, 83, 50, 45, 16, 1.6)),
    ("women", "Violet ballet tee", "وایولت یقه باله", "ballet", "long", (90, 48, 51, 62, 39, 57, 9, 1.2)),
]


def model_tees():
    for model, name, fa_name, neck, sleeve, sizes in TEE_STYLES:
        body, chest, hem, length, shoulder, arm, cuff, band = sizes
        script = (f"A cotton jersey {neck}-neck tee with {sleeve} set-in sleeves. "
                  f"Body chest {body} cm, chest width {chest} cm, hem width {hem} cm, "
                  f"shirt length {length} cm, shoulder span {shoulder} cm, sleeve length {arm} cm, "
                  f"sleeve opening {cuff} cm, neckband width {band} cm.")
        yield dict(id=name.lower().replace(' ', '-'), name=name, model=model,
                   fa_name='تی‌شرت ' + fa_name, script=script,
                   note=f"{neck.title()} neck · {length} cm length")


# Waist and hip circumferences, finished length including the band, flat hem in cm.
SKIRT_STYLES = [
    ("Tulip mini", "کوتاه تولیپ", 64, 88, 41, 68),
    ("Pond mini", "کوتاه پاند", 84, 108, 49, 82),
    ("Brook knee skirt", "تا زانوی بروک", 74, 98, 58, 64),
    ("Orchard skirt", "اورچارد", 96, 120, 62, 94),
    ("Meadow midi", "میدی مدو", 76, 102, 72, 100),
    ("Laurel midi", "میدی لورل", 106, 132, 83, 91),
    ("Dune maxi", "ماکسی دون", 80, 104, 93, 78),
    ("Sunset maxi", "ماکسی سانست", 102, 128, 100, 111),
]


def skirts():
    for name, fa_name, waist, hip, length, hem in SKIRT_STYLES:
        script = (f"A gathered cotton jersey skirt. Waist {waist} cm, hip {hip} cm, "
                  f"skirt length {length} cm, hem width {hem} cm.")
        yield dict(id=name.lower().replace(' ', '-'), name=name, fa_name='دامن ' + fa_name,
                   script=script, note=f"Elastic waist · {length} cm length")
