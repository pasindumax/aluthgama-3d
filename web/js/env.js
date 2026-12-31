// Sky, sun, day and night, terrain, roads, railway, water.
import { THREE, G, M, TEX, SURF, heightAt, shore, cover, clamp, lerp, ss, addFloor, addWall } from './core.js';
import { Geo, buildMat, PERTURB, PLAIN, METAL, col } from './build.js';

// ---------- sky ----------
export const SKY = { sun: { value: new THREE.Vector3(0, 1, 0) }, top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, night: G.nightU, time: G.time, noiseT: { value: null }, cloud: { value: .52 } };
const SKYFN = `uniform vec3 sun,top,hor,sunC; uniform float night; vec3 skyCol(vec3 d){ float h=max(d.y,0.); vec3 c=mix(hor,top,1.-exp(-h*3.6)); float s=max(dot(d,sun),0.); c+=sunC*(pow(s,6.)*.13*(1.-h)+pow(s,48.)*.22); return c; }`;
const KEY = [ // sun height, top, horizon, sun colour, sun power, ambient power
  [-.30, 0x0a1330, 0x1f2c4c, 0x9fb8e8, .75, .34], [-.10, 0x142250, 0x4a4868, 0x9fb8e8, .55, .42], [.0, 0x2c4478, 0xe08a5a, 0xff8a4a, .9, .6], [.14, 0x3f74b8, 0xf0c49a, 0xffc080, 2.4, .85], [.38, 0x2f74c8, 0xc4dcec, 0xfff0d8, 3.5, 1.0], [1, 0x2468c0, 0xc0dcf0, 0xfff6ea, 3.9, 1.05]];
