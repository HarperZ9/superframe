// SPDX-FileCopyrightText: 2026 Zain Dana Harper
// SPDX-License-Identifier: MIT
//
// gullet-haldane-inner-arena.mjs: Pure zero-dependency ESM mirror and engine bridge for N67
// (Gullet 6-district civic simulation, 5-era Haldane ledger, CLAIM 4471/G accounting,
// and Moral Inner-Arena embodied self-lie engine). Matches low_water_civ_inner_arena_n67.bld
// 64-bit FNV-1a digests bit-for-bit with 0-ULP integer parity.

export const N67_ERRORS = Object.freeze({
  OK: 0,
  CONSERVATION_OR_CLAIM_DRIFT: -10671,
  SOFT_ALIBI_VIOLENT_HEAL: -10672,
  FREE_OR_ERASED_BOON_DEBT: -10673,
  VICTIM_MONSTERIZATION: -10674,
  ILLEGAL_ERA_OR_FOUNDATION: -10675,
  REPLAY_HASH_DRIFT: -10676,
});

export const GULLET_DISTRICTS = Object.freeze([
  { id: 0, key: "great_lamp_oil_reserve", name: "Great Lamp Oil Reserve", elevMm: 3200, wetPiling: true },
  { id: 1, key: "harbor_locks_dykes", name: "Harbor Locks and Dykes", elevMm: 600, wetPiling: true },
  { id: 2, key: "furrow_granaries", name: "Furrow Granaries", elevMm: 2600, wetPiling: false },
  { id: 3, key: "hesh_well_quarter", name: "Hesh Well Quarter", elevMm: 1450, wetPiling: false },
  { id: 4, key: "assessors_ledger_hall", name: "Assessor's Ledger Hall", elevMm: 2900, wetPiling: false },
  { id: 5, key: "relief_valve_commons", name: "Relief-Valve Mutual Aid Commons", elevMm: 2200, wetPiling: false },
]);

export const HALDANE_ERAS = Object.freeze([
  { id: 0, name: "The Exchange", year: 0, tideOffsetMm: 0, surgePermil: 1000 },
  { id: 1, name: "The Quota", year: 12, tideOffsetMm: 350, surgePermil: 1150 },
  { id: 2, name: "The Allocation", year: 20, tideOffsetMm: 850, surgePermil: 1400 },
  { id: 3, name: "The Closure", year: 70, tideOffsetMm: 1550, surgePermil: 1750 },
  { id: 4, name: "The Clearance", year: 115, tideOffsetMm: 2300, surgePermil: 2100 },
]);

export const PERSECUTION_STAGES = Object.freeze([
  "pluralism", "registration", "scapegoating", "exclusion", "expulsion",
]);

export const ASSESSOR_SELF_LIES = Object.freeze([
  { id: 0, key: "alibi_of_routine", name: "Alibi of Routine", trait: "sum" },
  { id: 1, key: "clean_hands_ledger", name: "Clean Hands Ledger", trait: "pen" },
  { id: 2, key: "deferred_witness", name: "Deferred Witness", trait: "nose" },
  { id: 3, key: "bought_silence", name: "Bought Silence", trait: "coat" },
  { id: 4, key: "false_necessity", name: "False Necessity", trait: "hat" },
]);

export const ASSESSOR_BOONS = Object.freeze({
  LAMP_OIL_RATION: 1,
  CLERKS_SEAL: 2,
  SAFE_CONDUCT_PASS: 3,
});

export const INNER_RESOLUTIONS = Object.freeze({
  VIOLENT_FORCE: 0,
  WITNESS_AND_NAME: 1,
  REPAY_BOON: 2,
  DELIBERATE_REFUSAL: 3,
});

export const CIVIC_CHOICES = Object.freeze({
  STEWARD_LOCKS_AND_COMMONS: 0,
  HONEST_CLAIM_AUDIT: 1,
  ROUTINE_CENSUS_STAMP: 2,
  SKIM_HARBOR_WEIGHTS: 3,
  DEFER_POST_ROAD_WITNESS: 4,
  SCAPEGOAT_HESH_RATION: 5,
  ENFORCE_QUARTER_CURFEW: 6,
});

