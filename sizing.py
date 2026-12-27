"""Suggest missing dimensions, preserving supplied sizes."""
import json
import os
from google import genai
from google.genai import types
from pydantic import create_model
from shirt import Cm, Measurements, ShirtInput

PartialMeasurements = create_model(
    'PartialMeasurements', __base__=ShirtInput,
    **{name: (Cm | None, None) for name, field in Measurements.model_fields.items() if name != 'unit' and field.is_required()})


def suggest(partial):
    supplied = partial.model_dump(exclude_none=True)
    if not supplied:
        raise ValueError('Enter at least one known measurement first.')
    missing = [key for key in PartialMeasurements.model_fields if key not in supplied]
    if not missing:
        return {'measurements': Measurements(unit='cm', **supplied), 'estimated_fields': []}
    key, model = os.getenv('GEMINI_API_KEY'), os.getenv('GEMINI_MODEL')
    if not key or not model:
        raise RuntimeError('Set GEMINI_API_KEY and GEMINI_MODEL on the server.')
    schema = create_model('MissingSizes', **{name: (Cm, ...) for name in missing})
    prompt = ('Suggest approximate missing sizes for a relaxed cotton jersey T-shirt, in cm. '
              'body_chest is body circumference. flat_chest and flat_hem are half garment circumferences. '
              'shirt_length is high shoulder to hem; shoulder_span is across back shoulder seams; '
              'sleeve_length is shoulder to cuff; flat_sleeve_opening is flattened cuff width; '
              'finished_band_width is the folded neckband width. User will review estimates. '
              'Known sizes: ' + json.dumps(supplied))
    with genai.Client(api_key=key, http_options=types.HttpOptions(timeout=30000)) as client:
        result = client.models.generate_content(model=model, contents=prompt,
            config=types.GenerateContentConfig(response_mime_type='application/json',
                                               response_schema=schema, temperature=0))
    estimated = schema.model_validate_json(result.text or '').model_dump()
    return {'measurements': Measurements(unit='cm', **supplied, **estimated),
            'estimated_fields': missing}
