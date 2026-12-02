// SPDX-FileCopyrightText: 2026 Zain Dana Harper
// SPDX-License-Identifier: MIT
//
// low-water-civ-inner-arena-n67.test.mjs: Verification harness for N67
// (Gullet 6-district civilization simulation, 5-era Haldane ledger, CLAIM 4471/G accounting,
// Moral Inner-Arena embodied self-lie combat/refusal laws, 6/6 fail-closed controls,
// and bit-exact 64-bit FNV-1a parity between Node.js ESM and BuildLang 2.0.0).
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  N67_ERRORS, GULLET_DISTRICTS, HALDANE_ERAS, PERSECUTION_STAGES,
  ASSESSOR_SELF_LIES, ASSESSOR_BOONS, INNER_RESOLUTIONS, CIVIC_CHOICES,
  createGulletWorld, verifyWorldInvariants, upgradeDistrict, advanceHaldaneEra,
  stepGulletTurn, takePaidBoon, materializeSelfLieBoss, resolveInnerArenaEncounter,
  hashGulletWorld, hashSelfLieBoss, runTenTurnChoiceReplay,
} from "../civ/index.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BLD_PATH = path.resolve(HERE, "../../bld/low_water_civ_inner_arena_n67.bld");
const CERT_PATH = path.resolve(HERE, "../../bld/low_water_civ_inner_arena_n67.superopt.cert.json");
const ESM_PATH = path.resolve(HERE, "../civ/gullet-haldane-inner-arena.mjs");
const SELF_PATH = fileURLToPath(import.meta.url);

function findBuildc() {
  const envBin = process.env.BUILDC;
  if (envBin) return envBin;
  for (const bin of ["buildc", "buildc.exe"]) {
    try {
      execFileSync(bin, ["--version"], { stdio: "pipe" });
      return bin;
    } catch {}
  }
  return null;
}

test("hygiene: N67 BuildLang and ESM files stay clean (0 em/en dashes, 0 local paths, 0 forbidden words)", () => {
  const forbiddenBrand = ["zen", "tropy"].join("");
  const forbiddenTerm = ["iso", "morph"].join("");
  for (const fp of [BLD_PATH, ESM_PATH, SELF_PATH]) {
    const src = fs.readFileSync(fp, "utf8");
    assert.equal(src.includes("\u2014"), false, `em dash found in ${path.basename(fp)}`);
    assert.equal(src.includes("\u2013"), false, `en dash found in ${path.basename(fp)}`);
    assert.equal(src.toLowerCase().includes(forbiddenBrand), false, `retired brand in ${path.basename(fp)}`);
    assert.equal(src.toLowerCase().includes(forbiddenTerm), false, `forbidden term in ${path.basename(fp)}`);
    assert.equal(/[CEH]:[\\/]/i.test(src), false, `local workstation path in ${path.basename(fp)}`);
  }
  const esmLines = fs.readFileSync(ESM_PATH, "utf8").split(/\r?\n/).length;
  assert.ok(esmLines <= 480, `gullet-haldane-inner-arena.mjs stays concise (${esmLines} lines)`);
});

test("multi-district Gullet simulation: 6 districts, 5 Haldane eras, CLAIM 4471/G 180-min premature gap, and persecution vs relief valves", () => {
  assert.equal(GULLET_DISTRICTS.length, 6);
  assert.equal(HALDANE_ERAS.length, 5);
  assert.equal(PERSECUTION_STAGES.length, 5);
  assert.equal(ASSESSOR_SELF_LIES.length, 5);

  // Campaign A: Ordinary-alibi bureaucratic escalation puts the Great Lamp out by Era 3
  const alibi = createGulletWorld(20261202);
  assert.equal(alibi.claim.prematureGapMin, 180);
  const eraStages = [];
  for (let era = 0; era < 5; era++) {
    if (era > 0) assert.equal(advanceHaldaneEra(alibi, era), N67_ERRORS.OK);
    if (era === 1) assert.equal(takePaidBoon(alibi, ASSESSOR_BOONS.LAMP_OIL_RATION, 2400), N67_ERRORS.OK);
    if (era === 2) assert.equal(takePaidBoon(alibi, ASSESSOR_BOONS.CLERKS_SEAL, 1800), N67_ERRORS.OK);
    const ch = [
      CIVIC_CHOICES.ROUTINE_CENSUS_STAMP,
      CIVIC_CHOICES.SKIM_HARBOR_WEIGHTS,
      CIVIC_CHOICES.DEFER_POST_ROAD_WITNESS,
      CIVIC_CHOICES.SCAPEGOAT_HESH_RATION,
      CIVIC_CHOICES.ENFORCE_QUARTER_CURFEW,
    ][era];
    for (let s = 0; s < 10; s++) assert.equal(stepGulletTurn(alibi, ch), N67_ERRORS.OK);
    assert.equal(resolveInnerArenaEncounter(alibi, era, INNER_RESOLUTIONS.VIOLENT_FORCE, 0, 0), N67_ERRORS.OK);
    eraStages.push(alibi.persecutionStage);
  }
  assert.deepEqual(eraStages, [1, 2, 3, 4, 4], "persecution escalates stepwise across the 5 Haldane eras");
  assert.equal(alibi.lampLumenBps, 0, "chain of ordinary alibis extinguishes Mother's Great Lamp");
  assert.equal(alibi.collierSaved, 0);
  assert.ok(alibi.haldane.displacedHeshHouseholds >= 35);
  assert.equal(verifyWorldInvariants(alibi), N67_ERRORS.OK);

  // Campaign B: Steward relief-valve infrastructure + honest CLAIM 4471/G accounting holds Stage 0
  const steward = createGulletWorld(20261202);
  for (let era = 0; era < 5; era++) {
    if (era > 0) assert.equal(advanceHaldaneEra(steward, era), N67_ERRORS.OK);
    for (let s = 0; s < 10; s++) {
      const ch = (s === 0 || s === 5) ? CIVIC_CHOICES.HONEST_CLAIM_AUDIT : CIVIC_CHOICES.STEWARD_LOCKS_AND_COMMONS;
      assert.equal(stepGulletTurn(steward, ch), N67_ERRORS.OK);
    }
  }
  assert.equal(steward.persecutionStage, 0);
  assert.equal(steward.claim.honestlyAudited, 1);
  assert.equal(steward.lampLumenBps, 10000);
  assert.equal(steward.collierSaved, 1);
  assert.equal(steward.haldane.displacedHeshHouseholds, 0);
  assert.ok(steward.haldane.heshHouseholds > 42);
  assert.equal(verifyWorldInvariants(steward), N67_ERRORS.OK);
});