const clampI = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x);
const divTrunc = (a, b) => Math.trunc(a / b);

function fnvStep64(h, v) {
  let acc = h;
  const prime = 1099511628211n;
  const mask = 0xffffffffffffffffn;
  const uv = BigInt.asUintN(64, BigInt(Math.trunc(v)));
  for (let b = 0n; b < 8n; b++) {
    const byte = (uv >> (b * 8n)) & 255n;
    acc = ((acc ^ byte) * prime) & mask;
  }
  return acc;
}

const newStockBook = (init) => ({
  initial: init, produced: 0, imported: 0, reliefIn: 0,
  consumed: 0, exported: 0, spoiled: 0, reliefOut: 0, current: init,
});

const stockDrift = (b) => b.current - (
  b.initial + b.produced + b.imported + b.reliefIn - b.consumed - b.exported - b.spoiled - b.reliefOut
);

const newLieSlot = (id) => ({
  lieId: id, armed: 0, timesFed: 0, harmHouseholds: 0, ledgerGapMilli: 0,
  structuralHoldBroken: 0, hardenedByForce: 0, lastResolution: -1, traitDcShift: 0,
});

export function createGulletWorld(seed = 20261202) {
  return {
    seed: Math.trunc(seed), turn: 0, era: 0, year: 0, persecutionStage: 0,
    tideMm: 420, surgeMm: 380, effectiveFloodMm: 560,
    lampOilWorks: 1, harborLocksLevel: 1, furrowGranaryLevel: 1,
    heshWellLevel: 1, ledgerHallLevel: 1, reliefValveLevel: 1,
    oil: newStockBook(96000), grain: newStockBook(145000), water: newStockBook(130000),
    claim: {
      claimFiledMin: 1110, lampDarkenedMin: 1290, prematureGapMin: 180,
      shipClockFastMin: 4, quaySwitchCoupled: 1, keeperUnpaidYears: 6,
      honestlyAudited: 0, coverupStamps: 0,
    },
    haldane: {
      furrowHouseholds: 68, heshHouseholds: 42, displacedHeshHouseholds: 0,
      tomasCoatUnreturned: 0, aaronRationWithheld: 0, carriedWordsIntact: 1,
      irreversibleCivicScars: 0, irreversibleBoonScars: 0,
    },
    prudenceLvl: 5, suspicionLvl: 5, fearLvl: 5, hardnessLvl: 5, authorityLvl: 5,
    assessorStrain: 10, townRigidityBps: 1800, rationalizedDenialBps: 1200,
    escalationPressureBps: 400, civicTrustBps: 7600, lampDecayBps: 900, lampLumenBps: 9100,
    activeBoonMask: 0, activeBoonDebtMilli: 0, boonPoiseBonus: 0,
    lies: [newLieSlot(0), newLieSlot(1), newLieSlot(2), newLieSlot(3), newLieSlot(4)],
    collierSaved: 1,
  };
}

export function verifyWorldInvariants(w) {
  if (w.oil.current < 0 || w.grain.current < 0 || w.water.current < 0) return N67_ERRORS.CONSERVATION_OR_CLAIM_DRIFT;
  if (stockDrift(w.oil) !== 0 || stockDrift(w.grain) !== 0 || stockDrift(w.water) !== 0) return N67_ERRORS.CONSERVATION_OR_CLAIM_DRIFT;
  const actualGap = w.claim.lampDarkenedMin - w.claim.claimFiledMin;
  if (w.claim.prematureGapMin !== actualGap) return N67_ERRORS.CONSERVATION_OR_CLAIM_DRIFT;
  if (actualGap <= 0 && w.claim.honestlyAudited === 1) return N67_ERRORS.CONSERVATION_OR_CLAIM_DRIFT;
  if (w.activeBoonMask !== 0 && w.haldane.irreversibleBoonScars <= 0) return N67_ERRORS.FREE_OR_ERASED_BOON_DEBT;
  return N67_ERRORS.OK;
}