const ca = new THREE.Color(), cb = new THREE.Color();
export function initSky(scene, renderer) {
  SKY.noiseT.value = TEX.noise; const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: SKY,
    vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 d; uniform float time,cloud; uniform sampler2D noiseT; ${SKYFN}
    float dens(vec2 p){ vec3 a=texture2D(noiseT,p).rgb,b=texture2D(noiseT,p*3.1+.37).rgb; return a.r*.62+b.g*.26+texture2D(noiseT,p*9.).b*.12; }
    float hs(vec3 p){ p=fract(p*vec3(443.9,441.4,437.2)); p+=dot(p,p.yzx+19.2); return fract((p.x+p.y)*p.z); }
    void main(){ vec3 v=normalize(d); vec3 c=skyCol(v); float s=dot(v,sun); float up=smoothstep(-.02,.05,v.y);
      if(night>.1&&v.y>0.){ vec3 g=floor(v*230.); float q=hs(g); c+=vec3(.9,.95,1.)*step(.9975,q)*smoothstep(.72,.0,length(fract(v*230.)-.5))*night*(.5+.5*sin(time*2.+q*900.))*smoothstep(0.,.25,v.y); c+=vec3(.95,.95,.88)*smoothstep(.99965,.99975,s)*1.4+vec3(.3,.34,.42)*pow(max(s,0.),900.)*.8; }
      else c+=sunC*smoothstep(.99955,.9998,s)*9.;
      vec2 p=v.xz/(v.y+.12)*.075+vec2(time*.0009,time*.0004); float n=dens(p); float k=smoothstep(cloud,cloud+.17,n)*up*smoothstep(.0,.10,v.y);
      float lit=clamp((n-dens(p+sun.xz*.022))*3.6+.62,0.,1.); vec3 day=mix(hor*.62+top*.12,sunC*.36+vec3(.74)*(hor*.5+.5),lit); vec3 cc=mix(day*(1.-night)+hor*night*1.1,hor,exp(-v.y*7.)*.75); c=mix(c,cc,k*.93);
      if(v.y<0.) c=mix(c,hor*.8,smoothstep(0.,-.1,v.y)); gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }));
  dome.frustumCulled = false; dome.renderOrder = -10; scene.add(dome);
  const sun = new THREE.DirectionalLight(0xffffff, 3), hemi = new THREE.HemisphereLight(0xffffff, 0x8a7a5a, .5); sun.castShadow = true; const sz = G.quality > 1 ? 3072 : 2048; sun.shadow.mapSize.set(sz, sz); const R = G.quality > 1 ? 80 : 64; Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 620 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .06; sun.shadow.intensity = .92;
  scene.add(sun, sun.target, hemi); scene.fog = new THREE.FogExp2(0xffffff, .00042);
  const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(), ed = new THREE.Mesh(dome.geometry, new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: SKY, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position*50.,1.); }', fragmentShader: `varying vec3 d; ${SKYFN} void main(){ vec3 v=normalize(d); vec3 c=skyCol(v); c=mix(c,hor*vec3(.42,.44,.32),smoothstep(.03,-.12,v.y)); gl_FragColor=vec4(c,1.); }` })); es.add(ed);
  let rt = null, last = 99;
  const api = { sun, hemi, dome, shadow(k) { const n = Math.round(sz * k / 256) * 256, c = sun.shadow.camera, r = R * (.45 + .55 * k); if (n === sun.shadow.mapSize.x) return; sun.shadow.mapSize.set(n, n); c.left = c.bottom = -r; c.right = c.top = r; c.updateProjectionMatrix(); sun.shadow.map?.dispose(); sun.shadow.map = null; }, hour: 8.6, speed: 1 / 100, set(h) { api.hour = h; last = 99; },
    update(dt, focus) {
      api.hour = (api.hour + dt * api.speed) % 24; const a = (api.hour - 6) / 12 * Math.PI, y = Math.sin(a), sv = SKY.sun.value; let i = 0; while (i < KEY.length - 2 && y > KEY[i + 1][0]) i++; const A = KEY[i], B = KEY[i + 1], t = clamp((y - A[0]) / (B[0] - A[0]), 0, 1);
      const day = y > -.09; if (day) sv.set(Math.cos(a), Math.max(.02, y * .9), .38 + .1 * y).normalize(); else sv.set(-Math.cos(a) * .8, Math.max(.25, -y * .8), .4).normalize();
      SKY.top.value.copy(ca.set(A[1]).lerp(cb.set(B[1]), t)); SKY.hor.value.copy(ca.set(A[2]).lerp(cb.set(B[2]), t)); SKY.sunC.value.copy(ca.set(A[3]).lerp(cb.set(B[3]), t)).multiplyScalar(day ? 1 : .25);
      G.night = 1 - ss(-.12, .10, y); G.nightU.value = G.night; const pw = lerp(A[4], B[4], t), fade = day ? ss(-.09, .05, y) : ss(-.09, -.16, y);
      sun.color.copy(ca.set(A[3]).lerp(cb.set(B[3]), t)); sun.intensity = pw * lerp(.25, 1, fade); scene.fog.color.copy(SKY.hor.value).lerp(SKY.top.value, .16); hemi.intensity = lerp(1.15, .5, 1 - G.night); { const c = SKY.hor.value, m = c.r * .3 + c.g * .5 + c.b * .2; hemi.color.setRGB(lerp(c.r, m, .55) * 1.03, lerp(c.g, m, .55), lerp(c.b, m, .55) * .93); if (G.night > .5) hemi.color.lerp(cb.set(0x3a4870), (G.night - .5) * 2); } G.dayLight = 1 - G.night;
      const R2 = sun.shadow.camera.right * 2 / sun.shadow.mapSize.x; ca.set(0); const f = focus, l = new THREE.Matrix4().lookAt(sv, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)), inv = l.clone().invert(), q = f.clone().applyMatrix4(inv); q.x = Math.round(q.x / R2) * R2; q.y = Math.round(q.y / R2) * R2; q.applyMatrix4(l); sun.target.position.copy(q); sun.position.copy(q).addScaledVector(sv, 300);
      if (Math.abs(api.hour - last) > .4) { last = api.hour; const n = pm.fromScene(es, .02, .1, 100); scene.environment = n.texture; if (rt) rt.dispose(); rt = n; } scene.environmentIntensity = lerp(A[5], B[5], t) * lerp(.52, 1.9, G.night);
    } }; return api;
}

