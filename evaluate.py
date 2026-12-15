"""Score labeled photos. Each call sends a photo to the configured Gemini model."""
import argparse
import csv
from pathlib import Path

from analysis import Attributes, analyze

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("labels", type=Path)
args = parser.parse_args()
with args.labels.open(newline="") as file:
    rows = list(csv.DictReader(file))
if not rows:
    parser.error("Add labeled photos to the CSV before evaluating.")
correct = dict.fromkeys(Attributes.model_fields, 0)
failures = 0
for row in rows:
    expected = Attributes.model_validate({key: row[key] for key in correct})
    try:
        actual = analyze((args.labels.parent / row["image"]).read_bytes())
    except Exception as error:
        failures += 1
        print(f'{row["image"]}: failed ({type(error).__name__})')
        continue
    for key in correct:
        correct[key] += getattr(expected, key) == getattr(actual, key)
for key, count in correct.items():
    print(f"{key}: {count}/{len(rows)} correct (failures count as incorrect)")
print(f"Provider or file failures: {failures}")
