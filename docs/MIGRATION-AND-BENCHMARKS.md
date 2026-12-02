# Domain Migration Playbooks and Verified Peer-Comparison Benchmarks

**The Playground (`Superframe v2.1.0`)** and **BuildLang v2.1.0 (`0` open language gaps, `117` certified omniverse kernels)** replace fragmented rendering wrappers, multi-gigabyte mesh and texture bloat, variable-timestep simulation drift, and static WAV sample libraries with deterministic, equation-governed kernels backed by cryptographic SHA-256 receipts.

Every speedup, compression ratio, and parity hash in this document comes from committed source modules, pinned known-answer tests, and planted fail-closed negative controls measured on a single reference workstation (**Intel Core i7-13700KF, 24 threads, NVIDIA RTX 4090 24 GB VRAM, Windows 11**).



## 1. Migrating from Unity, Unreal, and Black-Box Renderers to `Superframe v2.1.0`, `N102`, and `N99`

### Why Studios Hit a Wall in Black-Box Engines

Conventional commercial pipelines split terrain/voxels and polygon meshes across incompatible depth paths (causing seam cracks and interpenetration), burn tens of gigabytes of VRAM on uncompressed or BC7 4K PBR stacks and dense foliage LOD chains, tie physics to frame rate unless heavily patched, and lock shaders inside single-vendor graphs with zero mathematical equivalence proof between CPU logic and GPU pixels.

### Concept and Subsystem Mapping

| Unity and Unreal Concept | Superframe v2.1.0 and BuildLang v2.1.0 Replacement | Key File or Contract |
| :- | :- | :- |
| Split Voxel Plugin + StaticMesh BVH | **`N102` Unified Hybrid Voxel + Polygon Core** (`0` seam leaks, watertight Q16.16) | `native/bld/hybrid_voxel_polygon_core.bld` |
| Engine-to-Plugin C++ Marshaling | **`RawBridge` 240-byte `#[repr(C)]` Interop ABI** (`magic = 0x52415732`) | `RawBridgeFrameDesc` .. `RawBridgeVoxelBrickDesc` |
| SpeedTree / Nanite Alpha-Clipped Foliage | **`N99` 8-Strip Silhouette-Fitted Octahedral Impostors** (`8 B/view`, `-70.17%` overdraw) | `engine_octa_impostor_poc_n99.bld` (`buildlang`) |
| 64 MiB BC7 4K PBR Material Stack | **`OPT-052` `BuildLang-NTC610` Neural Latent-Grid Decoder** (`10.67 MiB`, `-83.33%` VRAM) | `packages/world/bld/ntc610_decoder.bld` |
| Per-Object CPU Draw Submission | **`Moat 7` Frustum + Hi-Z Indirect-Draw Batcher** (`3,125x` draw-call collapse) | `packages/world/bld/moat_indirect_draw_cull.bld` |
| ShaderGraph / Material Editor Silos | **`40/40` `0`-ULP `native/bld/` + `600/600` 5-Backend GPU Shaders** (`SPIR-V`, `WGSL`, `HLSL`, `GLSL`, `MSL`) | `native/bld/`, `scene_parity_probe.bld` |
| Variable-`dt` PhysX / Chaos Tick | **Fixed `100 Hz` / `120 Hz` Symplectic & PGS Contact Loop** (`0.0` FPS-schedule drift) | `packages/world/physai/`, `low_water_combat_civ.bld` |
| Visual Screenshot Diffing | **Dual Reference + Real-Time Render emitting `raw-cert/2` & `engine-receipt/1`** | `native/` (`raw_native_cli verify`) |

### Step-by-Step Migration Recipe

#### Step 1: Unify Voxel Terrain and Polygon Geometry via `N102` + `RawBridge` (`0x52415732`)

Instead of compositing separate voxel and triangle passes with brittle depth-bias hacks, target the 240-byte `#[repr(C)]` `RawBridge` descriptor ABI (`native/bld/hybrid_voxel_polygon_core.bld`), shared across `HarperZ9/superframe`, `HarperZ9/raw`, and `games/low-water/` (`33` deduplicated geometric and shading primitives):

- `RawBridgeFrameDesc` (`48 B`, `magic = 0x52415732`): frame dimensions, consumer bitmask, SVO brick count, and polygon triangle count.
- `RawBridgeCameraDesc` (`64 B`): Q16.16 camera origin, orthonormal basis, `fov_tan_q16`, `z_near_q16`, `z_far_q16`, and Halton jitter.
- `RawBridgeLightAtmoDesc` (`64 B`): sun vector/radiance, Rayleigh/Mie/ozone atmosphere, froxel slice count, AO strength, and exposure.
- `RawBridgeImpostorDesc` (`32 B`): `N99` active instance count, strip count (`8`), `bytes_per_view` (`8`), atlas resolution, and LOD switch threshold.
- `RawBridgeVoxelBrickDesc` (`32 B`): SVO root octant mask, brick dimensions, voxel size, conservative clearance epsilon, and seam-weld margin.