// ---------- terrain ----------
const MASKFN = `uniform sampler2D mA,mB; uniform vec4 mW; uniform sampler2D noiseT;`;
export const maskU = () => ({ mA: { value: TEX.m1 }, mB: { value: TEX.m2 }, mW: { value: new THREE.Vector4(M.X0, M.Z0, 1 / M.W, 1 / M.H) }, noiseT: { value: TEX.noise } });
const CH = 64;
export function initTerrain(scene) {
  const mat = new THREE.MeshStandardMaterial({ roughness: 1 }); mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, maskU(), { surfA: { value: TEX.surfA }, surfN: { value: TEX.surfN } }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nprecision highp sampler2DArray; uniform sampler2DArray surfA,surfN; varying vec3 vW; ${MASKFN} float tR; vec3 tN; vec4 lay(float l,float sc,vec2 o){ return texture(surfA,vec3(vW.xz*sc+o,l)); }`)
      .replace('#include <map_fragment>', `vec2 mu=(vW.xz-mW.xy)*mW.zw; vec3 A=texture2D(mA,mu).rgb,B=texture2D(mB,mu).rgb; float n1=texture2D(noiseT,vW.xz*.011).r,n2=texture2D(noiseT,vW.xz*.09).g,n3=texture2D(noiseT,vW.xz*.0021).r; float sd=(A.r*255.-128.)*.5; float dist=length(cameraPosition-vW); float far=smoothstep(40.,220.,dist);
      vec3 g=mix(lay(4.,.36,vec2(0.)).rgb,lay(4.,.061,vec2(.3)).rgb,.35+.5*far); g*=mix(vec3(.80,.90,.62),vec3(1.18,1.08,.80),smoothstep(.3,.7,n3*.6+n1*.4)); vec3 c=g; float nl=4.;
      float w=smoothstep(.25,.75,A.b+(n2-.5)*.7); c=mix(c,lay(7.,.31,vec2(0.)).rgb*1.08,w); if(w>.5) nl=7.;
      float d=smoothstep(.34,.74,A.g+(n2-.5)*.75+(n1-.5)*.35); vec3 dc=mix(lay(5.,.29,vec2(0.)).rgb,lay(5.,.047,vec2(.5)).rgb,.4)*mix(vec3(1.),vec3(.86,.84,.80),smoothstep(.75,1.,A.g)); c=mix(c,dc,d*.94); if(d>.5) nl=5.;
      float p=smoothstep(.4,.6,B.g+(n2-.5)*.25); c=mix(c,lay(8.,.22,vec2(0.)).rgb,p*(1.-d)); if(p>.5&&d<.5) nl=8.;
      float sa=smoothstep(.3,.6,B.r+(n2-.5)*.5); c=mix(c,mix(lay(6.,.4,vec2(0.)).rgb,lay(6.,.05,vec2(.1)).rgb,.4),sa); if(sa>.5) nl=6.;
      float steep=1.-smoothstep(.80,.93,normalize(cross(dFdx(vW),dFdy(vW))).y*(gl_FrontFacing?1.:-1.)); 
      float wet=smoothstep(1.1,.05,vW.y); c*=mix(1.,B.r>.3?.62:.5,wet); vec3 mud=vec3(.20,.17,.11); if(vW.y<.35&&B.r<.4) c=mix(c,mud,smoothstep(.35,-.3,vW.y)*.8);
      tR=mix(1.,.42,wet*step(.3,B.r)); vec3 tn=texture(surfN,vec3(vW.xz*(nl==6.?.4:nl==4.?.36:.3),nl)).rgb; tN=vec3(tn.r*2.-1.,0.,tn.g*2.-1.)*(1.-far)*.75; diffuseColor.rgb*=c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=tR;').replace('#include <normal_fragment_maps>', 'normal=normalize(normal+(viewMatrix*vec4(tN,0.)).xyz);'); };
  const idxC = new Map(); const index = (nx, nz, st) => { const k = nx + '_' + nz + '_' + st; if (idxC.has(k)) return idxC.get(k); const a = [], w = nx + 1, id = (i, j) => j * w + i; for (let j = 0; j < nz; j += st) for (let i = 0; i < nx; i += st) { const p = id(i, j), q = id(i + st, j), r = id(i, j + st), t = id(i + st, j + st); a.push(p, r, q, q, r, t); }
    const n = w * (nz + 1), sk = (l, flip) => { for (let t = 0; t + st < l.length; t += st) { const p = l[t], q = l[t + st]; flip ? a.push(p, q, p + n, q, q + n, p + n) : a.push(p, p + n, q, q, p + n, q + n); } }; const rowI = j => Array.from({ length: w }, (_, i) => id(i, j)), colI = i => Array.from({ length: nz + 1 }, (_, j) => id(i, j)); sk(rowI(0), true); sk(rowI(nz), false); sk(colI(0), false); sk(colI(nx), true);
    const b = new THREE.BufferAttribute(new Uint32Array(a), 1); idxC.set(k, b); return b; };
  const chunks = [], h = M.hgt, gw = M.gw;
  for (let cj = 0; cj < M.gh - 1; cj += CH) for (let ci = 0; ci < M.gw - 1; ci += CH) {
    const nx = Math.min(CH, M.gw - 1 - ci), nz = Math.min(CH, M.gh - 1 - cj), nv = (nx + 1) * (nz + 1), P = new Float32Array(nv * 6), N = new Int8Array(nv * 8); let mx = -99; let o = 0;
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++, o++) { const gi = ci + i, gj = cj + j, k = gj * gw + gi, y = h[k] / 100; mx = Math.max(mx, y); const x = M.X0 + gi * M.CELL, z = M.Z0 + gj * M.CELL; P[o * 3] = P[(o + nv) * 3] = x; P[o * 3 + 1] = y; P[(o + nv) * 3 + 1] = y - 2.5; P[o * 3 + 2] = P[(o + nv) * 3 + 2] = z;
      const dx = (h[gj * gw + Math.min(gi + 1, gw - 1)] - h[gj * gw + Math.max(gi - 1, 0)]) / 100 / (2 * M.CELL), dz = (h[Math.min(gj + 1, M.gh - 1) * gw + gi] - h[Math.max(gj - 1, 0) * gw + gi]) / 100 / (2 * M.CELL), l = Math.hypot(dx, 1, dz); for (const q of [o, o + nv]) { N[q * 4] = -dx / l * 127; N[q * 4 + 1] = 127 / l; N[q * 4 + 2] = -dz / l * 127; } }
    if (mx < -3.4) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setIndex(index(nx, nz, 4)); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m); chunks.push({ m, nx, nz, x: M.X0 + (ci + nx / 2) * M.CELL, z: M.Z0 + (cj + nz / 2) * M.CELL, s: 4 });
  }
  return { update(p) { for (const c of chunks) { const d = Math.hypot(c.x - p.x, c.z - p.z), s = d < 620 ? 1 : d < 1100 ? 2 : 4; c.m.visible = d < G.view * 1.9 + 400; if (s !== c.s) { c.s = s; c.m.geometry.setIndex(index(c.nx, c.nz, s)); } } } };
}

