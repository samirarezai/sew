# Sew · From words to pattern

A credential-free pattern studio with 184 dresses, 44 tees and 20 gathered skirts. Choose a design or write a script, review the sizes and download a single-page PDF, tiled A4 PDF, separate print-shop sheets or full-scale SVG.

Draft **cotton jersey T-shirts** with crew, scoop, boat, ballet or V-necks and short, three-quarter or long set-in sleeves. The parser is deterministic: it reads explicit measurement names and style words, not arbitrary natural-language design instructions. No API key is needed for the web workflow. Scripts are never executed as code.

## English and فارسی

The web studio starts in English. Select فارسی in the header for the right-to-left interface and Persian patterns. This browser remembers the choice. Both languages work in the script editor, including Persian digits and decimal separators.

```text
دامن چین‌دار. دور کمر ۷۲ سانتی‌متر، دور باسن ۹۶ سانتی‌متر، قد دامن ۵۵ سانتی‌متر، عرض پایین لباس ۷۲ سانتی‌متر.
```

The examples API includes Persian names, notes and scripts under `fa`. Add `lang=fa` to preview and pattern requests for Persian labels. Measurement keys and point identifiers are shared. The PDF renderer embeds DejaVu Sans for Persian (license in `static/DejaVu-LICENSE.txt`).

## Run locally