`N102` marches hierarchical SVO bricks with empty-octant skipping alongside a 2-level AABB BVH with watertight Q16.16 Moller-Trumbore and Plucker shared-edge tests, resolving pixels in a single zero-clipping depth pass at **`2,035,659` rays/s** in BuildLang v2.1.0 (**`79.3x` faster than Python**), passing `spirv-val` Vulkan 1.0 validation (`hybrid_voxel_polygon_core_shaders.bld`), and enforcing **6/6 fail-closed controls**:
- `-1021`: mesh-voxel interpenetration violation caught.
- `-1022`: cracked non-watertight shared triangle edge caught.
- `-1023`: out-of-bounds SVO brick index caught.
- `-1024`: unwelded Z-fighting or `z_near >= z_far` inversion caught.
- `-1025`: `RawBridge` ABI struct size, magic, or version mismatch caught.
- `-1026`: 1-bit FNV-1a determinism drift caught.

#### Step 2: Collapse Foliage & Distant Mesh Overdraw with `N99` 8-Strip Octahedral Impostors

Traditional octahedral impostors paste textures onto full unit quads, flooding GPU ROPs with discarded transparent pixels in dense forests and cityscapes. `N99` (`engine_octa_impostor_poc_n99.bld`) slices each hemi-octahedral view into **8 horizontal silhouette-fitted strips** packed into a single `u64` (`2x u32 = 8 bytes/view`):

- **Geometry Footprint Collapse:** `8 B/view` vs a `128 KB` LOD0 mesh = **`16,384x` memory reduction**.
- **Overdraw Elimination:** Collapses empty silhouette regions before fragment shading, cutting shaded pixels by **`70.17%`** while guaranteeing conservative silhouette containment (fail-closed control `-995`).
- **Throughput and `0`-ULP Cross-Language Determinism:** Executes **`44.85x` faster than C Naive Alpha-Clip Quad** and **`172.23x` faster than Python 8-strip**, pinning the exact 64-bit FNV-1a hash **`8239835575043212461`** with `0`-ULP divergence across BuildLang v2.1.0, C, Rust, and Python.

#### Step 3: Cut 4K PBR Texture VRAM by `83.33%` with `OPT-052` `BuildLang-NTC610`

Replace `64.00 MiB` BC7 (`170.67 MiB` uncompressed RGBA8) 4K material sets (albedo, normal, roughness, metallic, AO, height) with `packages/world/bld/ntc610_decoder.bld`: a multi-resolution latent grid plus inline `16 -> 16 -> 8` MLP decoder occupying **`10.6675 MiB`** (`5.9995x` smaller than BC7, **`-83.33%` VRAM**), reconstructing 4K PBR plates at **`38.32` to `48.93 dB` PSNR** (`SSIM >= 0.9948`) with 3/3 fail-closed controls on quantization scale, unit-normal bounds, and UV range.

#### Step 4: Port C++, HLSL, GLSL, and WGSL Modules to BuildLang v2.1.0 (`40/40` `0`-ULP Parity)

Use `buildc port` (from `HarperZ9/buildlang`) and `native/bld/kit.bld` to migrate C++ and shader passes one module at a time:
1. Record the C++23 golden FNV-1a buffer digest in `native/tests/`.
2. Port the module into `native/bld/<module>.bld` preserving IEEE-754 expression tree association and `(v as f32).to_bits()` narrowing points.
3. Add a planted negative control proving the hash flips when any physical term breaks.
4. Emit multi-backend GPU targets (`--target spirv`, `wgsl`, `hlsl`, `glsl`, `msl`) sealed by `superframe.cross-api-parity/v1` (`PSNR >= 60 dB`, `p99 OKLab dE <= 0.002`).



## 2. Migrating from Legacy ENB, Community Shaders, and D3D11 Wrapper Silos to `RAW DX12 v7.1.0`

### Why Legacy Modding Wrappers Stall

Skyrim SE and Creation Engine graphics wrappers built as closed D3D11 post-present hooks suffer single-core draw-call bottlenecks, lack hardware ray-tracing acceleration structures (`BLAS`/`TLAS`), silently break across executable updates (`1.5.97` vs `1.6.1170` vs GOG), and force full game restarts on shader edits or trap shader math inside unverified binary blobs.

Built by the author of **Elder ENB (`1,004,693` Nexus Mods downloads)**, **`RAW DX12 v7.1.0` (`HarperZ9/raw` + `raw-rt9` Wave 1 + `Superframe`)** replaces opaque wrapper silos with an MIT-licensed, telemetry-free engineering pipeline:

