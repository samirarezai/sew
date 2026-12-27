"""Dress presets. Each recipe produces the same editable script a sewist can type."""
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
]
# Name, neckline, sleeve label, seam length and flat cuff.
FINISHES = [
    ("Marina", "boat", "three-quarter", 43, 14),
    ("Iris", "ballet", "short", 16, 16),
    ("Willow", "V", "long", 59, 10),
    ("Clover", "scoop", "short", 28, 22),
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
    ("women", "Fern ballet tee", "فرن یقه باله", "ballet", "short", (88, 48, 53, 59, 38, 16, 15, 1.3)),
    ("women", "Rose scoop tee", "رز یقه گرد باز", "scoop", "three-quarter", (100, 56, 60, 66, 42, 41, 13, 1.4)),
    ("women", "Olive long sleeve", "الیو آستین بلند", "V", "long", (106, 58, 62, 69, 44, 58, 10, 1.5)),
    ("women", "Dawn box tee", "داون آزاد", "crew", "short", (96, 57, 57, 54, 43, 24, 19, 2)),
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
