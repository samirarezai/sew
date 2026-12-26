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


def annotations(index, points):
    prefix = ['F', 'B', 'S', 'N'][index]
    if index < 2:
        indices = [0, 80, 81, 161, 162, 163]
    elif index == 2:
        indices = [0, 80, 161, 162, 163]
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
        corners.update(G=(0, points[161][1]), H=(points[81][0], 0), I=(0, 0))
        guides = [('I', 'B', 'Neck width'), ('I', 'H', 'Half shoulder'),
                  ('I', 'G', 'Armhole depth'), ('G', 'D', 'Half chest'),
                  ('I', 'F', 'Body length')]
    elif index == 2:
        corners.update(F=(0, points[-1][1]), G=(0, points[0][1]))
        guides = [('B', 'F', 'Sleeve length'), ('A', 'C', 'Cap width'), ('B', 'G', 'Cap height')]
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
        if index == 3 and a in ('B', 'D'):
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
