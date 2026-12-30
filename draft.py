"""Generate a full-scale stitching-line preview for the reference tee."""
from math import hypot, isclose
from verification import verify_draft
from persian import piece_name, dimension
from xml.etree import ElementTree as ET
from annotations import (annotations, assembly_note, balance_marks, bounds, corner_label,
                         path_length, match_marks, piece_role)
from shirt import SkirtMeasurements, DressMeasurements


# A fixed subdivision keeps the same vertices in the SVG and PDF. Precompute
# Bernstein weights and unit sleeve-cap deltas for the length solver.
STEPS = 240
PARAMETERS = tuple(i/STEPS for i in range(STEPS+1))
WEIGHTS = tuple(((1-t)**3, 3*(1-t)**2*t, 3*(1-t)*t*t, t**3) for t in PARAMETERS)


def cubic(a, b, c, d):
    return [(p*a[0]+q*b[0]+r*c[0]+s*d[0], p*a[1]+q*b[1]+r*c[1]+s*d[1])
            for p, q, r, s in WEIGHTS]


UNIT_CAP = cubic((0, 0), (.47, 0), (.62, 1), (1, 1))
CAP_DELTAS = tuple((x2-x1, y2-y1) for (x1,y1), (x2,y2) in zip(UNIT_CAP, UNIT_CAP[1:]))


def cap_width(target, height):
    low, high = 0, target
    while high-low > 1e-9:
        width = (low+high)/2
        if sum(hypot(width*dx, height*dy) for dx, dy in CAP_DELTAS) < target:
            low = width
        else:
            high = width
    return (low+high)/2


def fit_sleeve(armholes, m, depth):
    # For a fixed arc length, increasing cap height strictly reduces its span.
    # Solve for one shared height, preserving each half's own armhole length.
    def span(h):
        return sum(cap_width(target, h) for target in armholes)

    height = depth * .49
    if m.flat_bicep is not None:
        target = 2*m.flat_bicep
        low, high = 0, min(*armholes, m.sleeve_length-2)
        if high <= 0 or not span(high) < target < sum(armholes):
            minimum = span(max(0, high))/2
            raise ValueError(f"Upper sleeve width must be between {minimum:.2f} and "
                             f"{sum(armholes)/2:.2f} cm for this sleeve length and armhole.")
        for _ in range(40):
            height = (low+high)/2
            if span(height) > target:
                low = height
            else:
                high = height
    if height >= min(m.sleeve_length-2, *armholes):
        raise ValueError("Sleeve length must leave more than 2 cm below the sleeve cap for the folded hem.")
    widths = [-cap_width(armholes[0], height), cap_width(armholes[1], height)]
    return [[(width*x, height*y) for x,y in UNIT_CAP] for width in widths]


def below_minimum(value, minimum):
    # Decimal inputs exactly at a tier boundary may round down by a few ulps.
    return value < minimum and not isclose(value, minimum, rel_tol=1e-12)


