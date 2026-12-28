"""Two-tier skirts use a separate waistband and one hem allowance."""
from math import sqrt
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch
from xml.etree import ElementTree

from draft import generate
from printing import cutting_outline, export_pdf
from shirt import SkirtMeasurements
from verification import verify_draft


class TieredSkirtTests(unittest.TestCase):
    def setUp(self):
        self.m = SkirtMeasurements(unit='cm', waist=72, hip=96, skirt_length=70,
                                   flat_hem=98, upper_tier_length=40)

    def test_panels_waistband_and_finished_length(self):
        for waist in (72, 108):
            with self.subTest(waist=waist):
                m = self.m.model_copy(update={'waist': waist})
                pieces = generate(m, None)
                upper, lower, band = [points for _, points in pieces]
                width = sqrt((max(m.waist, m.hip)+4)/2 * m.flat_hem)
                self.assertEqual(upper[2], (width/2, 40))
                self.assertEqual(lower[2], (49, 27))
                self.assertEqual(band[2], (width, 6))
                actual = verify_draft(pieces, m)['actual']
                self.assertEqual(actual['skirt_length'], 70)
                self.assertAlmostEqual(actual['upper_tier_width'], width, places=4)
                self.assertAlmostEqual(actual['waistband'], 2*width, places=4)
                self.assertEqual(actual['lower_tier_length'], 27)

    def test_length_and_gathering_boundaries(self):
        # 50 cm of minimum flat clearance gives an exact 55 cm upper tier
        # when the lower tier is 60.5 cm (10% wider).
        valid = self.m.model_copy(update={'skirt_length': 13, 'upper_tier_length': 5, 'flat_hem': 60.5})
        self.assertEqual(generate(valid, None)[0][1][2], (27.5, 5))
        decimal = valid.model_copy(update={'hip': 92, 'flat_hem': 58.08, 'skirt_length': 16.9,
                                           'upper_tier_length': 8.9})
        self.assertAlmostEqual(generate(decimal, None)[1][1][2][1], 5)
        for change in ({'upper_tier_length': 4.99}, {'upper_tier_length': 5.01},
                       {'flat_hem': 60.49}, {'skirt_length': 12.99}):
            with self.subTest(change=change), self.assertRaises(ValueError):
                generate(valid.model_copy(update=change), None)

    def test_shifted_join_rejected(self):
        pieces = generate(self.m, None)
        lower = pieces[1][1]
        lower[1] = (lower[1][0] - .1, 0)
        with self.assertRaisesRegex(ValueError, 'lower_join'):
            verify_draft(pieces, self.m)

    def test_svg_and_pdf_roles(self):
        with TemporaryDirectory() as directory:
            svg, pdf = Path(directory)/'skirt.svg', Path(directory)/'skirt.pdf'
            for lang in ('en', 'fa'):
                with self.subTest(lang=lang):
                    generate(self.m, svg, lang=lang)
                    root = ElementTree.parse(svg)
                    labels = root.findall(".//*[@class='point-label']")
                    self.assertEqual([p.text for p in labels if p.text.endswith('-A')], ['U-A', 'L-A', 'W-A'])
                    guides = root.findall(".//*[@class='guide-dimension']")
                    self.assertEqual(len(guides), 1)
                    self.assertIn('W-E/F', guides[0].text)
                    with patch('printing.cutting_outline', wraps=cutting_outline) as outline:
                        export_pdf(self.m, pdf, plotter=True, lang=lang)
                    # All three pieces go on a fold. Only the lower tier needs a 2 cm hem.
                    self.assertEqual([call.args[1:] for call in outline.call_args_list],
                                     [(True, False), (True, True), (True, False)])
                    self.assertEqual(pdf.read_bytes().count(b'/Type /Page\n'), 5)
