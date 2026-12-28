"""Shared centimeter annotations for SVG previews and tiled PDF patterns."""
from math import atan2, degrees, dist


def path_length(points):
    return sum(dist(a, b) for a, b in zip(points, points[1:]))


def midpoint(points):
    remaining = path_length(points) / 2
    for a, b in zip(points, points[1:]):
        span = dist(a, b)
        if span and remaining <= span:
            t = remaining / span
            return (a[0] + t*(b[0]-a[0]), a[1] + t*(b[1]-a[1])), degrees(atan2(b[1]-a[1], b[0]-a[0]))
        remaining -= span
    return points[0], 0


def piece_role(position, count, skirt):
    """Map piece order to the drafting index and the gathered-panel flag.

    The waistband uses index 5 even when it follows both skirt tiers.
    """
    if skirt:
        if position == count - 1:
            return 5, False
        return 4 + position, count == 3
    return position, position >= 4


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
        position, angle = midpoint(segment)
        # Rotate the text, but keep its reading direction upright.
        if angle > 90:
            angle -= 180
        if angle < -90:
            angle += 180
        if index in (3, 5) and a in ('B', 'D'):
            position = (position[0] + (1.2 if a == 'B' else -1.2), position[1])
        labels.append((position, angle, f'{prefix}-{a}/{b}: {path_length(segment):.2f} cm', 'edge'))
    for a, b, name in guides:
        segment = [corners[a], corners[b]]
        lines.append(segment)
        position, angle = midpoint(segment)
        if angle > 90:
            angle -= 180
        if angle < -90:
            angle += 180
        # Shoulder projection shares the top baseline with neck width.
        if name == 'Half shoulder':
            position = (position[0], position[1]-1.4)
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
