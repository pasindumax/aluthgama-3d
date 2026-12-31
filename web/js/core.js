// Shared state, map data, ground height, collision and small maths helpers.
import * as THREE from 'three';
export { THREE };
export const G = { t: 0, dt: 0, night: 0, wind: { value: 0 }, time: { value: 0 }, nightU: { value: 0 }, quality: 2, view: 1500 };  // live game state
export const OWN = /^SL Build/;                         // the owner's own shop, shown in its own colour
export const M = {};                                   // map data
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt)), angD = (a, b) => { let d = (b - a) % 6.283185307; if (d > Math.PI) d -= 6.283185307; if (d < -Math.PI) d += 6.283185307; return d; };
export function rng(s) { s |= 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const again = async (f, n = 4) => { for (let i = 1; ; i++) try { return await f(); } catch (e) { if (i >= n) throw e; await new Promise(r => setTimeout(r, 250 * i)); } };
const get = (u, k) => again(async () => { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); if (k !== 'b64') return r[k](); const t = atob((await r.json()).b64), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return b.buffer; });
export const loadImg = u => again(() => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('image ' + u)); i.src = u; }));
function pixels(img) { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d', { willReadFrequently: true, colorSpace: 'srgb' }); x.drawImage(img, 0, 0); return x.getImageData(0, 0, c.width, c.height).data; }

export async function loadMap(step) {
  const D = 'data/'; let n = 0; const files = [['map.json', 'json'], ['height.b64.json', 'b64'], ['buildings.b64.json', 'b64'], ['trees.b64.json', 'b64'], ['meshes.json', 'json'], ['meshes.b64.json', 'b64']], imgs = ['mask1.png', 'mask2.png', 'tex/surf_a.jpg', 'tex/surf_n.jpg', 'tex/fac_a.jpg', 'tex/fac_n.jpg', 'tex/leaf.png', 'tex/water.png', 'tex/noise.png'];
  const tick = v => { step(++n / (files.length + imgs.length)); return v; };
  const [a, b] = await Promise.all([Promise.all(files.map(f => get(D + f[0], f[1]).then(tick))), Promise.all(imgs.map(f => loadImg(D + f).then(tick)))]);
  Object.assign(M, a[0]); const [X0, Z0, W, H, CELL, MC] = M.world; Object.assign(M, { X0, Z0, W, H, CELL, MC, gw: W / CELL + 1, gh: H / CELL + 1, mw: W / MC, mh: H / MC });
  M.hgt = new Int16Array(a[1]); M.bld = new DataView(a[2]); M.trees = new DataView(a[3]); M.meshIdx = a[4]; M.meshBin = a[5];
  M.m1 = pixels(b[0]); M.m2 = pixels(b[1]); M.img = { surfA: b[2], surfN: b[3], facA: b[4], facN: b[5], leaf: b[6], water: b[7], noise: b[8] };
}
export function heightAt(x, z) {                        // matches the terrain triangles exactly
  let u = (x - M.X0) / M.CELL, v = (z - M.Z0) / M.CELL; u = clamp(u, 0, M.gw - 1.001); v = clamp(v, 0, M.gh - 1.001);
  const i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * M.gw + i, h = M.hgt, a = h[k], b = h[k + 1], c = h[k + M.gw], d = h[k + M.gw + 1];
  return (f + g < 1 ? a + (b - a) * f + (c - a) * g : d + (c - d) * (1 - f) + (b - d) * (1 - g)) / 100;
}
const px = (x, z) => { const i = clamp((x - M.X0) / M.MC | 0, 0, M.mw - 1), j = clamp((z - M.Z0) / M.MC | 0, 0, M.mh - 1); return (j * M.mw + i) * 4; };
export const shore = (x, z) => (M.m1[px(x, z)] - 128) / 2, cover = (x, z, k) => k < 3 ? M.m1[px(x, z) + k] / 255 : M.m2[px(x, z) + k - 3] / 255; // k: 1 dirt 2 wood 3 sand 4 paddy 5 river

// ---------- spatial hash: walls (segments), posts (circles), floors (raised or sloped rectangles) ----------
const HC = 16, cells = new Map(), key = (i, j) => (i + 4096) * 8192 + j + 4096;
function put(kind, o, x0, z0, x1, z1) { for (let i = Math.floor(x0 / HC); i <= Math.floor(x1 / HC); i++) for (let j = Math.floor(z0 / HC); j <= Math.floor(z1 / HC); j++) { const k = key(i, j); let c = cells.get(k); if (!c) cells.set(k, c = { w: [], p: [], f: [] }); c[kind].push(o); } }
export function addWall(ax, az, bx, bz, y0 = -99, y1 = 99) { put('w', [ax, az, bx, bz, y0, y1], Math.min(ax, bx) - .6, Math.min(az, bz) - .6, Math.max(ax, bx) + .6, Math.max(az, bz) + .6); }
export function addPost(x, z, r, y0 = -99, y1 = 99) { put('p', [x, z, r, y0, y1], x - r, z - r, x + r, z + r); }
// floor: centre, angle, half sizes, height at -l end and +l end; r = circle
export function addFloor(x, z, a, hw, hl, y0, y1 = y0, round = 0) { const r = Math.hypot(hw, hl); put('f', { x, z, c: Math.cos(a), s: Math.sin(a), hw, hl, y0, y1, round }, x - r, z - r, x + r, z + r); }
export function floorAt(x, z, y, up = .55) {            // highest walkable surface not above y + up
  let h = heightAt(x, z); const c = cells.get(key(Math.floor(x / HC), Math.floor(z / HC))); let deck = false;
  if (c) for (const f of c.f) { const dx = x - f.x, dz = z - f.z, u = dx * f.c + dz * f.s, v = -dx * f.s + dz * f.c; if (f.round ? dx * dx + dz * dz > f.hw * f.hw : Math.abs(u) > f.hw || Math.abs(v) > f.hl) continue; const q = f.y0 + (f.y1 - f.y0) * (v / f.hl * .5 + .5); if (q > h && q <= y + up) { h = q; deck = true; } }
  floorAt.deck = deck; return h;
}
export function collide(p, r, y, out) {                 // push a circle out of walls and posts; returns hit normal in out
  let hit = false; out.x = out.z = 0;
  for (let it = 0; it < 2; it++) {
    const c = cells.get(key(Math.floor(p.x / HC), Math.floor(p.z / HC))); if (!c) return hit;
    for (const w of c.w) { if (y > w[5] || y + 1.5 < w[4]) continue; const ex = w[2] - w[0], ez = w[3] - w[1], l = ex * ex + ez * ez || 1, t = clamp(((p.x - w[0]) * ex + (p.z - w[1]) * ez) / l, 0, 1), dx = p.x - w[0] - ex * t, dz = p.z - w[1] - ez * t, d2 = dx * dx + dz * dz; if (d2 >= r * r) continue; const d = Math.sqrt(d2) || .001; p.x += dx / d * (r - d); p.z += dz / d * (r - d); out.x += dx / d; out.z += dz / d; hit = true; }
    for (const w of c.p) { if (y > w[4] || y + 1.5 < w[3]) continue; const dx = p.x - w[0], dz = p.z - w[1], R = r + w[2], d2 = dx * dx + dz * dz; if (d2 >= R * R) continue; const d = Math.sqrt(d2) || .001; p.x += dx / d * (R - d); p.z += dz / d * (R - d); out.x += dx / d; out.z += dz / d; hit = true; }
  }
  const n = Math.hypot(out.x, out.z); if (n) { out.x /= n; out.z /= n; } return hit;
}
export function rayWall(ax, az, bx, bz, y) {            // first wall hit between two points, 0..1 (camera)
  let best = 1; const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 8) + 1, seen = new Set();
  for (let i = 0; i <= n; i++) { const c = cells.get(key(Math.floor(lerp(ax, bx, i / n) / HC), Math.floor(lerp(az, bz, i / n) / HC))); if (!c || seen.has(c)) continue; seen.add(c);
    for (const w of c.w) { if (y > w[5] || y < w[4]) continue; const rx = bx - ax, rz = bz - az, sx = w[2] - w[0], sz = w[3] - w[1], d = rx * sz - rz * sx; if (Math.abs(d) < 1e-6) continue; const t = ((w[0] - ax) * sz - (w[1] - az) * sx) / d, u = ((w[0] - ax) * rz - (w[1] - az) * rx) / d; if (t > .02 && t < best && u >= 0 && u <= 1) best = t; } }
  return best;
}

