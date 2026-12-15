"""Validate inputs for the reference T-shirt."""
import argparse
from pathlib import Path
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field


class ShirtInput(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)


Cm = Annotated[float, Field(gt=0, le=300, allow_inf_nan=False)]


class Measurements(ShirtInput):
    unit: Literal["cm"]
    body_chest: Cm
    flat_chest: Cm
    flat_hem: Cm
    shirt_length: Cm
    shoulder_span: Cm
    sleeve_length: Cm
    flat_sleeve_opening: Cm
    finished_band_width: Cm


class ShirtStyle(ShirtInput):
    garment: Literal["t_shirt"]
    neckline: Literal["crew"]
    sleeve: Literal["short_set_in"]
    fabric: Literal["cotton_jersey"]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("measurements", type=Path)
    parser.add_argument("style", type=Path)
    parser.add_argument("--draft", type=Path, help="write a stitching-line SVG")
    parser.add_argument("--pdf", type=Path, help="write tiled A4 pattern")
    args = parser.parse_args()
    try:
        m = Measurements.model_validate_json(args.measurements.read_bytes())
        style = ShirtStyle.model_validate_json(args.style.read_bytes())
        if args.draft:
            from draft import generate
            generate(m, args.draft)
        if args.pdf:
            from printing import export_pdf
            export_pdf(m, args.pdf)
    except (OSError, ValueError) as error:
        parser.exit(1, f"{error}\n")
    ease = 2 * m.flat_chest - m.body_chest
    print(f"Valid {style.neckline}-neck T-shirt. Chest ease {ease:+.1f} cm.")


if __name__ == "__main__":
    main()
