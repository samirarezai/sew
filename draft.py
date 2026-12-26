"""Generate a full-scale stitching-line preview for the reference tee."""
from math import dist
from xml.etree import ElementTree as ET
from annotations import annotations, bounds


def cubic(a, b, c, d):
    points = []
    for i in range(81):
        t = i / 80
        s = 1 - t
        points.append(tuple(s**3*p + 3*s*s*t*q + 3*s*t*t*r + t**3*u
                            for p, q, r, u in zip(a, b, c, d)))
    return points


def length(points):
    return sum(dist(a, b) for a, b in zip(points, points[1:]))


def generate(m, output):
    chest, hem = m.flat_chest / 2, m.flat_hem / 2
    shoulder = m.shoulder_span / 2
    neck, slope, depth = shoulder * .38, shoulder * .13, chest * .82
    if not slope < depth < m.shirt_length or shoulder >= chest:
        raise ValueError("Check shoulder span, flat chest and shirt length for this set-in sleeve block.")
    pieces = []
    armholes = []
    neckline = 0
    for name, drop, scoop in [('Front', neck, .18), ('Back', neck * .3, .11)]:
        collar = cubic((0, drop), (neck*.6, drop), (neck, drop*.55), (neck, 0))
        arm = cubic((shoulder, slope), (shoulder, depth*.55),
                    (chest*(1-scoop), depth), (chest, depth))
        pieces.append((name + ' - center on fold', collar + arm + [(hem, m.shirt_length), (0, m.shirt_length)]))
        armholes.append(length(arm))
        neckline += 2 * length(collar)

    height = depth * .49
    if height >= min(m.sleeve_length, *armholes):
        raise ValueError("Sleeve length or armhole depth is incompatible with the draft.")
    halves = []
    differences = []
    for target, direction in zip(armholes, [-1, 1]):
        low, high = 0, target
        for _ in range(40):
            width = (low + high) / 2
            x = direction * width
            cap = cubic((0, 0), (x*.47, 0), (x*.62, height), (x, height))
            if length(cap) < target:
                low = width
            else:
                high = width
        halves.append(cap)
        differences.append(length(cap) - target)
    cuff = m.flat_sleeve_opening
    pieces.append(('Sleeve - front at left', halves[0][::-1] + halves[1] +
                   [(cuff, m.sleeve_length), (-cuff, m.sleeve_length)]))
    band = neckline * .85
    pieces.append(('Neckband - fold lengthwise', [(0, 0), (band, 0),
                   (band, 2*m.finished_band_width), (0, 2*m.finished_band_width)]))
    if output is None:
        return pieces
    root = ET.Element('svg', xmlns='http://www.w3.org/2000/svg')
    x, page_height = 1, 0
    for index, (name, points) in enumerate(pieces):
        left, top, right, bottom = bounds(points)
        width, height = right-left, bottom-top
        dx, dy = x-left, 4-top
        def point(p):
            return f'{p[0]+dx:.5f},{p[1]+dy:.5f}'
        ET.SubElement(root, 'rect', x=str(x), y='4', width=str(width), height=str(height),
                      fill='none', stroke='#a5b6ae', **{'stroke-width': '.05', 'class': 'piece-frame'})
        ET.SubElement(root, 'polygon', points=' '.join(point(p) for p in points),
                      fill='#edf6f3', stroke='#173f42', **{'stroke-width': '.08'})
        title = ET.SubElement(root, 'text', x=str(x), y='2', **{'font-size': '.8'})
        title.text = name
        prefix, corners, lines, labels = annotations(index, points)
        for line in lines:
            ET.SubElement(root, 'polyline', points=' '.join(point(p) for p in line),
                          fill='none', stroke='#789889', **{'stroke-width': '.04', 'stroke-dasharray': '.3 .2'})
        for (px, py), angle, text, kind in labels:
            label = ET.SubElement(root, 'text', transform=f'translate({px+dx} {py+dy}) rotate({angle})',
                                  y='-.25', **{'font-size': '.55', 'text-anchor': 'middle',
                                  'font-family': 'sans-serif', 'fill': '#173f42' if kind == 'edge' else '#526e60',
                                  'paint-order': 'stroke', 'stroke': '#fffef9', 'stroke-width': '.16',
                                  'stroke-linejoin': 'round', 'class': kind+'-dimension'})
            label.text = text
        for letter, (px, py) in corners.items():
            ET.SubElement(root, 'circle', cx=str(px+dx), cy=str(py+dy), r='.12', fill='#a34232')
            label = ET.SubElement(root, 'text', x=str(px+dx+.25), y=str(py+dy+.75),
                                  **{'font-size': '.6', 'font-family': 'sans-serif', 'font-weight': 'bold',
                                     'fill': '#a34232', 'paint-order': 'stroke', 'stroke': '#fffef9',
                                     'stroke-width': '.15', 'class': 'point-label'})
            label.text = f'{prefix}-{letter}'
        x += max(width, len(name)*.5) + 2
        page_height = max(page_height, height+5)
    root.attrib.update(width=f'{x}cm', height=f'{page_height}cm', viewBox=f'0 0 {x} {page_height}')
    ET.ElementTree(root).write(output, encoding='utf-8', xml_declaration=True)
    underarm_delta = abs(dist(halves[0][-1], (-cuff, m.sleeve_length)) -
                         dist(halves[1][-1], (cuff, m.sleeve_length)))
    print(f'Shoulder and side seams match by construction. Sleeve cap differences '
          f'{differences[0]:.3f}, {differences[1]:.3f} cm. Sleeve underarm difference '
          f'{underarm_delta:.2f} cm. Neckline {neckline:.2f} cm, band {band:.2f} cm.')
