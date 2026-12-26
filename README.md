# Sew · From words to pattern

A working, credential-free T-shirt pattern studio. Write a plain-text shirt script, apply its measurements, review the form, preview the four pattern pieces, and download a tiled A4 PDF or full-scale SVG.

The supported garment is a **cotton jersey crew-neck T-shirt with short set-in sleeves**. The parser is deterministic: it reads explicit measurement names and style words, not arbitrary natural-language design instructions. No API key is needed for the web workflow. Scripts are never executed as code.

## Run locally

Use Python 3.12 (also selected by `.python-version` for deployment):

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m uvicorn app:app --reload
```

Open [the studio](http://127.0.0.1:8000). `api:app` remains compatible with earlier local and mobile instructions. There is no frontend build step.

## Try a script

Choose **Everyday tee**, **Roomy weekend**, **Short everyday tee**, or **Longline tee** in the page, then click **Apply script**. Each example supplies all eight fictional measurements. Selection changes the text only; applying a script overwrites the named measurements and preserves other entered values. Blank fields can also be filled with the everyday example.

```text
A cotton jersey crew-neck T-shirt with short set-in sleeves.
Body chest 92 cm, chest width 50 cm, hem width 50 cm,
shirt length 64 cm, shoulder span 41 cm, sleeve length 19 cm,
sleeve opening 16 cm, neckband width 1.5 cm.
```

Partial scripts work too:

```text
A crew-neck tee. Shirt length 72 cm, sleeve length 22 cm.
```

Fill the remaining fields manually. Unspecified neckline and sleeves default to crew and short set-in. Colors, decoration, and words such as “relaxed” do not change the geometry; explicit dimensions do. Unsupported styles are flagged for review and cannot generate a pattern until the selections are corrected. The text parser does not understand negations such as “not a V-neck”; state the desired design directly.

Measurements require explicit `cm` units; non-positive, over-300 cm, unitless named dimensions, and conflicting duplicate values are rejected. The 300 cm ceiling is an input guard, not a promise that every combination produces a usable pattern. Geometrically incompatible measurements are rejected during preview/export.

| Field / accepted label | How to measure |
| --- | --- |
| `body_chest` / body chest circumference | Around the wearer's fullest chest, tape level. |
| `flat_chest` / shirt chest width | Across the laid-flat reference shirt at the underarms. |
| `flat_hem` / shirt hem width | Across the flat bottom edge. |
| `shirt_length` / shirt length | High shoulder beside the neck to the finished hem. |
| `shoulder_span` / shoulder span | Across the back between shoulder seams. |
| `sleeve_length` / sleeve length | Shoulder seam to finished cuff. |
| `flat_sleeve_opening` / sleeve opening width | Across one flattened cuff. |
| `finished_band_width` / finished neckband width | Attachment seam to folded neck edge. |

Machine-style field names with underscores also work. See `examples/scripts.json` for all four complete scripts. Chest ease is `2 × flat_chest − body_chest`; body chest provides this comparison and does not directly set the draft width.

## Preview and downloads

1. Apply the script and review every measurement and style selection. Any edit clears confirmation and removes the old preview.
2. Preview the front, back, sleeve, and neckband stitching lines. Screen size is not print scale.
3. Confirm your review and cotton jersey fabric, then download:
   - **A4 PDF:** cutting lines, stitching lines, 1 cm seam allowances, 2 cm body/sleeve hems, no allowance at center folds, grain arrows, and a calibration page.
   - **SVG:** full-scale stitching lines only. Add cutting allowances separately.
4. Print the PDF at 100% / actual size and check both sides of its 10 cm square. Trim to the tile frames and tape matching rows/columns for each piece.
5. Cut front/back once each on the fold, sleeve twice mirrored, and one neckband strip. Add matching marks by hand. Baste and fit a sample before cutting your final fabric.

The block estimates shoulder slope, neck shape, armholes and sleeve caps. The neckband starts at 85% of neckline length; test stretch and recovery. Sleeve underarm edges can differ slightly: check against a traced reference and true them before cutting. These drafts have not been physically fit-tested. The web page keeps form data only for the current page session. Refreshing discards it.

## Deploy to Vercel

The root `vercel.json` selects FastAPI and includes `static/` and `examples/scripts.json` in the function bundle. Vercel uses `app.py` as the entry point. Leave the build command and output directory at their defaults. See [Vercel's FastAPI documentation](https://vercel.com/docs/frameworks/backend/fastapi).

1. Push this project to your Git repository and import it in Vercel, or run `vercel` from this directory if you use the CLI.
2. Set Vercel's Root Directory to the folder containing `vercel.json`, `app.py`, and `requirements.txt`.
3. Deploy a preview. No environment variables are required for the studio.
4. Open `/health`, then verify the home page, example loading, preview and both downloads on that deployment before publishing production.

`.vercelignore` excludes the virtual environment, local secrets, mobile project, generated output and tests. Keep `static/` and `examples/scripts.json` included: the app serves/reads these at runtime. Exports use temporary request-local files and return the bytes immediately; they do not require persistent writable storage. The repository has been prepared for deployment but deployment itself must still be verified on Vercel.

## API and optional Gemini features

Interactive API docs are at `/docs`.

| Endpoint | Purpose |
| --- | --- |
| `GET /health` | Credential-free studio health check. |
| `GET /examples` | Four complete example scripts. |
| `POST /describe` | Parse `{ "description": "…" }` into style and measurements. |
| `POST /preview` | SVG preview from measurements and attributes; no review confirmation needed. |
| `POST /pattern?format=pdf` | Reviewed PDF export (`format=svg` is also supported). |

Pattern requests include `measurements` with `unit: "cm"`, `attributes` (`garment`, `neckline`, `sleeve`), `reviewed: true`, and `fabric: "cotton_jersey"`. Preview requests include just measurements and attributes. Supported attributes are `t_shirt`, `crew`, and `short_set_in`.

The earlier `/analyze` photo and `/measurements/suggest` endpoints remain for compatibility, but the studio does not call or expose them. They require server-side `GEMINI_API_KEY` and `GEMINI_MODEL` if you later enable those features. See `.env.example`. `.env` is not loaded automatically. Photo analysis sends images to Gemini; suggestions send entered dimensions. No provider is contacted by describe, preview or export.

## Command-line drafting and verification

```sh
.venv/bin/python shirt.py examples/measurements.json examples/style.json
.venv/bin/python shirt.py examples/measurements.json examples/style.json --draft examples/draft.svg
.venv/bin/python shirt.py examples/measurements.json examples/style.json --pdf output/pdf/shirt-a4.pdf
.venv/bin/python -m unittest discover -s tests -v
node --check static/app.js
```

The regression suite covers every example through parsing, preview, PDF and SVG export with empty provider credentials, plus invalid units/dimensions, unsupported styles, review requirements, invalid geometry and routes.

The Flutter companion remains in `mobile/`; see [mobile setup](mobile/README.md). Vercel hosts the web app and Python API, not the Android/iOS application.

### Pattern dimensions and point references

Each piece has a rectangular frame, named boundary and construction points, and centimeter measurements on every stitching edge. Curved edges use sampled curve length, not endpoint distance. Prefixes identify front (`F`), back (`B`), sleeve (`S`), and neckband (`N`); for example `F-A/B` is the front neckline. Thin dashed construction guides show neck width, half shoulder, armhole depth, half chest, sleeve length, cap width/height, and the neckband fold. All values are derived from the existing draft geometry; they do not change the cut or add allowances to SVG. The same references appear in tiled PDFs. Scroll the preview to read labels at a larger size.