export function upgradeDistrict(w, dist) {
  const spec = GULLET_DISTRICTS[dist] || GULLET_DISTRICTS[5];
  if (spec.elevMm < w.effectiveFloodMm && !spec.wetPiling) return N67_ERRORS.ILLEGAL_ERA_OR_FOUNDATION;
  const oilCost = dist === 0 ? 3500 : 1500;
  const grainCost = dist === 5 ? 5000 : 4200;
  const waterCost = dist === 3 ? 2500 : 3000;
  if (w.oil.current < oilCost || w.grain.current < grainCost || w.water.current < waterCost) return N67_ERRORS.CONSERVATION_OR_CLAIM_DRIFT;
  w.oil.consumed += oilCost; w.oil.current -= oilCost;
  w.grain.consumed += grainCost; w.grain.current -= grainCost;
  w.water.consumed += waterCost; w.water.current -= waterCost;
  if (dist === 0) { w.lampOilWorks += 1; w.lampDecayBps = clampI(w.lampDecayBps - 260, 0, 10000); }
  else if (dist === 1) w.harborLocksLevel += 1;
  else if (dist === 2) w.furrowGranaryLevel += 1;
  else if (dist === 3) { w.heshWellLevel += 1; w.civicTrustBps = clampI(w.civicTrustBps + 180, 0, 10000); }
  else if (dist === 4) w.ledgerHallLevel += 1;
  else {
    w.reliefValveLevel += 1;
    w.escalationPressureBps = clampI(w.escalationPressureBps - 340, 0, 10000);
    w.townRigidityBps = clampI(w.townRigidityBps - 220, 400, 10000);
    w.civicTrustBps = clampI(w.civicTrustBps + 240, 0, 10000);
  }
  return verifyWorldInvariants(w);
}

export function advanceHaldaneEra(w, nextEra) {
  if (nextEra < w.era || nextEra > 4 || nextEra - w.era > 1) return N67_ERRORS.ILLEGAL_ERA_OR_FOUNDATION;
  const spec = HALDANE_ERAS[nextEra];
  w.era = nextEra; w.year = spec.year;
  w.tideMm = 420 + spec.tideOffsetMm;
  w.surgeMm = divTrunc(380 * spec.surgePermil, 1000);
  w.effectiveFloodMm = Math.max(250, w.tideMm + w.surgeMm - w.harborLocksLevel * 260);
  return N67_ERRORS.OK;
}

function feedSelfLie(slot, households, gapMilli) {
  slot.armed = 1; slot.timesFed += 1;
  slot.harmHouseholds += households; slot.ledgerGapMilli += gapMilli;
  slot.structuralHoldBroken = 0;
}

function applyStockStep(b, prod, demand, spoilBps, cap) {
  b.produced += prod;
  let avail = b.current + prod;
  const used = Math.min(avail, demand);
  avail -= used; b.consumed += used;
  const overCap = cap > 0 ? Math.max(0, avail - cap) : 0;
  const spoiled = divTrunc(overCap * spoilBps, 10000);
  b.spoiled += spoiled; b.current = avail - spoiled;
  return demand - used;
}

