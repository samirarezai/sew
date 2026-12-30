"""Shared centimeter annotations for SVG previews and tiled PDF patterns."""
from math import atan2, degrees, dist


def path_length(points):
    return sum(dist(a, b) for a, b in zip(points, points[1:]))


def path_position(points, fraction=.5):
    remaining = path_length(points) * fraction
    for a, b in zip(points, points[1:]):
        span = dist(a, b)
        if span and remaining <= span:
            t = remaining / span
            return (a[0] + t*(b[0]-a[0]), a[1] + t*(b[1]-a[1])), degrees(atan2(b[1]-a[1], b[0]-a[0]))
        remaining -= span
    return points[0], 0


def midpoint(points):
    return path_position(points, .5)


def piece_role(position, count, skirt):
    """Map piece order to the drafting index and the gathered-panel flag.

    The waistband uses index 5 even when it follows both skirt tiers.
    """
    if skirt:
        if position == count - 1:
            return 5, False
        return 4 + position, count == 3
    return position, position >= 4


def corner_label(index, letter, panel_piece=False):
    """Keep the text on the piece side of the right-hand cutting line."""
    right = ('CDE', 'CDE', 'CD', 'BCF', 'BC', 'BC' if panel_piece else 'BCF')[index]
    return (-1.75 if letter in right else .25), .72