| Capability | Legacy ENB and D3D11 Post Wrappers | Community D3D11 Shader Packs | `RAW DX12 v7.1.0` (`raw-rt9` Wave 1 and `Superframe`) |
| :- | :- | :- | :- |
| **API & Command Architecture** | Single-threaded D3D11 wrapper (`d3dcompiler_46e`) | D3D11 deferred/compute hooks | **D3D11-to-DX12 render graph (`raw::tx`), 65K bindless heap, `ExecuteIndirect`, mid-frame phase ownership** |
| **Hardware Ray Tracing & GI** | Screen-space approximations only | Screen-space GI / skylighting | **Persistent 360-frame TLAS + SM 6.6 inline `RayQuery` GI, RTAO, sun/point shadows, plus `N102` `RawBridge` ABI** |
| **Upscaling & Reconstruction** | External proprietary DLLs | External upscaler plugins | **Open SM 6.6 FP16 4K RILSS 8.5-4K temporal reconstruction (`0` third-party proprietary DLLs)** |
| **Spatial Audio Coupling** | None (visual wrapper only) | None | **`48 kHz` FDN-8 spatial acoustics + GPU trails coupled to scene geometry** |
| **Executable Compatibility** | Version-fragile hooks | Address Library + manual updates | **Static tables (`1.6.1170`, `1.7.104`) + automatic runtime MSVC RTTI & `Setting` vtable scanner across SE/AE/GOG** |
| **Automated Moving-Camera QA** | Manual screenshot inspection | Manual in-game testing | **`96/96` live 4-scene moving-camera pass, `583/583` runtime checks, `0` D3D12 Debug Layer errors** |
| **Shader Iteration Loop** | Slow full-pack reload / closed core | Recompile cache delays | **Sub-second `F12` selective external HLSL hot-reload + `F11` GPU profiler + `F5` full-res pass dump** |
| **License & Openness** | Closed-source freeware | GPL / mixed mod silos | **Pure OSI `MIT` open source integrated with `Superframe` and `BuildLang` Mod SDK v2.0** |

### Migration Steps for Preset Authors & Graphics Modders

1. **Remove Conflicting `d3d11.dll` Wrappers:** Uninstall `d3dcompiler_46e.dll`, legacy ENB `d3d11.dll`, Community Shaders, DXVK, and D3D11 ReShade so `RAW` owns the device, context, swapchain, and reversed-Z Hi-Z pyramid cleanly.
2. **Map Colour & Tonemap Presets:** Port LUTs and tonemap curves directly into `RAW`'s 12-operator linear colour pipeline (`AgX`, `AgX Punchy`, `ACES Fitted` / `ACES 2.0`, `Khronos PBR Neutral`, `Uchimura`, `Tony McMapface`, 3D LUTs in `raw_luts/`), verified to `< 0.0027` CIEDE2000 against OpenColorIO 2.6.0 in `Superframe`.
3. **Adopt TruePBR & Complex Material Assets Unchanged:** Existing `_rmaos.dds` (TruePBR) and `_m.dds` (ENB Complex Material) texture sets load natively into `RAW`'s 4-slab layered GGX BRDF pipeline.
4. **Author Shaders in External `.hlsl` with `F12` Live Reload:** Read linearized/reversed-Z depth strictly from `HiZPyramid` (`t19` / `t31`), guard sky pixels (`depth < 0.0001` at `PostGeometry`), profile pass cost live with `F11`, and graduate shared math to `BuildLang` via `RawBridge`.



## 3. Migrating from Sample-Pack / Closed DAW Plugins to Wave 2 Physical-Model DAW

### Why Sample Libraries and Decoupled Audio Middleware Fall Short

Commercial sample libraries ship 50+ GB of frozen multi-velocity WAV recordings that cannot physically respond when you change bar thickness, strike position, room humidity, or vocal effort; game audio middleware triggers pre-baked footsteps and rain loops that drift out of sync with visual rain density or rigid-body impact velocity.

**The Playground's Wave 2 Physical-Model DAW (`packages/daw/`)** synthesizes sound directly from matter, geometry, and SI scene physics:

