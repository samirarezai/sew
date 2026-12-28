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
    ("Juniper", "boat", "short", 17, 15),
    ("Selene", "boat", "long", 61, 11),
    ("Peony", "ballet", "three-quarter", 38, 12),
    ("Camellia", "ballet", "long", 58, 10),
    ("Zinnia", "V", "short", 26, 20),
    ("Sorrel", "V", "three-quarter", 45, 15),
    ("Robin", "crew", "three-quarter", 41, 13),
    ("Aspen", "crew", "long", 63, 12),
    ("Magnolia", "scoop", "long", 60, 11),
]

# Body chest, flat chest, shoulders, hip and hip depth in cm. The original
# finishes share one block. Each additional finish has its own sample size.
ORIGINAL_BLOCK = (94, 53, 42, 100, 61)
NEW_BLOCKS = {
    "Juniper": (86, 48, 38, 92, 58),
    "Selene": (104, 58, 44, 110, 64),
    "Peony": (82, 46, 37, 88, 57),
    "Camellia": (96, 53, 41, 102, 60),
    "Zinnia": (116, 66, 47, 124, 65),
    "Sorrel": (108, 61, 45, 116, 63),
    "Robin": (90, 51, 39, 96, 59),
    "Aspen": (122, 69, 49, 130, 67),
    "Magnolia": (100, 57, 43, 108, 62),
}


def dresses():
    for cut, finish in product(CUTS, FINISHES):
        shape, length, hem, bodice, tier = cut
        name, neck, sleeve, arm, cuff = finish
        body, chest, shoulders, hip, depth = NEW_BLOCKS.get(name, ORIGINAL_BLOCK)
        if name in NEW_BLOCKS:
            # Carry the cut's flare across sizes, limiting the widest new panels.
            hem = min(120, hem + chest - ORIGINAL_BLOCK[1])
        title = f"{name} {shape.lower()}"
        script = (f"A cotton jersey {neck}-neck dress with {sleeve} set-in sleeves. "
                  f"Body chest {body} cm, chest width {chest} cm, hem width {hem} cm, dress length {length} cm, "
                  f"shoulder span {shoulders} cm, sleeve length {arm} cm, sleeve opening {cuff} cm, "
                  f"neckband width 1.3 cm, hip {hip} cm, hip depth {depth} cm.")
        if bodice:
            script += f" Bodice length {bodice} cm."
        if tier:
            script += f" Upper tier length {tier} cm."
        item = dict(id=title.lower().replace(' ', '-'), name=title, script=script,
                    note=f"{neck.title()} neck · {length} cm length")
        if name in NEW_BLOCKS:
            item['new'] = True
        yield item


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

NEW_TEE_STYLES = [
    ("men", "Elm studio tee", "استودیوی اِلم", "crew", "three-quarter", (102, 58, 57, 73, 46, 45, 15, 1.8)),
    ("men", "Bay boat tee", "بِی یقه قایقی", "boat", "short", (92, 51, 53, 67, 43, 19, 17, 1.3)),
    ("men", "Spruce scoop tee", "اسپروس یقه گرد باز", "scoop", "three-quarter", (118, 67, 68, 76, 52, 47, 16, 1.5)),
    ("men", "Alder longline", "بلند آلدر", "scoop", "long", (112, 62, 65, 84, 50, 66, 11, 1.6)),
    ("men", "Coast ballet tee", "کوست یقه باله", "ballet", "short", (96, 54, 52, 70, 44, 23, 19, 1.4)),
    ("men", "Moss relaxed tee", "آزاد ماس", "ballet", "three-quarter", (124, 72, 70, 79, 55, 48, 18, 1.7)),
    ("women", "Lilac ballet tee", "لایلاک یقه باله", "ballet", "three-quarter", (86, 48, 52, 57, 37, 37, 12, 1.2)),
    ("women", "Coral scoop tee", "کورال یقه گرد باز", "scoop", "short", (102, 56, 63, 65, 42, 20, 17, 1.4)),
    ("women", "Heather longline", "بلند هدر", "scoop", "long", (116, 65, 76, 81, 47, 61, 11, 1.6)),
    ("women", "Ruby V-neck", "روبی یقه هفت", "V", "three-quarter", (94, 52, 54, 63, 40, 42, 13, 1.2)),
    ("women", "Birch long sleeve", "برچ آستین بلند", "crew", "long", (108, 62, 62, 55, 45, 57, 12, 2)),
    ("women", "Pearl boat tee", "پرل یقه قایقی", "boat", "three-quarter", (122, 69, 74, 72, 48, 44, 16, 1.5)),
]


def model_tees():
    for style in TEE_STYLES + NEW_TEE_STYLES:
        model, name, fa_name, neck, sleeve, sizes = style
        body, chest, hem, length, shoulder, arm, cuff, band = sizes
        script = (f"A cotton jersey {neck}-neck tee with {sleeve} set-in sleeves. "
                  f"Body chest {body} cm, chest width {chest} cm, hem width {hem} cm, "
                  f"shirt length {length} cm, shoulder span {shoulder} cm, sleeve length {arm} cm, "
                  f"sleeve opening {cuff} cm, neckband width {band} cm.")
        item = dict(id=name.lower().replace(' ', '-'), name=name, model=model,
                    fa_name='تی‌شرت ' + fa_name, script=script,
                    note=f"{neck.title()} neck · {length} cm length")
        if style in NEW_TEE_STYLES:
            item['new'] = True
        yield item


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

# The last measurement is from the lower waistband seam to the tier join.
TIERED_SKIRTS = [
    ("Daisy tiered mini", "کوتاه دوطبقه دیزی", 66, 90, 43, 76, 23),
    ("Petal tiered mini", "کوتاه دوطبقه پتال", 82, 108, 51, 91, 32),
    ("Iris tiered skirt", "دوطبقه آیریس", 72, 98, 56, 88, 29),
    ("Poplar tiered skirt", "دوطبقه پاپلار", 98, 122, 64, 102, 41),
    ("Jasmine tiered midi", "میدی دوطبقه یاسمن", 78, 104, 74, 108, 34),
    ("Orchid tiered midi", "میدی دوطبقه ارکیده", 110, 136, 82, 114, 55),
    ("Indigo tiered maxi", "ماکسی دوطبقه ایندیگو", 86, 112, 94, 104, 41),
    ("Saffron tiered maxi", "ماکسی دوطبقه زعفران", 94, 120, 99, 120, 67),
]


def skirts():
    for name, fa_name, waist, hip, length, hem, *tier in SKIRT_STYLES + TIERED_SKIRTS:
        style = "two-tier gathered" if tier else "gathered"
        script = (f"A {style} cotton jersey skirt. Waist {waist} cm, hip {hip} cm, "
                  f"skirt length {length} cm, hem width {hem} cm.")
        item = dict(id=name.lower().replace(' ', '-'), name=name, fa_name='دامن ' + fa_name,
                    script=script, note=f"Elastic waist · {length} cm length")
        if tier:
            item['script'] += f" Upper tier length {tier[0]} cm."
            item['new'] = True
        yield item
