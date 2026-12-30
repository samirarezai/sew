"""Full-scale sewing patterns on one sheet, separate sheets or A4 tiles."""
from math import ceil, dist
from persian import FIELDS as FA_FIELDS, NECKS, piece_name, dimension
from print_fa import COPY, PersianCanvas, shaped
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import cm
from shapely.geometry import Polygon, box
from shapely.affinity import scale
from draft import generate, dress_hip, tier_width
from annotations import (annotations, assembly_note, balance_marks, bounds, corner_label,
                         match_marks, piece_role)
from shirt import SkirtMeasurements, DressMeasurements

CUT = ["Cut 1 on fold", "Cut 1 on fold", "Cut 2 mirrored", "Cut 1 strip",
       "Cut 2 on fold (front and back)", "Cut 1 on fold at short end"]
FIELDS = dict(flat_bicep="Upper sleeve width", neck_width="Neck width", front_neck_depth="Front neck depth",
              back_neck_depth="Back neck depth", neckband_length="Neckband length",
              armhole_depth="Armhole depth", shoulder_drop="Shoulder drop", bodice_length="Shoulder to join", upper_tier_length="Upper tier", body_chest="Body chest", flat_chest="Flat chest", flat_hem="Flat hem",
              shirt_length="Shoulder to hem", shoulder_span="Shoulder span",
              sleeve_length="Sleeve length", flat_sleeve_opening="Flat cuff",
              finished_band_width="Finished neckband", waist="Body waist", hip="Body hip",
              hip_depth="Shoulder to hip", skirt_length="Length incl. band")
TW, TH = 18, 25


def grid(points):
    left, top, right, bottom = bounds(points)
    return ceil((right-left+2)/TW), ceil((bottom-top+2)/TH)


def plotter_size(points):
    """Keep 1 cm around the annotation frame, plus the outer print margins."""
    left, top, right, bottom = bounds(points)
    return max(18, right-left+2), bottom-top+2


def joining_note(m):
    if isinstance(m, SkirtMeasurements):
        if m.upper_tier_length:
            return "Gather only the lower tier. Match the upper tier to the waistband without gathering."
        return "Match the skirt to the waistband without gathering. The elastic gathers the waist."
    if isinstance(m, DressMeasurements) and m.bodice_length:
        return "Transfer the ticks between folds and side seams. Distribute gathers evenly between matching ticks."
    return "Match single neckband marks to shoulders. Stretch the band evenly between marks as you sew."


def gather_note(m, fa):
    width = tier_width(m)
    return (f"عرض هر تکهٔ پایین را از {m.flat_hem:g} به {width:.2f} سانتی‌متر چین دهید. پهلوها را جفت کنید و با جای درز ۱ سانتی‌متر بدوزید."
            if fa else f"Gather each lower panel from {m.flat_hem:g} to {width:.2f} cm. Match side seams and join with a 1 cm allowance.")


def skirt_assembly(m, fa):
    width = tier_width(m)
    if m.upper_tier_length is not None:
        upper, lower = m.upper_tier_length, m.skirt_length - 3 - m.upper_tier_length
        yield (f"ابعاد تکه‌های بازشده روی خط دوخت به سانتی‌متر، بالا {width:.2f} × {upper:g} و پایین {m.flat_hem:g} × {lower:g} است."
               if fa else f"Unfold each panel. Check stitching dimensions of {width:.2f} x {upper:g} cm above and {m.flat_hem:g} x {lower:g} cm below.")
        yield "Join the side seams of each tier separately. Mark quarters along the joining edges."
        yield gather_note(m, fa)
        yield "Join the short ends of the waistband, leaving an opening for the elastic on the inside."
    else:
        yield (f"تکه را باز کنید. عرض آن روی خط دوخت {m.flat_hem:g} و قد آن تا خط تا {m.skirt_length-3:g} سانتی‌متر است."
               if fa else f"Unfold each panel. It should measure {m.flat_hem:g} cm across the seam line and {m.skirt_length-3:g} cm from seam to hem fold.")
        yield "Join front to back at both sides. Join the short waistband ends, leaving an opening on the inside."
    yield (f"طول کمری بین دو درز {2*width:.2f} و عرض آن ۶ سانتی‌متر است."
           if fa else f"Check for {2*width:.2f} cm around the waistband and 6 cm between long seam lines.")
    yield "Fold the band to 3 cm finished height. Mark quarters on band and skirt, match them and sew."
    yield "Thread elastic without twisting. Pin and try on before securing the overlap and closing the opening."
    yield (f"لبه را ۲ سانتی‌متر تو بگذارید. قد نهایی از بالای کمری باید {m.skirt_length:g} سانتی‌متر باشد."
           if fa else f"Turn up the 2 cm hem. Check the finished length of {m.skirt_length:g} cm from the top of the band.")


