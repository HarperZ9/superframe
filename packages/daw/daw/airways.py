# SPDX-FileCopyrightText: 2026 Zain Dana Harper
# SPDX-License-Identifier: MIT
"""The airways around the vocal tract: the nasal tract with its sinuses, and the subglottal tract with the lungs.

Every part is a chain of transmission-line sections as in tract.py ([[cos kl, j Z sin kl], [j sin kl / Z, cos kl]],
Z = rho c / A). A paranasal sinus is a Helmholtz resonator hung on the nasal tract: a cavity of volume V reached
through an ostium of area A and effective length l, impedance Z_H = j omega rho l / A + rho c^2 / (j omega V). Where
Z_H falls to zero, at f_H = (c / 2 pi) sqrt(A / (V l)), it shorts the nasal tract, and the sound at the nostrils
has an antiresonance (Dang, Honda and Suzuki 1994 measured such sinus zeros; the sinus sizes here are from memory,
low confidence: maxillary sinus 20 cm^3, ostium 3 mm across and 6 mm long with end corrections).
The subglottal tract: the trachea and main bronchi as a tube from the glottis down to the lungs, whose large
compliance (V_lungs / rho c^2) ends it nearly as an open end, so seen from a closed glottis it resonates near
(2n - 1) c / 4L. Lung volume and tube sizes are from memory (moderate): trachea 12 cm by 2.5 cm^2, bronchi 5 cm
by 2 cm^2, lungs 3 litres.
"""
import math

import numpy as np


def section(f, A, l, c, rho):
    k = 2 * math.pi * f / c
    z = rho * c / A
    return np.array([[math.cos(k * l), 1j * z * math.sin(k * l)], [1j * math.sin(k * l) / z, math.cos(k * l)]])


def helmholtz_impedance(f, volume, neck_area, neck_length, c, rho):
    w = 2 * math.pi * f
    return 1j * w * rho * neck_length / neck_area + rho * c * c / (1j * w * volume)


def helmholtz_frequency(volume, neck_area, neck_length, c):
    return c / (2 * math.pi) * math.sqrt(neck_area / (volume * neck_length))


def chain(f, areas, lengths, c, rho, shunts=()):
    """Chain matrix of a tube; shunts = [(after section index, impedance function of f)]."""
    K = np.eye(2, dtype=complex)
    for j, (A, l) in enumerate(zip(areas, lengths)):
        K = K @ section(f, A, l, c, rho)
        for idx, zf in shunts:
            if idx == j:
                K = K @ np.array([[1, 0], [1 / zf(f), 1]])
    return K


def nostril_transfer(freqs, nasal_areas, nasal_lengths, c=352.0, rho=1.14, sinuses=()):
    """U_nostrils / U_velum for a nasal tract open at the nostrils (pressure release), with sinuses given as
    (section index, volume m^3, ostium area m^2, ostium length m)."""
    out = np.empty(len(freqs), complex)
    for i, f in enumerate(freqs):
        shunts = [(j, lambda f, v=v, a=a, l=l: helmholtz_impedance(f, v, a, l, c, rho)) for j, v, a, l in sinuses]
        out[i] = 1.0 / chain(f, nasal_areas, nasal_lengths, c, rho, shunts)[1, 1]
    return out


SUBGLOTTAL = dict(areas=[2.5e-4] * 12 + [2e-4] * 5, lengths=[0.01] * 17, lungs=3e-3)


def subglottal_impedance(f, areas, lengths, lung_volume, c=352.0, rho=1.14):
    """Input impedance seen from the glottis looking down, with the lungs as a compliance at the far end."""
    K = chain(f, areas, lengths, c, rho)
    z_lungs = rho * c * c / (1j * 2 * math.pi * f * lung_volume)
    return (K[0, 0] * z_lungs + K[0, 1]) / (K[1, 0] * z_lungs + K[1, 1])


def subglottal_resonances(fmax=3000.0, step=1.0, c=352.0, **geometry):
    """Frequencies where the subglottal input impedance peaks (its resonances seen from the glottis)."""
    g = dict(SUBGLOTTAL, **geometry)
    f = np.arange(step, fmax, step)
    z = np.abs([subglottal_impedance(x, g["areas"], g["lengths"], g["lungs"], c) for x in f])
    k = np.flatnonzero((z[1:-1] > z[:-2]) & (z[1:-1] > z[2:])) + 1
    return f[k]
