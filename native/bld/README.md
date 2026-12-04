# The renderer in BuildLang

The renderer is moving from C++ to BuildLang one module at a time. A module counts as moved when
its BuildLang code reproduces a hash the C++ tests already pin, bit for bit. The C++ stays in
place as the reference until every caller of that module has moved.

## Run it

```bash
buildc build --release native/bld
```

```bash
native/bld/target/release/main
```

The runner prints one line a module, `same` or `DIFF`, then control lines, cross-engine parity
invariants, and a count. CI fails unless the count reads `40 of 40` today, and the number grows
with each module.

## Moved so far

| Module | C++ source | BuildLang | Pinned in |
|---|---|---|---|
| Art scene: ray caster, sun shadow, sky and ambient shading, four samples a pixel | `src/renderer/art_scene.cpp`, `art_scene_trace.cpp`, `art_scene_prims.hpp` | `art_scene.bld`, `art_prims.bld` | `tests/test_art_strokes.cpp`, lit buffer of frame 0 at 256 x 144, `0x8e70a9159d2007bf` on GCC and MSVC |
| World anchor: triplanar surface charts and sky cube-map coordinates in f32 canvas layout | `src/renderer/art_anchor.cpp`, `raw/renderer/art_anchor.hpp` | `art_anchor.bld` | `tests/test_art_strokes.cpp`, anchor buffer of frame 0 at 256 x 144, `0x364d778712fdc849` on GCC and MSVC |
| Three-quarter town ray caster and Scheimpflug tilt-shift CoC map (`town_map`) | `src/renderer/art_scene_town.cpp`, `src/renderer/art_tiltshift.cpp` | `art_town_coc.bld` | `tests/test_art_tiltshift.cpp`, CoC buffer at 256 x 144, `0x2c4cd941314f50b5` on GCC and MSVC |
| Three-quarter town night lighting, shadowed sodium spot lamp cone, and emissive sodium globes/window | `src/renderer/art_scene_town.cpp`, `src/renderer/art_scene.cpp` | `art_town_lit.bld` | `tests/test_art_tiltshift.cpp`, `townNight` lit buffer at 256 x 144, `0x91ee8ea81ab861f0` on GCC and MSVC |
| 8-bit sRGB encoder (`encode8`/`codes8`) and stylised-track metrics (`instability`, `splitmix`, `pairedBootstrap`) | `src/renderer/art_metrics.cpp`, `raw/renderer/art_metrics.hpp` | `art_metrics.bld` | `tests/test_art_strokes.cpp`, `codes8(lit)` at 256 x 144, `0xbf2cbc974ff8fcad` on GCC and MSVC |
| Stroke-orbit exposure tonemap reference (`paintReference`) and camera reprojection motion vectors (`motionTo`) | `src/renderer/art_strokes.cpp`, `src/renderer/art_scene.cpp` | `art_strokes_ref.bld` | `tests/test_art_strokes.cpp`, `paintReference(lit, 1.0)` `0x4add0d97495fd95d` and `motionTo(f1, v0)` `0x30d7597963cbf119` on GCC and MSVC |
| Half-resolution tilt-shift defocus, rim-guarded weight, and bilinear compose (`unlinedHalf`, `defocusWeight`, `paintDefocus`) | `src/renderer/art_tiltshift_paint.cpp`, `src/renderer/art_scene.cpp` | `art_tiltshift_defocus.bld` | `tests/test_art_tiltshift.cpp`, `codes8(paintDefocus(..., Gaussian))` at 256 x 144, `0x6d3f8b9acb221e67` on GCC and MSVC |
| Conversation room ray caster, group bounding slabs, burst drop-in animation, and studio key lighting (`SceneKind::Room`) | `src/renderer/art_scene_room.cpp`, `raw/renderer/art_room.hpp` | `art_scene_room.bld` | `tests/test_art_strokes.cpp`, `Room` lit buffer (`t=3.0`) at 256 x 144, `0xc99282210e56cf4a` on GCC and MSVC |
| P23 lens and print effect stack: quarter-res bright pass, 24-tap halation, 4-axis star, chromatic aberration, cat-eye vignette, and PCG film grain (`fxStack`) | `src/renderer/art_tiltshift_fx.cpp`, `src/renderer/style_image.cpp` | `art_tiltshift_fx.bld` | `tests/test_art_tiltshift.cpp`, `fxStack(night, townNight.lit)` at 256 x 144, `0x593c8ac027015c51` on GCC and MSVC |
| Analytic physical skies and baked environment cubemaps: Preetham daylight, CIE overcast, Beer-Lambert sun disk deposition (`sky::bake`) | `src/renderer/sky.cpp`, `raw/renderer/lighting_cube.hpp` | `art_sky.bld` | `tests/test_sky.cpp`, 3 analytic environments at 16 x 16 cube faces, `0x4774e06b9efdb90d` on GCC and MSVC |
| Physically based GGX specular BRDF: Heitz VNDF directional albedo, height-correlated Smith V/G2, Schlick Fresnel, and 64-point Gauss-Legendre quadrature | `src/renderer/brdf.cpp`, `raw/renderer/brdf.hpp` | `art_brdf.bld` | `tests/test_brdf_furnace.cpp`, 16 x 16 VNDF + lobe + GL64 grid, `0xe8d741020e6f146a` on GCC and MSVC |
| Dither goldens: Bayer 2/4/8, Floyd-Steinberg, Atkinson, Stucki, BlueNoise, LineFill, ContourFill | `src/renderer/dither.cpp`, `raw/renderer/dither.hpp` | `art_dither.bld` | `tests/test_dither.cpp`, 9 methods x (256 x 64 ramp + 128 x 128 card), `0xb9ca7e2db4a440f7` |
| Procedural noise goldens: 20 value, gradient, Worley, curl, blue-noise, and domain-warped fields | `src/renderer/noise.cpp`, `raw/renderer/noise.hpp` | `art_noise.bld` | `tests/test_noise.cpp`, 20 fields x 128 x 128, `0xbb69adfcaefa21bc` |
| Fractal dither lighting: analytic scene trace and screen/fractal Bayer rank thresholding | `src/renderer/fractal_scene.cpp`, `src/renderer/style_ditherlight.cpp` | `art_fractal_dither.bld` | `tests/test_fractal_dither.cpp`, 3 level planes at 256 x 144 (`0x5ac361b7dfe0a6bb`, `0x922c22c7c711d410`, `0x31c2b5c49d02867d`) |
| Colour math and tone mapping: 5 primary matrices + Bradford, sRGB/BT.1886/PQ transfers, Khronos PBR Neutral, and Filament AgX | `src/renderer/colour_math.cpp`, `raw/renderer/colour.hpp` | `art_colour.bld` | Live C++23 oracle over 33^3 RGB cube, `0xbe6b65ab61737ae6` |
| Froxel clustered lighting and punctual illuminance: 16 x 9 x 24 frustum AABBs, Arvo 1990 sphere-AABB assignment, KHR punctual EV100 | `src/renderer/lighting_clusters.cpp`, `src/renderer/lighting_lights.cpp` | `art_lighting_clusters.bld` | Live C++23 oracle over 3,456 froxels + 64 lights, `0xc93a45505a52aa3d` |
| Float64 SDF evaluator, sphere tracer, shading terms, analytic/Simpson height fog, and Henyey-Greenstein phase | `src/renderer/sdf_eval.cpp`, `src/renderer/sdf_march.cpp` | `art_sdf.bld` | Live C++23 oracle (CSG + fractal + march + fog), `0x441e439d92cdee53` |
| glTF 2.0 PBR microfacet lobes and Belcour-Barla / Airy thin-film iridescence | `src/renderer/pbr_lobes.cpp`, `src/renderer/pbr_iridescence.cpp` | `art_pbr_lobes.bld` | Live C++23 oracle (GGX + sheen/BTDF + Airy fast/spectral), `0x1da1fb8c3ac0b50f` |
| 12-bin SAH triangle BVH builder, Ize 2013 robust slab traversal, and Woop-Benthin-Wald 2013 watertight ray-triangle intersection | `src/renderer/bvh.cpp`, `src/renderer/rt_bvh_sah.cpp` | `art_bvh.bld` | Live C++23 oracle (tree + SAH + closest + occluded), `0xc950370edf7ab36c` |
| PLOC (Meister and Bittner 2018) parallel locally-ordered clustering Morton BVH builder and watertight traversal | `src/renderer/rt_bvh.cpp`, `raw/math/primitives.hpp` | `art_ploc_bvh.bld` | Live C++23 oracle (tree + SAH + closest + occluded), `0xa826c415ba37a213` |
| Temporal Anti-Aliasing (TAA) resolve: Halton(2,3) jitter, 3x3 velocity dilation, 4x4 Catmull-Rom resample, YCoCg variance clipping | `src/renderer/taa.cpp`, `raw/renderer/taa.hpp` | `art_taa.bld` | Live C++23 oracle (jitter + full + raw + accum), `0x1948d3ac3111573e` |
| Ground-Truth Ambient Occlusion (Jimenez et al. 2016): horizon-angle slicing, projected-normal hemisphere clamping, closed-form cosine integration | `src/renderer/post_gtao.cpp`, `raw/renderer/post.hpp` | `art_gtao.bld` | Live C++23 oracle (proj + std + hi), `0x28cadd1bf99ef7cf` |
| Screen-Space Mirror Reflections (SSR): 1/depth DDA screen marching, 8-step bisection refinement, and back-layer hidden-entry guard | `src/renderer/post_ssr.cpp`, `raw/renderer/post.hpp` | `art_ssr.bld` | Live C++23 oracle (std + noback + viewNormal control), `0xfba75d3ca1ba5ca1` |
| CRT colour purity and degauss: 2-octave PCG value-noise magnetisation, geomagnetic dipole drift, damped 60 Hz degauss coil, 3-gun phosphor landing matrix | `src/renderer/style_purity.cpp`, `src/renderer/style_image.cpp` | `art_purity.bld` | Live C++23 oracle (magnetised + earth-field + degauss + radial control), `0x2ba3846871f3701a` |
| CRT composite signal: NTSC Y'IQ quadrature modulation, raised-cosine chroma filter, comb dot-crawl decode, and multipath ghosting | `src/renderer/style_crt_signal.cpp`, `raw/renderer/style_crt.hpp` | `art_crt_signal.bld` | Live C++23 oracle (composite + comb + ghost + bypass control), `0x0b4c621d072ff134` |
| CRT faceplate glass optics: Beer-Lambert tint attenuation, curved Fresnel reflection, and dual-surface halation bounce | `src/renderer/style_crt_glass.cpp`, `raw/renderer/style_crt.hpp` | `art_crt_glass.bld` | Live C++23 oracle (faceplate + halation + glare + clear control), `0x4477974d58b7f8b3` |
| CRT electron beam and phosphor mask: Gaussian beam spot blooming, shadow-mask/aperture-grille triads, and phosphor persistence decay | `src/renderer/style_crt_beam.cpp`, `raw/renderer/style_crt.hpp` | `art_crt_beam.bld` | Live C++23 oracle (beam + grille + shadow mask + flat control), `0xcf3c2ef1a58b54b7` |
| Camera lens aberrations: Brown-Conrady distortion, lateral chromatic shift, cos^4 vignetting, and oblique coma blur | `src/renderer/style_lens.cpp`, `raw/renderer/style_lens.hpp` | `art_lens.bld` | Live C++23 oracle (anamorphic + vintage + macro + zero-aberration control), `0xbd8268cb80d70739` |
| CRT EHT voltage sag and diffeomorphic caricature: scan-causal beam-current droop and fold-free salience warp | `src/renderer/style_sag.cpp`, `raw/renderer/style_sag.hpp` | `art_sag.bld` | Live C++23 oracle (sag + caricature + combined + zero-sag control), `0xc093c83f3628e436` |
| Photochemical film optics: Fresnel TIR halation, 160x80x48 pressure-plate bounce, Boolean grain coverage, and 512x16 Poisson CDF grain | `src/renderer/style_film_optics.cpp`, `src/renderer/style_image.cpp` | `art_film_optics.bld` | Live C++23 oracle (halation + grain + coupled + zero-albedo control), `0xce8d086fa30550d9` |
| OKLab perceptual colour space and retro palette quantization: IEC sRGB/linear, Ottosson OKLab, 13 retro palettes (119 entries) | `src/renderer/style_oklab.cpp`, `raw/renderer/style_oklab.hpp` | `art_oklab.bld` | Live C++23 oracle (roundtrip + 13 palettes + quantize + sRGB Euclidean control), `0x7e6d89e1bdc206b0` |
| Temporal palette hysteresis: Schmitt-trigger colour locking, motion reprojection, depth discontinuity guard, and K=5 persistence | `src/renderer/style_hysteresis.cpp`, `src/renderer/style_oklab.cpp` | `art_hysteresis.bld` | Live C++23 oracle (static + panning + depth break + zero-margin control), `0xf449c65538876a32` |
| Paper fibre transport and pigment flocculation: stochastic cellulose field, 7x7 anisotropic conductivity tensor, CFL explicit PDE, Beer-Lambert reflectance | `src/renderer/style_fibre.cpp`, `src/renderer/style_image.cpp` | `art_fibre.bld` | Live C++23 oracle (coldpress + hotpress + rough + isotropic control), `0x1530d0d4a57b7e47` |
| Palette-ramped dithered lighting: OKLab cool/warm material ramp synthesis (44+62 entries), wrapped radial lights, and two-phase Bayer 8x8 shading | `src/renderer/style_palettelight.cpp`, `src/renderer/style_ditherlight.cpp` | `art_palettelight.bld` | Live C++23 oracle (ramps + wrapped light + dithering + zero-ambient control), `0x217f4000ac49695a` |
| Curvature-aligned cross-hatching: 5-primitive still-life SDF sphere tracer, 3x3 Weingarten shape operator eigenvectors, octave crossfade, grazing contours | `src/renderer/style_hatch.cpp`, `raw/renderer/style_hatch.hpp` | `art_hatch.bld` | Live C++23 oracle (still-life + principal directions + contours + umbilical control), `0xbd556d27b9d7c43a` |
| Analog VHS tape signal path: 4 fsc transport jitter, helical head-switch skew, 65-tap Blackman-sinc FM luma, color-under chroma, dropout concealment | `src/renderer/style_vhs.cpp`, `src/renderer/style_image.cpp` | `art_vhs.bld` | Live C++23 oracle (SP + EP + worn tape + zero-artifact control), `0x3d1d72cd65bf012c` |
| Photochemical developer adjacency PDE: coupled two-species developer exhaustion and bromide inhibition reaction-diffusion, Eberhard/Mackie edge halos | `src/renderer/style_adjacency.cpp`, `raw/renderer/style_adjacency.hpp` | `art_adjacency.bld` | Live C++23 oracle (eberhard + mackie + exhausted + coarse grid + un-exhausted control), `0x0ec9f05a5d1593ee` |
| Thin-film iridescence stack: Belcour-Barla 8-harmonic conductor + complex s/p polarized dielectric (4001-entry CIE table), 401-nm Airy spectral + exact evanescent TIR | `src/renderer/pbr_iridescence.cpp`, `src/renderer/pbr_lobes.cpp` | `art_iridescence.bld` | Live C++23 oracle (unpol + pol + spectral + exact + 2-harmonic control), `0x8f2237c505d64908` |
| Combat impact presentation: dual-component Hermite keyed + 100 Hz symplectic Euler ShakeCam (3 px telegraph / 6 px caps) and 4x4 MSAA RGB8 primitives | `src/renderer/impact.cpp`, `raw/renderer/impact.hpp` | `art_impact.bld` | Live C++23 oracle (shakecam + ribbons/hitmarkers + smears + bursts + tell_cap control), `0x44af93a563af88da` |
| Cascaded shadow maps and contact shadows: Duff 2017 light basis, 4-cascade PSSM texel-snapped fit + scene enclosure, 8-bit subpixel CPU triangle shadow rasterizer, Vogel-disc Hard/PCF/PCSS filtering, and screen-space contact shadows | `src/renderer/shadows.cpp`, `src/renderer/shadow_raster.cpp`, `raw/renderer/shadows.hpp` | `art_shadows.bld` | Live C++23 oracle (cascades + raster + Hard/PCF/PCSS lookup + contact shadows + unstable-fit control), `0xe4e3f2a0c68a8b95` |