def guide(canvas, m, title, pieces, skirt, total, plotter):
    fa = isinstance(canvas, PersianCanvas)
    def text(x, y, value, size=10, bold=False):
        canvas.setFont("Helvetica-Bold" if bold else "Helvetica", size)
        canvas.drawString(x, y, value)

    canvas.setFillColorRGB(.09, .25, .24)
    text(42, 788, title, 23, True)
    mode = "Custom sheets" if plotter else "A4 tiles"
    if fa:
        mode = "چاپخانه" if plotter else "چاپ خانگی A4"
    text(42, 764, f"بررسی چاپ   /   {total} صفحه با راهنما   /   {mode}   /   سانتی‌متر" if fa else f"01   /   PRINT CHECK     +     {total} pages including guides     /     {mode}     /     cm", 11, True)
    text(42, 727, "Print this page first", 15, True)
    text(42, 706, "Use actual size (100%) on each custom sheet. Check the scale bar on each piece." if plotter else "Select A4 and Actual size (100%). Turn off Fit to page. Measure both sides of the square.")
    canvas.setLineWidth(.5)
    canvas.rect(43, 400, 10*cm, 10*cm)
    for i in range(1, 10):
        canvas.line(43+i*cm, 400, 43+i*cm, 407)
        canvas.line(43, 400+i*cm, 50, 400+i*cm)
    text(137, 546, "10 x 10 cm", 18, True)
    text(105, 523, "Check width and height with a ruler.")
    text(349, 670, "Check your sizes", 14, True)
    for i, (key, value) in enumerate(m.model_dump(exclude={'unit'}, exclude_none=True).items()):
        y = 646-i*min(18, 248/max(1,len(m.model_dump(exclude_none=True))-2))
        canvas.rect(350, y, 8, 8)
        text(368, y, FA_FIELDS[key] if fa else FIELDS[key])
        text(501, y, f"{value:g}", 10, True)
    text(42, 361, "Fit and cutting checks", 15, True)
    if skirt:
        circumference = 2*tier_width(m)
        checks = [f"Upper circumference before elastic {circumference:.2f} cm. Hip ease {circumference-m.hip:.2f} cm.",
                  "Use 2.5 cm elastic. Fit it to your waist, check it stretches over your hips, then allow 2 cm overlap.",
                  "Join panel sides. Sew the band ends together, leaving an opening for elastic.",
                  "Fold the band lengthwise, attach to the skirt, thread elastic, overlap and secure. Close the opening."]
        if m.upper_tier_length is not None:
            checks.insert(3, gather_note(m, fa))
    else:
        sleeve = pieces[2][1]
        front = dist(sleeve[0], sleeve[-1])
        back = dist(sleeve[-3], sleeve[-2])
        band = pieces[3][1][1][0]
        band_source = "measured" if m.neckband_length else "85% of neckline"
        fa_source = "اندازه‌گیری شده" if m.neckband_length else "۸۵٪ دور یقه"
        checks = [f"Chest circumference {2*m.flat_chest:g} cm. Chest ease {2*m.flat_chest-m.body_chest:+g} cm.",
                  f"Neckband stitching length {band:.2f} cm ({band_source}). Test stretch and recovery.",
                  f"Sleeve underarm seams: front {front:.2f} cm, back {back:.2f} cm. Match one mark in front and two in back."]
        if isinstance(m, DressMeasurements):
            if m.bodice_length:
                width = tier_width(m)
                checks.append(f"Gather each {width:.1f} cm panel to {m.flat_chest:g} cm at the bodice. Match quarters and side seams.")
                if m.upper_tier_length:
                    checks.append(f"Gather each lower panel from {m.flat_hem:g} to {width:.1f} cm. Use 1 cm joins. Hem the bottom tier only.")
            if m.upper_tier_length:
                checks.insert(1, f"Upper tier circumference {dress_hip(m):.1f} cm. Clearance over hips {dress_hip(m)-m.hip:+.1f} cm.")
            else:
                checks.insert(1, f"Available hip fabric {dress_hip(m):.1f} cm at {m.hip_depth:g} cm from shoulder. Hip ease {dress_hip(m)-m.hip:+.1f} cm.")
    if fa and skirt:
        checks[0] = f"دور بالای دامن پیش از رد کردن کش {circumference:.2f} سانتی‌متر و آزادی باسن {circumference-m.hip:.2f} سانتی‌متر است."
    elif fa:
        checks = [f"دور سینهٔ لباس {2*m.flat_chest:g} و آزادی سینه {2*m.flat_chest-m.body_chest:+g} سانتی‌متر است.",
                  f"طول نوار یقه {band:.2f} سانتی‌متر ({fa_source}). کشسانی پارچه را بررسی کنید.",
                  f"درز زیر آستین جلو {front:.2f} و پشت {back:.2f} سانتی‌متر است. تک‌علامت برای جلو و دو علامت برای پشت است."]
        if isinstance(m, DressMeasurements):
            if m.upper_tier_length:
                checks.insert(1, f"دور طبقهٔ بالا {dress_hip(m):.1f} و آزادی نسبت به باسن {dress_hip(m)-m.hip:+.1f} سانتی‌متر است.")
            else:
                checks.insert(1, f"در فاصلهٔ {m.hip_depth:g} از شانه، دور لباس {dress_hip(m):.1f} و آزادی باسن {dress_hip(m)-m.hip:+.1f} سانتی‌متر است.")
            if m.bodice_length:
                checks.append(f"عرض هر تکه را با چین دادن از {width:.1f} به {m.flat_chest:g} سانتی‌متر برسانید و پهلوها را جفت کنید.")
                if m.upper_tier_length:
                    checks.append(f"طبقهٔ پایین را از {m.flat_hem:g} به {width:.1f} سانتی‌متر چین دهید. جای درز ۱ سانتی‌متر است. فقط لبهٔ آخر را تو بگذارید.")
    for i, line in enumerate(checks):
        text(42, 335-16*i, line)
    text(42, 233, "Read the pattern", 15, True)
    for i, (dash, line) in enumerate([
            ([], "Solid outline   /   Cut here. Includes 1 cm seams and 2 cm hems. No allowance on fabric folds."),
            ([3, 3], "Dashed outline   /   Stitching or hem fold. Check dimensions along these lines, including curves."),
            ([1, 3], "Fine guides   /   Reference measurements only. Align the grain arrow with the fabric grain.")]):
        y = 206-23*i
        canvas.setDash(dash)
        canvas.line(43, y+3, 92, y+3)
        text(105, y, line)
    canvas.setDash([])
    if title.startswith("V-neck") or "یقه هفت" in title:
        text(42, 133, "V-neck: stabilize the point, clip to the staystitching and overlap the band ends at center front.", 10, True)
    text(42, 110, "Before cutting", 13, True)
    text(42, 89, joining_note(m))
    text(42, 70, "Check the assembly map on page 2. Baste a sample in similar cotton jersey to check the fit.")
    canvas.showPage()

    canvas.setFillColorRGB(.09, .25, .24)
    text(42, 790, "02   /   Cutting plan" if plotter else "02   /   Tile assembly map", 22, True)
    text(42, 765, "One full-size sheet per piece. Use the original PDF page dimensions and disable scaling." if plotter else "Numbers are PDF pages. Trim to the 18 x 25 cm frames. Butt edges together in order and tape.")
    text(42, 747, "Check each printed 10 cm bar. Reduced diagrams show the stitching outlines." if plotter else "Assemble each piece separately. The diagrams are reduced. Check widths and heights before cutting.")
    page = 3
    for i, (name, points) in enumerate(pieces):
        index, panel = piece_role(i, len(pieces), skirt)
        cols, rows = grid(points)
        if plotter:
            cols = rows = 1
        compact = len(pieces) > 4 or (skirt and len(pieces) == 3)
        x, y = 42+(i%2)*265, 704-(i//2)*(218 if compact else 324)
        text(x, y, name.split(' - ')[0], 15, True)
        cut = CUT[4] if panel else CUT[index]
        pages = f"p. {page}" if plotter else f"pp. {page}-{page+cols*rows-1}"
        if fa:
            pages = f"صفحهٔ {page}" if plotter else f"صفحات {page} تا {page+cols*rows-1}"
            cut = COPY[cut]
        text(x, y-19, f"{cut}   /   {pages}")
        left, top, right, bottom = Polygon(points).bounds
        text(x, y-36, f"ابعاد دوخت {right-left:.2f} × {bottom-top:.2f} سانتی‌متر" if fa else f"Stitching area   {right-left:.2f} x {bottom-top:.2f} cm")
        tw, th = plotter_size(points) if plotter else (TW, TH)
        scale = min(235/(cols*tw), (144 if compact else 220)/(rows*th))
        w, h = tw*scale, th*scale
        origin = y-53
        canvas.setStrokeColorRGB(.16, .35, .32)
        canvas.setLineWidth(.6)
        for row in range(rows):
            for col in range(cols):
                px, py = x+col*w, origin-(row+1)*h
                canvas.rect(px, py, w, h)
                text(px+3, py+4, str(page), min(10, w/3), True)
                page += 1
        canvas.setStrokeColorRGB(.68, .31, .15)
        canvas.setLineWidth(1.2)
        path = canvas.beginPath()
        for j, (a, b) in enumerate(points):
            (path.lineTo if j else path.moveTo)(x+(a-left+5)*scale, origin-(b-top+6)*scale)
        path.close()
        canvas.drawPath(path)
    if skirt:
        heading, spacing = (264, 22) if m.upper_tier_length is not None else (369, 30)
        text(42, heading, "Skirt assembly checks", 15, True)
        for i, line in enumerate(skirt_assembly(m, fa)):
            y = heading - 28 - spacing*i
            canvas.rect(43, y, 8, 8)
            text(61, y, line)
    text(42, 56, "Keep the grain straight. Cut mirrored sleeves as a pair." if plotter and not skirt else "Use 1 cm joins and a 2 cm lower hem." if plotter else "Frame numbers match the upper-right page numbers on the tiles. Keep all tiles facing upright.")
    canvas.showPage()


def sheet_layout(pieces):
    """Try each row break in piece order, keeping the original grain direction."""
    sizes = []
    for _, points in pieces:
        left, top, right, bottom = bounds(points)
        sizes.append((max(20, right-left+4), bottom-top+6))
    best = None
    for mask in range(1 << (len(sizes)-1)):
        x = y = width = row_height = 0
        boxes = []
        for i, (w, h) in enumerate(sizes):
            if i and mask & (1 << (i-1)):
                y += row_height
                x = row_height = 0
            boxes.append((x, y, w, h))
            x += w
            row_height = max(row_height, h)
            width = max(width, x)
        width, height = max(45, width), y + row_height + 14
        score = width * height + .25 * max(width, height)**2
        if best is None or score < best[0]:
            best = score, width, height, boxes
    _, width, height, boxes = best
    if max(width, height) > 508:
        raise ValueError("This pattern exceeds the single-sheet PDF size limit. Select separate sheets or A4 tiles.")
    return width, height, boxes


def sheet_header(canvas, title, measurements, width, height):
    fa = isinstance(canvas, PersianCanvas)
    canvas.setPageSize((width*cm, height*cm))
    canvas.saveState()
    canvas.translate(1.5*cm, (height-12)*cm)
    canvas.setFillColorRGB(.09, .25, .24)
    canvas.setFont("Helvetica-Bold", 25)
    canvas.drawString(0, 9*cm, title)
    canvas.setFont("Helvetica", 14)
    canvas.drawString(0, 7.8*cm, f"ابعاد صفحه {width:.2f} × {height:.2f} سانتی‌متر   /   چاپ ۱۰۰٪   /   مربع ۱۰ سانتی‌متری را بررسی کنید." if fa else f"Full size   /   {width:.2f} x {height:.2f} cm   /   Print at 100% and check the 10 cm square.")
    canvas.drawString(0, 6.8*cm, "Solid = cut. Dashed = stitch or hem. Includes 1 cm seams, 2 cm hems and no allowance at folds.")
    canvas.setFont("Helvetica", 12)
    for i, (key, value) in enumerate(measurements.model_dump(exclude_none=True, exclude={'unit'}).items()):
        canvas.drawString((i%3)*9*cm, (5.7-.68*(i//3))*cm, f"{FA_FIELDS[key]}   {value:g} سانتی‌متر" if fa else f"{FIELDS[key]}   {value:g} cm")
    if not isinstance(measurements, SkirtMeasurements):
        canvas.drawString(0, .8*cm, "آستین: تک‌علامت جلو، دو علامت پشت و علامت تاج روی درز سرشانه قرار می‌گیرد." if fa else
                          "Sleeve marks: single at front, double at back. Match the cap apex to the shoulder seam.")
    elif measurements.upper_tier_length is not None:
        canvas.drawString(0, .8*cm, gather_note(measurements, fa))
    canvas.drawString(0, .08*cm, joining_note(measurements))
    canvas.setLineWidth(.5)
    canvas.rect((width-13)*cm, 0, 10*cm, 10*cm)
    canvas.drawCentredString((width-8)*cm, 5*cm, "10 x 10 cm")
    canvas.restoreState()


def cutting_outline(seam, on_fold, hemmed):
    """Offset seams by 1 cm and mirror the last 2 cm about the hem fold."""
    cut = seam.buffer(1, join_style=2)
    left, top, right, bottom = cut.bounds
    if on_fold:
        left = 0
    if hemmed:
        bottom = seam.bounds[3]
    cut = cut.intersection(box(left, top, right, bottom))
    if hemmed:
        strip = cut.intersection(box(left, bottom-2, right, bottom))
        cut = cut.union(scale(strip, yfact=-1, origin=(0, bottom)))
    if cut.geom_type != "Polygon" or not cut.is_valid or cut.interiors:
        raise ValueError("Check the measurements. The cutting outline is invalid.")
    return cut


def export_pdf(measurements, destination, neckline_style="crew", plotter=False, single=False, lang="en"):
    pieces = generate(measurements, None, neckline_style)
    destination.parent.mkdir(parents=True, exist_ok=True)
    fa = lang == "fa"
    canvas = (PersianCanvas if fa else Canvas)(str(destination), pagesize=A4)
    skirt = isinstance(measurements, SkirtMeasurements)
    garment = "T-shirt dress" if isinstance(measurements, DressMeasurements) else "T-shirt"
    joined = len(pieces) > 4
    if joined:
        garment = "tiered dress" if len(pieces) == 6 else "gathered dress"
    neck = "V" if neckline_style == "v_neck" else neckline_style.title()
    if skirt:
        title = "Tiered skirt" if measurements.upper_tier_length is not None else "Gathered skirt"
        if fa:
            title = "دامن طبقه‌ای" if measurements.upper_tier_length is not None else "دامن چین‌دار"
    elif fa:
        garment = {"T-shirt":"تی‌شرت", "T-shirt dress":"پیراهن", "tiered dress":"پیراهن طبقه‌ای", "gathered dress":"پیراهن چین‌دار"}[garment]
        title = f"{garment} {NECKS[neckline_style]}"
    else:
        title = f"{neck}-neck {garment}"
    canvas.setTitle(title + " | Sew")
    total = 2 + sum(cols*rows for cols, rows in map(grid, (p for _, p in pieces)))
    if plotter:
        total = 2 + len(pieces)
    if single:
        width, height, boxes = sheet_layout(pieces)
        sheet_header(canvas, title, measurements, width, height)
    else:
        guide(canvas, measurements, title, pieces, skirt, total, plotter)
    tile_width, tile_height = TW, TH
    for i, (name, points) in enumerate(pieces):
        index, panel = piece_role(i, len(pieces), skirt)
        waistband = skirt and not panel and index == 5
        if fa:
            name = piece_name(name)
        seam = Polygon(points)
        if not seam.is_valid:
            raise ValueError(f"{name} has an invalid outline.")
        minimum_x, minimum_y, maximum_x, maximum_y = seam.bounds
        if skirt:
            hemmed = i == len(pieces)-2  # Only the final panel before the waistband.
        else:
            hemmed = index == 2 or (not joined and index in (0, 1)) or (panel and i == len(pieces)-1)
        cut = cutting_outline(seam, index in (0, 1, 4, 5), hemmed)
        left, top, right, bottom = bounds(points)
        prefix, corners, guides, labels = annotations(index, points, panel_piece=panel)
        ticks = [*match_marks(index, points), *balance_marks(i, pieces, skirt, neckline_style)]
        note = assembly_note(i, pieces, skirt, neckline_style, fa)
        cols, rows = grid(points)
        if single:
            cols = rows = 1
            x, y, w, h = boxes[i]
            tile_width, tile_height = w-2, h-4
        elif plotter:
            cols = rows = 1
            tile_width, tile_height = plotter_size(points)
            canvas.setPageSize(((tile_width+3)*cm, (tile_height+5)*cm))
        heading = (tile_height+3.6)*cm
        edge = (tile_width+1.5)*cm
        for row in range(rows):
            for col in range(cols):
                canvas.saveState()
                if single:
                    canvas.translate((x+1)*cm, (height-14-y-h+1)*cm)
                    canvas.setFont("Helvetica-Bold", 18)
                    canvas.drawString(0, (tile_height+1)*cm, name)
                    canvas.setFont("Helvetica", 14)
                    canvas.drawString(0, (tile_height+.25)*cm, CUT[4] if panel else CUT[index])
                else:
                    canvas.setFont("Helvetica", 9)
                    tile = f"{name} | ردیف {row+1} از {rows}، ستون {col+1} از {cols}" if fa else f"{name.split(' - ')[0] if skirt else name} | row {row+1}/{rows}, column {col+1}/{cols}"
                    canvas.drawString(40, heading, name if plotter else tile)
                    canvas.drawString(40, heading-15, CUT[4] if panel else CUT[index])
                    if plotter:
                        canvas.line(43, 19, 43+10*cm, 19)
                        for x in (43, 43+10*cm):
                            canvas.line(x, 15, x, 23)
                        canvas.drawString(50+10*cm, 16, "10 cm")
                    page = canvas.getPageNumber()
                    canvas.setFont("Helvetica-Bold", 11)
                    canvas.drawRightString(edge, heading, f"صفحهٔ {page} از {total}" if fa else f"Page {page} of {total}")
                    canvas.setFont("Helvetica", 9)
                    links = [("Left", page-1, col > 0), ("Right", page+1, col+1 < cols),
                             ("Above", page-cols, row > 0), ("Below", page+cols, row+1 < rows)]
                    sides = {"Left":"چپ", "Right":"راست", "Above":"بالا", "Below":"پایین"}
                    canvas.drawString(43, 37, " | ".join((f"{sides[side]} {n}" if fa else f"{side} p.{n}") for side, n, show in links if show))
                    canvas.drawRightString(edge, 37, "Solid = cut     Dashed = stitch / hem     100%")
                    canvas.translate(1.5*cm, 2*cm)
                    canvas.rect(0, 0, tile_width*cm, tile_height*cm)
                clip = canvas.beginPath()
                clip.rect(0, 0, tile_width*cm, tile_height*cm)
                canvas.clipPath(clip, stroke=0)
                def mapped(x, y):
                    return ((x-left+1-col*tile_width)*cm,
                            (tile_height-(y-top+1-row*tile_height))*cm)
                for shape, dashed in [(cut, False), (seam, True)]:
                    canvas.setLineWidth(.6 if dashed else .85)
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
                    if fa:
                        text = dimension(text)
                    text_width = canvas.stringWidth(shaped(text) if fa else text, "SewFa" if fa else "Helvetica", .55*cm)
                    canvas.setFillColorRGB(1, 1, 1)
                    canvas.rect(-text_width/2-1, .15*cm, text_width+2, .6*cm, stroke=0, fill=1)
                    canvas.setFillColorRGB(.09, .25, .26)
                    canvas.drawCentredString(0, .25*cm, text)
                    canvas.restoreState()
                canvas.saveState()
                canvas.setStrokeColorRGB(.64, .26, .20)
                canvas.setLineWidth(1.4)
                for a, b in ticks:
                    canvas.line(*mapped(*a), *mapped(*b))
                if note:
                    position, text = note
                    canvas.setFillColorRGB(.52, .21, .16)
                    text_width = canvas.stringWidth(shaped(text) if fa else text,
                                                    "SewFa" if fa else "Helvetica-Bold", 14)
                    canvas.setFont("Helvetica-Bold", 14*min(1, (right-left-1)*cm/text_width))
                    canvas.drawCentredString(*mapped(*position), text)
                canvas.restoreState()
                for letter, position in corners.items():
                    px, py = mapped(*position)
                    canvas.setFillColorRGB(.64, .26, .20)
                    canvas.circle(px, py, .10*cm, stroke=0, fill=1)
                    canvas.setFont("Helvetica-Bold", .6*cm)
                    tx, ty = corner_label(index, letter, panel)
                    canvas.drawString(px+tx*cm, py-ty*cm, f"{prefix}-{letter}")
                canvas.setStrokeColorRGB(0, 0, 0)
                canvas.setFillColorRGB(0, 0, 0)
                if index in (0, 1, 4, 5):
                    canvas.saveState()
                    canvas.translate(*mapped(2.6 if waistband else 1.2, (points[0][1]+maximum_y)/2))
                    canvas.rotate(90)
                    canvas.setFont("Helvetica-Bold", 9)
                    canvas.drawCentredString(0, 0, "ON FOLD")
                    canvas.restoreState()
                gx = (minimum_x+maximum_x)/2
                if index == 3 or waistband:
                    # Leave the center fold dimension unobstructed on narrow bands.
                    gx = maximum_x * .25
                    canvas.setFont("Helvetica", 8)
                    canvas.drawCentredString(*mapped(gx, minimum_y-1.6), "Stretch along length")
                start = mapped(gx, minimum_y+min(10, (maximum_y-minimum_y)*.35))
                end = mapped(gx, maximum_y-min(5, (maximum_y-minimum_y)*.35))
                canvas.line(*start, *end)
                canvas.line(end[0], end[1], end[0]-3, end[1]+6)
                canvas.line(end[0], end[1], end[0]+3, end[1]+6)
                canvas.restoreState()
                if not single:
                    canvas.showPage()
    canvas.save()
