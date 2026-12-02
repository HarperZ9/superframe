# SPDX-FileCopyrightText: 2026 Zain Dana Harper
# SPDX-License-Identifier: MIT
"""The 3D vocal tract solver: a straight duct closed at one end rings at (2n - 1) c / 4L, and the recorded runs
in four MRI tract meshes (data/tract3d_dvtd.json, made by page/tract3d_run.py) meet the measured resonances."""
import json
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from daw import tract3d as T  # noqa: E402

DATA = Path(__file__).resolve().parents[1] / "data" / "tract3d_dvtd.json"


def duct(cells=34, h=0.005, seconds=0.06):
    mask = np.zeros((5, 5, cells + 2), bool)
    mask[1:4, 1:4, 1:cells + 1] = True
    opening = np.zeros_like(mask)
    opening[1:4, 1:4, cells] = True
    src = (np.array([2]), np.array([2]), np.array([1]))
    return T.run(mask, opening, h, c=345.0, seconds=seconds, probe=(2, 2, cells - 2), src=src), (cells - 0.5) * h


def test_a_closed_open_duct_rings_at_odd_quarter_waves():
    (fs, x, pulse), length = duct()
    want = [(2 * k - 1) * 345.0 / (4 * length) for k in (1, 2, 3, 4)]
    assert np.allclose(T.resonances(fs, x, pulse), want, rtol=0.01)
    (fs, x, pulse), length2 = duct(cells=28)
    assert T.resonances(fs, x, pulse)[0] > want[0] * 1.15            # a shorter duct rings higher


def test_three_d_tracts_meet_the_measured_resonances():
    rows = json.loads(DATA.read_text(encoding="utf-8"))["rows"]
    errs = []
    for r in rows:
        for got, want in zip(r["resonances_hz"][:3], r["measured_hz"][:3]):
            errs.append(abs(got / want - 1))
    assert len(rows) >= 2 and np.median(errs) < 0.08 and max(errs) < 0.15, errs