`wave25f_parity.bld` also links Superframe's 100 Hz latency-faithful simulation mode and Deja-VAE
10-step Moore-Penrose null-space back-projection invariants directly to compiled BuildLang f64
arithmetic (`packages/world/tests/test_wave25f_buildlang_parity.py` and
`superframe/tests/wave25f_cross_engine_parity.test.mjs`).

`scene_parity_probe.bld` is a canonical 64 x 64 f32 compute probe compiled from one BuildLang
source to both `--target wgsl` (WebGPU) and `--target hlsl` (DX12) under the
`superframe.cross-api-parity/v1` certificate (`packages/world/physai/cross_api_parity.py`,
`superframe/lib/cross_api_parity.mjs`), pinning 0-bit quantized 100 Hz state hash parity,
PSNR >= 60 dB, and p99 OKLab DeltaE <= 0.002 with fail-closed planted controls.

`hybrid_voxel_polygon_core.bld` implements the N102 unified hybrid voxel and polygon engine core.
It combines sparse brick SVO voxel ray-marching, watertight Q16.16 polygon triangle-mesh BVH
intersection, zero-clipping depth and seam-weld compositing, and the 240-byte C-layout
`raw_bridge_abi` interop contract shared across `HarperZ9/raw`, `HarperZ9/superframe`, and
`games/low-water/`. Its companion Vulkan 1.0 SPIR-V and DX12 HLSL depth-resolve compute kernel
lives in `hybrid_voxel_polygon_core_shaders.bld`, gated by six fail-closed engine controls
covering error codes `-1021` through `-1026`.

