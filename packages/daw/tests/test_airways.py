# SPDX-FileCopyrightText: 2026 Zain Dana Harper
# SPDX-License-Identifier: MIT
"""Nasal sinuses as Helmholtz resonators, and the subglottal tract with the lungs."""
import math
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from daw import airways as A  # noqa: E402

C = 352.0
NASAL = (np.full(11, 2.5e-4), np.full(11, 0.01))
OSTIUM = (math.pi * 0.0015 ** 2, 0.006 + 1.7 * 0.0015)


def test_a_sinus_puts_a_zero_at_its_helmholtz_frequency():
    f_h = A.helmholtz_frequency(20e-6, *OSTIUM, C)
    f = np.arange(50.0, 3000.0, 0.5)
    h = np.abs(A.nostril_transfer(f, *NASAL, C, sinuses=[(5, 20e-6, *OSTIUM)]))
    h0 = np.abs(A.nostril_transfer(f, *NASAL, C))
    band = (f > 0.7 * f_h) & (f < 1.3 * f_h)
    i = int(np.argmin(h[band]))
    assert abs(f[band][i] / f_h - 1) < 0.01
    assert 20 * math.log10(h0[band][i] / h[band][i]) > 30          # without the sinus nothing is cancelled
    big = A.helmholtz_frequency(40e-6, *OSTIUM, C)
    assert abs(big / f_h - 1 / math.sqrt(2)) < 1e-12                 # twice the cavity: f_H / sqrt 2


def test_subglottal_tract_resonates_as_a_quarter_wave_when_the_lungs_are_large():
    uniform = dict(areas=[2.5e-4] * 17, lengths=[0.01] * 17)
    ideal = [(2 * n - 1) * C / (4 * 0.17) for n in (1, 2, 3)]
    huge = A.subglottal_resonances(lungs=1.0, **uniform)[:3]
    assert np.allclose(huge, ideal, rtol=0.005)
    real = A.subglottal_resonances()[0]                               # 3 litres of lung, trachea and bronchi
    assert 0.85 * ideal[0] < real < ideal[0]                          # the lungs' compliance lowers it a little
