// Missions: short jobs around the town. They run on the streets; nothing is timed or scored at a place of worship.
import { THREE, G, M, heightAt, floorAt, collide, clamp } from './core.js';
import { SITES } from './sacred.js';
import { INFO } from './info.js';
import { nearRoad, sample } from './graph.js';
import { $, ICON, findRoute } from './ui.js';
import { palette } from './people.js';
import { JOB as SAY } from './lines.js';

export const LIST = [
  { id: 'hire', mode: 'tuk', si: 'ත්‍රීවීල් හයර්', en: 'Tuk-tuk hires', d: 'මගියෝ 4 දෙනෙක් යන තැන්වලට ඇරලවන්න. ඉක්මනට, හැප්පෙන්නේ නැතුව ගියොත් ටිප් එකකුත් හම්බෙනවා.', e: 'Take 4 passengers where they want to go. Quick and smooth rides earn a tip.' },
  { id: 'food', mode: 'bike', si: 'කෑම ඩිලිවරි', en: 'Food delivery', d: 'බයික් එකෙන් කෑම පාර්සල් 5ක් වෙලාවට ගිහින් දෙන්න. එකක් දුන්නම තව වෙලාව ලැබෙනවා.', e: 'Deliver 5 parcels before the clock runs out. Each drop adds time.' },
  { id: 'train', mode: 'car', si: 'කෝච්චිය පරද්දන්න', en: 'Beat the train', d: 'අලුත්ගම ඉඳන් බෙන්තොට ස්ටේෂන් එකට කෝච්චියට කලින් යන්න.', e: 'Reach Bentota station before the train that leaves Aluthgama with you.' },
  { id: 'race', mode: 'super', si: 'ගාලු පාරේ රේස් එක', en: 'Galle Road sprint', d: 'සුපර් කාර් එකෙන් අලුත්ගම හන්දියේ ඉඳන් වරාහේනට. ඇත්ත පාරේදි නම් මෙහෙම යන්න එපා!', e: 'Through every gate from Aluthgama junction to Warahena. Only in the game, never on the real road!' },
  { id: 'school', mode: 'tuk', si: 'ස්කෝල් හයර් එක', en: 'School run', d: 'ළමයි 4 දෙනෙක් සහිරා විද්‍යාලයට. පැයට කිලෝමීටර් 40ට වඩා වේගෙන් යන්න එපා, හැප්පෙන්නත් එපා.', e: 'Take 4 children to Zahira College. Stay under 40 km/h and do not bump into anything.' },
  { id: 'list', mode: 'foot', si: 'අම්මගේ බඩු ලිස්ට් එක', en: 'The shopping list', d: 'පයින් ගිහින්, කඩ පුවරු කියවලා තැන් 5ක් හොයාගන්න. සිතියමේ පාරක් පෙන්නන්නේ නෑ.', e: 'On foot, read the shop boards and find 5 real places. No line on the map to help you.' },
  { id: 'tour', mode: null, si: 'පන්සල් පල්ලි කෝවිල් රවුම', en: 'Six places of worship', d: 'හෙමින් ගිහින් තැන් 6ක් බලන්න. වෙලාවක් නෑ, ලකුණුත් නෑ.', e: 'Visit six places at your own pace. No clock and no score.' }];

const store = { get() { try { return JSON.parse(localStorage.getItem('alu-jobs')) || {}; } catch { return {}; } }, put(v) { try { localStorage.setItem('alu-jobs', JSON.stringify(v)); } catch { } } };
const rs = n => 'රු. ' + Math.round(n).toLocaleString('en-US'), mmss = t => { t = Math.max(0, Math.ceil(t)); return `${t / 60 | 0}:${String(t % 60).padStart(2, '0')}`; }, star = n => '★'.repeat(n) + '☆'.repeat(3 - n);
const len = r => { let l = 0; for (let i = 2; i < r.length; i += 2) l += Math.hypot(r[i] - r[i - 2], r[i + 1] - r[i - 1]); return l; };
// the point s metres along a route, with its direction
const along = (r, s) => { for (let i = 2; i < r.length; i += 2) { const dx = r[i] - r[i - 2], dz = r[i + 1] - r[i - 1], l = Math.hypot(dx, dz); if (l > .01 && (s <= l || i === r.length - 2)) { const k = Math.min(1, s / l); return { x: r[i - 2] + dx * k, z: r[i - 1] + dz * k, dx: dx / l, dz: dz / l }; } s -= l; } return { x: r[0], z: r[1], dx: 0, dz: 1 }; };