def annotations(index, points, panel_piece=False):
    prefix = ['F', 'B', 'S', 'N', 'P', 'W'][index]
    if panel_piece:
        prefix = 'U' if index == 4 else 'L'
    if index < 2:
        half = (len(points)-2)//2
        indices = [0, half-1, half, len(points)-3, len(points)-2, len(points)-1]
    elif index == 2:
        indices = [0, (len(points)-3)//2, len(points)-3, len(points)-2, len(points)-1]
    else:
        indices = list(range(4))
    corners = {chr(65+i): points[j] for i, j in enumerate(indices)}
    edges = []
    for i, start in enumerate(indices):
        end = indices[(i+1) % len(indices)]
        segment = points[start:end+1] if end > start else [points[start], points[end]]
        a, b = chr(65+i), chr(65+(i+1) % len(indices))
        edges.append((a, b, segment))
    guides = []
    if index < 2:
        corners.update(G=(0, corners['D'][1]), H=(corners['C'][0], 0), I=(0, 0))
        guides = [('I', 'B', 'Half neck width'), ('I', 'H', 'Half shoulder'),
                  ('I', 'G', 'Armhole depth'), ('G', 'D', 'Half chest'),
                  ('I', 'F', 'Body length')]
    elif index == 2:
        corners.update(F=(0, points[-1][1]), G=(0, points[0][1]))
        guides = [('B', 'F', 'Sleeve length'), ('A', 'C', 'Cap width'), ('B', 'G', 'Cap height')]
    elif index == 4 or panel_piece:
        guides = []
    else:
        corners.update(E=(points[0][0], points[2][1]/2), F=(points[1][0], points[2][1]/2))
        guides = [('E', 'F', 'Lengthwise fold')]
    lines, labels = [], []
    for a, b, segment in edges:
        # Move curved seam labels toward the shoulder, clear of the front
        # and back match marks at 63% of the arc, even on smaller sleeves.
        fraction = .5
        if (index < 2 and a == 'C') or (index == 2 and a == 'B'):
            fraction = .42
        elif index == 2 and a == 'A':
            fraction = .58
        position, angle = path_position(segment, fraction)
        # Rotate the text, but keep its reading direction upright.
        if angle > 90:
            angle -= 180
        if angle < -90:
            angle += 180
        if index in (3, 5) and a in ('B', 'D'):
            position = (position[0] + (1.2 if a == 'B' else -1.2), position[1])
        # Registration ticks occupy the long seam allowances on bands and panels.
        if index >= 3 and a == 'A':
            position = position[0], position[1] - 1.35
        if a == 'C' and (index == 3 or index == 5 and not panel_piece):
            position = position[0], position[1] + 2
        # A short sleeve's underarm dimension can cover its two adjacent corners.
        if index == 2 and a in ('C', 'E') and path_length(segment) < 7:
            position = position[0] + (2 if a == 'C' else -2), position[1]
        labels.append((position, angle, f'{prefix}-{a}/{b}: {path_length(segment):.2f} cm', 'edge'))
    for a, b, name in guides:
        segment = [corners[a], corners[b]]
        lines.append(segment)
        position, angle = midpoint(segment)
        if angle > 90:
            angle -= 180
        if angle < -90:
            angle += 180
        # Keep both projections above the 1 cm shoulder allowance.
        if name == 'Half neck width':
            position = (position[0], position[1]-1.7)
        if name == 'Half shoulder':
            position = (position[0], position[1]-3)
        if name == 'Body length':
            position = (position[0]-3, position[1])
        if name == 'Cap width':
            position = ((corners['A'][0]+corners['G'][0])/2, position[1])
        if name == 'Armhole depth':
            position = (position[0]-1.5, position[1])
        if name == 'Sleeve length':
            position = (position[0]+2, position[1])
        labels.append((position, angle, f'{prefix}-{a}/{b} {name}: {dist(*segment):.2f} cm', 'guide'))
    return prefix, corners, lines, labels


def balance_marks(position, pieces, skirt, neckline_style):
    """Registration ticks, in cm along the seam before adding allowances.

    An unfolded skirt has a side seam and a fold in each half. Add a tick
    midway between them so gathers can be distributed in eight sections.
    Bands need marks on both edges as they fold lengthwise.
    """
    _, points = pieces[position]
    index, panel = piece_role(position, len(pieces), skirt)
    width, height = points[-2]

    def ticks(x, both=False, double=False):
        gap = min(.35, width*.03)
        for at in ([x-gap, x+gap] if double else [x]):
            yield (at, 0), (at, -.6)
            if both:
                yield (at, height), (at, height+.6)

    if index == 3:
        # The two neckline arcs are unequal. Locate the shoulders by walking
        # the actual curves, then scale by the chosen band-to-neckline ratio.
        front, back = (path_length(p[:(len(p)-2)//2]) for _, p in pieces[:2])
        start = front if neckline_style == 'v_neck' else back
        shoulder = width * start / (2*(front + back))
        yield from ticks(shoulder, both=True)
        yield from ticks(width/2, both=True, double=True)
        yield from ticks(width-shoulder, both=True)
    elif index == 5 and not panel:
        yield from ticks(width/4, both=True)
        yield from ticks(width/2, both=True, double=True)
        yield from ticks(3*width/4, both=True)
    elif index >= 4:
        yield from ticks(width/2, both=index == 4 and len(pieces) == (3 if skirt else 6))
    elif index in (0, 1) and len(pieces) > 4:
        yield (width/2, height), (width/2, height+.6)


def assembly_note(position, pieces, skirt, neckline_style, fa):
    """Place a local sewing cue beside the matching marks on bands and panels."""
    index, panel = piece_role(position, len(pieces), skirt)
    width = pieces[position][1][1][0]
    if index < 3:
        return
    if index == 3:
        if neckline_style == 'v_neck':
            note = ("دو سر نوار روی هم در وسط جلو، تک‌علامت روی شانه و جفت‌علامت در وسط پشت"
                    if fa else "Overlap ends at center front. Single marks at shoulders, double at center back.")
        else:
            note = ("درز نوار در وسط پشت، تک‌علامت روی شانه و جفت‌علامت در وسط جلو"
                    if fa else "Join ends at center back. Single marks at shoulders, double at center front.")
    elif index == 5 and not panel:
        note = ("درز در وسط پشت، جفت‌علامت روی پهلوها و تک‌علامت روی علامت‌های دامن"
                if fa else "Seam at center back. Double marks at sides, single marks to skirt ticks.")
    elif skirt and position == 0:
        note = (f"عرض بازشده {2*width:.2f} سانتی‌متر است. علامت‌ها را با کمری جفت کنید."
                if fa else f"Match to waistband without gathering. Unfolded width {2*width:.2f} cm.")
    else:
        # Panels are drafted on a fold. Instructions refer to the full panel.
        target = 2 * pieces[position-1][1][-2][0] if index == 5 else 2 * pieces[0][1][-2][0]
        if fa:
            join = "طبقهٔ بالا" if index == 5 else "بالاتنه"
            note = f"برای اتصال به {join}، هر تکه را از {2*width:.2f} به {target:.2f} سانتی‌متر چین دهید."
        else:
            join = "upper tier" if index == 5 else "bodice"
            note = f"Gather each panel from {2*width:.2f} to {target:.2f} cm to fit the {join}."
    return (width/2, -3.1), note


def bounds(points):
    return (min(p[0] for p in points)-4, min(p[1] for p in points)-5,
            max(p[0] for p in points)+4, max(p[1] for p in points)+4)

def match_marks(index, points):
    """Return 6 mm marks into the allowance, paired by distance from the shoulder."""
    if index > 2:
        return
    if index < 2:
        sections = [(points[(len(points)-2)//2:-2], index, 1)]
    else:
        apex = (len(points)-3)//2
        sections = [(points[apex::-1], 0, -1), (points[apex:-2], 1, 1)]
        yield points[apex], (0, -.6)
    for curve, back, direction in sections:
        length = path_length(curve)
        # Single mark at the front, double at the back. Offset the two
        # marks equally along the stitching line, not the cutting outline.
        gap = min(.35, length*.04)
        for offset in ([-gap, gap] if back else [0]):
            remaining = .63*length + offset
            for a, b in zip(curve, curve[1:]):
                span = dist(a, b)
                if span and remaining <= span:
                    dx, dy = (b[0]-a[0])/span, (b[1]-a[1])/span
                    x, y = a[0]+remaining*dx, a[1]+remaining*dy
                    yield (x,y), (x+direction*.6*dy, y-direction*.6*dx)
                    break
                remaining -= span
