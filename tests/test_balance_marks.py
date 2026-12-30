"""Proportional neckband marks and matching join marks on all sample blocks."""
from math import dist
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from xml.etree import ElementTree

from annotations import balance_marks, path_length
from api import PreviewRequest, examples
from draft import generate
from printing import joining_note
from print_fa import COPY
from verification import verify_draft


class BalanceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.designs = {item["id"]: PreviewRequest(
            attributes=item["attributes"], measurements={"unit": "cm", **item["measurements"]})
            for item in examples()}

    def test_registration_marks_on_all_designs(self):
        for name, request in self.designs.items():
            with self.subTest(design=name):
                m, neck = request.measurements, request.attributes.neckline
                skirt = request.attributes.garment == 'skirt'
                pieces = generate(m, None, neck)
                marks = [list(balance_marks(i, pieces, skirt, neck)) for i in range(len(pieces))]
                self.assertIn(joining_note(m), COPY)
                for group in marks:
                    for start, end in group:
                        self.assertAlmostEqual(dist(start, end), .6)

                # Long band edges fold onto each other. Shoulders are positioned
                # by walking the neckline, starting at CF for V and CB otherwise.
                band_index = len(pieces)-1 if skirt else 3
                band = pieces[band_index][1]
                upper = [x for (x,y), _ in marks[band_index] if y == 0]
                lower = [x for (x,y), _ in marks[band_index] if y == band[2][1]]
                self.assertEqual(len(upper), 4)
                self.assertEqual(upper, lower)
                self.assertAlmostEqual(upper[1]+upper[2], band[1][0])
                self.assertAlmostEqual(upper[0]+upper[3], band[1][0])
                if skirt:
                    self.assertAlmostEqual(upper[0], band[1][0]/4)
                    self.assertAlmostEqual(upper[0], marks[0][0][0][0])
                    panels = pieces[:-1]
                    panel_marks = marks[:-1]
                else:
                    front, back = (path_length(p[:(len(p)-2)//2]) for _, p in pieces[:2])
                    ratio = band[1][0]/(2*(front+back))
                    self.assertAlmostEqual(upper[0]/ratio, front if neck == 'v_neck' else back)
                    panels, panel_marks = pieces[4:], marks[4:]
                    for body in marks[:2]:
                        self.assertEqual(len(body), int(bool(panels)))
                        if panels:
                            self.assertEqual(body[0][0], (m.flat_chest/4, m.bodice_length))

                for i, (_, points) in enumerate(panels):
                    self.assertEqual(panel_marks[i][0][0], (points[1][0]/2, 0))
                    if i < len(panels)-1:
                        self.assertEqual(panel_marks[i][1][0], (points[1][0]/2, points[2][1]))
                    else:
                        self.assertEqual(len(panel_marks[i]), 1)  # No gathering tick on a hem.

    def test_neckband_override_and_bilingual_assembly_notes(self):
        request = self.designs['willow-prairie']
        m = request.measurements.model_copy(update={'neckband_length': 40.2})
        pieces = generate(m, None, 'v_neck')
        front = pieces[0][1]
        back = pieces[1][1]
        a, b = [path_length(p[:(len(p)-2)//2]) for p in (front, back)]
        marks = list(balance_marks(3, pieces, False, 'v_neck'))
        self.assertAlmostEqual(marks[0][0][0], 40.2*a/(2*(a+b)))
        with TemporaryDirectory() as directory:
            output = Path(directory)/'preview.svg'
            for lang, text in [('en','Overlap ends'), ('fa','وسط جلو')]:
                report = generate(m, output, 'v_neck', lang=lang)
                root = ElementTree.parse(output)
                notes = root.findall(".//*[@class='assembly-note']")
                self.assertEqual(len(notes), 3)
                self.assertIn(text, notes[0].text)
                self.assertEqual(len(root.findall(".//*[@class='balance-mark']")), 13)
                self.assertAlmostEqual(report['actual']['upper_tier_width'], (m.flat_chest*m.flat_hem)**.5, places=4)
                self.assertEqual(report['actual']['lower_tier_length'], m.shirt_length-m.bodice_length-m.upper_tier_length)

    def test_join_verification_rejects_mismatched_gathers(self):
        for name, index, error in [('hazel-empire', 4, 'panel_join'),
                                   ('willow-prairie', 4, 'upper_join'),
                                   ('willow-prairie', 5, 'lower_join')]:
            m = self.designs[name].measurements
            pieces = generate(m, None)
            if name == 'hazel-empire':
                result = verify_draft(pieces, m)['actual']
                self.assertAlmostEqual(result['gathered_skirt_length'], m.shirt_length-m.bodice_length)
            panel = pieces[index][1]
            panel[1] = (panel[1][0]+.1, 0)
            with self.assertRaisesRegex(ValueError, error):
                verify_draft(pieces, m)

    def test_waistband_fit_is_distinct_from_lower_tier_gathers(self):
        for name in ('jasmine-tiered-midi', 'meadow-midi'):
            m = self.designs[name].measurements
            self.assertIn('without gathering', joining_note(m))
            self.assertIn('بدون چین', COPY[joining_note(m)])
            pieces = generate(m, None)
            band = pieces[-1][1]
            band[2] = (band[2][0]+.1, band[2][1])
            with self.assertRaisesRegex(ValueError, 'waistband_inner'):
                verify_draft(pieces, m)