Use Python 3.12 (also selected by `.python-version` for deployment):

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m uvicorn app:app --reload
```

Open [the studio](http://127.0.0.1:8000). `api:app` remains compatible with earlier local and mobile instructions. There is no frontend build step.

## Try a script

Search 248 illustrated designs in English or Persian. Use **New only** to see the latest 128 designs. Combine it with the garment, sleeve, neckline and construction filters, or select the result range to jump to another page. Use the heart on a card to save it under **Favorites** in this browser. Browsing, changing views and saving favorites leave the current draft alone.

Use the magnifying glass to see the front and back on a model or as flat sketches. The detail view shows sample dimensions and sewing notes for that design, including panel widths before and after gathering. Browse the filtered results with the arrows or the left and right arrow keys. Escape returns to the gallery without changing the form.

Select a card or choose **Load script** in its detail view to load the text. Choose **Apply script** to use its fictional measurements. A partial script updates only the measurements it names for the same garment. You can also fill blank fields with example sizes.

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

Machine-style field names with underscores also work. The original 20 scripts live in `examples/scripts.json`. The 12 dress cuts and 15 finishes in `collection.py` generate 180 dress scripts. The same module adds 32 tee presets and 16 gathered skirts. Chest ease is `2 × flat_chest − body_chest`. Body chest provides this comparison and does not directly set the draft width.

## Skirts and dresses

- **Gathered skirt** uses `waist`, `hip`, `skirt_length` (including the 3 cm waistband) and `flat_hem` before gathering. Try “Cotton jersey skirt. Waist 82 cm, hip 106 cm, skirt length 78 cm, hem width 88 cm.” Cut two matching panels on the fold and one waistband on the fold. Use 2.5 cm elastic. Twice the hem width must clear the waist and hip by at least 4 cm.
- **Two-tier skirt** adds `upper_tier_length`, measured from the bottom of the waistband to the tier seam. Try “Two-tier skirt. Waist 78 cm, hip 104 cm, skirt length 74 cm, upper tier length 34 cm, hem width 108 cm.” The 3 cm waistband leaves 34 cm for the upper tier and 37 cm for the lower one. Each tier needs at least 5 cm. The flat upper width is the geometric mean of `(max(waist, hip) + 4) / 2` and `flat_hem`. The lower tier must be at least 10% wider. Cut each tier twice on the fold and the waistband once on the fold. Gather the lower panels to match the upper panels and hem only the bottom tier.
- **T-shirt dress** uses the tee fields plus `hip` and `hip_depth` (high shoulder to fullest hip). “Dress length” fills `shirt_length`. The side seams run straight from underarm to hem. The draft checks for at least 4 cm of hip ease.

For the API, use garment `skirt` with neckline and sleeve both `none`, or `dress` with a supported tee neckline and sleeve. The command-line interface remains tee-only.

## Model previews

Switch between **On models** and **Flat sketches** to compare the same designs on the current gallery page. **Women’s tees** and **Men’s tees** each include 16 presets. Both tee collections and every dress cut cover all 15 combinations of five necklines and three sleeve lengths. Applying a design uses the gallery view and fabric, keeping any fabric color, print or swatch you chose yourself.

In **Make it your size**, choose **Preview model** to see any garment on ten figures or as a flat sketch. Choose solid fabric, stripes, polka dots, gingham, wildflowers, leaves, pinstripes or diamonds. Flat sketches and illustrated figures share the draft’s default neck dimensions and shoulder drop. They respond to changes in the sleeve, shoulder, neckline and tier measurements. The relaxed neckband length affects the pattern, while the finished band width sets the width shown in the drawing. The front and back views use the selected fabric and appear in saved drafts and sketch SVGs. Changing the model leaves measurements, pattern geometry and review status unchanged. The drawings illustrate the style and cannot predict fit.

## Dress designer

- Choose a dress and apply its script. Change the neckline or select a sleeve preset to fill editable sample sleeve dimensions. Use **Resize** to adjust widths, then check the shoulder, sleeve, length and ease values against a reference garment.
- A plain dress flares from the underarm. Add `bodice_length` to draft a straight bodice and two gathered skirt panels. Add `upper_tier_length` for two tiers. The upper panel width is the geometric mean of flat chest and hem widths. Both joins have equal gathering ratios. Check the join height and waist clearance against your body before sewing.
- The front and back sketches are illustrations. Color and fabric prints only affect the sketch. A fabric swatch is cropped locally to a 160 px square. Saved drafts and sketch SVGs include that tile. The pattern API receives dimensions and style only.
- **Normal PDF** (`format=single`) is the default web download. All pieces share one large full-scale page. Choose **Tiled PDF** (`format=pdf`) for A4 home printing. This browser remembers the last format across drafts.
- Select **Print-shop PDF** (`format=plotter`) for two A4 guide pages followed by one custom-size sheet per piece. Confirm the printer can handle each sheet and check its 10 cm line at 100%.

## Fine-tune the shoulder, sleeve and neckline

Measure a well-fitting tee or dress laid flat. Use the optional controls in step 2 or add the measurements to a script. Measure to the stitching lines, excluding seam allowances.

- Measure shoulder drop and armhole depth vertically from the high shoulder beside the neckline to the shoulder tip and underarm level respectively. The estimates are 6.5% of shoulder span and 41% of flat chest width.
- Measure upper sleeve width across the finished sleeve at underarm level, including ease. This is half the finished circumference. The solver adjusts cap height to match this width and both armholes. If that combination is impossible, review the suggested range and sleeve length.
- Measure the full neck width between shoulder seams. Measure front and back neck depths down from the line connecting these points.
- Use the unstretched loop length of a tested neckband for the same fabric. The default is 85% of the neckline. Verify stretch and recovery with a sample.

Explicit values stay fixed during resizing. Applying a gallery preset clears them. The preview distinguishes entered, estimated and calculated dimensions. Export stops if checked stitching paths differ from their targets by more than 0.01 mm in the digital draft. The fashion illustration is approximate. Print at 100%, measure both sides of the calibration square and test the fit in similar fabric.

## Preview and downloads

1. Apply the script and review every measurement and style selection. Edits to the script, garment construction or measurements clear confirmation and remove the old preview.
2. Preview the stitching lines for the selected garment. Screen size is not print scale.
3. Confirm your review and cotton jersey fabric, then download:
   - **A4 PDF:** cutting lines, stitching lines, 1 cm seam allowances, 2 cm body/sleeve hems, no allowance at center folds, grain arrows, and a calibration page.
   - **SVG:** full-scale stitching lines only. Add cutting allowances separately.
4. Print the PDF at 100% / actual size and check both sides of its 10 cm square. Use the numbered map on page 2 and the neighboring page numbers on each tile. Trim to the tile frames and tape matching rows/columns for each piece.
5. For tees and dresses, cut front/back once each on the fold, sleeve twice mirrored, and one neckband strip. Transfer the single front and double back marks from the armhole and sleeve. Match the top mark to the shoulder seam. Baste and fit a sample before cutting your final fabric.

The block estimates neck shape and sleeve caps. Shoulder drop and armhole depth default to estimates unless measured. The neckband starts at 85% of neckline length; test stretch and recovery. The cuff is centered between the underarm endpoints to match seam lengths. The PDF mirrors the final 2 cm of the side outline across the hem fold so the turned allowance follows tapered and flared edges. These drafts have not been physically fit-tested. Use **My drafts** to save named copies in this browser. Opening a draft resets the review checkbox and preview. Refreshing discards unsaved edits. Delete saved drafts on shared computers.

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
| `GET /examples` | 248 scripts with parsed attributes and measurements. Recent additions include `new: true`. |
| `POST /describe` | Parse `{ "description": "…" }` into style and measurements. |
| `POST /preview` | SVG preview from measurements and attributes; no review confirmation needed. |
| `POST /pattern?format=pdf` | Reviewed A4 tiles. Other formats are `single`, `plotter` and `svg`. |

Pattern requests include `measurements` with `unit: "cm"`, `attributes` (`garment`, `neckline`, `sleeve`), `reviewed: true`, and `fabric: "cotton_jersey"`. Preview requests include just measurements and attributes. Choose `t_shirt`, a neckline of `crew`, `scoop`, `boat`, `ballet` or `v_neck`, and sleeves of `short_set_in`, `three_quarter_set_in` or `long_set_in`. Scoop necks widen the opening, deepen the front curve and recalculate the band. All sleeves use the same cap construction. Set the length and opening explicitly for your chosen sleeve, and check elbow and wrist clearance on a sample.

The earlier `/analyze` photo and `/measurements/suggest` endpoints remain for compatibility, but the studio does not call or expose them. They require server-side `GEMINI_API_KEY` and `GEMINI_MODEL` if you later enable those features. See `.env.example`. `.env` is not loaded automatically. Photo analysis sends images to Gemini; suggestions send entered dimensions. No provider is contacted by describe, preview or export.

## Command-line drafting and verification

```sh
.venv/bin/python shirt.py examples/measurements.json examples/style.json
.venv/bin/python shirt.py examples/measurements.json examples/style.json --draft examples/draft.svg
.venv/bin/python shirt.py examples/measurements.json examples/style.json --pdf output/pdf/shirt-a4.pdf
.venv/bin/python -m unittest discover -s tests -v
node --check static/app.js
node --check static/gallery.js
node --check static/sketches.js
node --test tests/test_models.js
```

The regression suite checks every example for matching English and Persian measurements, unique pattern outlines, preview, PDF and SVG export with empty provider credentials. It also covers invalid units and dimensions, unsupported styles, review requirements, invalid geometry and routes. When Node.js is available, the workflow suite renders every gallery design from both sides in both views. It checks for distinct flats, valid SVG references, translated notes and working measurement overrides. The Node tests also check front and back views of all three garment types on every figure.

The Flutter companion remains in `mobile/`; see [mobile setup](mobile/README.md). Vercel hosts the web app and Python API, not the Android/iOS application.

### Pattern dimensions and point references

Each piece has a rectangular frame, named boundary and construction points, and centimeter measurements on every stitching edge. Curved edges use sampled curve length, not endpoint distance. Prefixes identify front (`F`), back (`B`), sleeve (`S`), and neckband (`N`); for example `F-A/B` is the front neckline. Thin dashed construction guides show neck width, half shoulder, armhole depth, half chest, sleeve length, cap width/height, and the neckband fold. All values are derived from the existing draft geometry; they do not change the cut or add allowances to SVG. The same references appear in tiled PDFs. Zoom and scroll the preview to read labels at a larger size.