// ---------- texture arrays ----------
export const SURF = { tile: 0, asbestos: 1, zinc: 2, slab: 3, grass: 4, dirt: 5, sand: 6, litter: 7, paddy: 8, asphalt: 9, paving: 10, ballast: 11, plaster: 12, rock: 13, wood: 14, bark: 15 };
export const FAC = { plain: 0, house: 1, houseUp: 2, shutter: 3, shop: 4, upper: 5, glass: 6, hotel: 7, hall: 8, shed: 9, factory: 10, raw: 11, temple: 12 };
function arrayTex(img, w, h, n, srgb, aniso) {
  const k = G.quality < 1 ? 2 : 1, c = document.createElement('canvas'), W = w / k, H = h / k; c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }), buf = new Uint8Array(W * H * 4 * n);
  for (let i = 0; i < n; i++) { x.drawImage(img, 0, i * h, w, h, 0, 0, W, H); buf.set(x.getImageData(0, 0, W, H).data, i * W * H * 4); }
  const t = new THREE.DataArrayTexture(buf, W, H, n); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}
export const TEX = {};
export function makeTextures(aniso) {
  const I = M.img; TEX.surfA = arrayTex(I.surfA, 512, 512, 16, 1, aniso); TEX.surfN = arrayTex(I.surfN, 512, 512, 16, 0, Math.min(4, aniso)); TEX.facA = arrayTex(I.facA, 1024, 256, 13, 1, aniso); TEX.facN = arrayTex(I.facN, 1024, 256, 13, 0, Math.min(4, aniso));
  const two = (img, srgb) => { const t = new THREE.Texture(img); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  TEX.leaf = two(I.leaf, 1); TEX.leaf.flipY = false; TEX.leaf.wrapS = TEX.leaf.wrapT = THREE.ClampToEdgeWrapping; TEX.water = two(I.water); TEX.noise = two(I.noise);
  const m = d => { const t = new THREE.DataTexture(new Uint8Array(d.buffer), M.mw, M.mh, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }; TEX.m1 = m(M.m1); TEX.m2 = m(M.m2);
}
export function meshGeo(name) {                         // statues and people packed by tools/sculpt.py
  const q = M.meshIdx[name], b = M.meshBin, g = new THREE.BufferGeometry(), P = new Int16Array(b, q.pos, q.n * 4), N = new Int8Array(b, q.nor, q.n * 4), p = new Float32Array(q.n * 3), n = new Float32Array(q.n * 3);
  for (let i = 0; i < q.n; i++) for (let k = 0; k < 3; k++) { p[i * 3 + k] = P[i * 4 + k] * q.s + q.c[k]; n[i * 3 + k] = N[i * 4 + k] / 127; }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); const m = new Uint8Array(b, q.mat, q.n * q.ms), m0 = new Uint8Array(q.n * 4), m1 = new Uint8Array(q.n * 4);
  for (let i = 0; i < q.n; i++) for (let k = 0; k < 4; k++) { m0[i * 4 + k] = m[i * q.ms + k]; if (q.ms > 4) m1[i * 4 + k] = m[i * q.ms + 4 + k]; }
  g.setAttribute('mat0', new THREE.BufferAttribute(m0, 4, true)); if (q.ms > 4) g.setAttribute('mat1', new THREE.BufferAttribute(m1, 4, true)); if (q.bone !== undefined) g.setAttribute('bone', new THREE.BufferAttribute(new Uint8Array(b, q.bone, q.n * 4), 4));
  g.setIndex(new THREE.BufferAttribute(q.i32 ? new Uint32Array(b, q.idx, q.t * 3) : new Uint16Array(b, q.idx, q.t * 3), 1)); return g;
}