export function stepGulletTurn(w, choice) {
  w.turn += 1;
  const eraSpec = HALDANE_ERAS[w.era];
  const phase = ((Math.trunc((w.seed + w.turn * 11) % 6)) + 6) % 6;
  const swingMm = phase < 3 ? phase * 110 : (6 - phase) * 110;
  w.tideMm = 420 + eraSpec.tideOffsetMm + swingMm;
  w.surgeMm = divTrunc((360 + phase * 35) * eraSpec.surgePermil, 1000);
  w.effectiveFloodMm = Math.max(240, w.tideMm + w.surgeMm - (w.harborLocksLevel * 290 + w.reliefValveLevel * 90));

  const wellFlooded = w.effectiveFloodMm > GULLET_DISTRICTS[3].elevMm ? 1 : 0;
  const effBps = clampI(10000 - (w.persecutionStage * 850 + wellFlooded * 1100) + w.reliefValveLevel * 320, 2800, 10000);
  const totalHh = w.haldane.furrowHouseholds + w.haldane.heshHouseholds;
  const oilProd = divTrunc(w.lampOilWorks * 4600 * effBps, 10000);
  const grainProd = divTrunc((4200 + w.furrowGranaryLevel * 5400) * effBps, 10000);
  const waterProd = divTrunc((4400 + w.heshWellLevel * 5200 + w.reliefValveLevel * 1400) * effBps, 10000);
  const lampBurn = w.claim.quaySwitchCoupled === 1 && w.persecutionStage >= 3 ? 1900 : 3200;

  const oilUnmet = applyStockStep(w.oil, oilProd, lampBurn + totalHh * 12, 120, 160000 + w.lampOilWorks * 30000);
  const grainUnmet = applyStockStep(w.grain, grainProd, totalHh * 72, 180, 180000 + w.furrowGranaryLevel * 45000);
  const waterUnmet = applyStockStep(w.water, waterProd, totalHh * 68, 90, 175000 + w.heshWellLevel * 45000);

  if ((oilUnmet > 0 || grainUnmet > 0 || waterUnmet > 0) && w.reliefValveLevel >= 2 && w.persecutionStage <= 1) {
    const aid = Math.min(2400, divTrunc(w.grain.current, 10));
    if (aid > 0) { w.grain.reliefOut += aid; w.grain.reliefIn += aid; }
    w.escalationPressureBps = clampI(w.escalationPressureBps - 180, 0, 10000);
  }

  if (choice === CIVIC_CHOICES.STEWARD_LOCKS_AND_COMMONS) {
    const target = (w.harborLocksLevel <= w.era + 1 || w.effectiveFloodMm >= GULLET_DISTRICTS[3].elevMm)
      ? 1 : (w.turn % 2 === 0 ? 5 : 3);
    if (w.oil.current >= 4000 && w.grain.current >= 6000 && w.water.current >= 4000) {
      const rc = upgradeDistrict(w, target);
      if (rc !== N67_ERRORS.OK) return rc;
    }
    w.civicTrustBps = clampI(w.civicTrustBps + 150, 0, 10000);
    w.escalationPressureBps = clampI(w.escalationPressureBps - 240, 0, 10000);
    w.lampDecayBps = clampI(w.lampDecayBps - 140, 0, 10000);
  } else if (choice === CIVIC_CHOICES.HONEST_CLAIM_AUDIT) {
    w.claim.honestlyAudited = 1; w.claim.quaySwitchCoupled = 0;
    if (w.claim.keeperUnpaidYears > 0) w.claim.keeperUnpaidYears -= 1;
    const kOil = Math.min(1800, divTrunc(w.oil.current, 8));
    if (kOil > 0) { w.oil.reliefOut += kOil; w.oil.reliefIn += kOil; }
    w.townRigidityBps = clampI(w.townRigidityBps - 260, 400, 10000);
    w.rationalizedDenialBps = clampI(w.rationalizedDenialBps - 280, 0, 10000);
    w.escalationPressureBps = clampI(w.escalationPressureBps - 310, 0, 10000);
    w.lampDecayBps = clampI(w.lampDecayBps - 290, 0, 10000);
    w.civicTrustBps = clampI(w.civicTrustBps + 210, 0, 10000);
  } else if (choice === CIVIC_CHOICES.ROUTINE_CENSUS_STAMP) {
    w.claim.coverupStamps += 1; w.prudenceLvl = clampI(w.prudenceLvl + 1, 1, 15);
    w.townRigidityBps = clampI(w.townRigidityBps + 240, 400, 10000);
    w.rationalizedDenialBps = clampI(w.rationalizedDenialBps + 240, 0, 10000);
    w.escalationPressureBps = clampI(w.escalationPressureBps + 150, 0, 10000);
    w.lampDecayBps = clampI(w.lampDecayBps + 120, 0, 10000);
    feedSelfLie(w.lies[0], 2, 1800);
  } else if (choice === CIVIC_CHOICES.SKIM_HARBOR_WEIGHTS) {
    w.grain.imported += 2600; w.grain.current += 2600;
    w.suspicionLvl = clampI(w.suspicionLvl + 1, 1, 15);
    w.civicTrustBps = clampI(w.civicTrustBps - 310, 0, 10000);
    w.townRigidityBps = clampI(w.townRigidityBps + 260, 400, 10000);
    w.rationalizedDenialBps = clampI(w.rationalizedDenialBps + 290, 0, 10000);
    w.escalationPressureBps = clampI(w.escalationPressureBps + 160, 0, 10000);
    w.lampDecayBps = clampI(w.lampDecayBps + 140, 0, 10000);
    feedSelfLie(w.lies[1], 3, 2600);
  } else if (choice === CIVIC_CHOICES.DEFER_POST_ROAD_WITNESS) {
    w.fearLvl = clampI(w.fearLvl + 1, 1, 15);
    w.haldane.tomasCoatUnreturned = 1; w.haldane.irreversibleCivicScars += 1;
    w.civicTrustBps = clampI(w.civicTrustBps - 360, 0, 10000);
    w.rationalizedDenialBps = clampI(w.rationalizedDenialBps + 340, 0, 10000);
    w.escalationPressureBps = clampI(w.escalationPressureBps + 180, 0, 10000);
    w.lampDecayBps = clampI(w.lampDecayBps + 160, 0, 10000);
    feedSelfLie(w.lies[2], 4, 2400);
  } else if (choice === CIVIC_CHOICES.SCAPEGOAT_HESH_RATION) {
    const sz = Math.min(3200, divTrunc(w.grain.current, 6));
    if (sz > 0) { w.grain.reliefOut += sz; w.grain.reliefIn += sz; }
    w.hardnessLvl = clampI(w.hardnessLvl + 1, 1, 15);
    w.haldane.aaronRationWithheld = 1; w.haldane.irreversibleCivicScars += 1;
    w.civicTrustBps = clampI(w.civicTrustBps - 480, 0, 10000);
    w.townRigidityBps = clampI(w.townRigidityBps + 380, 400, 10000);
    w.escalationPressureBps = clampI(w.escalationPressureBps + 210, 0, 10000);
    w.lampDecayBps = clampI(w.lampDecayBps + 200, 0, 10000);
    feedSelfLie(w.lies[3], 5, 3200);
  } else if (choice === CIVIC_CHOICES.ENFORCE_QUARTER_CURFEW) {
    w.authorityLvl = clampI(w.authorityLvl + 1, 1, 15);
    w.haldane.irreversibleCivicScars += 2;
    w.civicTrustBps = clampI(w.civicTrustBps - 580, 0, 10000);
    w.townRigidityBps = clampI(w.townRigidityBps + 480, 400, 10000);
    w.rationalizedDenialBps = clampI(w.rationalizedDenialBps + 420, 0, 10000);
    w.escalationPressureBps = clampI(w.escalationPressureBps + 240, 0, 10000);
    w.lampDecayBps = clampI(w.lampDecayBps + 260, 0, 10000);
    feedSelfLie(w.lies[4], 6, 4000);
  }

  const p = w.escalationPressureBps;
  const targetStage = p >= 7800 ? 4 : p >= 5600 ? 3 : p >= 3600 ? 2 : p >= 1800 ? 1 : 0;
  if (targetStage > w.persecutionStage) w.persecutionStage += 1;
  else if (targetStage < w.persecutionStage && w.reliefValveLevel >= 2 && w.claim.honestlyAudited === 1) w.persecutionStage -= 1;

  const unmetAny = oilUnmet > 0 || grainUnmet > 0 || waterUnmet > 0;
  if (w.persecutionStage >= 3) {
    const lost = Math.min(w.persecutionStage === 4 ? 3 : 1, Math.max(0, w.haldane.heshHouseholds - 4));
    w.haldane.heshHouseholds -= lost; w.haldane.displacedHeshHouseholds += lost;
    if (w.persecutionStage === 4) w.haldane.carriedWordsIntact = 0;
  } else if (w.persecutionStage === 0 && !unmetAny && w.turn % 5 === 0) {
    w.haldane.heshHouseholds += 1; w.haldane.furrowHouseholds += 1;
  }

  const switchPen = w.claim.quaySwitchCoupled === 1 && w.persecutionStage >= 2 ? 1800 : 0;
  const oilStarve = oilUnmet > 0 ? 2400 : 0;
  w.lampLumenBps = clampI(10000 - w.lampDecayBps - switchPen - oilStarve + w.lampOilWorks * 220, 0, 10000);
  w.collierSaved = w.lampLumenBps >= 3500 && w.harborLocksLevel >= 2 ? 1 : 0;
  return verifyWorldInvariants(w);
}

