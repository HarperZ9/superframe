# Getting Started with The Playground (`Superframe v2.1.0`)

**The Playground (`HarperZ9/superframe`, `v2.1.0`)** is a multi-sensory creation, rendering, physical acoustics, and simulation engine built in C++23, BuildLang v2.1.0 (`0` open language gaps, `117` certified omniverse kernels), Node 24, and Python 3.12. Every visual frame, musical note, pen-plotter path, and haptic pattern comes from explicit equations rather than black-box post-processing, and every run emits an offline-verifiable cryptographic receipt.

This guide walks from a zero-setup 1-command install through your first multi-medium artifact, image study verification, building the C++23 and `40/40` BuildLang v2.1.0 renderer parity suite, playing the Wave 2 Physical-Model FDTD and Navier Plate DAW, and hot-reloading `RAW DX12 v7.1.0` shaders live in-game.



## 1. One-Command Fail-Closed Install (`SHA256SUMS`)

The release installer downloads the prepackaged Playground bundle (`superframe` CLI, `packages/`, and compiled `raw_native_cli`), checks every archive byte against `SHA256SUMS` before extraction (refusing to unpack on any missing or mismatched digest), and adds `superframe` and `raw_native_cli` to your user `PATH`.

### Windows (PowerShell 5.1+)

```powershell
irm https://raw.githubusercontent.com/HarperZ9/superframe/main/install.ps1 | iex
```

To print SHA-256 verification instructions for optional `RAW DX12` game runtime binaries (Skyrim SE, Fallout 4, Starfield), or to run the offline installer self-test:

```powershell
powershell -ExecutionPolicy Bypass -File install.ps1 -WithRawDx12
powershell -ExecutionPolicy Bypass -File install.ps1 -SelfTest
```

### Linux and macOS

```sh
curl -fsSL https://raw.githubusercontent.com/HarperZ9/superframe/main/install.sh | sh
```

### Developer Source Checkout Prerequisites

If you are working directly from a git clone instead of the prebuilt bundle, install:

