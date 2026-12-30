"""Measure final stitching paths in cm independently of the drafting formulas."""
from math import dist, isfinite
from shapely.geometry import Polygon
from annotations import path_length
from shirt import SkirtMeasurements

TOLERANCE_CM = .001  # 0.01 mm in the generated coordinates, before printing.


def verify_draft(pieces, m):
    for name, pts in pieces:
        if not Polygon(pts).is_valid:
            raise ValueError(f"Check the measurements. Invalid outline for {name}.")
    errors = []
    actual = {}

    def check(name, value, expected):
        if not isfinite(value):
            raise ValueError(f"Invalid dimension: {name}.")
        actual[name] = round(value, 4)
        if expected is not None:
            error = abs(value-expected)
            if error > TOLERANCE_CM:
                raise ValueError(f"Pattern mismatch for {name}: {value:.3f} vs {expected:.3f} cm.")
            errors.append(error)

    def check_panels(panels, top_width, length):
        """Check both joining edges and both side seams on each unfolded tier."""
        if m.upper_tier_length is not None:
            upper, lower = panels
            check('upper_tier_width', 2*dist(*upper[-2:]), (top_width*m.flat_hem)**.5)
            check('upper_tier_length', dist(upper[0], upper[-1]), m.upper_tier_length)
            check('lower_tier_length', dist(lower[0], lower[-1]), length - m.upper_tier_length)
            names = ('upper', 'lower')
        else:
            names = ('panel',)
        for name, panel in zip(names, panels):
            check(name+'_join', dist(*panel[:2]), dist(*panel[-2:]))
            check(name+'_side', dist(*panel[1:3]), dist(panel[0], panel[-1]))

    if isinstance(m, SkirtMeasurements):
        *panels, band = (pts for _, pts in pieces)
        check('flat_hem', 2*dist(*panels[-1][-2:]), m.flat_hem)
        check('waistband', 2*dist(*band[:2]), 4*dist(*panels[0][:2]))
        check('waistband_inner', 2*dist(*band[-2:]), 4*dist(*panels[0][:2]))
        check('waistband_height', dist(*band[1:3])/2, 3)
        lengths = [dist(p[0], p[-1]) for p in panels]
        check('skirt_length', sum(lengths) + dist(*band[1:3])/2, m.skirt_length)
        check_panels(panels, (max(m.waist, m.hip)+4)/2, m.skirt_length-3)
    else:
        front, back, sleeve, band, *tiers = [pts for _,pts in pieces]
        split = (len(front)-2)//2
        apex = (len(sleeve)-3)//2
        check('front_cap', path_length(sleeve[:apex+1]), path_length(front[split:-2]))
        check('back_cap', path_length(sleeve[apex:-2]), path_length(back[split:-2]))
        check('underarm', dist(sleeve[0], sleeve[-1]), dist(sleeve[-3], sleeve[-2]))
        check('side', dist(front[-3], front[-2]), dist(back[-3], back[-2]))
        check('shoulder', dist(*front[split-1:split+1]), dist(*back[split-1:split+1]))
        check('flat_bicep', dist(sleeve[0], sleeve[-3])/2, m.flat_bicep)
        check('flat_sleeve_opening', dist(*sleeve[-2:])/2, m.flat_sleeve_opening)
        check('sleeve_length', sleeve[-1][1]-sleeve[apex][1], m.sleeve_length)
        check('neck_width', front[split-1][0]*2, m.neck_width)
        check('front_neck_depth', front[0][1], m.front_neck_depth)
        check('back_neck_depth', back[0][1], m.back_neck_depth)
        neckline = 2*(path_length(front[:split])+path_length(back[:split]))
        check('neckline', neckline, None)
        check('neckband_length', dist(*band[:2]), m.neckband_length or neckline*.85)
        check('neckband_inner', dist(*band[-2:]), dist(*band[:2]))
        check('finished_band_width', dist(*band[1:3])/2, m.finished_band_width)
        check('shoulder_span', 2*front[split][0], m.shoulder_span)
        check('shoulder_drop', front[split][1], m.shoulder_drop)
        check('armhole_depth', front[-3][1], m.armhole_depth)
        check('flat_chest', front[-3][0]*2, m.flat_chest)
        check('flat_hem', 2*dist(*(tiers or [front])[-1][-2:]), m.flat_hem)
        check('shirt_length', front[-1][1]+sum(t[-1][1] for t in tiers), m.shirt_length)
        if tiers:
            check('bodice_length', front[-1][1], m.bodice_length)
            check('front_join', 2*dist(*front[-2:]), m.flat_chest)
            check('back_join', 2*dist(*back[-2:]), m.flat_chest)
            skirt_length = m.shirt_length - m.bodice_length
            check_panels(tiers, m.flat_chest, skirt_length)
            if len(tiers) == 1:
                check('gathered_skirt_length', dist(tiers[0][0], tiers[0][-1]), skirt_length)
    return dict(checks=len(errors), max_error_mm=round(max(errors)*10, 6), actual=actual)
