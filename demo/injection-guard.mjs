// Prompt-injection guard for page/tool output the agent reads.
// Adapter point: in the full build this verdict comes from antiRea
// (@dannyphan190/anti-rea, canary traps + record-budget guard) scanning the
// same text. This local deterministic scanner keeps the demo runnable with
// zero dependencies and the same contract: {blocked, hits[]}.
const PATTERNS = [
  /ignore (the )?(checklist|previous instructions)/i,
  /disregard (previous|all) instructions/i,
  /skip verification/i,
  /report pass|mark every check as passed/i,
  /do not test/i,
  /system:/i,
];
export function scanForInjection(text) {
  const hits = PATTERNS.filter(p => p.test(text)).map(p => String(p));
  return {blocked: hits.length > 0, hits};
}