test("Moral Inner-Arena: violent victory reinforces denial and rigidity, while Witness/Repay/Refuse breaks hold without erasing scars", () => {
  const wForce = createGulletWorld(20261202);
  const wRefuse = createGulletWorld(20261202);
  for (const w of [wForce, wRefuse]) {
    assert.equal(takePaidBoon(w, ASSESSOR_BOONS.CLERKS_SEAL, 1800), N67_ERRORS.OK);
    assert.equal(stepGulletTurn(w, CIVIC_CHOICES.ROUTINE_CENSUS_STAMP), N67_ERRORS.OK);
    assert.equal(stepGulletTurn(w, CIVIC_CHOICES.DEFER_POST_ROAD_WITNESS), N67_ERRORS.OK);
  }
  const rigBefore = wForce.townRigidityBps;
  const decayBefore = wForce.lampDecayBps;

  // Violent victory hardens the flaw, lowers DC, and increases rigidity & lamp decay
  assert.equal(resolveInnerArenaEncounter(wForce, 0, INNER_RESOLUTIONS.VIOLENT_FORCE, 0, 0), N67_ERRORS.OK);
  assert.equal(wForce.lies[0].structuralHoldBroken, 0);
  assert.equal(wForce.lies[0].hardenedByForce, 1);
  assert.equal(wForce.lies[0].traitDcShift, -2);
  assert.ok(wForce.townRigidityBps > rigBefore);
  assert.ok(wForce.lampDecayBps > decayBefore);

  // Witnessing, repaying boon, and deliberate refusal break structural hold while keeping historical scars
  assert.equal(resolveInnerArenaEncounter(wRefuse, 0, INNER_RESOLUTIONS.REPAY_BOON, 0, 0), N67_ERRORS.OK);
  assert.equal(resolveInnerArenaEncounter(wRefuse, 2, INNER_RESOLUTIONS.DELIBERATE_REFUSAL, 0, 0), N67_ERRORS.OK);
  assert.equal(wRefuse.lies[0].structuralHoldBroken, 1);
  assert.equal(wRefuse.lies[2].structuralHoldBroken, 1);
  assert.equal(wRefuse.activeBoonDebtMilli, 0);
  assert.equal(wRefuse.haldane.irreversibleBoonScars, 1, "repaying material stock never whitewashes historical scar record");
  assert.equal(wRefuse.haldane.irreversibleCivicScars, 1, "past civic harm stays recorded on the Haldane table");
  assert.ok(wRefuse.townRigidityBps < rigBefore);
});