def generate(m, output, neckline_style="crew", lang="en"):
    if isinstance(m, SkirtMeasurements):
        if m.skirt_length <= 6 or m.flat_hem * 2 < max(m.waist, m.hip) + 4:
            raise ValueError("Skirt length must exceed 6 cm. Twice the hem width must clear both waist and hips by at least 4 cm.")
        width, height = tier_width(m), m.skirt_length - 3
        if m.upper_tier_length is not None:
            if m.upper_tier_length < 5 or below_minimum(height - m.upper_tier_length, 5):
                raise ValueError("Leave at least 5 cm for each tier below the 3 cm waistband.")
            if below_minimum(m.flat_hem, 1.1 * width):
                raise ValueError("For a tiered skirt, make the lower tier at least 10% wider than the upper tier.")
            pieces = [panel("Upper tier", width, m.upper_tier_length),
                      panel("Lower tier", m.flat_hem, height - m.upper_tier_length)]
        else:
            pieces = [panel("Skirt panel", width, height)]
        pieces.append(("Waistband - cut 1 on fold", [(0, 0), (width, 0), (width, 6), (0, 6)]))
        return write_pieces(pieces, output, m, lang=lang)
    chest, hem = m.flat_chest / 2, m.flat_hem / 2
    shoulder = m.shoulder_span / 2
    neck = shoulder * .38
    slope = m.shoulder_drop or shoulder * .13
    depth = m.armhole_depth or chest * .82
    if slope >= depth:
        raise ValueError("Shoulder drop must be less than armhole depth.")
    if not slope < depth < m.shirt_length or shoulder >= chest:
        raise ValueError("Check shoulder span, flat chest and shirt length for this set-in sleeve block.")
    joined = isinstance(m, DressMeasurements) and m.bodice_length is not None
    if isinstance(m, DressMeasurements):
        if m.upper_tier_length and not joined:
            raise ValueError("Set bodice length for a tiered dress.")
        if joined:
            if not depth + 2 < m.bodice_length < m.hip_depth or m.shirt_length - m.bodice_length < 8:
                raise ValueError("Place the bodice seam below the armhole and above the hip. Leave at least 8 cm for the skirt.")
            if m.upper_tier_length and (m.upper_tier_length < 5 or
                                        below_minimum(m.shirt_length-m.bodice_length-m.upper_tier_length, 5)):
                raise ValueError("Leave at least 5 cm for each tier.")
            if below_minimum(hem, chest * 1.1):
                raise ValueError("For gathering, set flat hem width to at least 110% of flat chest.")
        if not depth < m.hip_depth < m.shirt_length or hem < chest:
            raise ValueError("Use a dress hem at least as wide as the chest and a hip depth between underarm and hem.")
        if dress_hip(m) < m.hip + 4:
            raise ValueError("Increase dress hem width to leave at least 4 cm of hip ease.")
    pieces = []
    armholes = []
    neckline = 0
    front_drop = neck
    if neckline_style == "scoop":
        neck = shoulder * .46
        front_drop = neck * 1.55
    if neckline_style == "boat":
        neck, front_drop = shoulder * .59, shoulder * .21
    elif neckline_style == "ballet":
        neck, front_drop = shoulder * .53, shoulder * .54
    elif neckline_style == "v_neck":
        neck, front_drop = shoulder * .41, shoulder * .73
    back_drop = neck * (.88 if neckline_style == "ballet" else .3)
    if m.neck_width:
        neck = m.neck_width / 2
    front_drop = m.front_neck_depth or front_drop
    back_drop = m.back_neck_depth or back_drop
    if neck >= shoulder:
        raise ValueError("Neck width must be less than shoulder span.")
    body_end = (chest, m.bodice_length) if joined else (hem, m.shirt_length)
    if max(front_drop,back_drop) >= depth:
        raise ValueError("Armhole depth must be greater than neckline depth.")
    for name, drop, scoop in [('Front', front_drop, .18), ('Back', back_drop, .11)]:
        collar = cubic((0, drop), (neck*.6, drop), (neck, drop*.55), (neck, 0))
        if name == 'Front' and neckline_style == 'v_neck':
            collar = [(neck*t, drop*(1-t)) for t in PARAMETERS]
        arm = cubic((shoulder, slope), (shoulder, max(slope, depth*.55)),
                    (chest*(1-scoop), depth), (chest, depth))
        pieces.append((name + ' - center on fold', collar + arm + [body_end, (0, body_end[1])]))
        armholes.append(path_length(arm))
        neckline += 2 * path_length(collar)

    front, back = fit_sleeve(armholes, m, depth)
    # The cap apex is the shoulder match point, not necessarily the midpoint
    # of the armhole endpoints. Center the cuff on the latter to true both sides.
    center = (front[-1][0]+back[-1][0])/2
    cuff = m.flat_sleeve_opening
    if abs(center) >= cuff:
        raise ValueError("Check the sleeve opening against the armhole measurements.")
    pieces.append(('Sleeve - front at left', front[::-1] + back[1:] +
                   [(center+cuff, m.sleeve_length), (center-cuff, m.sleeve_length)]))
    band = m.neckband_length or neckline * .85
    if band > neckline:
        raise ValueError(f"Neckband length exceeds the {neckline:.2f} cm neckline seam.")
    pieces.append(('Neckband - fold lengthwise', [(0, 0), (band, 0),
                   (band, 2*m.finished_band_width), (0, 2*m.finished_band_width)]))
    if joined:
        remaining = m.shirt_length - m.bodice_length
        if m.upper_tier_length:
            pieces.append(panel("Upper tier", tier_width(m), m.upper_tier_length))
            remaining -= m.upper_tier_length
        pieces.append(panel("Lower tier" if m.upper_tier_length else "Gathered skirt", m.flat_hem, remaining))
    return write_pieces(pieces, output, m, lang=lang, neckline_style=neckline_style)


def panel(name, width, height):
    return (name + " - cut 2 on fold", [(0, 0), (width/2, 0), (width/2, height), (0, height)])