// ---------- roads ----------
export const RANK = { path: 0, footway: 0, steps: 0, pedestrian: 0, track: 1, service: 2, living_street: 3, residential: 3, unclassified: 4, tertiary: 5, secondary: 6, trunk_link: 6, primary: 7, trunk: 8 };
export function prepRoads() { // resample to about 3.5 m and work out surface heights and bridge decks
  for (const e of M.roads) {
    const q = e.p, P = []; for (let i = 0; i < q.length - 2; i += 2) { const L = Math.hypot(q[i + 2] - q[i], q[i + 3] - q[i + 1]), k = Math.max(1, Math.ceil(L / 3.6)); for (let j = 0; j < k; j++) P.push(lerp(q[i], q[i + 2], j / k), lerp(q[i + 1], q[i + 3], j / k)); } P.push(q[q.length - 2], q[q.length - 1]); const n = P.length / 2, H = new Float32Array(n), S = new Float32Array(n); let wet = 0;
    for (let i = 0; i < n; i++) { H[i] = heightAt(P[i * 2], P[i * 2 + 1]); if (i) S[i] = S[i - 1] + Math.hypot(P[i * 2] - P[i * 2 - 2], P[i * 2 + 1] - P[i * 2 - 1]); if (H[i] < .7) wet++; }
    e.rank = RANK[e.c]; e.deck = e.b === 2 ? 2 : (wet > 0 && e.rank > 0 ? 1 : 0); if (e.deck === 2) for (let i = 0; i < n; i++) H[i] = Math.max(H[i], 3.62); else if (e.deck) { for (let i = 0; i < n; i++) H[i] = Math.max(H[i], 1.35); for (let k = 0; k < 4; k++) for (let i = 1; i < n - 1; i++) H[i] = Math.max(H[i], (H[i - 1] + H[i + 1]) / 2 - .02); }
    e.pts = P; e.h = H; e.s_ = S; e.len = S[n - 1]; e.k = n;
  }
}
const ROADFS = `vec2 mu=vR.xy; float a=vR.x,s=vR.y,W=vR.z,k=vR.w; float n2=texture2D(noiseT,vW.xz*.13).g,n1=texture2D(noiseT,vW.xz*.017).r; float edge=W-abs(a)+(n2-.5)*(k>4.5?.5:.95); float al=smoothstep(-.12,.38,edge); vec3 c;
  float dist=length(cameraPosition-vW); if(k<-.5){ vec3 b=mix(texture(surfA,vec3(vW.xz*.55,11.)).rgb,texture(surfA,vec3(vW.xz*.09,11.)).rgb,.3)*vec3(1.02,.95,.88); float sl=smoothstep(.13,.10,abs(fract(s/.68)-.5)*.68)*step(abs(a),1.25); c=mix(b,vec3(.33,.30,.27)*(0.7+.6*n2),sl*(1.-smoothstep(60.,150.,dist)*.5)); tR=.95; tNl=11.; }
  else if(k<1.5){ c=mix(texture(surfA,vec3(vW.xz*.3,5.)).rgb,texture(surfA,vec3(vW.xz*.05,5.)).rgb,.4)*(.92+.2*n1); float rut=smoothstep(.55,.1,abs(abs(a)-W*.52)); c*=1.-.14*rut; al*=.88; tR=1.; tNl=5.; }
  else { c=mix(texture(surfA,vec3(vW.xz*.25,9.)).rgb,texture(surfA,vec3(vW.xz*.043,9.)).rgb,.45); float worn=k<3.5?1.18:k<5.5?1.06:.92; c*=worn*(.84+.32*n1); float ln=0.; float wob=(n2-.5)*.02; float mk=k>4.5?1.:0.; float dsh=step(fract(s/9.),.42); if(k>7.5){ ln=max(smoothstep(.09,.06,abs(a)+wob)*dsh,smoothstep(.08,.05,abs(abs(a)-W+.42)+wob)); } else ln=smoothstep(.08,.05,abs(a)+wob)*dsh*mk; ln*=.55+.45*smoothstep(.35,.6,n2+.12); c=mix(c,vec3(.80,.80,.76),ln*.86); c=mix(c,texture(surfA,vec3(vW.xz*.3,5.)).rgb*.9,smoothstep(.5,-.05,edge)*.75); tR=.82; tNl=9.; }`;
