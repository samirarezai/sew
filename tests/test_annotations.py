"""Check measured paths against the original stitching geometry."""
import unittest
from math import dist
from pathlib import Path

from annotations import annotations, path_length
from draft import generate
from shirt import Measurements


class AnnotationTests(unittest.TestCase):
    def test_edges_cover_entire_outline_and_curve_lengths(self):
        measurements = Measurements.model_validate_json(
            (Path(__file__).resolve().parents[1] / 'examples/measurements.json').read_bytes())
        for index, (_, points) in enumerate(generate(measurements, None)):
            prefix, corners, guides, labels = annotations(index, points)
            edge_labels = [text for _, _, text, kind in labels if kind == 'edge']
            measured = sum(float(text.split(': ')[1].split()[0]) for text in edge_labels)
            perimeter = path_length(points + points[:1])
            self.assertAlmostEqual(measured, perimeter, delta=.005*len(edge_labels))
            if index < 3:
                curve = float(edge_labels[0].split(': ')[1].split()[0])
                self.assertGreater(curve, dist(corners['A'], corners['B']))
            for text in edge_labels:
                endpoints = text.split(':')[0].removeprefix(prefix+'-').split('/')
                self.assertTrue(all(endpoint in corners for endpoint in endpoints))