Wave 108 adds six pure BuildLang v2.9.0 engine solver and multi-backend GPU shader modules with
certified `buildlang.superopt-cert/v1` proofs and fail-closed planted controls:
- `sf_restir_pt_spectral_solver_w108.bld`: 4-band CIE spectral path tracer with exact Kulla-Conty GGX white-furnace conservation and ReSTIR-PT pairwise MIS Jacobian shift mapping (`--planted-unbiased-break`).
- `sf_xpbd_fem_contact_solver_w108.bld`: 120 Hz coupled XPBD + Neo-Hookean FEM volumetric strain + Coulomb friction cone contact solver (`--planted-penetration-leak`).
- `sf_spectral_curl_fluid_solver_w108.bld`: 3D Eulerian Navier-Stokes fluid solver with Red-Black Gauss-Seidel Poisson projection, vorticity confinement, and bounded MacCormack advection (`--planted-divergence-leak`).
- `sf_autodiscols_practical_ls_w108.bld`: Practical-case Cholesky + iterative-refinement least-squares solver (`3.05x` faster than MGS-QR) with automatic residual-gated QR fallback on ill-conditioned matrices (`--planted-illcond-bypass`).
- `sf_fisher_geom_optimizer_w108.bld`: Backprop-free damped Fisher Information Matrix natural-gradient optimizer for anisotropic material/BRDF fitting (`--planted-flat-metric`).
- `sf_w108_engine_shaders.bld`: Single-exit pure `f32` GPU shader library compiled across all 5 GPU targets (`HLSL`, `WGSL`, `GLSL`, `MSL`, `SPIR-V`) and verified with Windows SDK `dxc` (`-T lib_6_6`).