let roadMat; function getRoadMat() {
  roadMat = new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }); roadMat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { surfA: { value: TEX.surfA }, surfN: { value: TEX.surfN }, noiseT: { value: TEX.noise } }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 rd; varying vec4 vR; varying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=rd; vW=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray; uniform sampler2DArray surfA,surfN; uniform sampler2D noiseT; varying vec4 vR; varying vec3 vW; float tR,tNl;').replace('#include <map_fragment>', ROADFS + ' diffuseColor=vec4(c,al);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=tR;')
      .replace('#include <normal_fragment_maps>', 'vec3 rn=texture(surfN,vec3(vW.xz*.4,tNl)).rgb*2.-1.; normal=normalize(normal+(viewMatrix*vec4(rn.x,0.,rn.y,0.)).xyz*.5*smoothstep(90.,10.,dist));'); }; return roadMat;
}
class Strip { constructor() { this.p = []; this.n = []; this.r = []; this.i = []; }
  add(P, H, S, W, kind, lift, own) { const n = P.length / 2, pad = .55, cols = [-W - pad, -W * .5, 0, W * .5, W + pad]; let b = this.p.length / 3; for (let i = 0; i < n; i++) { const i0 = Math.max(0, i - 1), i1 = Math.min(n - 1, i + 1); let dx = P[i1 * 2] - P[i0 * 2], dz = P[i1 * 2 + 1] - P[i0 * 2 + 1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const ex = i === 0 ? -.8 : i === n - 1 ? .8 : 0; for (const c of cols) { const x = P[i * 2] - dz * c + dx * ex * (kind >= 0 ? 1 : 0), z = P[i * 2 + 1] + dx * c + dz * ex * (kind >= 0 ? 1 : 0); this.p.push(x, (own ? H[i] : heightAt(x, z)) + lift, z); this.n.push(0, 127, 0, 0); this.r.push(c, S[i], W, kind); } } for (let i = 0; i < n - 1; i++) for (let k = 0; k < 4; k++) { const a = b + i * 5 + k; this.i.push(a, a + 5, a + 1, a + 1, a + 5, a + 6); const t = this.i.length; [this.i[t - 5], this.i[t - 4]] = [this.i[t - 4], this.i[t - 5]]; [this.i[t - 2], this.i[t - 1]] = [this.i[t - 1], this.i[t - 2]]; } }
  mesh(mat, order) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(this.n), 4, true)); g.setAttribute('rd', new THREE.Float32BufferAttribute(this.r, 4)); g.setIndex(this.i); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.renderOrder = order; m.matrixAutoUpdate = false; return m; } }
