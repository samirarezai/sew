"""Persian labels for ReportLab. Draft coordinates and identifiers stay unchanged."""
from functools import lru_cache
from pathlib import Path
import re

import arabic_reshaper
from bidi.algorithm import get_display
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

from persian import PIECES

COPY = {
    **PIECES,
    "Print this page first":"ابتدا این صفحه را چاپ کنید",
    "Use actual size (100%) on each custom sheet. Check the scale bar on each piece.":"هر صفحه را با مقیاس ۱۰۰٪ چاپ کنید و خط اندازهٔ هر قطعه را بررسی کنید.",
    "Select A4 and Actual size (100%). Turn off Fit to page. Measure both sides of the square.":"کاغذ A4 و مقیاس ۱۰۰٪ را انتخاب کنید. تنظیم خودکار اندازه را خاموش کنید و دو ضلع مربع را بسنجید.",
    "Check width and height with a ruler.":"طول و عرض را با خط‌کش بسنجید.",
    "Check your sizes":"بررسی اندازه‌ها",
    "Fit and cutting checks":"بررسی اندازه و برش",
    "Use 2.5 cm elastic. Fit it to your waist, check it stretches over your hips, then allow 2 cm overlap.":"کش ۲٫۵ سانتی‌متری را دور کمر تنظیم کنید. باید از باسن رد شود. ۲ سانتی‌متر برای هم‌پوشانی بگذارید.",
    "Join panel sides. Sew the band ends together, leaving an opening for elastic.":"پهلوها و دو سر کمری را بدوزید. برای رد کردن کش یک شکاف بگذارید.",
    "Fold the band lengthwise, attach to the skirt, thread elastic, overlap and secure. Close the opening.":"کمری را از طول تا کنید و به دامن بدوزید. کش را رد کنید، دو سرش را روی هم بدوزید و شکاف را ببندید.",
    "Read the pattern":"راهنمای الگو",
    "Solid outline   /   Cut here. Includes 1 cm seams and 2 cm hems. No allowance on fabric folds.":"خط پیوسته برای برش است. جای درز ۱ و لبهٔ پایین ۲ سانتی‌متر است. دولای بسته اضافه ندارد.",
    "Dashed outline   /   Stitching or hem fold. Check dimensions along these lines, including curves.":"خط‌چین برای دوخت یا تای لبه است. اندازه‌ها را روی همین خطوط و منحنی‌ها بسنجید.",
    "Fine guides   /   Reference measurements only. Align the grain arrow with the fabric grain.":"خط نازک برای اندازه‌گیری است. فلش را با راستای پارچه موازی کنید.",
    "V-neck: stabilize the point, clip to the staystitching and overlap the band ends at center front.":"برای یقه هفت، رأس یقه را تثبیت کنید. تا دوخت چرت بزنید و دو سر نوار را وسط جلو روی هم بگذارید.",
    "Before cutting":"پیش از برش",
    "Transfer the ticks between folds and side seams. Distribute gathers evenly between matching ticks.":"علامت‌های میان دولای بسته و پهلو را منتقل کنید و چین‌ها را بین علامت‌های متناظر یکنواخت پخش کنید.",
    "Gather only the lower tier. Match the upper tier to the waistband without gathering.":"فقط طبقهٔ پایین را چین دهید. طبقهٔ بالا را بدون چین دادن به کمری بدوزید.",
    "Match the skirt to the waistband without gathering. The elastic gathers the waist.":"دامن را بدون چین دادن به کمری بدوزید. کش، کمر دامن را جمع می‌کند.",
    "Match single neckband marks to shoulders. Stretch the band evenly between marks as you sew.":"تک‌علامت‌های نوار یقه را با شانه‌ها جفت کنید و هنگام دوخت نوار را بین علامت‌ها یکسان بکشید.",
    "Check the assembly map on page 2. Baste a sample in similar cotton jersey to check the fit.":"نقشهٔ صفحهٔ دوم را بررسی کنید. برای پرو، نمونه‌ای از تریکوی نخی مشابه را کوک بزنید.",
    "02   /   Cutting plan":"۲   /   نقشهٔ برش", "02   /   Tile assembly map":"۲   /   نقشهٔ اتصال برگه‌ها",
    "One full-size sheet per piece. Use the original PDF page dimensions and disable scaling.":"برای هر قطعه یک صفحه با اندازهٔ واقعی در نظر گرفته شده است. مقیاس چاپ را تغییر ندهید.",
    "Numbers are PDF pages. Trim to the 18 x 25 cm frames. Butt edges together in order and tape.":"عددها شمارهٔ صفحه هستند. قاب‌های ۱۸ در ۲۵ سانتی‌متر را ببرید و لبه‌ها را به‌ترتیب به هم بچسبانید.",
    "Check each printed 10 cm bar. Reduced diagrams show the stitching outlines.":"خط ۱۰ سانتی‌متری هر صفحه را بسنجید. شکل‌های کوچک خطوط دوخت را نشان می‌دهند.",
    "Assemble each piece separately. The diagrams are reduced. Check widths and heights before cutting.":"هر قطعه را جداگانه بچسبانید. شکل‌ها کوچک شده‌اند. پیش از برش طول و عرض را بررسی کنید.",
    "Skirt assembly checks":"مراحل دوخت دامن",
    "Join the side seams of each tier separately. Mark quarters along the joining edges.":"پهلوهای هر طبقه را جداگانه بدوزید و لبه‌های اتصال را به چهار قسمت مساوی علامت بزنید.",
    "Join the short ends of the waistband, leaving an opening for the elastic on the inside.":"دو سر کمری را به هم بدوزید و در سمت داخل شکافی برای رد کردن کش بگذارید.",
    "Join front to back at both sides. Join the short waistband ends, leaving an opening on the inside.":"دو پهلوی جلو و پشت را بدوزید. دو سر کمری را وصل کنید و در سمت داخل شکافی بگذارید.",
    "Fold the band to 3 cm finished height. Mark quarters on band and skirt, match them and sew.":"کمری را به عرض ۳ سانتی‌متر تا کنید. کمری و دامن را چهار قسمت کنید و علامت‌ها را روی هم بدوزید.",
    "Thread elastic without twisting. Pin and try on before securing the overlap and closing the opening.":"کش را بدون پیچش رد کنید. سنجاق بزنید و پرو کنید، سپس دو سر کش و شکاف را بدوزید.",
    "Keep the grain straight. Cut mirrored sleeves as a pair.":"به راستای پارچه توجه کنید. دو آستین را قرینه ببرید.",
    "Use 1 cm joins and a 2 cm lower hem.":"جای درز ۱ و لبهٔ پایین ۲ سانتی‌متر است.",
    "Frame numbers match the upper-right page numbers on the tiles. Keep all tiles facing upright.":"شمارهٔ قاب‌ها با شمارهٔ بالای هر صفحه یکی است. همهٔ برگه‌ها را رو به بالا بچینید.",
    "Solid = cut. Dashed = stitch or hem. Includes 1 cm seams, 2 cm hems and no allowance at folds.":"خط پیوسته برای برش و خط‌چین برای دوخت یا تا است. جای درز ۱ و لبهٔ پایین ۲ سانتی‌متر است. دولای بسته اضافه ندارد.",
    "Cut 1 on fold":"یک بار روی دولای بسته", "Cut 2 mirrored":"دو بار قرینه", "Cut 1 strip":"یک نوار",
    "Cut 2 on fold (front and back)":"دو بار روی دولای بسته (جلو و پشت)",
    "Cut 1 on fold at short end":"لبهٔ کوتاه روی دولای بسته، یک بار",
    "Solid = cut     Dashed = stitch / hem     100%":"چاپ ۱۰۰٪   خط پیوسته برش، خط‌چین دوخت یا تا",
    "ON FOLD":"دولای بسته", "Stretch along length":"کشش در جهت طول",
    "10 x 10 cm":"۱۰ × ۱۰ سانتی‌متر", "10 cm":"۱۰ سانتی‌متر"
}


@lru_cache(maxsize=1024)
def shaped(value):
    return get_display(arabic_reshaper.reshape(value), base_dir='R') if re.search('[آ-ی]',value) else value


class PersianCanvas(Canvas):
    def __init__(self, *args, **kwargs):
        if 'SewFa' not in pdfmetrics.getRegisteredFontNames():
            pdfmetrics.registerFont(TTFont('SewFa', str(Path(__file__).parent / 'static/DejaVuSans.ttf')))
        super().__init__(*args, **kwargs)

    def setFont(self, psfontname, size, leading=None):
        super().setFont('SewFa', size, leading)

    def drawString(self, x, y, text, **kwargs):
        super().drawString(x, y, shaped(COPY.get(text, text)), **kwargs)

    def drawRightString(self, x, y, text, **kwargs):
        super().drawRightString(x, y, shaped(COPY.get(text, text)), **kwargs)

    def drawCentredString(self, x, y, text, **kwargs):
        super().drawCentredString(x, y, shaped(COPY.get(text, text)), **kwargs)