1. **Node.js 24+** (zero third-party `npm` runtime dependencies are required).
2. **Python 3.12+** (stdlib alone runs `study_verify.py` and `engine_receipt.py`; run `python -m pip install -r packages/requirements.txt` for scientific/DAW test suites).
3. **BuildLang `v2.1.0` (`buildc`)** from [`HarperZ9/buildlang`](https://github.com/HarperZ9/buildlang) on your `PATH` (compiles `native/bld/`, `packages/daw/bld/`, `packages/world/bld/`, and `packages/plot-sheet/bld/`).
4. **CMake 3.24+ and a C++23 compiler** (MSVC 19.38+ / Visual Studio 2022+ on Windows, or GCC 13.3+ / Clang 17+ on Linux) for building `native/` from source.



## 2. Create Your First Multi-Medium Artifact (`npm run make`)

From the repository root (or via `superframe make` after the 1-command install), describe a scene in plain English with a deterministic `--seed`:

```sh
npm run make -- "heavy rust coral upper left, fine teal frost on the right, \"seeing sounds, hearing images\"" out/first --seed first
```

### What Lands in `out/first/`

Because every element runs a deterministic field law seeded by `xmur3-mulberry32/1`, running that command on Windows, Linux, or macOS produces the exact same bytes:

| Output File | Sensory Channel & Format |
| :- | :- |
| `paint.png` | 16-wavelength Kubelka-Munk spectral pigment mix lit by surface height relief |
| `type.png` | Living Accession typography weighted locally by the underlying physical field |
| `lines.png`, `lines.svg` | Even-interval contour drawings in raster PNG and vector SVG |
| `material.png` | Height, roughness, and surface normals lit as raking-angle clay relief |
| `sound.wav` | Deterministic 16-bit PCM score mapping horizontal position to time and vertical height to pitch |
| `tactile.json` | Calibrated haptic vibration envelope for mobile and assistive controllers |
| `study.md` | Screen-reader-ready plain prose naming every element and medium alt text |
| `study.json` | Canonical JSON receipt with SHA-256 seal, law convergence status, and cross-medium survival metrics |
| `recipe.json` | Complete editable recipe for deterministic recombination |

### Add Physical Pen-Plotter Toolpaths (`--plot`)

Append `--plot a4` (or `a3`, `letter`, or a JSON sheet spec) to invoke the native BuildLang plotter engine (`packages/plot-sheet/bld/`):

```sh
npm run make -- "heavy rust coral upper left, fine teal frost on the right" out/first --seed first --plot a4
```

This writes `plot.svg` (millimetres, separated pen layers), `plot.hpgl` (HP/Roland plotters), `plot.gcode` (CNC plotters), and `plot.json` (ink metres, pen lifts, and travel budget).

### Recombine Recipes Without Touching Unrelated Regions

```sh
node superframe/cli/superframe.mjs artifact out/first/recipe.json out/isomer --isomer permute
node superframe/cli/superframe.mjs artifact out/first/recipe.json out/metamer --metamer coral
node superframe/cli/superframe.mjs artifact out/first/recipe.json out/muted --route coral:sound:0
node superframe/cli/superframe.mjs artifact out/first/recipe.json out/edited --edit elements.coral.weights.F=0.03
```



## 3. Explore Nodes (`list`, `show`, `try`, `room`)

The artifact engine sits atop a typed graph of **181 technique nodes** and **31 automatic media converters**. Every CLI verb also exposes a JSON schema (`superframe tools`) so humans and agents drive the exact same parameters.

```sh
# List all 181 technique nodes, input/output ports, and lanes
node superframe/cli/superframe.mjs list

# Inspect parameter ranges, physical units, and compute cost for one node
node superframe/cli/superframe.mjs show chladni.sand

# Run a single node standalone with default sources at 512x512
node superframe/cli/superframe.mjs try chladni.sand out/try/chladni --size 512

# Launch the local-only assistive multi-sensory room on http://127.0.0.1:8742/
node superframe/cli/superframe.mjs room --port 8742
```



## 4. Study Any Image & Verify Cross-Language Provenance (`study.mjs` + `study_verify.py`)

Point `study.mjs` at any PNG (or any image format when OpenCV is available in `SUPERFRAME_PY`) to extract palette area shares, value distribution, hue coherence, compositional balance, and nine 3840 px diagnostic plates:

```sh
node superframe/tools/study.mjs picture.png --out out/study/picture
```

Now verify the study using a completely independent implementation in zero-dependency Python stdlib:

```sh
python -I superframe/tools/study_verify.py out/study/picture/study.json superframe/schemas/study.schema.json
```

`study_verify.py` recomputes canonical JSON serialization, validates every field against `study.schema.json`, re-hashes all nine 3840 px plates on disk, and confirms the SHA-256 seal without loading Node.js.



## 5. Build `native/` C++23 and `40/40` BuildLang v2.1.0 Parity Modules (`native/bld/`)

### 5A. Build and Verify the C++23 Multi-Backend Renderer (`native/`)

`native/` compiles cleanly with CMake 3.24+ and zero external library dependencies on the default CPU path:

```sh
cmake -S native -B native/build -DCMAKE_BUILD_TYPE=Release
cmake --build native/build --config Release
ctest --test-dir native/build -C Release --output-on-failure
```

Render a scene pairing fast screen-space ambient occlusion against a 64-ray Monte Carlo ground-truth reference, then verify the `raw-cert/2` and `superstack.receipt/1` certificates:

```sh
# Windows binary path: native\build\Release\raw_native_cli.exe
./native/build/raw_native_cli --out out/native-check --width 512 --height 512 --eye 0,9,3 --target 0,0.5,0
./native/build/raw_native_cli verify out/native-check
python -I native/scripts/recheck.py out/native-check
```

To enable hardware Direct3D 12 GPU rendering on Windows (comparing the D3D12 frame directly against the CPU oracle in `gpu_certificate.json`):

```powershell
cmake -S native -B native/build-d3d12 -DRAW_NATIVE_GPU_D3D12=ON
cmake --build native/build-d3d12 --config Release
.\native\build-d3d12\Release\raw_native_cli.exe --gpu --out out/native-gpu --width 1440 --height 900
```

### 5B. Build and Run `40/40` Bit-Exact `0`-ULP BuildLang Modules (`native/bld/`)

Every migrated renderer module in `native/bld/` must reproduce the exact 64-bit FNV-1a float buffer hash pinned by the C++23 test suite (`0`-ULP tolerance) AND reject a planted perturbation control (`40/40`):

```sh
buildc build --release native/bld
./native/bld/target/release/main
```

Expected terminal summary lines:
- `modules identical to the C++: 40 of 40`
- `planted controls rejected: 40 of 40`
- `art metrics identities verified: 1 of 1`
- `parity invariants verified: 2 of 2`

### 5C. Run the `N102` Unified Hybrid Voxel + Polygon Core & `packages/world/bld/` Kernels

Run the standalone `N102` hybrid SVO voxel + watertight Q16.16 BVH polygon engine (`RawBridge` 240-byte `0x52415732` ABI, `6/6` fail-closed controls `-1021..-1026`) and the `OPT-052` `BuildLang-NTC610` neural PBR material decoder:

```sh
buildc run --release native/bld/hybrid_voxel_polygon_core.bld
buildc run --release packages/world/bld/ntc610_decoder.bld
buildc run --release packages/world/bld/gsplat_keepsake.bld
```



## 6. Run the Wave 2 Physical-Model FDTD/Navier Plate DAW (`packages/daw/`)

The Playground's DAW synthesizes instruments and environments from measured mechanical constants (`packages/measured/mechanical.json`, Kaye & Laby elastic moduli, Leissa 1969 Navier/clamped plate modes, ISO 9613-1 atmospheric absorption, Steinway Model B inharmonicity, and 44 MRI vocal tract geometries from the Dresden Vocal Tract Dataset).

### 6A. Run All `254/254` Physics & Audio Tests + Offline Render

```sh
python -m pip install -r packages/requirements.txt
cd packages/daw
python -I -m daw.demo out/demo
cd ../..
python -m pytest -q -p no:cacheprovider --import-mode=importlib packages/daw/tests
```

`daw.demo` writes `demo.wav`, `demo.flac`, and a SHA-256 `superstack` receipt in `packages/daw/out/demo/` whose PCM hash repeats byte-for-byte on every run with the same seed.

### 6B. Explore Wave 2 Physical Modules (Navier Plates, 3D Vocal Tract, Airways, Storms)

- **3D MRI Vocal Tract (`daw/tract3d.py` + `page/tract3d_run.py`):** Solves the acoustic wave equation inside voxelized MRI vocal tract meshes (`data/tract3d_dvtd.json`). Run `python -I packages/daw/page/tract3d_run.py` to synthesize and verify vowel formants.
- **Nasal Sinuses & Subglottal Airways (`daw/airways.py`):** Couples Helmholtz sinus side-branches and subglottal lung resonances to self-oscillating two-mass vocal folds (`daw/folds.py`).
- **Storms, Thunder & Surf (`daw/storms.py`, `daw/wind.py`):** Synthesizes tortuous-channel N-wave thunder (Few 1969), Strouhal aeolian wind tones, Marshall-Palmer rain drop impacts, Minnaert underwater bubble entrainment, and breaker surf spectra verified against storm recordings.
- **Bit-Exact Stem Summing (`daw/stems.py`):** Exports per-track stems with room returns that sum bit-for-bit to the master mix (`check_sum`).

### 6C. Live `f32` BuildLang WASAPI Host, Plate Impacts, and CLAP Plugin

Compile and run the real-time BuildLang audio host (`packages/daw/bld/main.bld` + `live.bld`), piping 60 FPS rigid-body bar and Navier plate impacts directly from the scene engine into live `48 kHz` `f32` audio with zero missed deadlines:

```sh
# Timing benchmark on null audio device (no speakers required)
buildc run packages/daw/bld/main.bld

# Stream live 60 FPS bar and rectangular plate impacts to Windows WASAPI output
node packages/daw/engine/impacts.mjs | buildc run packages/daw/bld/main.bld -- wasapi live
```

To build `superframe.clap` for Bitwig, REAPER, or FL Studio (sample-accurate strikes, zero added latency, bit-identical across any host buffer size):

```sh
cd packages/daw
python -m daw.clap_build out/clap
```



## 7. Deploy and Hot-Reload `RAW` In-Game (`F12`, `F5`, `F11`)

[`HarperZ9/raw`](https://github.com/HarperZ9/raw) connects Creation Engine titles (Skyrim Special Edition / Anniversary Edition / GOG) to The Playground's rendering and shader pipeline (`RawBridge` `0x52415732` ABI).

### Build `RAW` With Portable `vcpkg` Toolchain

```powershell
cmake -B build -S . -DVCPKG_TARGET_TRIPLET=x64-windows-static "-DCMAKE_TOOLCHAIN_FILE=$env:VCPKG_ROOT/scripts/buildsystems/vcpkg.cmake"
cmake --build build --config Release --target RAW --target d3d11_proxy --parallel
```

### Deploy via Mod Organizer 2 (Root Builder)

Place `d3d11.dll` into the game root (`<mod>/Root/d3d11.dll`) and `RAW.dll` plus `Shaders/*.hlsl` and `Shaders/*.hlsli` under `<mod>/SKSE/plugins/`.

### Zero-Restart In-Game Shader Loop

1. Launch Skyrim SE via `skse64_loader.exe` and press **`INSERT`** (or **`End`** on `RAW DX12` HUD builds) to open live diagnostics.
2. Press **`F11`** to open the per-pass GPU profiler overlay (sorted by millisecond cost and frame-budget share).
3. Edit any `.hlsl` or `.hlsli` file on disk in your editor and press **`F12`** in-game: `RAW` recompiles only modified shaders from disk and swaps them live on the next frame (keeping the previous shader active and displaying compiler line errors if a syntax error occurs).
4. Press **`F5`** to dump full-resolution diagnostic pass buffers to `Data/SKSE/Plugins/RAW/Captures/`, or **`F10`** to record a 600-frame GPU timing trace to CSV.



## 8. Developer Architecture Overview

```text
                     Seeded Recipe / Scene Physics Record
                 (xmur3-mulberry32/1 + 705,600,000 flicks/s)
                                     │
       ┌─────────────────────────────┼─────────────────────────────┐
       ▼                             ▼                             ▼
Artifact & Graph Engine     Native Renderer & Shaders     Wave 2 Physical DAW
(superframe/, creation/)    (native/, native/bld/, RAW)   (packages/daw/, sound/)
 • 15 field laws             • 40/40 0-ULP BLD modules     • Navier/clamped plates
 • 181 nodes, 31 converters  • N102 SVO+BVH + RawBridge    • 3D MRI vocal tract
 • Paint, Type, Plotter      • N99 8 B/view Octa Impostor  • Storms, airways, rain
 • study.md / study.json     • 600/600 5-API GPU shaders   • f32 WASAPI + CLAP/VST3
       └─────────────────────────────┼─────────────────────────────┘
                                     ▼
                   Cryptographic Verification & Receipts
          (engine-receipt/1, raw-cert/2, superstack.receipt/1)
```

Next: read [`docs/MIGRATION-AND-BENCHMARKS.md`](MIGRATION-AND-BENCHMARKS.md) for side-by-side playbooks migrating from Unity, Unreal, ENB/Community Shaders, and closed sample-pack DAWs, along with reproducible peer-comparison benchmarks.