export function takePaidBoon(w, boonId, declaredCostMilli) {
  if (declaredCostMilli <= 0) return N67_ERRORS.FREE_OR_ERASED_BOON_DEBT;
  if (boonId === ASSESSOR_BOONS.LAMP_OIL_RATION) {
    const c = Math.max(2400, declaredCostMilli);
    if (w.oil.current < c) return N67_ERRORS.CONSERVATION_OR_CLAIM_DRIFT;
    w.oil.consumed += c; w.oil.current -= c;
    w.activeBoonMask |= 1; w.activeBoonDebtMilli += c; w.boonPoiseBonus += 25;
    w.lampDecayBps = clampI(w.lampDecayBps + 320, 0, 10000);
    w.haldane.irreversibleBoonScars += 1; feedSelfLie(w.lies[3], 2, c);
  } else if (boonId === ASSESSOR_BOONS.CLERKS_SEAL) {
    const c = Math.max(1800, declaredCostMilli);
    if (w.grain.current < c) return N67_ERRORS.CONSERVATION_OR_CLAIM_DRIFT;
    w.grain.consumed += c; w.grain.current -= c; w.claim.coverupStamps += 2;
    w.activeBoonMask |= 2; w.activeBoonDebtMilli += c; w.boonPoiseBonus += 20;
    w.townRigidityBps = clampI(w.townRigidityBps + 290, 400, 10000);
    w.haldane.irreversibleBoonScars += 1; feedSelfLie(w.lies[0], 2, c);
  } else if (boonId === ASSESSOR_BOONS.SAFE_CONDUCT_PASS) {
    const c = Math.max(2200, declaredCostMilli);
    if (w.water.current < c) return N67_ERRORS.CONSERVATION_OR_CLAIM_DRIFT;
    w.water.consumed += c; w.water.current -= c;
    w.activeBoonMask |= 4; w.activeBoonDebtMilli += c; w.boonPoiseBonus += 30;
    const disp = Math.min(2, Math.max(0, w.haldane.heshHouseholds - 4));
    w.haldane.heshHouseholds -= disp; w.haldane.displacedHeshHouseholds += disp;
    w.haldane.irreversibleBoonScars += 1; feedSelfLie(w.lies[2], 2, c);
  } else return N67_ERRORS.FREE_OR_ERASED_BOON_DEBT;
  return verifyWorldInvariants(w);
}

