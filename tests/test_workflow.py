"""Credential-free parser, preview and download regression tests."""
import os
import unittest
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

    def test_every_example_exports_without_credentials(self):
        self.assertEqual(len(self.examples), 4)
        for example in self.examples:
            with self.subTest(example=example['id']):
                response = self.client.post('/describe', json={'description': example['script']})
                self.assertEqual(response.status_code, 200, response.text)
                data = response.json()
                self.assertTrue(data['supported'])
                self.assertEqual(len(data['measurements']), 8)
                body = {'measurements': {'unit': 'cm', **data['measurements']}, 'attributes': data['attributes']}
                response = self.client.post('/preview', json=body)
                self.assertEqual(response.status_code, 200, response.text)
                svg = ElementTree.fromstring(response.content)
                self.assertEqual(len(svg.findall('{http://www.w3.org/2000/svg}polygon')), 4)
                ns = '{http://www.w3.org/2000/svg}'
                self.assertEqual(len(svg.findall(f"{ns}rect[@class='piece-frame']")), 4)
                dimensions = svg.findall(f"{ns}text[@class='edge-dimension']")
                self.assertEqual(len(dimensions), 21)
                point_labels = svg.findall(f"{ns}text[@class='point-label']")
                self.assertEqual(len(point_labels), 31)
                self.assertEqual(len({label.text for label in point_labels}), 31)
                for label in dimensions:
                    self.assertRegex(label.text, r'^[FBSN]-[A-Z]/[A-Z]: \d+\.\d{2} cm$')
                for format in ['svg', 'pdf']:
                    response = self.client.post('/pattern?format=' + format, json={**body, 'reviewed':True, 'fabric':'cotton_jersey'})
                    self.assertEqual(response.status_code, 200, response.text[:200])
                    self.assertIn('attachment', response.headers['content-disposition'])
                    self.assertTrue(response.content.startswith(b'%PDF-' if format == 'pdf' else b'<?xml'))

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
        for text in ['V-neck tee', 'hoodie shirt', 'long-sleeved T-shirt', 'polo shirt', 'raglan tee', 'dress']:
            with self.subTest(text=text):
                data = self.client.post('/describe', json={'description':text}).json()
                self.assertFalse(data['supported'])
                body = self.body()
                body['attributes'] = data['attributes']
                self.assertEqual(self.client.post('/pattern', json=body).status_code, 422)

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
        for path in ['/', '/static/style.css', '/static/app.js', '/health', '/docs']:
            self.assertEqual(self.client.get(path).status_code, 200)
        self.assertFalse(self.client.get('/health').json()['api_key_required'])
        self.assertEqual(self.client.post('/pattern?format=zip', json=self.body()).status_code, 422)


if __name__ == '__main__':
    unittest.main()