Wave 109 adds six pure BuildLang v2.9.0 robotics, electromagnetic, molecular-dynamics, geometric-perception, and deformable-asset solvers plus a 5-target GPU shader library:
- `sf_articulated_steel_solver_w109.bld`: 16-environment 4-DOF serial articulated manipulator & teleop physics solver with exact link-length invariance (`3.33e-16`), Coulomb friction, and symplectic implicit damping (`--planted-joint-blowup`).
- `sf_quasi_tem_tdr_fdtd_w109.bld`: Single-language 2D Quasi-TEM inhomogeneous dielectric Laplace SOR impedance solver (`Z0=49.40 Ohm`, `eps_eff=3.052`) paired with a 128-cell 1D Telegrapher Yee FDTD TDR simulator verifying analytic reflection `Gamma = 1/3` (`err=1.42e-5`, `--planted-cfl-violate`).
- `sf_symplectic_md_reaction_cert_w109.bld`: 6-carbon cyclohexene Diels-Alder Velocity-Verlet symplectic MD proving NVE energy conservation (`1.15e-5`), `6.75e-16` time-reversal closure, heat-bath sigma-bond lock-in (`r=1.519 A`), and `5.12e-5 A` tolerance certificate against a `dt/16` reference oracle (`--planted-euler-drift`).
- `sf_embodiverse_degraded_control_w109.bld`: Adaptive multi-embodiment control across 57 total DOF (12-DOF tendon hand, 16-DOF snake, 29-DOF humanoid) identifying `-35%` to `-45%` live actuator degradation and encoder bias online (`rms < 3.2e-5`, `--planted-blind-pd`).
- `sf_agentic_geom_perception_w109.bld`: Procedure-selecting classical 3D geometric pose solver with IRLS Huber + RANSAC gating rejecting 31% correspondence outliers (`rot_err=1.35e-4 rad`, `trans_err=9.81e-4 m`, `--planted-fixed-no-ransac`).
- `sf_usdcraft_deformable_action_gate_w109.bld`: Four-family deformable asset action verifier (`Rigid` drop, `Rod` XPBD cable hang, `Shell` cloth fold, `Volume` Neo-Hookean squeeze with `det(F)=0.971`, `--planted-volume-inversion`).
- `sf_w109_multiphysics_em_shaders.bld` & `sf_w109_multiphysics_em_shaders.hlsl`: Single-source pure `f32` GPU shader library for articulated linked-flow joints, Quasi-TEM SOR cells, Telegrapher FDTD V/I steps, Morse heat-bath velocity updates, and RNA clash penalties compiled across `HLSL` (`dxc -T lib_6_6` PASS), `WGSL`, `GLSL`, `MSL`, and `SPIR-V 1.5`.

