"""Export stitching and cutting outlines in centimeter coordinates."""
from math import ceil
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import cm
from shapely.geometry import Polygon, box
from draft import generate
from annotations import annotations, bounds


def export_pdf(measurements, destination):
    pieces = generate(measurements, None)
    destination.parent.mkdir(parents=True, exist_ok=True)
    canvas = Canvas(str(destination), pagesize=A4)
    canvas.setFont("Helvetica", 12)
    for i, line in enumerate([
        "T-shirt sample pattern - print at 100% / actual size",
        "Measure the square below before printing pattern tiles.",
        "Solid outline = cut. Dashed outline = stitching / hem fold.",
        "Seams 1 cm. Body and sleeve hems 2 cm. Fold edges 0 cm.",
        "Trim each tile to its frame; butt matching frames and tape.",
        "Assemble each piece separately by row and column.",
        "Uses example sizing and estimated shapes. Check fit with a toile.",
        "Neckband length assumes 85% of neckline; test fabric recovery.",
        "Dimensions in cm refer to stitching lines, including curved lengths.",
        "Point prefixes: F = front, B = back, S = sleeve, N = neckband.",
        "Thin guide lines show secondary dimensions; gray boxes frame pieces.",
    ]):
        canvas.drawString(40, 800-i*22, line)
    canvas.rect(40, 300, 10*cm, 10*cm)
    canvas.drawString(40, 280, "10 cm x 10 cm")
    canvas.showPage()
    tile_width, tile_height = 18, 25
    for index, (name, points) in enumerate(pieces):
        seam = Polygon(points)
        if not seam.is_valid:
            raise ValueError(f"{name} has an invalid outline.")
        cut = seam.buffer(1, join_style=2)
        minimum_x, minimum_y, maximum_x, maximum_y = seam.bounds
        if index < 3:
            # Add the second centimeter to the hem allowance.
            hem = box(points[-2][0], maximum_y, points[-1][0], maximum_y+2)
            cut = cut.union(hem.buffer(1, join_style=2)).intersection(
                box(-10000, -10000, 10000, maximum_y+2))
        if index < 2:
            cut = cut.intersection(box(0, -10000, 10000, 10000))
        if cut.geom_type != "Polygon" or not cut.is_valid:
            raise ValueError(f"{name} cutting outline needs review.")
        left, top, right, bottom = bounds(points)
        prefix, corners, guides, labels = annotations(index, points)
        cols = ceil((right-left+2)/tile_width)
        rows = ceil((bottom-top+2)/tile_height)
        for row in range(rows):
            for col in range(cols):
                canvas.setFont("Helvetica", 9)
                canvas.drawString(40, 815, f"{name} | row {row+1}/{rows}, column {col+1}/{cols}")
                canvas.drawString(40, 800, ["Cut 1 on fold", "Cut 1 on fold", "Cut 2 mirrored", "Cut 1 strip"][index])
                canvas.saveState()
                canvas.translate(1.5*cm, 2*cm)
                canvas.rect(0, 0, tile_width*cm, tile_height*cm)
                clip = canvas.beginPath()
                clip.rect(0, 0, tile_width*cm, tile_height*cm)
                canvas.clipPath(clip, stroke=0)
                def mapped(x, y):
                    return ((x-left+1-col*tile_width)*cm,
                            (tile_height-(y-top+1-row*tile_height))*cm)
                for shape, dashed in [(cut, False), (seam, True)]:
                    canvas.setDash([3, 3] if dashed else [])
                    path = canvas.beginPath()
                    coordinates = list(shape.exterior.coords)
                    path.moveTo(*mapped(*coordinates[0]))
                    for point in coordinates[1:]:
                        path.lineTo(*mapped(*point))
                    path.close()
                    canvas.drawPath(path)
                canvas.setDash([])
                canvas.setStrokeColorRGB(.65, .71, .68)
                canvas.setLineWidth(.4)
                frame_x, frame_y = mapped(left, bottom)
                canvas.rect(frame_x, frame_y, (right-left)*cm, (bottom-top)*cm)
                canvas.setStrokeColorRGB(.47, .60, .54)
                canvas.setDash([2, 2])
                for a, b in guides:
                    canvas.line(*mapped(*a), *mapped(*b))
                canvas.setDash([])
                for position, angle, text, kind in labels:
                    canvas.saveState()
                    canvas.translate(*mapped(*position))
                    canvas.rotate(-angle)
                    canvas.setFont("Helvetica", .55*cm)
                    text_width = canvas.stringWidth(text, "Helvetica", .55*cm)
                    canvas.setFillColorRGB(1, 1, 1)
                    canvas.rect(-text_width/2-1, .15*cm, text_width+2, .6*cm, stroke=0, fill=1)
                    canvas.setFillColorRGB(.09, .25, .26)
                    canvas.drawCentredString(0, .25*cm, text)
                    canvas.restoreState()
                for letter, position in corners.items():
                    px, py = mapped(*position)
                    canvas.setFillColorRGB(.64, .26, .20)
                    canvas.circle(px, py, .10*cm, stroke=0, fill=1)
                    canvas.setFont("Helvetica-Bold", .6*cm)
                    canvas.drawString(px+.25*cm, py-.75*cm, f"{prefix}-{letter}")
                canvas.setStrokeColorRGB(0, 0, 0)
                canvas.setFillColorRGB(0, 0, 0)
                gx = (minimum_x+maximum_x)/2
                start = mapped(gx, minimum_y+2)
                end = mapped(gx, maximum_y-2)
                canvas.line(*start, *end)
                canvas.line(end[0], end[1], end[0]-3, end[1]+6)
                canvas.line(end[0], end[1], end[0]+3, end[1]+6)
                canvas.restoreState()
                canvas.showPage()
    canvas.save()
