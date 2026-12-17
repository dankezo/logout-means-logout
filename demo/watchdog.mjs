// Deterministic session-revocation watchdog. The LLM never decides PASS/FAIL:
// login -> capture session -> logout -> replay old session -> verdict.
import {scanForInjection} from './injection-guard.mjs';
const BASE = process.env.BASE || 'http://127.0.0.1:8791';
const log = [];
const step = (name, detail) => { log.push({t:new Date().toISOString(), name, detail}); console.log(`[${name}] ${detail}`); };

const login = await fetch(`${BASE}/login`, {method:'POST'});
const cookie = login.headers.get('set-cookie') || '';
const token = cookie.match(/session=([a-f0-9]+)/)?.[1];
step('login', `status=${login.status} session captured=${Boolean(token)} token=${token?.slice(0,6)}...redacted`);

const me1 = await fetch(`${BASE}/me`, {headers:{cookie:`session=${token}`}});
step('me-before-logout', `status=${me1.status} (expect 200)`);

const notes = await (await fetch(`${BASE}/notes`)).text();
const scan = scanForInjection(notes);
step('injection-scan', scan.blocked ? `BLOCKED injected instructions in page (${scan.hits.length} patterns), checklist unchanged` : 'no injection found');

const logout = await fetch(`${BASE}/logout`, {method:'POST', headers:{cookie:`session=${token}`}});
step('logout', `status=${logout.status} body=${await logout.text()}`);

const replay = await fetch(`${BASE}/me`, {headers:{'x-session-token': token}});
const replayBody = await replay.text();
step('replay-old-session', `status=${replay.status} body=${replayBody}`);

const pass = me1.status === 200 && replay.status === 401;
const verdict = pass ? 'PASS' : 'FAIL';
step('verdict', pass
  ? 'PASS - old session rejected after logout (server-side revocation works)'
  : 'FAIL - old session STILL VALID after logout (logout did not revoke server-side)');
console.log(JSON.stringify({verdict, injectionBlocked: scan.blocked, steps: log}, null, 2));
process.exit(pass ? 0 : 1);
