# SPDX-FileCopyrightText: 2026 Zain Dana Harper
# SPDX-License-Identifier: MIT
"""Run the 3D vocal tract (daw/tract3d.py) in Dresden MRI tract meshes and record its resonances beside the
measured ones of the printed models: packages/daw/data/tract3d_dvtd.json.

    MEASURED_REFS=<root> python -I packages/daw/page/tract3d_run.py [model ...]

Each tract is voxelised at 1.4 mm (packages/measured/build/b_dvtd_area.py), the geodesic distance from the
glottis found on the 26-connected voxel graph, the last 6 mm opened as a pressure-release mouth, and the wave
equation run for 30 ms (about three minutes a tract on one core).
"""
import itertools
import os
import json
import sys
import zipfile
from pathlib import Path

import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra

HERE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(HERE))
sys.path.insert(0, str(HERE.parent / "measured" / "build"))
import b_dvtd_area as B  # noqa: E402
from daw import tract3d as T  # noqa: E402
from measured import load  # noqa: E402

H_MM, OPEN_MM = 1.4, 6.0
DEFAULT = ["s1-22-ehe-schwa", "s1-01-bahn-tense-a", "s1-03-tiere-tense-i", "s1-05-bude-tense-u"]


def geodesic(vol):
    idx = -np.ones(vol.shape, int)
    idx[vol] = np.arange(vol.sum())
    P = np.argwhere(vol)
    rows, cols, wts = [], [], []
    for d in (d for d in itertools.product((-1, 0, 1), repeat=3) if d > (0, 0, 0)):
        Q = P + d
        ok = (Q < vol.shape).all(1) & (Q >= 0).all(1)
        ok[ok] &= vol[tuple(Q[ok].T)]
        rows.append(idx[tuple(P[ok].T)]); cols.append(idx[tuple(Q[ok].T)])
        wts.append(np.full(ok.sum(), H_MM * np.sqrt(sum(abs(x) for x in d))))
    G = coo_matrix((np.concatenate(wts), (np.concatenate(rows), np.concatenate(cols))), shape=(len(P), len(P)))
    seeds = np.flatnonzero(P[:, 2] <= P[:, 2].min() + 1)
    return P, seeds, dijkstra(G.tocsr(), directed=False, indices=seeds, min_only=True)


def one(z, model):
    subject = "subject-" + model[1]
    B.H = H_MM
    vol = B.voxelize(B.stl(z, f"{subject}/{model}/{model}-inner-surface-closed.stl"))
    P, seeds, dist = geodesic(vol)
    L = dist[np.isfinite(dist)].max()
    D = np.full(vol.shape, np.nan)
    D[vol] = dist
    open_mask = vol & (D > L - OPEN_MM)
    probe = tuple(P[np.argmin(np.abs(dist - (L - OPEN_MM - 6)))])
    fs, x, pulse = T.run(vol, open_mask, H_MM * 1e-3, seconds=0.03, probe=probe, src=tuple(P[seeds].T))
    if os.environ.get("TRACT3D_KEEP"):
        np.savez(Path(os.environ["TRACT3D_KEEP"]) / f"{model}.npz", fs=fs, x=x, pulse=pulse)
    return {"model": model, "voxels": int(vol.sum()), "length_mm": round(float(L), 1),
            "resonances_hz": [round(float(f), 1) for f in T.resonances(fs, x, pulse)]}


def main(models):
    z = zipfile.ZipFile(Path(os.environ["MEASURED_REFS"]) / "dresden-vtd" / "dvtd.zip")
    measured = {r["id"][len("dvtd."):]: r["measured_hz"] for r in load("vocal_tracts_dvtd")["rows"]}
    out = []
    for m in models:
        row = one(z, m)
        row["measured_hz"] = measured[m]
        out.append(row)
        print(json.dumps(row), flush=True)
    doc = {"method": f"3D FDTD in {H_MM} mm voxels, rigid walls, last {OPEN_MM} mm of the tract open (p = 0), 30 ms",
           "speed_of_sound": 345.0, "conditions": "as the printed models were measured, air at 22 C", "rows": out}
    (HERE / "data").mkdir(exist_ok=True)
    (HERE / "data" / "tract3d_dvtd.json").write_text(json.dumps(doc, indent=1) + chr(10), encoding="utf-8")


if __name__ == "__main__":
    main(sys.argv[1:] or DEFAULT)
