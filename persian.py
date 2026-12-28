"""Persian sewing terms shared by scripts, gallery cards and pattern exports."""
import re

FIELDS = dict(flat_bicep="عرض بازوی آستین", neck_width="عرض یقه", front_neck_depth="گودی یقه جلو",
              back_neck_depth="گودی یقه پشت", neckband_length="طول نوار یقه",
              armhole_depth="عمق حلقه آستین", shoulder_drop="افت شانه", body_chest="دور سینه", flat_chest="عرض سینه", flat_hem="عرض پایین لباس",
              shirt_length="قد لباس", shoulder_span="عرض شانه", sleeve_length="قد آستین",
              flat_sleeve_opening="عرض مچ", finished_band_width="عرض نوار یقه",
              bodice_length="قد بالاتنه", upper_tier_length="قد طبقه بالا", waist="دور کمر",
              hip="دور باسن", hip_depth="فاصله شانه تا باسن", skirt_length="قد دامن")
NECKS = dict(crew="یقه گرد", scoop="یقه گرد باز", boat="یقه قایقی", ballet="یقه باله", v_neck="یقه هفت")
SLEEVES = dict(short_set_in="آستین کوتاه", three_quarter_set_in="آستین سه‌ربع", long_set_in="آستین بلند")
GARMENTS = dict(t_shirt="تی‌شرت", dress="پیراهن", skirt="دامن چین‌دار")
DIGITS = str.maketrans('0123456789.', '۰۱۲۳۴۵۶۷۸۹٫')
NAMES = {
    "Everyday tee":"تی‌شرت روزمره", "Roomy weekend":"تی‌شرت آزاد", "Short everyday tee":"تی‌شرت کوتاه",
    "Longline tee":"تی‌شرت بلند", "Swing tee":"تی‌شرت فون", "Boxy crop":"تی‌شرت کوتاه و آزاد",
    "Fitted scoop":"تی‌شرت جذب یقه باز", "Studio tee":"تی‌شرت استودیو", "Coastal scoop":"تی‌شرت ساحلی",
    "Base layer":"تی‌شرت زیرپوش", "Lounge tee":"تی‌شرت راحتی", "Winter longline":"تی‌شرت بلند زمستانی",
    "Sunday skirt":"دامن روزمره", "Gathered midi":"دامن میدی چین‌دار", "Garden maxi":"دامن ماکسی",
    "Short skirt":"دامن کوتاه", "Everyday dress":"پیراهن روزمره", "Swing dress":"پیراهن فون",
    "Autumn midi":"پیراهن میدی پاییزی", "Long sleeve dress":"پیراهن آستین بلند",
}
CUTS = {"shift":"راسته", "trapeze":"کلوش ملایم", "column maxi":"ماکسی راسته", "empire":"کمر بالا",
        "tea dress":"میدی چین‌دار", "drop waist":"کمر پایین", "prairie":"بلند دوطبقه", "two-tier mini":"کوتاه دوطبقه",
        "swing mini":"کوتاه فون", "flared maxi":"ماکسی فون", "gathered maxi":"ماکسی چین‌دار",
        "ruffle midi":"میدی لبه چین‌دار"}
STYLES = {"Hazel":"هیزل", "Willow":"ویلو", "Marina":"مارینا", "Iris":"آیریس", "Clover":"کلوور",
          "Dahlia":"دالیا", "Juniper":"جونیپر", "Selene":"سلین", "Peony":"پیونی",
          "Camellia":"کاملیا", "Zinnia":"زینیا", "Sorrel":"سورل", "Robin":"رابین",
          "Aspen":"آسپن", "Magnolia":"مگنولیا"}