Wave 110 adds two pure BuildLang v2.9.0 hyperspherical latent geodesic and biological Gaussian splat regrowth solvers plus a 5-target GPU shader library:
- `sf_sphere_encoder_geodesic_w110.bld`: 64D unit hypersphere (`S^{63}`) SLERP geodesic walk with Riemannian `Exp`/`Log` map closure (`exp_log_err=5.15e-16`), tangent-space orthogonality (`6.94e-17`), and unit-norm preservation (`max_norm_err=5.55e-16`, `164 us`, `--planted-euclidean-lerp`).
- `sf_splat_bio_regrowth_w110.bld`: 16x16 Gray-Scott reaction-diffusion colonization PDE coupled to anisotropic 3D Gaussian splat spawning (`73.44%` coverage, `1,604` spawned splats, `0` PDE bounds violations, `0` SPD covariance violations, `18.0 ms`, `--planted-cov-degenerate`).
- `sf_w110_sphere_splat_shaders.bld` & `sf_w110_sphere_splat_shaders.hlsl`: Single-source pure `f32` GPU shader library for spherical geodesic SLERP, Cayley orthogonal rotation, Gray-Scott `u`/`v` updates, and SPD anisotropic Gaussian splat alpha compiled across `HLSL` (`dxc -T lib_6_6` PASS), `WGSL`, `GLSL`, `MSL`, and `SPIR-V 1.5`.

