"""Physical dimensions are in cm. Verify geometry before rounding labels."""
import unittest
from math import dist
from tempfile import TemporaryDirectory
from pathlib import Path
from xml.etree import ElementTree as ET

from shapely.geometry import Polygon, LineString, Point
from api import examples, PreviewRequest
from annotations import annotations, match_marks, path_length
from draft import generate
from verification import verify_draft
from printing import cutting_outline
from shirt import Measurements


class PrecisionTests(unittest.TestCase):
    def test_sleeve_and_body_matches(self):
        for item in examples():
            if item['attributes'].garment == 'skirt':
                continue
            with self.subTest(item=item['id']):
                m = PreviewRequest(attributes=item['attributes'], measurements={'unit':'cm', **item['measurements']}).measurements
                pieces = generate(m, None, item['attributes'].neckline)
                sleeve = pieces[2][1]
                self.assertAlmostEqual(dist(sleeve[0], sleeve[-1]), dist(sleeve[-3], sleeve[-2]), places=8)
                self.assertAlmostEqual(dist(*sleeve[-2:]), 2*m.flat_sleeve_opening)
                self.assertAlmostEqual(sleeve[-1][1], m.sleeve_length)
                self.assertEqual(len(list(match_marks(2, sleeve))), 4)
                apex = (len(sleeve)-3)//2
                caps = (sleeve[apex::-1], sleeve[apex:-2])
                marks = list(match_marks(2, sleeve))[1:]
                for i, cap in enumerate(caps):
                    body = pieces[i][1]
                    arm = body[(len(body)-2)//2:-2]
                    self.assertAlmostEqual(path_length(cap), path_length(arm), places=8)
                    self.assertAlmostEqual(arm[-1][0]*2, m.flat_chest)
                    body_marks = list(match_marks(i, body))
                    self.assertEqual(len(body_marks), i+1)
                    for (a,_), (b,_) in zip(body_marks, marks[i:]):
                        self.assertAlmostEqual(LineString(arm).project(Point(a)),
                                               LineString(cap).project(Point(b)), places=8)

    def test_measured_sleeve_and_neck(self):
        m = Measurements.model_validate_json(Path('examples/measurements.json').read_bytes())
        for width in [15.75, 16.4, 18]:
            custom = m.model_copy(update=dict(flat_bicep=width, neck_width=17.1, front_neck_depth=10.2,
                                              back_neck_depth=3.1, neckband_length=41.3))
            for style in ['crew', 'scoop', 'boat', 'ballet', 'v_neck']:
                pieces = generate(custom, None, style)
                sleeve = pieces[2][1]
                self.assertAlmostEqual(sleeve[-3][0]-sleeve[0][0], 2*width, places=7)
                self.assertAlmostEqual(pieces[3][1][1][0],41.3)
                self.assertEqual(pieces[0][1][0][1],10.2)
                self.assertEqual(pieces[1][1][0][1],3.1)
                self.assertLess(verify_draft(pieces, custom)['max_error_mm'],.01)
        for invalid in [dict(neck_width=50), dict(front_neck_depth=30), dict(neckband_length=90),
                        dict(flat_bicep=40), dict(flat_bicep=2)]:
            with self.assertRaises(ValueError):
                generate(m.model_copy(update=invalid), None)

    def test_verifier_rejects_shifted_seams(self):
        m = Measurements.model_validate_json(Path('examples/measurements.json').read_bytes())
        pieces = generate(m,None)
        sleeve = pieces[2][1]
        x,y = sleeve[-1]
        sleeve[-1] = (x,y+.05)
        with self.assertRaisesRegex(ValueError, 'underarm'):
            verify_draft(pieces,m)

    def test_folded_hem_is_mirrored(self):
        for points, fold in [
            ([(0,0),(20,0),(32,47),(0,47)], True),
            ([(-18,0),(18,0),(10,48),(-10,48)], False),
        ]:
            cut = cutting_outline(Polygon(points), fold, True)
            bottom = points[-1][1]
            self.assertAlmostEqual(cut.bounds[3], bottom+2)
            if fold:
                self.assertAlmostEqual(cut.bounds[0],0)
            for distance in (.1,1,1.99):
                def edges(y):
                    return cut.intersection(LineString([(-100,y),(100,y)])).bounds[::2]
                for a,b in zip(edges(bottom-distance),edges(bottom+distance)):
                    self.assertAlmostEqual(a,b,places=8)

    def test_custom_measurements_reach_svg(self):
        m = Measurements.model_validate_json(Path('examples/measurements.json').read_bytes())
        m = m.model_copy(update=dict(armhole_depth=22.35, shoulder_drop=3.16))
        with TemporaryDirectory() as directory:
            path = Path(directory)/'test.svg'
            generate(m,path)
            root = ET.parse(path).getroot()
            width, height = map(float,root.get('viewBox').split()[2:])
            self.assertEqual((width,height),tuple(float(root.get(k)[:-2]) for k in ('width','height')))
            points = [tuple(map(float,p.split(','))) for p in root.find('{*}polygon').get('points').split()]
            corners = annotations(0,points)[1]
            self.assertAlmostEqual(corners['C'][1]-corners['B'][1],3.16)
            self.assertAlmostEqual(corners['D'][1]-corners['B'][1],22.35)
            self.assertEqual(len(root.findall(".//*[@class='match-mark']")),7)
        with self.assertRaises(ValueError):
            generate(m.model_copy(update=dict(shoulder_drop=23)),None)