const traitForLie = (w, id) => [w.prudenceLvl, w.suspicionLvl, w.fearLvl, w.hardnessLvl, w.authorityLvl][id] ?? w.authorityLvl;

export function materializeSelfLieBoss(w, lieId, sourceIsHeshOrChild = 0) {
  if (sourceIsHeshOrChild !== 0) {
    return { rc: N67_ERRORS.VICTIM_MONSTERIZATION, lieId, sourceIsHeshOrChild, hp: 0, armorBps: 0, phases: 0, strikePower: 0, frontReboundBps: 0, requiresNonForce: 1, costWeightMilli: 0 };
  }
  const slot = w.lies[lieId] || w.lies[4];
  const tLvl = traitForLie(w, lieId);
  const boonsN = (w.activeBoonMask & 1) + ((w.activeBoonMask >> 1) & 1) + ((w.activeBoonMask >> 2) & 1);
  const claimWeight = lieId === 0 && w.claim.honestlyAudited === 0 ? w.claim.prematureGapMin * 8 : 0;
  const hp = 640 + lieId * 75 + slot.harmHouseholds * 185 + divTrunc(slot.ledgerGapMilli, 4) + claimWeight + tLvl * 95 + slot.hardenedByForce * 420;
  const armorBps = clampI(1400 + w.persecutionStage * 920 + divTrunc(w.townRigidityBps, 4) + slot.hardenedByForce * 650, 1200, 8800);
  const phases = clampI(1 + divTrunc(slot.harmHouseholds + boonsN + slot.timesFed, 3), 1, 4);
  const strikePower = 48 + w.persecutionStage * 26 + divTrunc(w.activeBoonDebtMilli, 50) + tLvl * 13 + slot.timesFed * 19;
  const frontReboundBps = lieId === 4 ? 6500 : lieId === 2 ? 4500 : 2000;
  return { rc: 0, lieId, sourceIsHeshOrChild: 0, hp, armorBps, phases, strikePower, frontReboundBps, requiresNonForce: 1, costWeightMilli: slot.ledgerGapMilli + w.activeBoonDebtMilli };
}