export function initMissions(scene, { P, U, map, people, train, audio, sky, mode, seat }) {
  const J = { on: null, hold: false }, saved = store.get(); saved.money ||= 0; saved.best ||= {}; let run = null, best = {}, guests = [], bumped = 0, seen = '';
  // ---- light columns that show where to go ----
  const cv = document.createElement('canvas'); cv.width = 4; cv.height = 64; { const x = cv.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(255,190,26,0)'); g.addColorStop(.55, 'rgba(255,190,26,.28)'); g.addColorStop(1, 'rgba(255,200,60,.85)'); x.fillStyle = g; x.fillRect(0, 0, 4, 64); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; const beamG = new THREE.CylinderGeometry(1, 1, 1, 36, 1, true).translate(0, .5, 0), discG = new THREE.RingGeometry(.86, 1, 40).rotateX(-Math.PI / 2);
  const pillar = o => { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }), b = new THREE.Mesh(beamG, m), d = new THREE.Mesh(discG, new THREE.MeshBasicMaterial({ color: '#ffbe1a', transparent: true, opacity: o, depthWrite: false, toneMapped: false })); d.position.y = .12; g.add(b, d); g.visible = false; scene.add(g); return { g, b, d }; };
  const m1 = pillar(1), m2 = pillar(.4), put = (m, t, r = 4, h = 13) => { m.g.visible = !!t; if (!t) return; m.g.position.set(t.x, floorAt(t.x, t.z, (t.y ?? heightAt(t.x, t.z)) + 1, 2), t.z); m.b.scale.set(r, h, r); m.d.scale.set(r, 1, r); };
  const aim = (t, o = {}) => { J.to = t; put(m1, o.dark ? null : t, o.r, o.h); if (!o.gate) put(m2, null); U.aim(t && !o.quiet ? t : null); };
  // ---- places ----
  const road = (x, z, max = 60) => { const n = nearRoad(x, z, max, 1); if (!n) return null; const o = sample(n.e, n.s, 0, {}); return { x: o.x, z: o.z, y: o.y, dx: o.dx, dz: o.dz, w: n.e.w, d: n.d, side: n.c > 0 ? 1 : -1, deck: n.e.deck }; };
  const site = id => { const s = SITES.find(s => s.id === id), r = road(s.look[0], s.look[1], 120); return { ...r, si: INFO[id].si.split(' · ')[0], en: INFO[id].en, id }; };
  let shops = null; const named = () => shops ||= M.boards.map(([i, s]) => { const b = map.bld[i], [n, si, kind] = M.signs[s], r = road(b.x, b.z, 45); return r && !r.deck ? { ...r, si: si || n, en: n, kind, b } : null; }).filter(q => q && q.kind !== 9 && q.kind !== 8);
  const pick = (a, lo, hi, ok = () => true) => { const used = pick.used, L = named().filter(q => { const d = Math.hypot(q.x - a.x, q.z - a.z); return d > lo * .55 && d < hi * .9 && !used.has(q.en) && ok(q); }); let q = null; for (let i = 0; i < 9 && L.length; i++) { q = L.splice(Math.random() * L.length | 0, 1)[0]; const r = findRoute(a.x, a.z, q.x, q.z), l = r ? len(r) : 0; if (l > lo && l < hi) { used.add(q.en); return { ...q, L: l }; } } const s = site('bentotast'), r = findRoute(a.x, a.z, s.x, s.z); return { ...s, L: r ? len(r) : 900 }; };
  // ---- people waiting at the roadside ----
  const person = (t, kind, o = {}) => { const k = t.side * (t.w / 2 + 1.1), q = { x: t.x - t.dz * k, z: t.z + t.dx * k }; collide(q, .5, heightAt(q.x, q.z) + .4, {}); const h = people.crowd.add({ kind, x: q.x, z: q.z, y: floorAt(q.x, q.z, (t.y ?? heightAt(q.x, q.z)) + .5, 1.5), a: Math.atan2(t.x - q.x, t.z - q.z), pose: 8, job: 1, ...o }); guests.push(h); return h; };
  const drop = h => { people.crowd.remove(h); guests = guests.filter(g => g !== h); }, KIND = ['shirt', 'sarong', 'saree', 'dress', 'abaya', 'thobe'];
  // ---- the panel at the top while a job is running ----
  const say = (si, en, chips = []) => { const h = `<b>${si}</b><small>${en}</small><div>${chips.map(c => `<span class="${c[1] || ''}">${c[0]}</span>`).join('')}</div>`; if (h !== seen) { seen = h; $('#job p').innerHTML = h; } };
  const near = (t, r) => Math.hypot(P.x - t.x, P.z - t.z) < r, there = (t, r = 8) => near(t, r) && Math.abs(P.v) < 1.6, bump = () => { if (P.hit > 3.5 && P.mode !== 'foot' && G.t > bumped) { bumped = G.t + 1.2; return true; } return false; };
  // the clock stands still while the train blocks a level crossing in front of the player
  let gate = 0, shut = false; const clock = dt => { gate -= dt; if (gate <= 0) { gate = .4; shut = Math.abs(P.v) < 2 && train.near(P.x, P.z, 13); } return shut ? 0 : dt; }, TRAIN = () => shut ? [['කෝච්චිය යනකම් ඉන්න', 'g']] : [];
  const wait = function* (s) { while (s > 0) s -= yield; }, go = function* () { J.hold = true; for (const n of ['3', '2', '1']) { $('#count').hidden = false; $('#count').textContent = n; audio.beep(520); yield* wait(.8); } J.hold = false; $('#count').textContent = 'යමු!'; audio.beep(1040); setTimeout(() => { $('#count').hidden = true; }, 700); };
  const face = (a, b) => { const r = findRoute(a.x, a.z, b.x, b.z), q = r ? along(r, 6) : { dx: a.dx, dz: a.dz }; return seat(a.x, a.z, q.dx, q.dz); }, ready = function* (a, b) { let ok = false; J.hold = true; face(a, b).then(() => { ok = true; }); while (!ok) yield; J.hold = false; };

  const JOB = {
    *hire() {
      const n = 4, st = site('station'); let got = 0, max = 0; sky.set(8.4); let w = pick(st, 60, 420); yield* ready(st, w);
      for (let i = 1; i <= n; i++) {
        const h = person(w, KIND[Math.random() * KIND.length | 0]); aim(w, { r: 4.5 }); while (!there(w, 9)) { say(`මගියා ගන්න: ${w.si} ළඟ`, `Pick up the passenger near ${w.en}`, [[`හයර් ${i}/${n}`], [rs(got), 'g']]); yield; }
        drop(h); audio.chime(); const d = pick(P, 450, 1700), fare = Math.round((100 + d.L * .13) / 10) * 10, lim = d.L / 8 + 24; let t = lim, cut = 0; U.voice(h.kind, SAY.go); U.toast(`“${d.si} ළඟට යමු.”<br><small>“To ${d.en}, please.”</small>`, 4); aim(d, { r: 4.5 });
        while (!there(d, 9)) { t -= clock(yield); if (bump()) { cut += 30; U.voice(h.kind, SAY.slow); U.toast('“අයියෝ, හිමින් යන්න!”<br><small>“Careful, please!”</small>', 2.5); } say(`${d.si} ළඟට`, `To ${d.en}`, [[t > 0 ? mmss(t) : 'පරක්කුයි', t < 15 ? 'r' : ''], [`ගාස්තුව ${rs(fare)}`], [rs(got), 'g'], ...TRAIN()]); }
        const tip = t > lim * .2 && !cut ? Math.round(fare * .25 / 10) * 10 : 0, pay = Math.max(50, (t > 0 ? fare : fare * .6) + tip - cut); got += pay; max += fare * 1.25; audio.chime(); const out = person({ ...d }, h.kind, { pal: h.pal, s: h.s }); setTimeout(() => drop(out), 14000);
        U.voice(h.kind, tip ? SAY.keep : t > 0 ? SAY.thanks : SAY.late); U.toast(tip ? `“බොහොම ස්තූතියි, ඉතුරු සල්ලි තියාගන්න!” ${rs(pay)}<br><small>“Thank you, keep the change!”</small>` : `${rs(pay)}<br><small>${t > 0 ? '“Thank you.”' : '“You are late.”'}</small>`, 3.5); if (i < n) { w = pick(P, 90, 500); yield* wait(.6); }
      }
      const k = got / max; return { stars: k > .88 ? 3 : k > .64 ? 2 : 1, money: got, text: [`මගියෝ ${n} දෙනාම ඇරලුවා`, `All ${n} passengers delivered`] };
    },
    *food() {
      const n = 5, st = site('singharaja'); let got = 0; sky.set(12.2); let d = pick(st, 350, 1100), t = d.L / 9 + 32; yield* ready(st, d); yield* go();
      for (let i = 1; i <= n; i++) {
        const h = person(d, KIND[Math.random() * KIND.length | 0]); aim(d, { r: 4.5 }); while (!there(d, 9)) { t -= clock(yield); if (t <= 0) return { stars: 0, money: got, text: [`වෙලාව ඉවරයි. පාර්සල් ${i - 1}/${n}`, `Out of time, ${i - 1} of ${n} delivered`] }; say(`${d.si} ළඟට කෑම පාර්සල් එක`, `A parcel for ${d.en}`, [[mmss(t), t < 12 ? 'r' : ''], [`පාර්සල් ${i}/${n}`], [rs(got), 'g'], ...TRAIN()]); }
        got += 180; audio.chime(); setTimeout(() => drop(h), 9000); if (i < n) { d = pick(P, 350, 1100); const add = d.L / 10.5 + 13; t += add; U.voice(h.kind, SAY.thanks); U.toast(`“බොහොම ස්තූතියි!” +${Math.round(add)}s<br><small>“Thank you very much!”</small>`, 2.5); }
      }
      const extra = Math.round(t) * 5; return { stars: t > 110 ? 3 : t > 45 ? 2 : 1, money: got + extra, text: [`පාර්සල් 5ම දුන්නා, තව තත්පර ${t | 0}ක් ඉතුරුයි`, `All 5 delivered with ${t | 0} s to spare`] };
    },
    *train() {
      const a = site('busstand'), b = site('bentotast'); sky.set(9.5); yield* ready(a, b); train.depart(); aim(b, { r: 5 }); yield* go(); train.hold = 20; let t = 0, gone = 0;
      while (!near(b, 13)) { t += yield; if (train.stop === 'bentota') gone = 1; if (gone) return { stars: 0, money: 0, text: ['කෝච්චිය කලින් ගියා. ආයෙත් බලමු!', 'The train got there first. Try again!'] }; const d = train.left(); say('බෙන්තොට ස්ටේෂන් එකට', 'To Bentota station', [[mmss(t)], [`කෝච්චියට තව මීටර් ${Math.round(d / 10) * 10}`, d < 250 ? 'r' : '']]); }
      const d = train.left(); return { stars: d > 450 ? 3 : d > 150 ? 2 : 1, money: 400 + Math.min(600, Math.round(d)), text: [`දිනුවා! කෝච්චිය තව මීටර් ${Math.round(d)}ක් පිටිපස්සේ`, `You won! The train was still ${Math.round(d)} m away`] };
    },
    *race() {
      const a = site('complex'), e = road(349, 3208, 90); e.si = 'වරාහේන'; e.en = 'Warahena'; sky.set(16.8); const r = findRoute(a.x, a.z, e.x, e.z), L = len(r), n = Math.round(L / 260), gates = Array.from({ length: n }, (_, i) => along(r, L * (i + 1) / n)); yield* ready(a, e); U.aim(J.to = e); put(m1, gates[0], 6, 9); put(m2, gates[1], 6, 9); yield* go(); let t = 0, i = 0; const lim = L / 12;
      while (i < n) { t += yield; if (near(gates[i], 13)) { i++; audio.beep(780); put(m1, gates[i], 6, 9); put(m2, gates[i + 1], 6, 9); } if (t > lim) return { stars: 0, money: 0, text: ['වෙලාව ඉවරයි. ආයෙත් බලමු!', 'Out of time. Try again!'] }; say('ගේට් ඔක්කොම පහු කරන්න', 'Drive through every gate', [[t.toFixed(1) + 's'], [`ගේට් ${i}/${n}`], [`★★★ ${Math.round(L / 24)}s`, 'g']]); }
      return { stars: t < L / 24 ? 3 : t < L / 18 ? 2 : 1, money: Math.max(200, Math.round((lim - t) * 6)), time: t, text: [`කිලෝමීටර් ${(L / 1000).toFixed(1)}ක් තත්පර ${t.toFixed(1)}කින්`, `${(L / 1000).toFixed(1)} km in ${t.toFixed(1)} s`] };
    },
    *school() {
      const a = site('station'), b = site('zahira'), n = 4; sky.set(6.9); const r = findRoute(a.x, a.z, b.x, b.z), L = len(r), kids = [.16, .36, .55, .74].map((k, i) => { const q = along(r, L * k), o = road(q.x, q.z, 12) || { ...q, w: 5 }; return { ...o, side: o.dx * q.dx + o.dz * q.dz > 0 ? -1 : 1, h: null, girl: i % 2 }; });
      yield* ready(a, kids[0]); for (const k of kids) k.h = person(k, k.girl ? 'dress' : 'shirt', { s: .76 + Math.random() * .06, pal: palette(k.girl ? 'dress' : 'shirt', true) }); let t = L / 7.2 + 62, calm = 100; const LIM = 40.5 / 3.6; let warn = 0;
      const tick = function* (to, si, en, i) { while (!there(to, 9)) { const dt = yield; t -= clock(dt); if (Math.abs(P.v) > LIM) { calm -= 7 * dt; if (G.t > warn) { warn = G.t + 4; U.toast('වේගය වැඩියි! 40ට අඩුවෙන් යන්න.<br><small>Too fast, stay under 40.</small>', 2); } } if (bump()) { calm -= 14; U.voice('dress', SAY.oh); U.toast('“අම්මෝ!”<br><small>The children got a fright. Careful.</small>', 2); } if (t <= 0 || calm <= 0) return false; say(si, en, [[mmss(t), t < 20 ? 'r' : ''], [`ළමයි ${i}/${n}`], [`ආරක්ෂාව ${Math.round(calm)}%`, calm < 50 ? 'r' : 'g'], ...TRAIN()]); } return true; };
      const lost = () => ({ stars: 0, money: 0, text: t <= 0 ? ['ස්කෝල බෙල් එක ගැහුවා. ආයෙත් බලමු!', 'The school bell has rung. Try again!'] : ['ළමයි බය වුණා. හිමින් යමු!', 'The children were scared. Slower next time!'] });
      for (let i = 0; i < n; i++) { aim(kids[i], { r: 4.5 }); if (!(yield* tick(kids[i], 'ළමයා ගන්න', 'Pick up the next child', i))) return lost(); drop(kids[i].h); audio.chime(); }
      aim(b, { r: 5 }); if (!(yield* tick(b, `${b.si}ට`, `To ${b.en}`, n))) return lost(); return { stars: calm > 88 ? 3 : calm > 62 ? 2 : 1, money: 300 + Math.round(calm) * 5, text: [`ළමයි 4 දෙනාම වෙලාවට ගියා. ආරක්ෂාව ${Math.round(calm)}%`, `All 4 children on time, ${Math.round(calm)}% safe`] };
    },
    *list() {
      const a = { ...site('busstand') }, WANT = { 0: ['බඩු ටික ගේන්න', 'Collect the order'], 1: ['කෑම ටිකක් ගන්න', 'Buy something to eat'], 2: ['සල්ලි ටිකක් ගන්න', 'Draw some money'], 3: ['බෙහෙත් ටික ගන්න', 'Buy the medicine'], 4: ['චාජර් එකක් ගන්න', 'Buy a charger'], 5: ['රෙදි ටිකක් බලන්න', 'Look at some clothes'], 6: ['මුද්ද හදලද අහන්න', 'Ask about the ring'], 10: ['හාල් කිලෝ 5ක් ගන්න', 'Buy 5 kg of rice'], 11: ['අපොයින්ට්මන්ට් එකක් දාන්න', 'Book an appointment'], 13: ['ඕඩර් එක අරන් එන්න', 'Pick up the order'] };
      const L = named().filter(q => WANT[q.kind] && q.d < 20 && Math.hypot(q.x - a.x, q.z - a.z) < 330).sort(() => Math.random() - .5), todo = []; for (const q of L) if (todo.length < 5 && todo.filter(k => k.kind === q.kind).length < 2 && todo.every(k => Math.hypot(k.x - q.x, k.z - q.z) > 25)) todo.push(q); let c = a, walk = 0; const order = []; while (todo.length) { todo.sort((p, q) => Math.hypot(p.x - c.x, p.z - c.z) - Math.hypot(q.x - c.x, q.z - c.z)); const q = todo.shift(); walk += Math.hypot(q.x - c.x, q.z - c.z) * 1.35; order.push(q); c = q; }
      sky.set(9.2); yield* ready(a, order[0]); let t = 0; const n = order.length, par = walk / 4.2 + 20;
      for (let i = 0; i < n; i++) { const q = order[i], b = q.b, p = b.p, [si, en] = WANT[q.kind]; let on = 0, last = 1e9, hint = '', ht = 0; aim(q, { quiet: 1, dark: 1 }); const dist = () => { let m = 1e9; for (let k = 0, j = p.length - 2; k < p.length; j = k, k += 2) { const ax = p[j], az = p[j + 1], ex = p[k] - ax, ez = p[k + 1] - az, s = clamp(((P.x - ax) * ex + (P.z - az) * ez) / (ex * ex + ez * ez || 1), 0, 1); m = Math.min(m, Math.hypot(P.x - ax - ex * s, P.z - az - ez * s)); } return m; };
        for (let d = dist(); d > 4.5; d = dist()) { const dt = yield; t += dt; on += dt; ht -= dt; if (ht <= 0) { ht = 1.2; hint = d < 28 ? 'මෙතනමයි! පුවරුව බලන්න' : last - d > .6 ? 'ළං වෙනවා' : d - last > .6 ? 'ඈත් වෙනවා' : hint; last = d; } if (on > 50 && !U.goal) { U.toast('ඉඟිය: රතු ඉර දිගේ යන්න<br><small>Hint: follow the red line</small>', 4); aim(q, { r: 3 }); } say(`${si}: ${q.en}`, `${en} at ${q.en}`, [[mmss(t)], [`${i + 1}/${n}`], [`මීටර් ${Math.round(d / 5) * 5}`], ...(hint ? [[hint, d < 28 ? 'g' : '']] : [])]); }
        audio.chime(); U.toast(`හොයාගත්තා: ${q.en}<br><small>Found it</small>`, 2.5); }
      return { stars: t < par ? 3 : t < par * 1.6 ? 2 : 1, money: 250 + Math.max(0, Math.round((par * 1.6 - t) * 4)), time: t, text: [`තැන් ${n}ම හොයාගත්තා, ${mmss(t)}`, `Found all ${n} places in ${mmss(t)}`] };
    },
    *tour() {
      const T = ['kande', 'grand', 'church', 'kovil', 'bheema', 'galapatha'].map(site); yield* ready(site('jeelani'), T[0]);
      for (let i = 0; i < T.length; i++) { const t = T[i], s = SITES.find(s => s.id === t.id), at = () => near(t, 14) || Math.hypot(P.x - s.x, P.z - s.z) < s.r + 6; aim(t, { r: 5 }); while (!at()) { yield; say(t.si, t.en, [[`තැන ${i + 1}/${T.length}`]]); } aim(null); U.card(s); say(`${t.si}: හෙමින් බලන්න`, 'Look around as long as you like. Drive or walk on when you are ready.', [[`තැන ${i + 1}/${T.length}`]]); yield* wait(i < T.length - 1 ? 9 : 5); }
      return { stars: null, money: 0, text: ['තැන් 6ම බැලුවා. ස්තූතියි!', 'You have visited all six places. Thank you!'] };
    } };

  // ---- start, stop, results ----
  const clear = () => { for (const h of [...guests]) drop(h); aim(null); put(m2, null); J.on = null; J.hold = false; run = null; U.job = false; $('#job').hidden = $('#count').hidden = true; seen = ''; document.body.classList.remove('jobon'); };
  J.start = id => { clear(); P.v = P.u = 0; const j = LIST.find(j => j.id === id); U.endTalk(); J.close(); if (j.mode) mode(j.mode); else if (P.mode === 'foot') mode('tuk'); J.on = j; U.job = true; $('#site').hidden = $('#toast').hidden = true; pick.used = new Set(); bumped = G.t + 2; $('#job').hidden = false; document.body.classList.add('jobon'); say(j.si, j.en); run = JOB[id](); run.next(); };
  J.stop = () => { clear(); U.toast('මිෂන් එක නැවැත්තුවා<br><small>Mission stopped</small>', 2.5); };
  J.update = dt => { if (!run) return; for (const m of [m1, m2]) if (m.g.visible) m.b.material.opacity = (m === m1 ? .82 : .34) + .16 * Math.sin(G.t * 4); const r = run.next(dt); if (!r.done) return; const j = J.on, v = r.value, b = saved.best[j.id] || {}; best = b; const more = v.stars === null ? { done: 1 } : { stars: Math.max(b.stars || 0, v.stars), ...(v.time && v.stars ? { time: Math.min(b.time || 1e9, v.time) } : b.time ? { time: b.time } : {}) }; saved.best[j.id] = more; saved.money += v.money; store.put(saved); clear(); P.v = P.u = 0; v.stars === 0 ? audio.beep(220) : audio.chime(1); J.panel({ j, v, rec: v.time && b.time && v.time < b.time }); };
  // ---- list and result screens ----
  J.panel = res => { if (J.on) return; const el = $('#jobs'), row = j => { const b = saved.best[j.id] || {}; return `<li><div class="ic">${ICON[j.mode || 'tuk']}</div><div><h3>${j.si}</h3><small>${j.en}</small><p>${j.d}</p><p class="en">${j.e}</p></div><div class="go">${j.id === 'tour' ? (b.done ? '<i>✓</i>' : '') : `<i aria-label="${b.stars || 0} / 3">${star(b.stars || 0)}</i>`}${b.time ? `<small>${mmss(b.time)}</small>` : ''}<button data-j="${j.id}">පටන් ගමු<small>Start</small></button></div></li>`; };
    el.innerHTML = res ? `<div class="res"><h2>${res.j.si}</h2>${res.v.stars === null ? '' : `<i class="big" aria-label="${res.v.stars} / 3">${star(res.v.stars)}</i>`}<p>${res.v.text[0]}</p><p class="en">${res.v.text[1]}</p>${res.rec ? '<p><b>අලුත් හොඳම වෙලාව!</b> New best time</p>' : ''}${res.v.money ? `<p class="money">+ ${rs(res.v.money)}</p><p class="en">මුළු මුදල ${rs(saved.money)}</p>` : ''}<div class="bt"><button data-j="${res.j.id}">ආයෙත්<small>Again</small></button><button data-j="list_">වෙන මිෂන් එකක්<small>Missions</small></button><button data-j="x">රවුමට යන්න<small>Free roam</small></button></div></div>` : `<header><h2>මිෂන්</h2><p>උපයපු මුදල <b>${rs(saved.money)}</b></p><button data-j="x">වහන්න · Close</button></header><ul>${LIST.map(row).join('')}</ul>`;
    el.classList.toggle('small', !!res); el.hidden = false; U.open = 'jobs'; el.scrollTop = 0; el.querySelector('button[data-j]')?.focus({ preventScroll: true }); };
  J.close = () => { $('#jobs').hidden = true; if (U.open === 'jobs') U.open = null; $('#c').focus(); };
  $('#jobs').onclick = e => { const b = e.target.closest('button'); if (!b) return; audio.click(); const k = b.dataset.j; if (k === 'x') J.close(); else if (k === 'list_') J.panel(); else J.start(k); };
  $('#job button').onclick = () => J.stop(); $('#jobb').onclick = () => J.ask(); J.ask = () => { if (J.on) U.toast('මිෂන් එකක් යනවා. නවත්තන්න ඕනේ නම් × ඔබන්න.<br><small>A mission is running. Press × to stop it.</small>', 3); else if (U.open === 'jobs') J.close(); else { if (U.open === 'map') U.map(false); U.endTalk(); J.panel(); } };
  J.saved = saved; return J;
}
