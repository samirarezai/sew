"""Local photo analysis and reviewed pattern generation API."""
from pathlib import Path
import json
from tempfile import TemporaryDirectory
from typing import Literal

from fastapi import FastAPI, HTTPException, UploadFile
from fastapi.responses import Response, FileResponse
from fastapi.staticfiles import StaticFiles
from sizing import PartialMeasurements, suggest
from google.genai import errors
from pydantic import BaseModel, ValidationError, Field
from description import describe
from starlette.concurrency import run_in_threadpool

from analysis import Attributes, analyze, prepare_image
from draft import generate
from printing import export_pdf
from shirt import Measurements

app = FastAPI(title="T-shirt prototype")
static = Path(__file__).parent / 'static'
app.mount('/static', StaticFiles(directory=static), name='static')


@app.get('/examples')
def examples():
    return json.loads((Path(__file__).parent / 'examples' / 'scripts.json').read_text())


@app.get('/health')
def health():
    return {'status': 'ok', 'mode': 'description', 'api_key_required': False}


@app.get('/')
def form():
    return FileResponse(static / 'index.html')


@app.post('/measurements/suggest')
async def suggest_measurements(request: PartialMeasurements):
    try:
        return await run_in_threadpool(suggest, request)
    except RuntimeError as error:
        raise HTTPException(503, str(error)) from error
    except errors.APIError as error:
        raise HTTPException(429 if error.code == 429 else 502, 'Gemini unavailable. Retry or enter sizes manually.') from error
    except ValidationError as error:
        raise HTTPException(502, 'Gemini returned invalid measurements.') from error
    except ValueError as error:
        raise HTTPException(422, str(error)) from error


@app.post("/analyze")
async def analyze_photo(file: UploadFile):
    try:
        data = await file.read(10 * 1024 * 1024 + 1)
    finally:
        await file.close()
    try:
        prepare_image(data)
    except ValueError as error:
        raise HTTPException(422, str(error)) from error
    try:
        result = await run_in_threadpool(analyze, data)
    except RuntimeError as error:
        raise HTTPException(503, str(error)) from error
    except errors.APIError as error:
        code = 429 if error.code == 429 else 502
        raise HTTPException(code, "Photo provider unavailable. Retry or enter attributes manually.") from error
    except (ValidationError, ValueError) as error:
        raise HTTPException(502, "Photo provider returned invalid attributes. Review manually.") from error
    return {"attributes": result, "supported": result.supported(),
            "review_required": True, "fabric_confirmation_required": "cotton_jersey"}


class PatternRequest(BaseModel):
    measurements: Measurements
    attributes: Attributes
    reviewed: Literal[True]
    fabric: Literal["cotton_jersey"]


class PreviewRequest(BaseModel):
    measurements: Measurements
    attributes: Attributes


@app.post('/preview')
def preview(request: PreviewRequest):
    # A preview is not confirmation that the wearer reviewed the pattern.
    if not request.attributes.supported():
        raise HTTPException(422, 'Only crew-neck T-shirts with short set-in sleeves are supported.')
    try:
        with TemporaryDirectory() as directory:
            output = Path(directory) / 'preview.svg'
            generate(request.measurements, output)
            data = output.read_bytes()
    except ValueError as error:
        raise HTTPException(422, str(error)) from error
    return Response(data, media_type='image/svg+xml')


@app.post("/pattern")
def pattern(request: PatternRequest, format: Literal["svg", "pdf"] = "svg"):
    if not request.attributes.supported():
        raise HTTPException(422, "This draft supports a crew-neck T-shirt with short set-in sleeves.")
    try:
        with TemporaryDirectory() as directory:
            output = Path(directory) / f"shirt.{format}"
            if format == "svg":
                generate(request.measurements, output)
            else:
                export_pdf(request.measurements, output)
            data = output.read_bytes()
    except ValueError as error:
        raise HTTPException(422, str(error)) from error
    return Response(data, media_type="image/svg+xml" if format == "svg" else "application/pdf",
                    headers={"Content-Disposition": f'attachment; filename="shirt.{format}"'})


class DescriptionRequest(BaseModel):
    description: str = Field(min_length=1, max_length=2000)


@app.post('/describe')
async def describe_shirt(request: DescriptionRequest):
    try:
        return describe(request.description)
    except ValueError as error:
        raise HTTPException(422, str(error)) from error