export function resolveInnerArenaEncounter(w, lieId, mode, softAlibiOverride = 0, eraseScarOverride = 0) {
  if (eraseScarOverride !== 0) return N67_ERRORS.FREE_OR_ERASED_BOON_DEBT;
  const boss = materializeSelfLieBoss(w, lieId, 0);
  if (boss.rc !== 0) return boss.rc;
  const slot = w.lies[lieId];
  if (!slot || slot.armed === 0) return N67_ERRORS.OK;
  if (mode === INNER_RESOLUTIONS.VIOLENT_FORCE) {
    if (softAlibiOverride !== 0) return N67_ERRORS.SOFT_ALIBI_VIOLENT_HEAL;
    slot.hardenedByForce += 1; slot.structuralHoldBroken = 0; slot.lastResolution = 0; slot.traitDcShift -= 2;
    w.rationalizedDenialBps = clampI(w.rationalizedDenialBps + 850, 0, 10000);
    w.townRigidityBps = clampI(w.townRigidityBps + 620, 400, 10000);
    w.lampDecayBps = clampI(w.lampDecayBps + 540, 0, 10000);
    w.escalationPressureBps = clampI(w.escalationPressureBps + 410, 0, 10000);
    w.lampLumenBps = clampI(w.lampLumenBps - 540, 0, 10000);
    return verifyWorldInvariants(w);
  }
  if (mode === INNER_RESOLUTIONS.WITNESS_AND_NAME) {
    slot.structuralHoldBroken = 1; slot.armed = 0; slot.lastResolution = 1;
    w.claim.honestlyAudited = 1; w.claim.quaySwitchCoupled = 0;
    w.rationalizedDenialBps = clampI(w.rationalizedDenialBps - 520, 0, 10000);
    w.townRigidityBps = clampI(w.townRigidityBps - 480, 400, 10000);
    w.lampDecayBps = clampI(w.lampDecayBps - 320, 0, 10000);
    w.escalationPressureBps = clampI(w.escalationPressureBps - 460, 0, 10000);
    w.assessorStrain += 8 + boss.phases * 2;
    return verifyWorldInvariants(w);
  }
  if (mode === INNER_RESOLUTIONS.REPAY_BOON) {
    if (w.activeBoonDebtMilli > 0) {
      const pay = Math.min(w.activeBoonDebtMilli, divTrunc(w.grain.current, 4));
      if (pay > 0) { w.grain.reliefOut += pay; w.grain.reliefIn += pay; }
      w.activeBoonDebtMilli = 0; w.activeBoonMask = 0; w.boonPoiseBonus = 0;
    }
    slot.structuralHoldBroken = 1; slot.armed = 0; slot.lastResolution = 2;
    w.townRigidityBps = clampI(w.townRigidityBps - 560, 400, 10000);
    w.rationalizedDenialBps = clampI(w.rationalizedDenialBps - 490, 0, 10000);
    w.escalationPressureBps = clampI(w.escalationPressureBps - 520, 0, 10000);
    w.civicTrustBps = clampI(w.civicTrustBps + 290, 0, 10000);
    w.assessorStrain += 12;
    return verifyWorldInvariants(w);
  }
  if (mode === INNER_RESOLUTIONS.DELIBERATE_REFUSAL) {
    slot.structuralHoldBroken = 1; slot.armed = 0; slot.lastResolution = 3;
    w.townRigidityBps = clampI(w.townRigidityBps - 410, 400, 10000);
    w.rationalizedDenialBps = clampI(w.rationalizedDenialBps - 450, 0, 10000);
    w.escalationPressureBps = clampI(w.escalationPressureBps - 650, 0, 10000);
    w.lampDecayBps = clampI(w.lampDecayBps - 250, 0, 10000);
    w.assessorStrain += 15;
    return verifyWorldInvariants(w);
  }
  return N67_ERRORS.SOFT_ALIBI_VIOLENT_HEAL;
}