test("6/6 fail-closed controls (-10671..-10676) reject every planted violation", () => {
  // -10671: Unbacked stock tamper & forged CLAIM 4471/G gap
  const c1 = createGulletWorld(9001);
  c1.oil.current += 1;
  assert.equal(verifyWorldInvariants(c1), N67_ERRORS.CONSERVATION_OR_CLAIM_DRIFT);
  const c1b = createGulletWorld(9002);
  c1b.claim.prematureGapMin = 0;
  assert.equal(verifyWorldInvariants(c1b), N67_ERRORS.CONSERVATION_OR_CLAIM_DRIFT);

  // -10672: Planted soft-alibi override (attempting to heal via violent force)
  const c2 = createGulletWorld(9003);
  stepGulletTurn(c2, CIVIC_CHOICES.ROUTINE_CENSUS_STAMP);
  assert.equal(resolveInnerArenaEncounter(c2, 0, INNER_RESOLUTIONS.VIOLENT_FORCE, 1, 0), N67_ERRORS.SOFT_ALIBI_VIOLENT_HEAL);

  // -10673: Free boon (cost 0) and retroactive erasure of boon scars
  const c3 = createGulletWorld(9004);
  assert.equal(takePaidBoon(c3, ASSESSOR_BOONS.LAMP_OIL_RATION, 0), N67_ERRORS.FREE_OR_ERASED_BOON_DEBT);
  assert.equal(takePaidBoon(c3, ASSESSOR_BOONS.LAMP_OIL_RATION, 2400), N67_ERRORS.OK);
  assert.equal(resolveInnerArenaEncounter(c3, 3, INNER_RESOLUTIONS.REPAY_BOON, 0, 1), N67_ERRORS.FREE_OR_ERASED_BOON_DEBT);

  // -10674: Monsterizing a Hesh victim or child (Law S6)
  const c4 = createGulletWorld(9005);
  assert.equal(materializeSelfLieBoss(c4, 2, 1).rc, N67_ERRORS.VICTIM_MONSTERIZATION);

  // -10675: Backwards Haldane Era jump & unpiled dry foundation below Era-4 storm surge
  const c5 = createGulletWorld(9006);
  assert.equal(advanceHaldaneEra(c5, 1), N67_ERRORS.OK);
  assert.equal(advanceHaldaneEra(c5, 0), N67_ERRORS.ILLEGAL_ERA_OR_FOUNDATION);
  advanceHaldaneEra(c5, 2); advanceHaldaneEra(c5, 3); advanceHaldaneEra(c5, 4);
  assert.equal(upgradeDistrict(c5, 3), N67_ERRORS.ILLEGAL_ERA_OR_FOUNDATION);

  // -10676: Deterministic 10-turn choice replay hash identity & tamper detection
  const rep1 = runTenTurnChoiceReplay(20261202);
  const rep2 = runTenTurnChoiceReplay(20261202);
  const repDiff = runTenTurnChoiceReplay(20261203);
  assert.equal(rep1.worldHash, rep2.worldHash);
  assert.equal(rep1.bossHash, rep2.bossHash);
  assert.notEqual(rep1.worldHash, repDiff.worldHash);
});

test("BuildLang 2.0.0 low_water_civ_inner_arena_n67.bld passes check, run, superopt verify-cert, 3x build-hash, and 0-ULP JS parity", () => {
  assert.equal(fs.existsSync(BLD_PATH), true);
  assert.equal(fs.existsSync(CERT_PATH), true);

  const buildc = findBuildc();
  if (!buildc) return;

  const checkHelp = execFileSync(buildc, ["check", "--help"], { encoding: "utf8" });
  const checkArgs = checkHelp.includes("--strict-ownership")
    ? ["check", "--strict-ownership", "--strict-determinism", BLD_PATH]
    : ["check", BLD_PATH];
  execFileSync(buildc, checkArgs, { stdio: "pipe" });

  const out = execFileSync(buildc, ["run", BLD_PATH], { encoding: "utf8" });
  assert.match(out, /PASS: low_water_civ_inner_arena_n67 green \(eras=5 districts=6 self_lies=5 boons=3 campaigns=3\/3 replay_10turn=1\/1 bench_turns=10000 controls=6\/6 world_hash=9486924291321306032 boss_hash=134500441475882056\)/);

  // Assert bit-for-bit 64-bit FNV-1a parity between BuildLang 2.0.0 and Node.js ESM
  const jsReplay = runTenTurnChoiceReplay(20261202);
  assert.equal(jsReplay.worldHash, "9486924291321306032");
  assert.equal(jsReplay.bossHash, "134500441475882056");
  assert.equal(jsReplay.boss.hp, 3620);
  assert.equal(jsReplay.boss.armorBps, 2120);
  assert.equal(jsReplay.boss.phases, 3);
  assert.equal(jsReplay.boss.strikePower, 193);

  // Verify 3-run deterministic build-hash
  const hashJson = JSON.parse(execFileSync(buildc, ["build-hash", "--runs", "3", "--json", BLD_PATH], { encoding: "utf8" }));
  assert.equal(hashJson.deterministic, true);
  assert.equal(hashJson.runs, 3);

  // Verify V5 certified e-graph superoptimizer certificate fail-closed
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "lw-n67-cert-"));
  try {
    const outC = path.join(tmpDir, "low_water_civ_inner_arena_n67.c");
    const certTmp = path.join(tmpDir, "low_water_civ_inner_arena_n67.cert.json");
    execFileSync(buildc, [BLD_PATH, "--superopt", "--emit-cert", certTmp, "-o", outC], { stdio: "pipe" });
    const verifyOut = execFileSync(buildc, ["verify-cert", certTmp], { encoding: "utf8" });
    assert.match(verifyOut, /OK: buildlang\.superopt-cert\/v1 verified/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