export const RAIL = {};
export function initRoads(scene) {
  const mat = getRoadMat(), S = new Map(), list = [], get = (x, z, o) => { const k = Math.floor(x / 512) + '_' + Math.floor(z / 512) + '_' + o; let s = S.get(k); if (!s) S.set(k, s = Object.assign(new Strip(), { x: (Math.floor(x / 512) + .5) * 512, z: (Math.floor(z / 512) + .5) * 512, o })); return s; };
  const g = new Geo(), conc = '#b9b4aa';
  for (const e of [...M.roads].sort((a, b) => a.rank - b.rank)) {
    const m = (e.k >> 1) * 2, o = e.rank < 2 ? 1 : e.rank < 5 ? 2 : e.rank < 8 ? 3 : 4; get(e.pts[m], e.pts[m + 1], o).add(e.pts, e.h, e.s_, e.w / 2, e.s ? 1 : e.rank, .035 + o * .012, e.deck > 0);
    if (e.deck) for (let i = 0; i < e.k - 1; i++) { const ax = e.pts[i * 2], az = e.pts[i * 2 + 1], bx = e.pts[i * 2 + 2], bz = e.pts[i * 2 + 3], L = Math.hypot(bx - ax, bz - az), a = Math.atan2(bz - az, bx - ax), y = Math.max(e.h[i], e.h[i + 1]), cx = (ax + bx) / 2, cz = (az + bz) / 2, W = e.w / 2 + (e.deck > 1 ? 1.6 : .3);
      addFloor(cx, cz, a - Math.PI / 2, W, L / 2 + .3, e.h[i], e.h[i + 1]); const ter = heightAt(cx, cz); if (ter > y - .25 && e.deck < 2) continue;
      g.push(cx, 0, cz, -a); const th = e.deck > 1 ? .9 : .4; g.box(0, y - th - .02, 0, L + .1, th, W * 2, conc, SURF.slab); for (const s of [-1, 1]) { if (e.deck > 1) { g.box(0, y, s * (W - .75), L + .1, .18, 1.5, '#cfcac0', SURF.slab); g.box(0, y + .18, s * (W - .1), L + .1, .12, .22, '#e8e6e0', PLAIN); g.box(0, y + 1.05, s * (W - .1), L + .1, .12, .14, '#e8e6e0', PLAIN); g.box(0, y + .62, s * (W - .1), L + .1, .07, .08, '#e8e6e0', PLAIN); g.box(0, y + .18, s * (W - .1), .18, .95, .18, '#e8e6e0', PLAIN); } else if (e.rank > 1) { g.box(0, y, s * (W - .05), L + .05, .75, .16, '#d8d4ca', SURF.plaster); } const p = g.world(-L / 2, 0, s * (W - .1)), q = g.world(L / 2, 0, s * (W - .1)); if (e.rank > 1) addWall(p.x, p.z, q.x, q.z, y - .5, y + 1.2); }
      if (e.deck > 1 && i % 5 === 2) for (const s of [-1, 1]) g.cyl(0, -4, s * W * .55, .6, y + 3.2, conc, SURF.slab, 10); g.pop(); }
  }
  // railway: chain the main line, ballast bed with sleepers in the shader, real steel rails
  const seg = M.rails.map(r => ({ ...r })); for (const r of seg) { const q = r.p, P = []; for (let i = 0; i < q.length - 2; i += 2) { const L = Math.hypot(q[i + 2] - q[i], q[i + 3] - q[i + 1]), k = Math.max(1, Math.ceil(L / 5)); for (let j = 0; j < k; j++) P.push(lerp(q[i], q[i + 2], j / k), lerp(q[i + 1], q[i + 3], j / k)); } P.push(q[q.length - 2], q[q.length - 1]); const n = P.length / 2, H = [], SS = [0]; for (let i = 0; i < n; i++) { let y = heightAt(P[i * 2], P[i * 2 + 1]); H.push(r.b === 2 ? Math.max(y, 3.62) : Math.max(y, 1.4)); if (i) SS.push(SS[i - 1] + Math.hypot(P[i * 2] - P[i * 2 - 2], P[i * 2 + 1] - P[i * 2 - 1])); } r.P = P; r.H = H; r.S = SS; }
  for (const r of seg) { const n = r.P.length / 2; for (let c = 0; c < n - 1; c += 60) { const e = Math.min(n - 1, c + 60); get(r.P[c * 2], r.P[c * 2 + 1], r.m ? 5 : 4).add(r.P.slice(c * 2, e * 2 + 2), r.H.slice(c, e + 1).map(y => y + .22), r.S.slice(c, e + 1), 1.75, -1, .02, true); }
    for (let i = 0; i < n - 1; i++) { const ax = r.P[i * 2], az = r.P[i * 2 + 1], bx = r.P[i * 2 + 2], bz = r.P[i * 2 + 3], L = Math.hypot(bx - ax, bz - az), a = Math.atan2(bz - az, bx - ax), y = (r.H[i] + r.H[i + 1]) / 2 + .24; g.push((ax + bx) / 2, 0, (az + bz) / 2, -a); for (const s of [-1, 1]) g.box(0, y, s * .84, L + .03, .15, .07, '#a89a90', METAL, ''); if (r.b === 2 || heightAt((ax + bx) / 2, (az + bz) / 2) < 1) { g.box(0, y - 1.5, 0, L + .05, 1.25, 3.6, '#7c5a4c', PLAIN); for (const s of [-1, 1]) { g.box(0, y + .9, s * 2.1, L, .08, .06, '#7c5a4c', PLAIN); g.box(0, y - .2, s * 2.1, .08, 1.15, .06, '#7c5a4c', PLAIN); } if (i % 5 === 0) g.box(0, -4, 0, 1.6, y + 2.6, 3.2, conc, SURF.slab); } g.pop(); } }
  const main = seg.filter(r => r.m); let line = main.sort((a, b) => b.S.at(-1) - a.S.at(-1)).shift(); let P = [...line.P], H = [...line.H]; for (let go = true; go;) { go = false; for (let i = 0; i < main.length; i++) { const r = main[i], q = r.P, n = q.length, d = (a, b, c, e) => Math.hypot(a - c, b - e), rev = a => { const o = []; for (let k = a.length - 2; k >= 0; k -= 2) o.push(a[k], a[k + 1]); return o; }, E = [P.at(-2), P.at(-1)], F = [P[0], P[1]]; let hit = true; if (d(...E, q[0], q[1]) < 2) { P.push(...q.slice(2)); H.push(...r.H.slice(1)); } else if (d(...E, q[n - 2], q[n - 1]) < 2) { P.push(...rev(q).slice(2)); H.push(...[...r.H].reverse().slice(1)); } else if (d(...F, q[n - 2], q[n - 1]) < 2) { P = [...q.slice(0, -2), ...P]; H = [...r.H.slice(0, -1), ...H]; } else if (d(...F, q[0], q[1]) < 2) { P = [...rev(q).slice(0, -2), ...P]; H = [...[...r.H].reverse().slice(0, -1), ...H]; } else hit = false; if (hit) { main.splice(i, 1); go = true; break; } } }
  const SS = [0]; for (let i = 1; i < H.length; i++) SS.push(SS[i - 1] + Math.hypot(P[i * 2] - P[i * 2 - 2], P[i * 2 + 1] - P[i * 2 - 1])); Object.assign(RAIL, { P, H, S: SS, len: SS.at(-1) });
  for (const s of S.values()) { const m = s.mesh(mat, s.o); scene.add(m); list.push({ m, x: s.x, z: s.z }); } const b = g.mesh(); b.frustumCulled = false; scene.add(b);
  return { update(p) { for (const c of list) c.m.visible = Math.hypot(c.x - p.x, c.z - p.z) < G.view + 420; } };
}
export function railAt(s) { const S = RAIL.S; s = clamp(s, 0, RAIL.len - .01); let a = 0, b = S.length - 1; while (b - a > 1) { const m = (a + b) >> 1; S[m] <= s ? a = m : b = m; } const t = (s - S[a]) / (S[b] - S[a]), P = RAIL.P; return { x: lerp(P[a * 2], P[b * 2], t), y: lerp(RAIL.H[a], RAIL.H[b], t) + .39, z: lerp(P[a * 2 + 1], P[b * 2 + 1], t) }; }

