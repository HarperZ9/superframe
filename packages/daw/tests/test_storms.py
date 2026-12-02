# SPDX-FileCopyrightText: 2026 Zain Dana Harper
# SPDX-License-Identifier: MIT
"""Thunder and surf against the measured storm recordings, with the same spectrum estimator on both."""
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "measured" / "build"))
from daw import materials as M  # noqa: E402
from daw import storms as S  # noqa: E402
from measured import load  # noqa: E402
import b_storm  # noqa: E402

FS = b_storm.FS
REC = {r["id"]: r for r in load("storm_spectra")["rows"]}


def test_distant_thunder_has_the_recordings_low_band_balance():
    y, spread = S.thunder(FS, np.random.default_rng(1))
    got, rec = b_storm.spectrum_stats(y)["band_fraction"], REC["storm.rain_thunder"]["band_fraction"]
    for band in ("0-100", "100-500"):
        assert abs(got[band] - rec[band]) < 0.1, band
    assert got["500-2000"] <= rec["500-2000"]            # the recording's highs above this are rain, not thunder
    near, _ = S.thunder(FS, np.random.default_rng(1), listener=(2900.0, 0.0, 1.5))
    assert b_storm.spectrum_stats(near)["band_fraction"]["500-2000"] > got["500-2000"]   # planted: less air


def test_thunder_rolls_for_the_channel_length_over_c():
    rng = np.random.default_rng(5)
    pts = S.channel(np.random.default_rng(5))
    r = np.linalg.norm(pts - np.array([0.0, 0.0, 1.5]), axis=1)
    _, spread = S.thunder(FS, rng)
    assert abs(spread - (r.max() - r.min()) / M.air_speed(20.0)) < 1e-9


def test_surf_matches_the_ocean_storm_and_its_wave_period():
    rec = REC["storm.ocean_storm"]
    y = S.surf(60.0, FS, rec["beta"], np.random.default_rng(2))
    got = b_storm.spectrum_stats(y)
    assert abs(got["beta"] - rec["beta"]) < 0.1
    for band in ("0-100", "100-500", "500-2000", "2000-8000"):
        assert abs(got["band_fraction"][band] - rec["band_fraction"][band]) < 0.11, band
    assert abs(S.envelope_period(y, FS) / 9.0 - 1) < 0.05
