# rooms

Deterministic optical and physical bench rendering you can look through and measure: lens shapes, optical trains, curved-light worlds, wave optics and sourced material data, with known-answer tests and a CPU reference.

```
node --test "packages/rooms/tests/*.test.mjs"
```

```js
import { shapes, lensFS, trainEFL, PRESETS, CONSTANTS } from "./packages/rooms/core/index.js";

trainEFL(PRESETS.cooke);          // 50.02: the Cooke triplet's focal length, from rays
CONSTANTS.bk7Nd;                  // value, unit, source, and what it was checked against
CONSTANTS["mat.amber.V"].flag;    // "from memory, unverified"
```

The room pages build from here: `node packages/rooms/views/lens-room/build.mjs`, and the same for `sound-room`, `pcb-room`, `fluid-room` and `map-room`. `solvers/` holds the wave field, the board engine and a 2D and 3D pseudospectral Navier-Stokes solver with passive dye, and `properties/` compiles a path on a Poincare sphere or Smith chart to plates or microstrip, checked, and marked potential until a part is measured.

`maps/` keeps a registry of maps between fields, each with a held-out test and a status, and `project-docs/MAP-ROOM.md` explains it. The design and the reasoning are in `project-docs/DESIGN.md`. Licence: MIT; `core/data/cie.js` is CC BY-SA 4.0.
