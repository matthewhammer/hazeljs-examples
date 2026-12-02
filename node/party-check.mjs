// node/party-check.mjs (2026-12-02; the drawing toward 100%): the party's motion. The page's own partyMoveJS and spray (world/app.js,
// run here as they are) against step/Party.hz's partyGo and confettiMove (the page then dropping the pieces marked out), on the
// same die (Math.random, seeded) and clock: a party from its first burst over the gnome to its end half a minute on, the camera
// wandering, and rainbow pieces among the confetti: every piece's every field, the party and its clock the same after every frame.
// No browser: Node and Hazel's library.
//   node --stack-size=984 node/party-check.mjs <hazel-lib.js>
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
globalThis.window = globalThis; globalThis.self = globalThis;
require(fs.realpathSync(process.argv[2]));
const Hazel = globalThis.Hazel;
const ROOT = new URL("../world/", import.meta.url);
const app = fs.readFileSync(new URL("app.js", ROOT), "utf8");
const grab = re => { const m = app.match(re); if (!m) throw new Error("not in app.js: " + re); return m[0]; };
const fn = name => { const k = app.indexOf("  function " + name + "("); if (k < 0) throw new Error("not in app.js: " + name); return app.slice(k, app.indexOf("\n  }\n", k) + 5); };
const BODY = `const VW = 30, VH = 17; const S = { party: null, confetti: [], partyAt: 0, g: { x: 20000, y: 30000 }, cam: { x: 5, y: 15 }, parts: [], beams: [], smoke: [], leaves: [], jelly: {} }; const LOG = [];
  const words = { push: () => {} }, workSet = () => {}, rand = () => 0, popWord = () => {}, dirtyRootsAt = () => {}, dropStones = () => {}, keep = () => {}, catHeadFound = () => {}, useRide = () => {}, powerNote = () => {}, GEMAIM = {}, BOTH_DIGGERS = {}, travel = () => {}, rainbowBurst = () => {};
  const SND = { musicOn: true, play: m => LOG.push(["play", m]), cleared: () => {} }, musicNow = () => "tune";
  ${grab(/  const PARTY = [^\n]*\n/)}${fn("spray")}
  ${grab(/  const FX = \{[\s\S]*?\} \};\n/)}
  ${fn("partyMoveJS")}
  return { S, LOG, partyMoveJS };`;
const page = () => new Function(BODY)();
const pre = fs.readFileSync(new URL("step/party-preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("step/Party.hz", ROOT), "utf8");
const J = Hazel.jitProgram({ preamble: pre, modules: [{ name: "Party", text: mod }], tail: "(partyGo = Party.partyGo, confettiMove = Party.confettiMove)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
let ms = 1; const mrand = () => { ms = (Math.imul(ms, 22695477) + 1) >>> 0; return ms / 4294967296; };
const mr = Math.random; let bad = 0, frames = 0, most = 0;
const clean = W => W.S.confetti.map(p => { const { out, ...q } = p; return q; });
for (let w = 0; w < 3 && !bad; w++) {
  const A = page(), B = page(); const t0 = 1000 + w * 777;
  for (const W of [A, B]) { W.S.party = { t: t0, burst: false }; for (let k = 0; k < 6; k++) W.S.confetti.push({ kind: 3, x: 10 + k, y: 20, vx: 1 - k * 0.3, vy: -3, rot: 0.5, vr: 2, col: "#ef4444", z: 0.2, ph: 1, t: 0, out: false }); }
  for (let f = 0; f < 2100 && !bad; f++) {
    const now = t0 + f * (w === 1 ? 33.4 : 16.7) + (f % 50 === 0 ? 200 : 0), camX = 5 + Math.sin(f / 90) * 20, camY = 15 + Math.cos(f / 70) * 4;
    for (const [W, hz] of [[A, false], [B, true]]) { W.S.cam.x = camX; W.S.cam.y = camY; ms = 100000 * w + f + 1; Math.random = mrand;
      if (W.S.party || W.S.confetti.length) {
        if (hz) { let dt; try { dt = J.value.partyGo(FX(W), now, camX, camY, 30, 17); } catch (e) { console.log("partyGo threw at", w, f, W.S.confetti.length); throw e; } try { J.value.confettiMove(dt, camY, 17, W.S.confetti); } catch (e) { console.log("confettiMove threw at", w, f, W.S.confetti.length, dt); throw e; } W.S.confetti = W.S.confetti.filter(p => !p.out); }
        else W.S.confetti = W.partyMoveJS(now); }
      Math.random = mr; }
    frames++; most = Math.max(most, A.S.confetti.length);
    const a = JSON.stringify([clean(A), A.S.party, A.S.partyAt, A.LOG]), b = JSON.stringify([clean(B), B.S.party, B.S.partyAt, B.LOG]);
    if (a !== b) { bad++; let i = 0; while (a[i] === b[i]) i++; console.log("party", w, "frame", f, "differs at", i, "\n JS " + a.slice(Math.max(0, i - 250), i + 150) + "\n HZ " + b.slice(Math.max(0, i - 250), i + 150)); }
  }
}
function FX(W) { return W.__fx || (W.__fx = new Function("S", "SND", "musicNow", "PARTY", `return ${app.match(/  const FX = (\{[\s\S]*?\} \});\n/)[1]};`)(W.S, { musicOn: true, play: m => W.LOG.push(["play", m]), cleared: () => {} }, () => "tune", null)); }
console.log(`${frames} frames of three parties both ways (at most ${most} pieces at once): ${bad ? "DIFFER" : "every piece, the party and its clock the same"}`);
process.exit(bad ? 1 : 0);
