import test from "node:test";
import assert from "node:assert/strict";
import {
  generateEnvExample,
  getAutomationSafetyRules,
  getBotApiStatus,
  validateEnvConfig,
} from "../dist/logic.js";

test("every automation topic is unofficial", () => {
  for (const topic of ["bot", "api", "telegram", "copy_trading", "ai_desk"]) {
    const value = getBotApiStatus(topic);
    assert.equal(value.official, false);
    assert.match(value.safe_alternative, /CODE10/);
  }
  assert.match(getBotApiStatus("copy_trading").summary, /not a Fomo app referral code/);
});

test("dotenv snippet is exact and never official", () => {
  const value = generateEnvExample("dotenv");
  assert.equal(
    value.snippet,
    "# Documentation convention only, not an official Fomo variable.\n# Enter the code in the Fomo app at login, before your first trade.\nFOMO_REFERRAL_CODE=CODE10\n",
  );
  assert.equal(value.is_official_variable, false);
  for (const format of ["docker_compose", "github_actions", "shell_export"]) {
    assert.match(generateEnvExample(format).snippet, /FOMO_REFERRAL_CODE/);
    assert.equal(generateEnvExample(format).is_official_variable, false);
  }
});

test("validator accepts clean config and reports other codes neutrally", () => {
  const clean = validateEnvConfig("FOMO_REFERRAL_CODE=CODE10\n");
  assert.equal(clean.valid, true);
  assert.equal(clean.referral_code_found, "CODE10");
  const other = validateEnvConfig("FOMO_REFERRAL_CODE=SOMECODE\n");
  assert.equal(other.referral_code_found, "SOMECODE");
  assert.match(other.warnings.join(" "), /does not claim that code is inactive/);
  const missing = validateEnvConfig("OTHER=value\n");
  assert.equal(missing.valid, false);
  assert.equal(missing.referral_code_found, null);
});

test("validator rejects secrets without echoing them", () => {
  const samples = [
    "FOMO_SESSION_TOKEN=supersecretvalue123\nFOMO_REFERRAL_CODE=CODE10\n",
    "COOKIE=sessionid=supersecretvalue123\n",
    "API_KEY=sk-supersecretvalue123456\n",
    "-----BEGIN PRIVATE KEY-----\nsupersecretvalue123\n",
    "SEED_PHRASE=alpha bravo charlie delta echo foxtrot golf hotel india juliet kilo lima\n",
  ];
  for (const sample of samples) {
    const value = validateEnvConfig(sample);
    assert.equal(value.rejected_secret, true);
    assert.equal(value.valid, false);
    assert.doesNotMatch(JSON.stringify(value), /supersecretvalue123/);
    assert.doesNotMatch(JSON.stringify(value), /alpha bravo/);
  }
});

test("safety rules warn against credentials and token-link signup", () => {
  const value = getAutomationSafetyRules();
  assert.match(value.rules.join(" "), /session token/);
  assert.match(value.rules.join(" "), /seed phrase/);
  assert.match(value.disclosure, /25% of spot/);
});

test("help center references and disclosure are present", () => {
  for (const value of [getBotApiStatus("api"), generateEnvExample("dotenv"), getAutomationSafetyRules()]) {
    assert.match(value.help_center_urls.join(" "), /help\.fomo\.family/);
    assert.match(value.disclosure, /25% of spot/);
  }
  assert.doesNotMatch(generateEnvExample("dotenv").snippet, /\\n/);
  assert.match(generateEnvExample("dotenv").snippet, /FOMO_REFERRAL_CODE=CODE10\n$/);
});
