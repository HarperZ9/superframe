# SPDX-FileCopyrightText: 2026 Zain Dana Harper
# SPDX-License-Identifier: MIT
"""Thunder and surf by physics, held to the measured storm recordings (packages/measured, storm_spectra.json).

Thunder (Few 1969): a lightning channel is a tortuous line of short segments; each segment's sudden heating
launches an N-wave whose length grows with the energy deposited, and the listener hears every segment at its
own distance, so the clap is the sum of N-waves arriving over (r_max - r_min) / c seconds. On the way the air
takes alpha(f) r dB (ISO 9613-1, propagate.iso9613_alpha), which is why distant thunder rumbles.
Surf: each breaking wave entrains a cloud of bubbles whose Minnaert rings, summed, make broadband noise; the
cloud forms in well under a second and decays over a few, and breakers arrive once per wave period. The noise
is shaped to the recording's slope; the wave period sets the envelope.
"""
import numpy as np

from . import materials as M
from . import propagate as P
from .wind import coloured_noise


def n_wave(duration, fs):
    """An N-wave of the given length: a linear fall from +1 to -1 (the shape of a weak shock far from it)."""
    m = max(2, int(duration * fs))
    return np.linspace(1.0, -1.0, m)


def channel(rng, segments=200, length=3000.0, base=(3000.0, 0.0, 0.0), tortuosity=0.6):
    """Segment midpoints of a tortuous channel rising from `base` (m): a random walk with a vertical drift."""
    steps = rng.standard_normal((segments, 3)) * tortuosity
    steps[:, 2] = np.abs(steps[:, 2]) + 1.0
    steps *= length / np.linalg.norm(steps, axis=1).sum()
    return np.asarray(base) + np.cumsum(steps, axis=0)


def thunder(fs, rng, listener=(0.0, 0.0, 1.5), celsius=20.0, rh=70.0, seconds=None):
    """Thunder heard at the listener from one stroke; returns (signal, arrival spread in s)."""
    pts = channel(rng)
    r = np.linalg.norm(pts - np.asarray(listener), axis=1)
    c = M.air_speed(celsius)
    t0 = r.min() / c
    n = int((seconds or (r.max() - r.min()) / c + 1.0) * fs)
    y = np.zeros(n)
    for ri, dur in zip(r, rng.uniform(0.004, 0.012, len(r))):
        w = n_wave(dur, fs) / ri
        i = int((ri / c - t0) * fs)
        y[i:i + len(w)] += w[:max(0, n - i)]
    spec = np.fft.rfft(y)
    f = np.fft.rfftfreq(n, 1.0 / fs)
    spec *= 10.0 ** (-P.iso9613_alpha(f, celsius, rh) * float(np.median(r)) / 20.0)
    y = np.fft.irfft(spec, n)
    return y / np.max(np.abs(y)), (r.max() - r.min()) / c


def surf(seconds, fs, beta, rng, period=9.0, corner=100.0):
    """Breaking waves every `period` s: f^-beta bubble-cloud noise under a fast-rise, slow-decay envelope. Below
    `corner` the noise is flat: 100 Hz is fitted to the ocean-storm recording's band fractions, not predicted."""
    n = int(seconds * fs)
    t = np.arange(n) / fs
    env = np.zeros(n)
    start = rng.uniform(0, period)
    while start < seconds:
        dt = t - start
        env += np.where(dt >= 0, (1 - np.exp(-np.maximum(dt, 0) / 0.3)) * np.exp(-np.maximum(dt, 0) / 2.5), 0.0)
        start += period * (1 + 0.05 * rng.standard_normal())
    y = coloured_noise(n, fs, beta, rng, f_lo=corner) * (0.15 + env)
    return y / np.max(np.abs(y))


def envelope_period(y, fs, lo=2.0, hi=30.0):
    """The strongest repetition period of the amplitude envelope between lo and hi seconds."""
    step = fs // 50
    e = np.sqrt(np.convolve(y ** 2, np.ones(step) / step, "same"))[::step]
    e = e - e.mean()
    ac = np.correlate(e, e, "full")[len(e) - 1:]
    k0, k1 = int(lo * 50), min(int(hi * 50), len(ac) - 1)
    return (k0 + int(np.argmax(ac[k0:k1]))) / 50.0
