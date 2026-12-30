"""Credential-free parser, preview and download regression tests."""
import os
import json
import shutil
import subprocess
from pathlib import Path
import unittest
from collections import Counter
from unittest.mock import patch
from xml.etree import ElementTree

from fastapi.testclient import TestClient
from app import app


class WorkflowTests(unittest.TestCase):
    def setUp(self):
        self.env = patch.dict(os.environ, {'GEMINI_API_KEY': '', 'GEMINI_MODEL': ''})
        self.env.start()
        self.addCleanup(self.env.stop)
        self.client = TestClient(app)
        self.examples = self.client.get('/examples').json()

    def body(self):
        data = self.client.post('/describe', json={'description': self.examples[0]['script']}).json()
        return {'measurements': {'unit': 'cm', **data['measurements']},
                'attributes': data['attributes'], 'reviewed': True, 'fabric': 'cotton_jersey'}

    def test_gallery_collections(self):
        counts = Counter(item['attributes']['garment'] for item in self.examples)
        self.assertEqual(counts, {'dress': 184, 't_shirt': 44, 'skirt': 20})
        added = Counter(item['attributes']['garment'] for item in self.examples if item.get('new'))
        self.assertEqual(added, {'dress': 108, 't_shirt': 12, 'skirt': 8})
        self.assertEqual(len({item['id'] for item in self.examples}), len(self.examples))
        for key in ('name', 'script'):
            self.assertEqual(len({item[key] for item in self.examples}), len(self.examples))
            self.assertEqual(len({item['fa'][key] for item in self.examples}), len(self.examples))
        combinations = {(neck, sleeve) for neck in ('crew', 'scoop', 'boat', 'ballet', 'v_neck')
                        for sleeve in ('short_set_in', 'three_quarter_set_in', 'long_set_in')}
        for model in ('men', 'women'):
            tees = [item['attributes'] for item in self.examples if item.get('model') == model]
            self.assertEqual(len(tees), 16)
            self.assertEqual({tee['garment'] for tee in tees}, {'t_shirt'})
            self.assertEqual({(tee['neckline'], tee['sleeve']) for tee in tees}, combinations)
        from collection import CUTS
        for cut, *_ in CUTS:
            styles = [item['attributes'] for item in self.examples
                      if item['attributes']['garment'] == 'dress' and item['name'].partition(' ')[2] == cut.lower()]
            self.assertEqual({(style['neckline'], style['sleeve']) for style in styles}, combinations, cut)

    @unittest.skipUnless(shutil.which('node'), 'Node.js required to render the gallery')
    def test_all_gallery_views(self):
        subprocess.run(['node', str(Path(__file__).with_name('check_gallery.js'))],
                       input=json.dumps(self.examples), text=True, check=True)

    def test_tiered_skirt_scripts(self):
        for script in ('Two-tier skirt. Upper tier length 24 cm.',
                       'دامن دوطبقه. قد طبقه بالا ۲۴ سانتی‌متر.'):
            data = self.client.post('/describe', json={'description': script}).json()
            self.assertEqual(data['attributes']['garment'], 'skirt')
            self.assertEqual(data['measurements'], {'upper_tier_length': 24})
        for script in ('A tiered skirt.', 'دامن دوطبقه', 'Skirt. Upper tier length 19 inches.'):
            self.assertEqual(self.client.post('/describe', json={'description': script}).status_code, 422)

    def test_every_example_exports_without_credentials(self):
        patterns = {}
        for example in self.examples:
            with self.subTest(example=example['id']):
                response = self.client.post('/describe', json={'description': example['script']})
                self.assertEqual(response.status_code, 200, response.text)
                data = response.json()
                self.assertTrue(data['supported'])
                garment = data['attributes']['garment']
                skirt = garment == 'skirt'
                extra = sum(k in data['measurements'] for k in ('bodice_length', 'upper_tier_length'))
                self.assertEqual(len(data['measurements']), extra + {'skirt':4, 'dress':10, 't_shirt':8}[garment])
                body = {'measurements': {'unit': 'cm', **data['measurements']}, 'attributes': data['attributes']}
                response = self.client.post('/preview', json=body)
                self.assertEqual(response.status_code, 200, response.text)
                svg = ElementTree.fromstring(response.content)
                ns = '{http://www.w3.org/2000/svg}'
                outlines = tuple(piece.attrib['points'] for piece in svg.findall(f'{ns}polygon'))
                self.assertEqual(len(outlines), (2 if skirt else 4) + extra)
                self.assertTrue(outlines not in patterns, f"Duplicate pattern of {patterns.get(outlines)}")
                patterns[outlines] = example['id']
                self.assertEqual(len(svg.findall(f"{ns}rect[@class='piece-frame']")), (2 if skirt else 4) + extra)
                dimensions = svg.findall(f"{ns}text[@class='edge-dimension']")
                self.assertEqual(len(dimensions), (8 if skirt else 21) + 4*extra)
                point_labels = svg.findall(f"{ns}text[@class='point-label']")
                self.assertEqual(len(point_labels), (10 if skirt else 31) + 4*extra)
                self.assertEqual(len({label.text for label in point_labels}), len(point_labels))
                for label in dimensions:
                    self.assertRegex(label.text, r'^[FBSNPWUL]-[A-Z]/[A-Z]: \d+\.\d{2} cm$')
                for format in ['svg', 'pdf', 'plotter', 'single']:
                    response = self.client.post('/pattern?format=' + format, json={**body, 'reviewed':True, 'fabric':'cotton_jersey'})
                    self.assertEqual(response.status_code, 200, response.text[:200])
                    if format == 'single':
                        self.assertEqual(response.headers['content-type'], 'application/pdf')
                        self.assertEqual(response.content.count(b'/Type /Page\n'), 1)
                    self.assertIn('attachment', response.headers['content-disposition'])
                    self.assertTrue(response.content.startswith(b'%PDF-' if format != 'svg' else b'<?xml'))

    def test_measured_fit_preview(self):
        scripts = [
            'T-shirt. Upper sleeve width 16.5 cm, neck width 17 cm, front neck depth 10 cm, back neck depth 3 cm, neckband length 40 cm.',
            'تی‌شرت. عرض بازوی آستین ۱۶٫۵ سانتی‌متر، عرض یقه ۱۷ سانتی‌متر، گودی یقه جلو ۱۰ سانتی‌متر، گودی یقه پشت ۳ سانتی‌متر، طول نوار یقه ۴۰ سانتی‌متر.',
        ]
        for text in scripts:
            data = self.client.post('/describe',json={'description':text}).json()
            self.assertEqual(len(data['measurements']),5)
            body = self.body()
            body['measurements'].update(data['measurements'])
            response = self.client.post('/preview',json=body)
            self.assertEqual(response.status_code,200)
            report = json.loads(response.headers['X-Pattern-Checks'])
            self.assertLessEqual(report['max_error_mm'],.01)
            for key,value in data['measurements'].items():
                self.assertAlmostEqual(report['actual'][key],value)

    def test_persian_examples_match_english(self):
        for example in self.examples:
            with self.subTest(example=example['id']):
                parsed = self.client.post('/describe', json={'description':example['fa']['script']}).json()
                self.assertEqual(parsed['attributes'], example['attributes'])
                self.assertEqual(parsed['measurements'], example['measurements'])

    def test_persian_outputs(self):
        body = self.body()
        preview = self.client.post('/preview?lang=fa', json=body)
        self.assertIn('جلو', preview.text)
        self.assertIn('Front', self.client.post('/preview', json=body).text)
        for fmt in ('pdf','single','plotter'):
            pdf = self.client.post(f'/pattern?format={fmt}&lang=fa', json=body)
            self.assertEqual(pdf.status_code, 200)
            self.assertIn(b'DejaVuSans', pdf.content)
        self.assertEqual(self.client.post('/pattern?lang=de', json=body).status_code, 422)

    def test_tiered_construction(self):
        from draft import generate
        from shirt import DressMeasurements
        item = next(item for item in self.examples if item['id'] == 'willow-prairie')
        m = DressMeasurements(unit='cm', **item['measurements'])
        pieces = generate(m, None, 'v_neck')
        heights = [pieces[i][1][-1][1] for i in (0, 4, 5)]
        self.assertEqual(sum(heights), m.shirt_length)
        self.assertEqual(pieces[0][1][-2][0], m.flat_chest/2)
        self.assertEqual(pieces[-1][1][1][0], m.flat_hem/2)
        for bad in [{'bodice_length': 75}, {'upper_tier_length': 95}, {'flat_hem': 55}]:
            with self.assertRaises(ValueError):
                generate(m.model_copy(update=bad), None)

    def test_scoop_changes_body_and_band_but_preserves_sleeve(self):
        body = self.body()
        outlines = []
        for neckline in ('crew', 'scoop'):
            body['attributes']['neckline'] = neckline
            svg = self.client.post('/pattern?format=svg', json=body)
            pieces = ElementTree.fromstring(svg.content).findall('{http://www.w3.org/2000/svg}polygon')
            outlines.append([piece.attrib['points'] for piece in pieces])
        crew, scoop = outlines
        self.assertNotEqual(crew[0], scoop[0])
        self.assertNotEqual(crew[1], scoop[1])
        self.assertEqual(crew[2], scoop[2])
        self.assertNotEqual(crew[3], scoop[3])

    def test_sleeve_styles(self):
        for phrase, expected in [('long-sleeved', 'long_set_in'), ('3/4 sleeves', 'three_quarter_set_in'),
                                 ('three-quarter set-in sleeves', 'three_quarter_set_in')]:
            data = self.client.post('/describe', json={'description': f'Scoop-neck tee, {phrase}'}).json()
            self.assertTrue(data['supported'])
            self.assertEqual(data['attributes']['neckline'], 'scoop')
            self.assertEqual(data['attributes']['sleeve'], expected)

    def test_description_rejects_invalid_dimensions(self):
        for text in ['tee chest width -50 cm', 'tee sleeve length 0 cm', 'tee shirt length 301 cm',
                     'tee chest width 20 inches', 'tee chest width 50',
                     'tee chest width 50 cm, flat chest 55 cm', '   ']:
            with self.subTest(text=text):
                self.assertEqual(self.client.post('/describe', json={'description':text}).status_code, 422)

    def test_named_fields_do_not_overlap(self):
        data = self.client.post('/describe', json={'description':'T-shirt sleeve length 19 cm, shirt length 64 cm, finished_band_width 1.5 cm'}).json()
        self.assertEqual(data['measurements'], {'sleeve_length':19, 'shirt_length':64, 'finished_band_width':1.5})

    def test_unsupported_styles(self):
        for text in ['square-neck tee', 'hoodie shirt', 'sleeveless T-shirt', 'polo shirt', 'raglan tee', 'wrap dress', 'pencil skirt']:
            with self.subTest(text=text):
                data = self.client.post('/describe', json={'description':text}).json()
                self.assertFalse(data['supported'])
                body = self.body()
                body['attributes'] = data['attributes']
                self.assertEqual(self.client.post('/pattern', json=body).status_code, 422)

    def test_skirt_and_dress_clearance(self):
        for kind, invalid in [('dress', {'hip':200}), ('dress', {'hip_depth':10}),
                              ('skirt', {'skirt_length':3}), ('skirt', {'flat_hem':40})]:
            item = next(e for e in self.examples if e['attributes']['garment'] == kind)
            body = {'measurements': {'unit':'cm', **item['measurements'], **invalid},
                    'attributes':item['attributes']}
            self.assertEqual(self.client.post('/preview', json=body).status_code, 422)
            body['measurements'] = self.body()['measurements']
            self.assertEqual(self.client.post('/preview', json=body).status_code, 422)

    def test_review_and_fabric_required(self):
        for key, value in [('reviewed',False), ('fabric','woven')]:
            body = self.body()
            body[key] = value
            self.assertEqual(self.client.post('/pattern', json=body).status_code, 422)

    def test_invalid_geometry_and_measurements(self):
        for key, value in [('shoulder_span',200), ('sleeve_length',1), ('flat_chest',0), ('shirt_length',1000000)]:
            body = self.body()
            body['measurements'][key] = value
            self.assertEqual(self.client.post('/pattern', json=body).status_code, 422)

    def test_routes_and_assets(self):
        for path in ['/', '/static/style.css', '/static/app.js', '/static/measure-help.js',
                     '/static/models.js', '/static/gallery.js', '/static/i18n.js',
                     '/static/spool.svg', '/static/sewing-kit.svg', '/health', '/docs']:
            self.assertEqual(self.client.get(path).status_code, 200)
        self.assertFalse(self.client.get('/health').json()['api_key_required'])
        self.assertEqual(self.client.post('/pattern?format=zip', json=self.body()).status_code, 422)


if __name__ == '__main__':
    unittest.main()