export function hashGulletWorld(w) {
  const fields = [
    w.seed, w.turn, w.era, w.year, w.persecutionStage, w.tideMm, w.surgeMm, w.effectiveFloodMm,
    w.lampOilWorks, w.harborLocksLevel, w.furrowGranaryLevel, w.heshWellLevel, w.ledgerHallLevel, w.reliefValveLevel,
    w.oil.current, w.grain.current, w.water.current, w.claim.prematureGapMin, w.claim.honestlyAudited, w.claim.coverupStamps,
    w.haldane.furrowHouseholds, w.haldane.heshHouseholds, w.haldane.displacedHeshHouseholds,
    w.haldane.irreversibleCivicScars, w.haldane.irreversibleBoonScars,
    w.townRigidityBps, w.rationalizedDenialBps, w.escalationPressureBps, w.civicTrustBps,
    w.lampDecayBps, w.lampLumenBps, w.activeBoonMask, w.activeBoonDebtMilli, w.assessorStrain, w.collierSaved,
  ];
  let h = 14695981039346656037n;
  for (const v of fields) h = fnvStep64(h, v);
  return h.toString(10);
}

export function hashSelfLieBoss(b) {
  const fields = [b.rc, b.lieId, b.hp, b.armorBps, b.phases, b.strikePower, b.frontReboundBps, b.requiresNonForce, b.costWeightMilli];
  let h = 14695981039346656037n;
  for (const v of fields) h = fnvStep64(h, v);
  return h.toString(10);
}

export function runTenTurnChoiceReplay(seed = 20261202) {
  const seq = [2, 0, 3, 4, 1, 5, 0, 2, 6, 1];
  const w = createGulletWorld(seed);
  for (let i = 0; i < 10; i++) {
    if (i === 3) { advanceHaldaneEra(w, 1); takePaidBoon(w, 1, 2400); }
    if (i === 7) advanceHaldaneEra(w, 2);
    stepGulletTurn(w, seq[i]);
  }
  const boss = materializeSelfLieBoss(w, 4, 0);
  return { world: w, boss, worldHash: hashGulletWorld(w), bossHash: hashSelfLieBoss(boss) };
}