// ---------- water ----------
export function initWater(scene) {
  const U = { ...SKY, ...maskU(), wat: { value: TEX.water }, fogC: { value: scene.fog.color }, fogD: { value: scene.fog.density }, dayL: { value: 1 } };
  const geo = new THREE.PlaneGeometry(24000, 24000, 1, 1).rotateX(-Math.PI / 2), m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, vertexShader: 'varying vec3 w; varying float vz; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; vec4 q=viewMatrix*p; vz=-q.z; gl_Position=projectionMatrix*q; }',
    fragmentShader: `varying vec3 w; varying float vz; uniform float time,fogD,dayL; uniform vec3 fogC; uniform sampler2D wat; ${MASKFN} ${SKYFN}
    void main(){ vec2 u=(w.xz-mW.xy)*mW.zw; bool in_=u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.; float d=in_?(128.-texture2D(mA,u).r*255.)*.5:60.; float rv=in_?smoothstep(.1,.6,texture2D(mB,u).b):0.; if(d<-6.) discard; vec3 V=normalize(cameraPosition-w); float dist=length(cameraPosition-w);
      float t=time; vec2 a=texture2D(wat,w.xz*.021+vec2(t*.008,t*.005)).rg,b=texture2D(wat,w.xz*.067-vec2(t*.013,-t*.009)).rg,c=texture2D(wat,w.xz*.23+vec2(-t*.03,t*.025)).rg; vec2 n=(a+b*.9+c*.7*smoothstep(160.,10.,dist)-1.3)*mix(.62,.26,rv); n*=mix(1.,.35,smoothstep(150.,1800.,dist)); vec3 N=normalize(vec3(n.x,1.,n.y));
      float f=.02+.98*pow(1.-max(dot(N,V),0.),5.); vec3 R=reflect(-V,N); R.y=abs(R.y)+.02; vec3 sk=skyCol(normalize(R)); float deep=smoothstep(0.,mix(46.,9.,rv),d); vec3 sea=mix(vec3(.10,.42,.40),vec3(.012,.13,.20),deep),riv=mix(vec3(.17,.17,.08),vec3(.045,.085,.055),deep); vec3 body=mix(sea,riv,rv)*(dayL*1.05+.03); body+=sea*pow(max(dot(-V,sun),0.),3.)*.3*(1.-rv)*dayL;
      vec3 c3=mix(body,sk,min(f,.85)); float sp=pow(max(dot(reflect(-sun,N),V),0.),mix(420.,140.,smoothstep(50.,900.,dist))); c3+=sunC*sp*mix(1.5,.8,rv);
      float foam=0.; if(rv<.5&&in_){ float nn=texture2D(noiseT,w.xz*.012).r,n4=texture2D(noiseT,w.xz*.11+t*.01).g; float ph=d*.085-(nn-.5)*4.2+t*.16; float l=fract(ph); float q=smoothstep(0.,.05,l)*smoothstep(.34,.06,l); foam=q*smoothstep(46.,8.,d)*smoothstep(.36,.62,n4+q*.2)*smoothstep(-6.,0.,d+3.); foam=max(foam,smoothstep(3.6+sin(t*.5+nn*20.)*1.8,.2,d)*smoothstep(.35,.6,n4+.12)); float wc=texture2D(noiseT,w.xz*.05+t*.012).b*texture2D(noiseT,w.xz*.013-t*.004).r; foam=max(foam,smoothstep(.40,.50,wc)*.5*smoothstep(30.,90.,d)*smoothstep(900.,100.,dist)); }
      c3=mix(c3,vec3(.93,.96,.97)*(dayL*.95+.07),clamp(foam,0.,1.)*.9); float al=mix(smoothstep(-2.,mix(9.,3.,rv),d)*.96,1.,f); al=max(al*smoothstep(-5.,-1.,d),foam*.95); float fg=1.-exp(-fogD*fogD*vz*vz); c3=mix(c3,fogC,fg); gl_FragColor=vec4(c3,al);
#include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); m.renderOrder = 6; m.frustumCulled = false; scene.add(m);
  return { moves: [m], update(p) { m.position.set(Math.round(p.x / 100) * 100, 0, Math.round(p.z / 100) * 100); U.dayL.value = lerp(.05, 1, 1 - G.night) * clamp(SKY.sun.value.y * 2.2 + .35, .35, 1); U.fogD.value = scene.fog.density; } };
}
