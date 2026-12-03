- **Grazing-angle variable typography, adaptive diffusion GI, and sandboxed gamemaster director (`native/bld/art_directional_type_overprint.bld`, `art_adaptive_diffusion_gi.bld`, `low_water_gamemaster_director.bld`, `art_showcase_plates_n131.bld`).**
  Added 3D optical-baffle directional glyph SDFs (`0.0023` normal-incidence camouflage contrast vs
  `0.8981` grazing legibility contrast at `62 deg`) paired with 7-band Beer-Lambert spectral glass
  overprint, a radiance-Hessian adaptive subdivision refiner (`7.65x` fewer vertices at lower RMSE
  `0.00203 <= 0.00241`) with multi-bounce Screened-Poisson diffusion GI and analytical 3D Gaussian
  cloud scattering, and a capability-sandboxed bounded-fuel NPC/memory-room director emitting the
  320-byte `RawBridgeFrameDescV72` ABI with `20/20` fail-closed controls.
