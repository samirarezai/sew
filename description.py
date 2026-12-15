"""Parse an explicit shirt description; no model, credentials or code execution."""
import re
from analysis import Attributes
from sizing import PartialMeasurements

LABELS = {
    'body_chest': ('body chest circumference', 'chest circumference', 'body chest'),
    'flat_chest': ('shirt chest width', 'chest width', 'flat chest'),
    'flat_hem': ('shirt hem width', 'hem width', 'flat hem'),
    'shirt_length': ('shirt length', 'body length'),
    'shoulder_span': ('shoulder span', 'shoulder width'),
    'sleeve_length': ('sleeve length',),
    'flat_sleeve_opening': ('sleeve opening width', 'sleeve opening', 'flat sleeve opening'),
    'finished_band_width': ('finished neckband width', 'finished band width', 'neckband width'),
}


def describe(text):
    text = text.strip().lower().replace('‑', '-').replace('–', '-').replace('_', ' ')
    if not text:
        raise ValueError('Describe the shirt you want first.')
    garment = 't_shirt' if re.search(r'\b(t[ -]?shirt|tee|shirt)\b', text) else 'unclear'
    neckline, sleeve = 'crew', 'short_set_in'
    if re.search(r'\bv[ -]?neck\b', text):
        neckline = 'v_neck'
    if re.search(r'\b(polo|collar\w*|button\w*|hood\w*|dress\w*|jacket\w*|woven|linen)\b', text):
        garment = 'other'
    if re.search(r'\b(long[ -]?sleeve\w*|sleeveless|tank|raglan)\b', text):
        sleeve = 'other'
    if re.search(r'\b(boat|square|scoop|turtle|mock)[ -]?neck\b', text):
        neckline = 'other'
    attributes = Attributes(garment=garment, neckline=neckline, sleeve=sleeve)
    measurements, warnings = {}, []
    for key, aliases in LABELS.items():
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
    PartialMeasurements.model_validate(measurements)
    if not measurements:
        warnings.append('No named measurements found. Enter sizes below or use an example script.')
    if re.search(r'\b\d+(?:\.\d+)?\s*(?:inches?|mm)\b', text):
        raise ValueError('Only centimeters are supported. Convert dimensions to cm first.')
    return {'attributes': attributes, 'measurements': measurements,
            'supported': attributes.supported(), 'warnings': warnings,
            'message': 'Uses a crew neck and short set-in sleeves unless stated otherwise. Only named measurements change the draft; fit words, colors and decoration do not. Review all values.'}