| Dimension | Sample-Pack / Closed VST Libraries | Middleware Event Banks (FMOD/Wwise style) | Wave 2 Physical-Model DAW (`packages/daw/`) |
| :- | :- | :- | :- |
| ** Footprint** | `10 GB` to `200+ GB` encrypted WAV monoliths | Hundreds of MB of static impact/weather loops | **`< 2 MB` of pure BuildLang + Python physics & measured material tables (`mechanical.json`)** |
| **Modal Synthesis Speed** | Pre-recorded playback only | Fixed biquad approximations | **`384,000` filter-ticks in `11.00 ms` (`69.35x` faster than Python) in `packages/daw/bld/`** |
| **Plate & Bar Physics** | Fixed strike recordings | Pitch-shifted one-shots | **Exact Leissa 1969 Navier/clamped plates (`daw/shapes_2d.py`), arbitrary polygon `Outline`, continuous strike `(x, y)`** |
| **Piano Inharmonicity** | Multi-GB per-key recordings | Static sample layers | **Steinway Model B measured `B` allpass waveguide (`87/88` keys within `10%` of Univ. of Iowa MIS recordings)** |
| **Voice & Vocal Tract** | Chopped vocal phrases | Pre-rendered dialogue only | **Self-oscillating 2-mass folds + 44 Dresden MRI area functions + 3D voxelized wave-equation tract (`tract3d.py`) + nasal/lung `airways.py`** |
| **Weather & Storms** | Looped rain/thunder MP3/WAV | Crossfaded ambient beds | **Few 1969 tortuous N-wave thunder, Marshall-Palmer rain flux, Minnaert underwater bubbles, Strouhal wind (`storms.py`)** |
| **Visual-Audio Sync** | Manual timeline nudging | Frame-approximate callbacks | **Shared `superframe.scene-physics/1` record on exact `705,600,000` flicks/s (`14,700` flicks/sample at `48 kHz`)** |
| **DAW Host & Stem Proof** | Proprietary iLok/dongle VSTs; lossy bus bounce | Closed runtime binaries | **Open MIT `superframe.clap` + VST3 (`0` sample latency, block-size bit-exact) + bit-exact `stems.py` master sum proof (`254/254` tests)** |

### Migration Steps for Composers, Sound Designers, and Game Audio Engineers

1. **Replace Sample Instruments with Material + Geometry Patches (`daw/patches.py`):** Define instruments as content-hashed JSON records (`Bar`, `String`, `RectPlate`, `CircularPlate`, `Outline`, waveguide `piano`, `rhodes`, flue/stopped `organ`, `sing`, `choir`). Changing `"aluminium"` to `"steel_mild"` automatically shifts every overtone by `sqrt(E / rho)`.
2. **Bind Game Scenes via `superframe.scene-physics/1` (`daw/scene.py`):** Emit one SI scene record (rain rate in `mm/h`, wind speed in `m/s`, struck material ID, impact coordinates) so `scene.visual_params` drives rain streak density in the renderer while `scene.render` / `bld/live.bld` drives acoustic drop flux and modal plate strikes on the exact flick clock.
3. **Load Inside Existing Commercial DAWs via CLAP (`daw/clap_build.py`):** Build `superframe.clap` (`python -m daw.clap_build out/clap`) to play BuildLang physical bars, waveguide pianos, and organs inside REAPER, Bitwig, or FL Studio with zero sample latency and bit-identical offline/real-time parity.
4. **Verify Loudness & Stem Accounting (`daw/loudness.py`, `daw/stems.py`):** Target ITU-R BS.1770 integrated loudness with 4x oversampled true-peak limiting and seal every export with `check_sum` so all stems sum bit-for-bit to the master file.



## 4. Reproducible Verification & Benchmark Commands

Run every benchmark and parity proof locally from a clean checkout:

```sh
# 1. N102 Unified Hybrid Voxel + Polygon Core (2,035,659 rays/s, 79.3x vs Python, 6/6 controls)
buildc run --release native/bld/hybrid_voxel_polygon_core.bld

# 2. 40/40 C++23-to-BuildLang 0-ULP Renderer Parity Suite (40/40 modules + 40/40 controls)
buildc build --release native/bld
./native/bld/target/release/main

# 3. OPT-052 BuildLang-NTC610 (-83.33% 4K PBR VRAM vs BC7) & Moat 7 Indirect Draw Cull (3,125x)
buildc run --release packages/world/bld/ntc610_decoder.bld
buildc run --release packages/world/bld/moat_indirect_draw_cull.bld

# 4. Cross-API WGSL + HLSL GPU Shader Parity Certificate (superframe.cross-api-parity/v1)
NATIVE_BLD_REQUIRE=1 CROSS_API_REQUIRE_NATIVE=1 BUILDC=buildc python -m pytest -q packages/world/tests/test_wave27c_cross_api_parity.py

# 5. Wave 2 Physical-Model DAW: 254/254 Physics/Audio Tests & BuildLang Real-Time Modal Bank
python -m pytest -q -p no:cacheprovider --import-mode=importlib packages/daw/tests
buildc run --release packages/daw/bld/main.bld

# 6. N99 8-Strip Silhouette-Fitted Octahedral Impostors (70.17% overdraw cut, 44.85x vs C Naive Quad)
#    (Located in companion HarperZ9/buildlang universe/omniverse/engine_octa_impostor_poc_n99.bld)
buildc run --release universe/omniverse/engine_octa_impostor_poc_n99.bld
```