def local_example(item):
    a, m = item['attributes'], item['measurements']
    name = item['name']
    if 'fa_name' in item:
        title = item['fa_name']
    elif name not in NAMES:
        style, cut = name.split(' ', 1)
        title = f"پیراهن {CUTS[cut]} {STYLES[style]}"
    else:
        title = NAMES[name]
    style = GARMENTS[a.garment]
    if a.garment != 'skirt':
        style += f" {NECKS[a.neckline]} با {SLEEVES[a.sleeve]}"
    elif m.get('upper_tier_length'):
        style += " دوطبقه"
    length = m.get('shirt_length', m.get('skirt_length'))
    note = NECKS.get(a.neckline, "کمر کشی") + f" · قد {length:g} سانتی‌متر".translate(DIGITS)
    values = [f"{FIELDS[k]} {v:g} سانتی‌متر".translate(DIGITS) for k, v in m.items()]
    return dict(name=title, note=note, script=style + ". " + "، ".join(values) + ".")


def normalize(text):
    return ' '.join(text.translate(str.maketrans("يكى٫۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "یکی.01234567890123456789")).replace('\u200c', ' ').split())


TERMS = {
    **{label:key.replace('_',' ') for key,label in FIELDS.items()},
    **{label:key.replace('_','-') + ('-neck' if key != 'v_neck' else '') for key,label in NECKS.items()},
    'آستین سه ربع':'three-quarter sleeves', 'آستین سه چهارم':'three-quarter sleeves',
    'آستین بلند':'long sleeves', 'آستین کوتاه':'short sleeves',
    'تی شرت':'tee', 'تیشرت':'tee', 'پیراهن':'dress', 'دامن':'skirt',
    'سانتی متر':'cm', 'سانتیمتر':'cm', 'سانت':'cm', 'س م':'cm', 'اینچ':'inches',
    'عرض پایین دامن':'hem width', 'عرض لبه پایین':'hem width', 'قد پیراهن':'dress length',
    'قد تی شرت':'shirt length', 'طول آستین':'sleeve length', 'عرض سرشانه':'shoulder span',
    'پهنای شانه':'shoulder span', 'یقه هشتی':'v-neck', 'یقه مربعی':'square neck',
    'بدون آستین':'sleeveless', 'رگلان':'raglan', 'هودی':'hoodie', 'دامن مدادی':'pencil skirt',
    'دامن کلوش':'circle skirt', 'دامن پلیسه':'pleated skirt', 'یقه اسکی':'turtle neck',
}
TERM_PATTERN = re.compile(r'(?<![^\W\d])(?:' + '|'.join(map(re.escape, sorted(TERMS, key=len, reverse=True))) + r')(?![^\W\d])')


def parse_terms(text):
    return TERM_PATTERN.sub(lambda match: TERMS[match.group()], normalize(text))

PIECES = {
    "Front":"جلو", "Back":"پشت", "Sleeve":"آستین", "Neckband":"نوار یقه",
    "Skirt panel":"تکهٔ دامن", "Waistband":"کمری", "Upper tier":"طبقهٔ بالا",
    "Lower tier":"طبقهٔ پایین", "Gathered skirt":"دامن چین‌دار",
    "center on fold":"وسط روی دولای بسته", "front at left":"سمت چپ آستین به جلو",
    "fold lengthwise":"از طول تا کنید", "cut 2 on fold":"دو بار روی دولای بسته",
    "cut 1 on fold":"یک بار روی دولای بسته",
}
GUIDES = {"Half neck width":"نصف عرض یقه", "Half shoulder":"نیمهٔ شانه", "Armhole depth":"عمق حلقه",
          "Half chest":"نیمهٔ عرض سینه", "Body length":"قد لباس", "Sleeve length":"قد آستین",
          "Cap width":"عرض تاج", "Cap height":"ارتفاع تاج", "Lengthwise fold":"تای طولی"}


def piece_name(name):
    return ' - '.join(PIECES.get(part, part) for part in name.split(' - '))


def dimension(label):
    for key, translated in GUIDES.items():
        label = label.replace(key, translated)
    return label.replace(" cm", " س‌م")
