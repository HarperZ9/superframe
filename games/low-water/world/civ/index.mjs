// index.mjs: Public entry point for Low Water's Coastal Civilization & Settlement Layer.
export {
  ERAS, clamp, q6, detHash, computeTideState, createCoastalGrid, refreshParcelHydraulics,
} from "./tide-parcels.mjs";
export {
  RECEIPT_SCHEMA, BUILDINGS, fnv1a64Ints, sha256Canonical,
  createCoastalCivSim, replayCommands, verifyReplayReceipt,
} from "./settlement-sim.mjs";
export { extractSettlementRenderState } from "./render-hook.mjs";
export {
  N67_ERRORS, GULLET_DISTRICTS, HALDANE_ERAS, PERSECUTION_STAGES,
  ASSESSOR_SELF_LIES, ASSESSOR_BOONS, INNER_RESOLUTIONS, CIVIC_CHOICES,
  createGulletWorld, verifyWorldInvariants, upgradeDistrict, advanceHaldaneEra,
  stepGulletTurn, takePaidBoon, materializeSelfLieBoss, resolveInnerArenaEncounter,
  hashGulletWorld, hashSelfLieBoss, runTenTurnChoiceReplay,
} from "./gullet-haldane-inner-arena.mjs";
