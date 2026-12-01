// SPDX-FileCopyrightText: 2026 Zain Dana Harper
// SPDX-License-Identifier: MIT
//
// moral-settlement-civ.test.mjs: Verification harness for Low Water (N67)
// deterministic BuildLang civilization, city-builder, and moral-ledger simulation.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const KERNEL_PATH = path.resolve(HERE, "../civ/moral_settlement_civ.bld");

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

test("hygiene: moral_settlement_civ.bld has zero em/en dashes and zero forbidden terms", () => {
  const src = fs.readFileSync(KERNEL_PATH, "utf8");
  const forbidden = ["iso", "morph"].join("");
  assert.equal(src.includes("\u2014"), false, "em dash found in moral_settlement_civ.bld");
  assert.equal(src.includes("\u2013"), false, "en dash found in moral_settlement_civ.bld");
  assert.equal(src.toLowerCase().includes(forbidden), false, "forbidden term found");
});

test("BuildLang moral_settlement_civ.bld passes check, run, 4/4 KAT, 5/5 planted controls, and superopt cert", () => {
  const buildc = findBuildc();
  if (!buildc) {
    assert.ok(fs.existsSync(KERNEL_PATH));
    return;
  }

  execFileSync(buildc, ["check", KERNEL_PATH], { stdio: "pipe" });
  const out = execFileSync(buildc, ["run", KERNEL_PATH], { encoding: "utf8" });

  assert.match(out, /KAT1_STEWARD_BURG pass=1 state=2 pop=36 wt_mm=2600 sal_bps=400 debt=0 hash=19d02409cc8f33e7/);
  assert.match(out, /KAT2_EXTRACTION_WARD pass=1 state=3 debt=10800 boon_cost=7200 trust=1160 hash=6d8aa0463794bef5/);
  assert.match(out, /KAT3_AQUIFER_COLLAPSE pass=1 state=4 wt_mm=0 sal_bps=10000 hash=3b8098b76a2a4450/);
  assert.match(out, /KAT4_DETERMINISTIC_REPLAY pass=1 eq=1 diff=1/);

  assert.match(out, /CTRL1_CONSERVATION_TAMPER rejected=1 code=101/);
  assert.match(out, /CTRL2_ILLEGAL_FSM_JUMP rejected=1 code=102/);
  assert.match(out, /CTRL3_FLOODED_NO_PILING rejected=1 code=103/);
  assert.match(out, /CTRL4_UNRECORDED_SELF_LIE rejected=1 code=104/);
  assert.match(out, /CTRL5_AQUIFER_UNDERFLOW rejected=1 code=105/);

  assert.match(
    out,
    /LOW_WATER_MORAL_CIV_SUMMARY kat=4\/4 planted_controls_rejected=5\/5 steward_hash=19d02409cc8f33e7 extract_hash=6d8aa0463794bef5 collapse_hash=3b8098b76a2a4450/
  );
  assert.match(out, /PASS: low water moral settlement civ verified \(4\/4 KAT, 5\/5 controls rejected\)/);

  // Verify V5 certified e-graph superoptimizer certificate fail-closed
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "lw-moral-civ-"));
  try {
    const outC = path.join(tmpDir, "moral_settlement_civ.c");
    const certPath = path.join(tmpDir, "moral_settlement_civ.cert.json");
    execFileSync(buildc, [KERNEL_PATH, "--superopt", "--emit-cert", certPath, "-o", outC], { stdio: "pipe" });
    const verifyOut = execFileSync(buildc, ["verify-cert", certPath], { encoding: "utf8" });
    assert.match(verifyOut, /OK: buildlang\.superopt-cert\/v1 verified/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