Wave 111 adds five pure BuildLang v2.9.0 engine scene-graph, multi-view back-projection, glass stereo, garment cloth retargeting, and geospatial city camera solvers plus a 5-target GPU shader library:
- `sf_typed_scene_dirty_upload_w111.bld`: Typed `SceneData` primitive table (256 prims, 16 frames) with sparse dirty-tracked GPU scene uploads (`252/4,096` slots, `16.25x` bandwidth reduction, `0` oracle mismatches) and generation-checked PSO/draw-command ownership (`64` draw rebuilds, `0` stale PSO handles, `159 us`, `--planted-dirty-miss`).
- `sf_multiview_sdf_reproj_glb_w111.bld`: Watertight closed manifold (`V=482, E=1440, F=960, chi=2, open_edges=0`) with occlusion-aware normal-weighted multi-view reference texture back-projection lifting PSNR from `15.74 dB` to `53.50 dB` (`+37.76 dB`, `400 us`, `--planted-open-boundary`).
- `sf_agentic_glass_stereo_layers_w111.bld`: Agentic bimodal stereo depth separator recovering both closed glass doors (`glass_recall=1.0`, `max_glass_err=2.30e-3 m`) and transmitted background room depth (`max_room_err=1.27e-2 m`, `207 us`, `--planted-single-layer-stereo`).
- `sf_pattern_seam_retarget_cloth_w111.bld`: Vendor-agnostic 2D sewing-pattern seam assembly, two-layer folded collar (`min_collar_sep=0.010 m`), and 5-size (`M..6XL`) body-shape garment retargeting with `max_seam_gap=0` and `0.00%` body penetration (`360` verts, `2.31 ms`, `--planted-seam-tear`).
- `sf_geospatial_city_cam_world_w111.bld`: Geospatially grounded ENU coastal-city world (`8` parametric towers, geodetic round-trip `1.28e-9 m`) with a $C^2$ street-to-aerial cubic Bezier camera planner (`0` collisions, `min_clear=8.0 m`, `76 us`, `--planted-building-clip`).
- `sf_w111_engine_world_shaders.bld` & `sf_w111_engine_world_shaders.hlsl`: Single-source pure `f32` GPU shader library for dirty scene slot packing, collar/body projection, 4D seamless torus noise warp, Fresnel dual-layer glass stereo blend, and multi-view back-projection weighting compiled across `HLSL` (`dxc -T lib_6_6` PASS), `WGSL`, `GLSL`, `MSL`, and `SPIR-V 1.5`.

