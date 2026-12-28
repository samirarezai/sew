"""Parse an explicit shirt description; no model, credentials or code execution."""
import re
from analysis import Attributes
from pydantic import TypeAdapter
from shirt import Cm
from persian import parse_terms

cm = TypeAdapter(Cm)

LABELS = {
    'flat_bicep': ('upper sleeve width', 'flat bicep', 'flat biceps width'),
    'neck_width': ('neck width', 'neckline width'),
    'front_neck_depth': ('front neck depth', 'front neckline depth'),
    'back_neck_depth': ('back neck depth', 'back neckline depth'),
    'neckband_length': ('neckband length', 'neck band length'),
    'armhole_depth': ('armhole depth',),
    'shoulder_drop': ('shoulder drop',),
    'bodice_length': ('bodice length', 'shoulder to seam'),
    'upper_tier_length': ('upper tier length',),
    'waist': ('waist circumference', 'waist'),
    'hip': ('hip circumference', 'hips', 'hip'),
    'hip_depth': ('hip depth', 'shoulder to hip'),
    'skirt_length': ('skirt length',),
    'body_chest': ('body chest circumference', 'chest circumference', 'body chest'),
    'flat_chest': ('shirt chest width', 'chest width', 'flat chest'),
    'flat_hem': ('shirt hem width', 'hem width', 'flat hem'),
    'shirt_length': ('shirt length', 'body length', 'dress length'),
    'shoulder_span': ('shoulder span', 'shoulder width'),
    'sleeve_length': ('sleeve length',),
    'flat_sleeve_opening': ('sleeve opening width', 'sleeve opening', 'flat sleeve opening'),
    'finished_band_width': ('finished neckband width', 'finished band width', 'neckband width'),
}


def describe(text):
    text = parse_terms(text).strip().lower().replace('‑', '-').replace('–', '-').replace('_', ' ')
    if not text:
        raise ValueError('Describe the shirt you want first.')
    garment = 't_shirt' if re.search(r'\b(t[ -]?shirt|tee|shirt)\b', text) else 'unclear'
    if re.search(r'\bdress\b', text):
        garment = 'dress'
    if garment != 'dress' and re.search(r'\bskirt\b', text):
        garment = 'skirt'
    neckline, sleeve = 'crew', 'short_set_in'
    if re.search(r'\bv[ -]?neck\b', text):
        neckline = 'v_neck'
    if re.search(r'\b(polo|collar\w*|button\w*|hood\w*|pleated|pencil|wrap|circle|jacket\w*|woven|linen)\b', text):
        garment = 'other'
    if re.search(r'\b(?:long|full[ -]length)[ -]?(?:set[ -]in[ -])?sleeve\w*\b', text):
        sleeve = 'long_set_in'
    if re.search(r'\b(?:three[ -]quarters?|3/4|¾)[ -]?(?:set[ -]in[ -])?sleeve\w*\b', text):
        sleeve = 'three_quarter_set_in'
    if re.search(r'\b(sleeveless|tank|raglan)\b', text):
        sleeve = 'other'
    if neckline == 'crew' and re.search(r'\bscoop[ -]?neck(?:line)?\b', text):
        neckline = 'scoop'
    special = re.search(r'\b(boat|ballet)[ -]?neck(?:line)?\b', text)
    if special:
        neckline = special.group(1)
    if re.search(r'\b(square|turtle|mock)[ -]?neck\b', text):
        neckline = 'other'
    if garment == 'skirt':
        neckline = sleeve = 'none'
    attributes = Attributes(garment=garment, neckline=neckline, sleeve=sleeve)
    measurements, warnings = {}, []
    for key, aliases in LABELS.items():
        if key in ('waist', 'skirt_length') and garment != 'skirt':
            continue
        if key in ('hip_depth', 'bodice_length') and garment != 'dress':
            continue
        if key in ('hip', 'upper_tier_length') and garment not in ('skirt', 'dress'):
            continue
        if garment == 'skirt' and key not in ('waist', 'hip', 'skirt_length', 'flat_hem', 'upper_tier_length'):
            continue
        names = '|'.join(re.escape(name) for name in sorted(set((*aliases, key.replace('_', ' '))), key=len, reverse=True))
        pattern = r'\b(?:' + names + r')\s*(?:(?:of|is|:|=)\s*)?([+-]?\d+(?:\.\d+)?)\s*(cm|centimeters?|centimetres?|inches?|in|mm)?\b'
        matches = list(re.finditer(pattern, text))
        for match in matches:
            if match.group(2) not in ('cm', 'centimeter', 'centimeters', 'centimetre', 'centimetres'):
                raise ValueError(f'Use an explicit cm unit for {aliases[0]}, for example "{aliases[0]} 50 cm".')
        if matches:
            values = {float(match.group(1)) for match in matches}
            if len(values) > 1:
                raise ValueError(f'Conflicting values for {aliases[0]}. Keep one measurement.')
            measurements[key] = values.pop()
    # Use the same bounds as manual inputs before applying any values.
    for value in measurements.values():
        cm.validate_python(value)
    if garment == 'skirt' and 'upper_tier_length' not in measurements:
        if re.search(r'\b(?:tiered|(?:two|2)[ -]tiers?|دو ?طبقه|طبقه ای)\b', text):
            raise ValueError('For a tiered skirt, give upper tier length in cm.')
    if garment == 'dress':
        if 'upper_tier_length' in measurements and 'bodice_length' not in measurements:
            raise ValueError('Include bodice length for a tiered dress.')
        if 'tiered' in text and 'upper_tier_length' not in measurements:
            raise ValueError('For a tiered dress, give bodice length and upper tier length in cm.')
        if 'gathered' in text and 'bodice_length' not in measurements:
            raise ValueError('Include bodice length in cm for a gathered dress.')
    if not measurements:
        warnings.append('No named measurements found. Enter sizes below or use an example script.')
    if re.search(r'\b\d+(?:\.\d+)?\s*(?:inches?|mm)\b', text):
        raise ValueError('Only centimeters are supported. Convert dimensions to cm first.')
    return {'attributes': attributes, 'measurements': measurements,
            'supported': attributes.supported(), 'warnings': warnings,
            'message': 'Gathered skirt with a 3 cm waistband. Check hip clearance and elastic fit.' if garment == 'skirt' else 'Uses a crew neck and short set-in sleeves unless stated otherwise. Neckline changes the draft. Enter sleeve length and opening to match your chosen style. Review all values.'}