def tier_width(m):
    if m.upper_tier_length is None:
        return m.flat_hem
    # Equal gathering ratios, starting from the bodice or the minimum
    # circumference that can slide over the waist and hips.
    start = (max(m.waist, m.hip) + 4) / 2 if isinstance(m, SkirtMeasurements) else m.flat_chest
    return (start * m.flat_hem) ** .5


def dress_hip(m):
    if m.bodice_length:
        return 2 * tier_width(m)
    depth = m.armhole_depth or m.flat_chest * .41
    return 2 * (m.flat_chest + (m.flat_hem - m.flat_chest) * (m.hip_depth - depth) / (m.shirt_length - depth))


def write_pieces(pieces, output, m, lang="en", neckline_style="crew"):
    report = verify_draft(pieces, m)
    if output is None:
        return pieces
    root = ET.Element('svg', xmlns='http://www.w3.org/2000/svg')
    x, page_height = 1, 0
    skirt = isinstance(m, SkirtMeasurements)
    for i, (name, points) in enumerate(pieces):
        index, panel_piece = piece_role(i, len(pieces), skirt)
        left, top, right, bottom = bounds(points)
        width, height = right-left, bottom-top
        dx, dy = x-left, 4-top
        def point(p):
            return f'{p[0]+dx:.5f},{p[1]+dy:.5f}'
        ET.SubElement(root, 'rect', x=str(x), y='4', width=str(width), height=str(height),
                      fill='none', stroke='#a5b6ae', **{'stroke-width': '.05', 'class': 'piece-frame'})
        ET.SubElement(root, 'polygon', points=' '.join(point(p) for p in points),
                      fill='#edf6f3', stroke='#173f42', **{'stroke-width': '.035'})
        title = ET.SubElement(root, 'text', x=str(x), y='2', **{'font-size': '.8'})
        title.text = piece_name(name) if lang == "fa" else name
        prefix, corners, lines, labels = annotations(index, points, panel_piece=panel_piece)
        for line in lines:
            ET.SubElement(root, 'polyline', points=' '.join(point(p) for p in line),
                          fill='none', stroke='#789889', **{'stroke-width': '.04', 'stroke-dasharray': '.3 .2'})
        for (px, py), angle, text, kind in labels:
            label = ET.SubElement(root, 'text', transform=f'translate({px+dx} {py+dy}) rotate({angle})',
                                  y='-.25', **{'font-size': '.55', 'text-anchor': 'middle',
                                  'font-family': 'sans-serif', 'fill': '#173f42' if kind == 'edge' else '#526e60',
                                  'paint-order': 'stroke', 'stroke': '#fffef9', 'stroke-width': '.16',
                                  'stroke-linejoin': 'round', 'class': kind+'-dimension'})
            label.text = dimension(text) if lang == "fa" else text
        for start, end in match_marks(index, points):
            ET.SubElement(root, 'polyline', points=f'{point(start)} {point(end)}',
                          stroke='#a34232', **{'class':'match-mark', 'stroke-width':'.055'})
        for start, end in balance_marks(i, pieces, skirt, neckline_style):
            ET.SubElement(root, 'polyline', points=f'{point(start)} {point(end)}',
                          stroke='#a34232', **{'class':'balance-mark', 'stroke-width':'.055'})
        note = assembly_note(i, pieces, skirt, neckline_style, lang == 'fa')
        if note:
            (px, py), text = note
            label = ET.SubElement(root, 'text', x=str(px+dx), y=str(py+dy),
                                  **{'class':'assembly-note', 'font-family':'sans-serif',
                                     'font-size':str(min(.53, (width-1)/(.65*len(text)))),
                                     'text-anchor':'middle', 'fill':'#8c392b'})
            label.text = text
        for letter, (px, py) in corners.items():
            ET.SubElement(root, 'circle', cx=str(px+dx), cy=str(py+dy), r='.12', fill='#a34232')
            tx, ty = corner_label(index, letter, panel_piece)
            label = ET.SubElement(root, 'text', x=str(px+dx+tx), y=str(py+dy+ty),
                                  **{'font-size': '.6', 'font-family': 'sans-serif', 'font-weight': 'bold',
                                     'fill': '#a34232', 'paint-order': 'stroke', 'stroke': '#fffef9',
                                     'stroke-width': '.15', 'class': 'point-label'})
            label.text = f'{prefix}-{letter}'
        x += max(width, len(name)*.5) + 2
        page_height = max(page_height, height+5)
    root.attrib.update(width=f'{x}cm', height=f'{page_height}cm', viewBox=f'0 0 {x} {page_height}')
    ET.ElementTree(root).write(output, encoding='utf-8', xml_declaration=True)
    return report