Wave 112 adds two pure BuildLang v2.9.0 planetary terrain and representation-geometry solvers plus a 5-target GPU shader library:
- `sf_infinitediffusion_laplacian_world_w112.bld`: Stateless `O(1)` seed-addressable 5-band Laplacian Denoising terrain pyramid spanning `[-8468.90 m, +7369.33 m]` inside `[-11000 m, +9000 m]` with exact `0.0` chunk seam parity across independently evaluated adjacent boundaries, exact `0.0` teleport order invariance, exact `0.0` band reconstruction error, and `0.575 m` sub-meter micro-relief (`5.50 ms`, `--planted-chunk-seam-drift`).
- `sf_code_as_pixels_multigeom_w112.bld`: MultiGeom multi-scale diffusion distance Data Processing Inequality contraction verifier across scales `t = 1, 2, 4, 8` (`0` violations, `mean_contraction=0.8481`) paired with Code-as-Pixels executable in-loop coordinate-snap denoising reducing layout error from `0.0592` to `0.0` (`64 us`, `--planted-dpi-violate`).
- `sf_w112_infinitediff_dylomo_shaders.bld` & `sf_w112_infinitediff_dylomo_shaders.hlsl`: Single-source pure `f32` GPU shader library for stateless Laplacian terrain bands, DyLoMo-DiT sparse low-rank expert accumulation, speculative acceptance probability, Code-as-Pixels coordinate snapping, and MultiGeom diffusion kernels compiled across `HLSL` (`dxc -T lib_6_6` PASS), `WGSL`, `GLSL`, `MSL`, and `SPIR-V 1.5`.

During the first port all 110,592 colour floats of that frame were also compared one by one
against a C++ build and were equal.

## The parity kit

`kit.bld` holds what every port shares, so the next module starts from working parts:

- `V3` and its arithmetic, written in the C++'s order of operations.
- The renderer's FNV-1a over 32-bit floats and over bytes. It starts at 1469598103934665603, one
  digit short of the usual offset, because every pinned hash depends on that value.
- `report`, which compares a module's hash with the pin and prints the line.

`main.bld` is the runner. Adding a module is three steps: write `<module>.bld`, add `mod <module>;`
and add one `report` line with the hash copied from the C++ test.

Each module also gets a control: an input that must produce a different hash. A check that cannot
fail proves nothing.

## Method notes

- Keep every floating-point expression in the C++'s order. `a + b + c` and `a + (b + c)` differ in
  the last bit, and the hash sees it.
- A term the C++ multiplies by zero stays in the expression as a zero.
- Narrow to 32 bits only where the C++ does: `(v as f32).to_bits()` at the buffer write.
- When a hash differs, compare the two programs float by float before reading code. On the first
  port the floats were equal and the fault was the hash's starting value.

## Speed

The first draft kept each vector in a heap `Vec<f64>` and took 0.42 s for one frame. With `V3` as
a struct, the same frame and the control frame together take 0.08 s on the same machine, single
threaded. The C++ uses a row-parallel loop; a parallel loop here is the next measurement.

## Next modules

In order: the stroke and paint passes (`style_paint.cpp` oil and watercolour, whose pinned hashes
`0x3745369e1e2a4c6f` and `0x89864af512059e7c` live in `tests/test_art_strokes.cpp`) and the
half-resolution painted tilt-shift defocus pass (`0x1a208990a1cda158` in `tests/test_art_tiltshift.cpp`).
