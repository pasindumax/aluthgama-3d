// A handful of real point lights that hop between the nearest street lamps, shrine bulbs and floodlights.
import { THREE, G, damp } from './core.js';
// a lamp that does not reach a spot is not worked out there: by day this saves about a third of the drawing time
{ const K = 'lights_fragment_begin', S = THREE.ShaderChunk[K], i = S.indexOf('getPointLightInfo('), j = S.indexOf('RE_Direct(', i), e = S.indexOf(';', j) + 1; if (i > 0 && j > i && j - i < 900) THREE.ShaderChunk[K] = S.slice(0, j) + 'if ( directLight.visible ) { ' + S.slice(j, e) + ' }' + S.slice(e); }
const L = new Map(), C = 40, key = (i, j) => (i + 4096) * 8192 + j + 4096, big = [];
export function addLamp(x, y, z, color, power, o = {}) { const l = { x, y, z, c: new THREE.Color(color), p: power, day: o.day || 0, r: o.r || 26 }; if (l.r > 40) { big.push(l); return; } const k = key(Math.floor(x / C), Math.floor(z / C)); let a = L.get(k); if (!a) L.set(k, a = []); a.push(l); }
export function initLights(scene) {
  const N = G.quality > 1 ? 6 : G.quality ? 4 : 2, P = []; for (let i = 0; i < N; i++) { const p = new THREE.PointLight(0xffffff, 0, 30, 1.6); scene.add(p); P.push({ p, l: null, v: 0 }); }
  let t = 0; return { pts: P, update(q, dt) {
    t -= dt; if (t <= 0) { t = .25; const c = [], add = l => { const w = l.day + (1 - l.day) * G.night; if (w < .02) return; const d = Math.hypot(l.x - q.x, l.y - q.y, l.z - q.z); if (d < l.r + 30) c.push([d / Math.sqrt(l.r), l]); }; const a = Math.floor(q.x / C), b = Math.floor(q.z / C); for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) for (const l of L.get(key(i, j)) || []) add(l); for (const l of big) add(l);
      c.sort((x, y) => x[0] - y[0]); const want = c.slice(0, N).map(x => x[1]); for (const s of P) if (s.l && !want.includes(s.l)) s.l = null; for (const w of want) if (!P.some(s => s.l === w)) { const s = P.find(s => !s.l); if (s) { s.l = w; s.v = 0; s.p.position.set(w.x, w.y, w.z); s.p.color.copy(w.c); s.p.distance = w.r; } } }
    for (const s of P) { const l = s.l; s.v = damp(s.v, l ? l.p * (l.day + (1 - l.day) * G.night) : 0, 9, Math.max(dt, .016)); s.p.intensity = s.v; } } };
}
