# SPDX-FileCopyrightText: 2026 Zain Dana Harper
# SPDX-License-Identifier: MIT
"""A 3D vocal tract: the acoustic wave equation in the voxels of an MRI tract mesh, by finite differences in time.

Pressure lives at voxel centres and particle velocity on the faces between them (a Yee grid); faces that touch a
wall voxel are rigid (velocity zero). The glottis end (the lowest voxels) is driven by the derivative of a short
Gaussian (a volume pulse with no net volume, so the closed end does not fill up and drift); the lip end,
the voxels whose geodesic distance from the glottis lies within the last `open_mm` of the tract, is held at zero
pressure, an open mouth without radiation loss. The walls' and the air's losses enter as one uniform damping of the
particle velocity that makes every resonance about 50 Hz wide (first-formant bandwidths of 40 to 80 Hz are
typical: from memory, moderate), which also lets each run decay within its 30 ms window. The time step is 0.95 of the 3D
stability limit h / (c sqrt 3). Resonances are the peaks of the pressure spectrum at a point a little inside the
lips. The meshes are the Dresden Vocal Tract Dataset's (packages/measured/build/b_dvtd_area.py reads them).
"""
import numpy as np


def run(mask, open_mask, h, c=345.0, rho=1.18, seconds=0.03, probe=None, src=None, bandwidth=50.0):
    """FDTD in the voxels of `mask` (bool 3D); returns (sample rate, pressure at `probe`)."""
    dt = 0.95 * h / (c * np.sqrt(3))
    n = int(seconds / dt)
    p = np.zeros(mask.shape)
    vel = [np.zeros(tuple(s + (1 if k == ax else 0) for k, s in enumerate(mask.shape))) for ax in range(3)]
    open_faces = []
    for ax in range(3):
        m = np.zeros(vel[ax].shape, bool)
        sl_lo = [slice(None)] * 3
        sl_hi = [slice(None)] * 3
        sl_lo[ax], sl_hi[ax] = slice(0, -1), slice(1, None)
        inner = mask[tuple(sl_lo)] & mask[tuple(sl_hi)]
        mid = [slice(None)] * 3
        mid[ax] = slice(1, -1)
        m[tuple(mid)] = inner
        open_faces.append(m)
    t = np.arange(n) * dt
    g = (t - 4e-4) / 1e-4
    pulse = -2 * g * np.exp(-g * g)            # a Gaussian's derivative: no net volume, so no pressure drift
    out = np.zeros(n)
    kv, kp = dt / (rho * h), rho * c * c * dt / h
    keep = 1.0 - 2 * np.pi * bandwidth * dt       # uniform loss: every resonance about `bandwidth` Hz wide
    for i in range(n):
        for ax in range(3):
            d = np.diff(p, axis=ax)
            mid = [slice(None)] * 3
            mid[ax] = slice(1, -1)
            vel[ax][tuple(mid)] -= kv * d
            vel[ax] *= open_faces[ax] * keep
        div = sum(np.diff(vel[ax], axis=ax) for ax in range(3))
        p -= kp * div
        p[src] += pulse[i] * kp
        p[open_mask] = 0.0
        p[~mask] = 0.0
        out[i] = p[probe]
    return 1.0 / dt, out, pulse


def resonances(fs, x, pulse, fmax=4000.0, count=4, prominence=10.0):
    """The lowest `count` peaks, between 150 Hz and fmax, that stand `prominence` dB clear in the transfer from
    the source pulse to x (the output spectrum over the pulse's)."""
    from scipy.signal import find_peaks
    n = 8 * len(x)
    w = np.hanning(len(x))
    h = np.abs(np.fft.rfft(x * w, n)) / (np.abs(np.fft.rfft(pulse * w, n)) + 1e-30)
    f = np.fft.rfftfreq(n, 1.0 / fs)
    db = 20 * np.log10(h + 1e-30)
    keep = (f > 150) & (f < fmax)
    pk, _ = find_peaks(np.where(keep, db, -1e9), prominence=prominence)
    return f[pk][:count]
