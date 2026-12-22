// Curiosidades de caminhão, estilo Line-Art Cutaway (LemoLab). Traçado (normal + profundidade) adaptado da demo hardcore-info.
import * as THREE from 'three';
import { clamp, lerp, seg, eio, eo, ei, back } from '/core/lib.js';

THREE.ColorManagement.enabled = false;
const TL = window.TL, THUMB = +new URLSearchParams(location.search).get('thumb') || 0;
const PX = 1080, PY = 1920, SS = 2;
const PAPER = '#f6f5f0', INK = '#141414', GRAPH = '#5a5955', ACC = '#ff4d1a';
const SANS = 'Bahnschrift, "Segoe UI", sans-serif', MONO = 'Consolas, monospace';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const C = TL.cenas, F = TL.falas.map(f => f.t);

const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('gl'), alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(PX, PY, false); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false;

// ---------- materials: mode 0 = tone, mode 1 = normal + depth ----------
const uMode = { value: 0 };
const VS = `varying vec3 vN, vWN; varying float vZ;
void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vWN = normalize(mat3(modelMatrix)*normal); vZ = -mv.z; gl_Position = projectionMatrix*mv; }`;
const FS = `uniform float uMode, uHatch, uFlat; uniform vec3 uColor; varying vec3 vN, vWN; varying float vZ;
void main(){
  if(uMode>.5){ vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; gl_FragColor = vec4(n, vZ); return; }
  vec3 col = uColor;
  if(uHatch>.5){ float h = mod(gl_FragCoord.x+gl_FragCoord.y, 14.); col = mix(col, vec3(.34), smoothstep(.6,1.6,h)*(1.-smoothstep(3.0,4.0,h))); }
  float d = max(dot(normalize(vWN), normalize(vec3(-.35,1.,.55))), 0.);
  gl_FragColor = vec4(col * (uFlat>.5 ? 1. : min(.84+.18*d, 1.)), 1.); }`;
const mat = (hex, hatch = 0, flat = 0) => new THREE.ShaderMaterial({ uniforms: { uMode, uColor: { value: new THREE.Color(hex) }, uHatch: { value: hatch }, uFlat: { value: flat } }, vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide });
const M = { white: mat(0xfbfbf9), light: mat(0xededea), mid: mat(0xdcdcd8), gray: mat(0xbcbcb8), dark: mat(0x6a6a68), black: mat(0x4a4a49), cut: mat(0xe6e6e2, 1, 1), acc: mat(0xff4d1a) };

function mesh(parent, geo, m, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; }
const box = (p, w, h, d, x, y, z, m = M.white) => mesh(p, new THREE.BoxGeometry(w, h, d), m, x, y, z);
// cylinder with axis z (wheels, hubs) or y
const cylZ = (p, r, len, x, y, z, m = M.white, s = 40) => mesh(p, new THREE.CylinderGeometry(r, r, len, s).rotateX(Math.PI / 2), m, x, y, z);
const cylY = (p, r, len, x, y, z, m = M.white, s = 24) => mesh(p, new THREE.CylinderGeometry(r, r, len, s), m, x, y, z);
function arcShape(r0, r1, a0, a1) { const s = new THREE.Shape(); s.absarc(0, 0, r1, a0, a1, false); s.absarc(0, 0, r0, a1, a0, true); return s; }
const ext = (shape, depth) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 48 });
function ringZ(p, r0, r1, depth, x, y, z, m) { const s = new THREE.Shape(); s.absarc(0, 0, r1, 0, Math.PI * 2); const h = new THREE.Path(); h.absarc(0, 0, r0, 0, Math.PI * 2, true); s.holes.push(h); return mesh(p, ext(s, depth), m, x, y, z); }
const poly = (p, pts, depth, x, y, z, m = M.white) => mesh(p, ext(new THREE.Shape(pts.map(a => new THREE.Vector2(...a))), depth), m, x, y, z);
function tube(p, pts, r, m) { const c = new THREE.CatmullRomCurve3(pts.map(a => V(...a)), false, 'catmullrom', 0.05); return mesh(p, new THREE.TubeGeometry(c, 80, r, 12), m); }

// ---------- scene 1: spring brake (section) + wheel ----------
const brake = new THREE.Scene(), B = {};
{
  const s = brake;
  ringZ(s, 3.45, 4.9, 1.6, 0, 0, -1.6, M.dark);                     // tyre
  ringZ(s, 3.0, 3.45, 1.4, 0, 0, -1.5, M.mid);                      // drum
  cylZ(s, 3.0, 0.2, 0, 0, -1.6, M.light, 64);                        // backing plate
  B.hub = new THREE.Group(); s.add(B.hub);
  cylZ(B.hub, 0.85, 0.6, 0, 0, -1.1, M.mid); cylZ(B.hub, 0.35, 0.9, 0, 0, -0.95, M.gray);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; cylZ(B.hub, 0.16, 0.95, Math.cos(a) * 0.62, Math.sin(a) * 0.62, -0.95, M.dark, 12); }
  const R = Math.PI / 180;
  B.shoeL = mesh(s, ext(arcShape(2.25, 2.7, 103 * R, 255 * R), 0.7), M.white, 0, 0, -1.2);
  B.shoeR = mesh(s, ext(arcShape(2.25, 2.7, -75 * R, 77 * R), 0.7), M.white, 0, 0, -1.2);
  for (const [sh, a0] of [[B.shoeL, 115], [B.shoeR, -65]]) mesh(sh, ext(arcShape(2.7, 2.82, a0 * R, (a0 + 130) * R), 0.7), M.black);   // lining
  // chamber, cut in half: hatched walls
  box(s, 0.3, 4.9, 1.6, -1.75, 8.55, 0, M.cut); box(s, 0.3, 4.9, 1.6, 1.75, 8.55, 0, M.cut);
  box(s, 3.8, 0.35, 1.6, 0, 11.15, 0, M.cut);
  box(s, 1.45, 0.35, 1.6, -1.175, 6.1, 0, M.cut); box(s, 1.45, 0.35, 1.6, 1.175, 6.1, 0, M.cut);
  box(s, 3.2, 4.7, 0.1, 0, 8.6, -0.85, M.light);
  B.air = box(s, 3.15, 1, 0.5, 0, 0, -0.5, M.acc);
  B.piston = box(s, 3.15, 0.4, 1.3, 0, 0, 0, M.gray);
  B.rod = cylY(s, 0.28, 6.6, 0, 0, 0, M.mid);
  B.wedge = poly(s, [[-0.3, 0], [0.3, 0], [0.75, 0.9], [-0.75, 0.9]], 0.5, 0, 0, -0.9, M.gray);
  B.springG = new THREE.Group(); s.add(B.springG);
  const h = []; for (let i = 0; i <= 160; i++) { const u = i / 160, a = u * Math.PI * 2 * 5; h.push(V(Math.cos(a) * 1.15, u, Math.sin(a) * 0.55 + 0.1)); }
  mesh(B.springG, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(h), 400, 0.13, 10), M.white);
  B.pipe = tube(s, [[-6.5, 9.6, 0], [-3.4, 9.6, 0], [-3.0, 6.9, 0], [-1.8, 6.7, 0]], 0.22, M.acc);
}
const BK = { drop: t => t };
// pressure 1 = released (air holds spring), 0 = applied
function pressureAt(t) {
  if (t < C[1]) return 1 - eio(seg(t, 1.3, 2.6));
  const fill = eio(seg(t, C[1] + 0.3, F[1] + 1.4)), leak = eio(seg(t, F[2] + 0.2, F[2] + 1.8));
  return fill * (1 - leak);
}
let spin = 0;
function setBrake(t) {
  const p = pressureAt(t), yP = lerp(7.3, 9.6, p);
  B.piston.position.y = yP;
  B.air.scale.y = Math.max(0.02, yP - 0.2 - 6.3); B.air.position.y = 6.3 + B.air.scale.y / 2; B.air.visible = p > 0.03;
  B.springG.position.y = yP + 0.3; B.springG.scale.y = 10.9 - (yP + 0.3);
  B.rod.position.y = yP - 3.45;                                   // rod bottom = yP - 6.75
  B.wedge.position.y = yP - 7.0;
  const k = 1 - p; B.shoeL.position.x = -0.18 * k; B.shoeR.position.x = 0.18 * k;
  // wheel angle: integral of speed (speed follows pressure), deterministic
  spin = 0; for (let u = 0; u < t; u += 1 / 24) spin -= clamp((pressureAt(u) - 0.35) * 2) * 0.16;
  B.hub.rotation.z = spin;
}

// ---------- scene 2: 1896 wagon ----------
const old = new THREE.Scene(), O = { wheels: [] };
{
  const s = old;
  function spoked(x, z, r) { const g = new THREE.Group(); g.position.set(x, r, z); s.add(g);
    mesh(g, new THREE.TorusGeometry(r - 0.06, 0.07, 12, 64), M.mid); cylZ(g, 0.12, 0.22, 0, 0, 0, M.gray);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const sp = cylY(g, 0.028, r - 0.1, Math.cos(a) * (r - 0.1) / 2, Math.sin(a) * (r - 0.1) / 2, 0, M.white, 8); sp.rotation.z = a - Math.PI / 2; }
    O.wheels.push(g); return g; }
  for (const z of [-0.95, 0.95]) { spoked(1.35, z, 0.5); spoked(-1.0, z, 0.72); }
  box(s, 3.6, 0.14, 1.6, -0.1, 0.98, 0, M.light);                                  // bed
  for (const z of [-0.78, 0.78]) box(s, 2.5, 0.42, 0.07, -0.65, 1.28, z, M.white);
  box(s, 0.07, 0.42, 1.5, -1.9, 1.28, 0, M.white);
  box(s, 0.45, 0.1, 1.4, 0.85, 1.55, 0, M.mid); box(s, 0.08, 0.6, 1.4, 0.62, 1.85, 0, M.mid);   // bench
  box(s, 0.08, 0.6, 1.5, 1.68, 1.35, 0, M.white); box(s, 0.55, 0.45, 0.08, 1.4, 0.75, 0, M.mid);
  const col = cylY(s, 0.035, 0.9, 1.35, 1.6, 0.25, M.dark); col.rotation.z = 0.25;
  mesh(s, new THREE.TorusGeometry(0.22, 0.03, 8, 40).rotateX(Math.PI / 2), M.dark, 1.24, 2.05, 0.25);
  // two-cylinder engine under the rear bed (accent) and belt to the axle
  box(s, 0.55, 0.22, 0.6, -1.75, 0.55, 0, M.acc);
  for (const z of [-0.18, 0.18]) { const c = cylY(s, 0.13, 0.36, -1.75, 0.8, z, M.acc); }
  for (const dy of [0.2, -0.2]) tube(s, [[-1.75, 0.55 + dy, 0.5], [-1.0, 0.72 + dy, 0.5]], 0.028, M.acc);
  cylZ(s, 0.2, 0.08, -1.0, 0.72, 0.5, M.gray); cylZ(s, 0.2, 0.08, -1.75, 0.55, 0.5, M.gray);
  cylZ(s, 0.05, 1.9, -1.0, 0.72, 0, M.dark, 12); cylZ(s, 0.05, 1.9, 1.35, 0.5, 0, M.dark, 12);
}

// ---------- scene 3: road train ----------
const train = new THREE.Scene(), trailers = [];
{
  const s = train, L = 1474.3 / 113.4;
  const wheelG = new THREE.CylinderGeometry(0.55, 0.55, 2.6, 16).rotateZ(Math.PI / 2);
  // tractor, nose toward +z
  box(s, 2.5, 2.6, 2.6, 0, 2.6, 2.2, M.white); box(s, 2.3, 1.5, 1.9, 0, 2.05, 4.4, M.light); box(s, 2.3, 0.9, 0.1, 0, 3.2, 3.52, M.dark);
  box(s, 1.2, 0.3, 7, 0, 1.15, 1.6, M.dark);
  for (const z of [4.7, 0.6, -0.7]) mesh(s, wheelG, M.black, 0, 0.55, z);
  const body = new THREE.BoxGeometry(2.5, 2.7, L - 1.6);
  for (let i = 0; i < 113; i++) { const g = new THREE.Group(); g.position.z = -2 - i * L - L / 2; s.add(g);
    mesh(g, body, M.white, 0, 2.6, 0); mesh(g, new THREE.BoxGeometry(1.2, 0.3, L - 2.5), M.dark, 0, 1.1, 0);
    for (const z of [-L / 2 + 1.8, -L / 2 + 3.1]) mesh(g, wheelG, M.black, 0, 0.55, z);
    trailers.push(g); }
}

// ---------- scene 4: BelAZ + car ----------
const mine = new THREE.Scene(), Bz = {};
{
  const s = mine;
  function tyre(x, z) { const g = new THREE.Group(); g.position.set(x, 2.0, z); s.add(g); ringZ(g, 1.0, 2.0, 1.1, 0, 0, -0.55, M.dark); cylZ(g, 1.0, 0.8, 0, 0, 0, M.light); cylZ(g, 0.4, 1.3, 0, 0, 0, M.gray); }
  for (const x of [6.2, -4.6]) for (const z of [-4.2, -2.9, 2.9, 4.2]) tyre(x, z);
  box(s, 17, 1.2, 3.6, 0.4, 2.9, 0, M.gray);
  poly(s, [[-10.2, 6.2], [-6, 4.0], [3.6, 3.8], [4.6, 7.6], [8.8, 8.0], [8.8, 8.45], [3.4, 8.45], [-10.6, 7.8]], 8.6, 0, 0, -4.3, M.white);   // bed
  for (let x = -7.5; x <= 2; x += 2.3) box(s, 0.25, 3.0, 0.2, x, 5.8, 4.4, M.mid);
  box(s, 3.0, 2.6, 2.6, 6.9, 6.0, 2.8, M.white); box(s, 0.1, 1.2, 2.2, 8.43, 6.45, 2.8, M.dark); box(s, 2.4, 1.1, 0.1, 6.9, 6.5, 4.12, M.dark);
  box(s, 1.8, 2.6, 8.6, 9.3, 3.6, 0, M.light); box(s, 0.12, 1.6, 4, 10.26, 3.6, 0, M.dark);
  for (let y = 1.2; y <= 4.6; y += 0.7) box(s, 0.12, 0.12, 1.1, 10.22, y, 3.4, M.dark);
  Bz.car = new THREE.Group(); Bz.car.position.set(9.5, 0, 9.5); s.add(Bz.car);
  poly(Bz.car, [[-2.2, 0.4], [2.2, 0.4], [2.25, 0.95], [1.2, 1.05], [0.5, 1.6], [-1.1, 1.6], [-1.8, 1.05], [-2.25, 0.95]], 1.8, 0, 0, -0.9, M.acc);
  for (const x of [-1.45, 1.45]) for (const z of [-0.9, 0.9]) cylZ(Bz.car, 0.38, 0.25, x, 0.38, z, M.black);
}

// ---------- tracing ----------
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quadScene = new THREE.Scene();
const VQ = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const edgeMat = new THREE.ShaderMaterial({ uniforms: { tC: { value: null }, tN: { value: null }, px: { value: new THREE.Vector2() } }, vertexShader: VQ, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
  fragmentShader: `uniform sampler2D tC, tN; uniform vec2 px; varying vec2 vUv;
  float iz(vec4 s){ return s.a>0. ? 1./s.a : 0.; }
  void main(){
    vec4 c = texture2D(tC, vUv), n0 = texture2D(tN, vUv); float z0 = iz(n0); bool f0 = n0.a>0.;
    float dS = 99.;
    for(int i=0;i<16;i++){ float a = float(i)*.392699; vec2 d = vec2(cos(a),sin(a));
      for(int k=1;k<=4;k++){ float r = float(k)*1.6; if((texture2D(tN, vUv+d*px*r).a>0.) != f0) dS = min(dS, r); } }
    float eS = 1. - smoothstep(3.4, 6.0, dS), eO = 0., eC = 0.;
    vec2 D[4]; D[0]=vec2(1,0); D[1]=vec2(0,1); D[2]=vec2(.7071,.7071); D[3]=vec2(.7071,-.7071);
    for(int i=0;i<4;i++){
      vec4 a = texture2D(tN, vUv+D[i]*px*3.), b = texture2D(tN, vUv-D[i]*px*3.);
      if(f0 && a.a>0. && b.a>0.){ float za=iz(a), zb=iz(b); eO = max(eO, smoothstep(.012,.022, abs(za+zb-2.*z0)/max(z0,max(za,zb)))); }
      vec4 a2 = texture2D(tN, vUv+D[i]*px*1.9), b2 = texture2D(tN, vUv-D[i]*px*1.9);
      if(f0 && a2.a>0. && b2.a>0.){ float za=iz(a2), zb=iz(b2);
        eC = max(eC, smoothstep(.0016,.0035, abs(za+zb-2.*z0)/max(z0,max(za,zb))));
        eC = max(eC, smoothstep(.12,.22, 1.-dot(n0.xyz,a2.xyz))); eC = max(eC, smoothstep(.12,.22, 1.-dot(n0.xyz,b2.xyz))); }
    }
    float e = max(eS, max(eO*.95, eC*.8));
    vec3 ink = eS >= max(eO,eC) ? vec3(.078) : (eO>=eC ? vec3(.11) : vec3(.25));
    float al = max(c.a>.01 ? 1. : 0., e);
    gl_FragColor = vec4(mix(c.rgb, ink, e)*al, al);
  }` });
const downMat = new THREE.ShaderMaterial({ uniforms: { tE: { value: null }, px: { value: new THREE.Vector2() }, w: { value: 1 } }, vertexShader: VQ, depthTest: false, depthWrite: false, transparent: true,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  fragmentShader: `uniform sampler2D tE; uniform vec2 px; uniform float w; varying vec2 vUv;
  void main(){ gl_FragColor = (texture2D(tE,vUv+px*vec2(.5,.5))+texture2D(tE,vUv+px*vec2(-.5,.5))+texture2D(tE,vUv+px*vec2(.5,-.5))+texture2D(tE,vUv+px*vec2(-.5,-.5)))*.25*w; }` });
const copyMat = new THREE.ShaderMaterial({ uniforms: { tA: { value: null } }, vertexShader: VQ, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
  fragmentShader: `uniform sampler2D tA; varying vec2 vUv; void main(){ vec4 s = texture2D(tA,vUv); gl_FragColor = vec4(min(s.rgb, vec3(s.a)), min(s.a,1.)); }` });
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), edgeMat); quadScene.add(quad);
const lin = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
const rtC = new THREE.WebGLRenderTarget(PX * SS, PY * SS, lin), rtE = new THREE.WebGLRenderTarget(PX * SS, PY * SS, lin);
const rtN = new THREE.WebGLRenderTarget(PX * SS, PY * SS, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const rtA = new THREE.WebGLRenderTarget(PX, PY, { type: THREE.HalfFloatType, ...lin });
const cam = new THREE.PerspectiveCamera(30, PX / PY, 1, 20000);
const JOFF = [[-.125, -.375], [.375, -.125], [.125, .375], [-.375, .125]];
function draw3d(scene) {
  renderer.setRenderTarget(rtA); renderer.setClearColor(0, 0); renderer.clear();
  for (const [jx, jy] of JOFF) {
    cam.setViewOffset(PX, PY, jx, jy, PX, PY);
    uMode.value = 1; renderer.setRenderTarget(rtN); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(scene, cam);
    uMode.value = 0; renderer.setRenderTarget(rtC); renderer.setClearColor(0xffffff, 0); renderer.clear(); renderer.render(scene, cam);
    quad.material = edgeMat; edgeMat.uniforms.tC.value = rtC.texture; edgeMat.uniforms.tN.value = rtN.texture; edgeMat.uniforms.px.value.set(1 / rtC.width, 1 / rtC.height);
    renderer.setRenderTarget(rtE); renderer.clear(); renderer.render(quadScene, quadCam);
    quad.material = downMat; downMat.uniforms.tE.value = rtE.texture; downMat.uniforms.px.value.set(1 / rtE.width, 1 / rtE.height); downMat.uniforms.w.value = 1 / JOFF.length;
    renderer.setRenderTarget(rtA); renderer.render(quadScene, quadCam);
  }
  quad.material = copyMat; copyMat.uniforms.tA.value = rtA.texture;
  renderer.setRenderTarget(null); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(quadScene, quadCam);
}
// orbit camera: target, distance, azimuth, elevation
function look(tx, ty, tz, d, az, el) {
  cam.position.set(tx + d * Math.sin(az) * Math.cos(el), ty + d * Math.sin(el), tz + d * Math.cos(az) * Math.cos(el));
  cam.near = d / 50; cam.far = d * 6; cam.up.set(0, 1, 0); cam.lookAt(tx, ty, tz); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}

// ---------- 2D ----------
const bg = document.getElementById('bg').getContext('2d'), c = document.getElementById('ov').getContext('2d');
bg.fillStyle = PAPER; bg.fillRect(0, 0, PX, PY); bg.lineWidth = 1; bg.strokeStyle = 'rgba(20,20,20,.05)';
for (let x = 0; x <= PX; x += 40) { bg.beginPath(); bg.moveTo(x + .5, 0); bg.lineTo(x + .5, PY); bg.stroke(); }
for (let y = 0; y <= PY; y += 40) { bg.beginPath(); bg.moveTo(0, y + .5); bg.lineTo(PX, y + .5); bg.stroke(); }
const proj = (x, y, z) => { const p = V(x, y, z).project(cam); return [(p.x + 1) / 2 * PX, (1 - p.y) / 2 * PY]; };
function text(str, x, y, size, { color = INK, font = SANS, weight = 700, p = 1, align = 'left' } = {}) {
  if (p <= 0) return 0;
  c.save(); c.font = `${weight} ${size}px ${font}`; const w = c.measureText(str).width; if (align === 'center') x -= w / 2; else if (align === 'right') x -= w;
  c.beginPath(); c.rect(x - 4, y - size * 1.1, (w + 8) * eo(clamp(p)), size * 1.45); c.clip(); c.fillStyle = color; c.fillText(str, x, y); c.restore(); return w;
}
// label hung from a dot on a part
function tag(t, t0, anchor, lx, ly, name, spec, accent = false) {
  const p = seg(t, t0, t0 + 0.45); if (p <= 0) return;
  const [ax, ay] = anchor, col = accent ? ACC : INK;
  c.save(); c.strokeStyle = col; c.lineWidth = 2.5; c.fillStyle = col;
  c.beginPath(); c.arc(ax, ay, 6, 0, 7); c.fill();
  c.beginPath(); c.moveTo(ax, ay); c.lineTo(lerp(ax, lx, p), lerp(ay, ly, p)); c.stroke(); c.restore();
  const right = lx > ax;
  text(name, lx + (right ? 8 : -8), ly - 6, 40, { color: col, p, align: right ? 'left' : 'right' });
  if (spec) text(spec, lx + (right ? 8 : -8), ly + 28, 27, { color: GRAPH, font: MONO, weight: 400, p, align: right ? 'left' : 'right' });
}
// headline: up to two lines at the top; word in accent
function title(t, t0, a, b, accentB = true, size = 88) {
  text(a, 70, 300, size, { p: seg(t, t0, t0 + 0.4) });
  if (b) text(b, 70, 300 + size * 1.05, size, { color: accentB ? ACC : INK, p: seg(t, t0 + 0.2, t0 + 0.6) });
}
const plate = (x, y, w, h) => { c.fillStyle = PAPER; c.fillRect(x, y, w, h); };
const foot = (t, t0, s) => (t >= t0 && plate(60, 1610, 24 + s.length * 14, 40), text(s, 70, 1640, 25, { color: GRAPH, font: MONO, weight: 400, p: seg(t, t0, t0 + 0.5) }));
function dim(a, b, label, p) {
  if (p <= 0) return; c.save(); c.strokeStyle = INK; c.fillStyle = INK; c.lineWidth = 2.5;
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], A = [lerp(m[0], a[0], p), lerp(m[1], a[1], p)], Bq = [lerp(m[0], b[0], p), lerp(m[1], b[1], p)];
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
  c.beginPath(); c.moveTo(...A); c.lineTo(...Bq); c.stroke();
  for (const [P, s] of [[A, 1], [Bq, -1]]) { c.beginPath(); c.moveTo(P[0] - uy * 16, P[1] + ux * 16); c.lineTo(P[0] + uy * 16, P[1] - ux * 16); c.stroke(); c.beginPath(); c.moveTo(...P); c.lineTo(P[0] + s * ux * 22 + uy * 8, P[1] + s * uy * 22 - ux * 8); c.lineTo(P[0] + s * ux * 22 - uy * 8, P[1] + s * uy * 22 + ux * 8); c.fill(); }
  c.restore(); if (p > 0.7) text(label, m[0] + 28, m[1], 36, { font: MONO, p: seg(p, 0.7, 1) });
}
function subtitles(t) {
  const s = TL.cues.find(q => t >= q[0] && t < q[1]); if (!s || THUMB) return;
  c.save(); c.font = `600 48px ${SANS}`; const w = c.measureText(s[2]).width, x = Math.max(50, Math.min(540 - w / 2, 960 - w));
  c.fillStyle = PAPER; c.fillRect(x - 24, 1462, w + 48, 84); c.fillStyle = INK; c.fillRect(x - 24, 1462, 5, 84); c.fillText(s[2], x, 1520); c.restore();
}
// cut between scenes: hatched plate with a round hole that closes and opens
function iris(t) {
  for (const T of C.slice(1)) { const u = (t - T) / 0.28; if (Math.abs(u) >= 1) continue;
    const r = 1150 * ei(Math.abs(u));
    c.save(); c.beginPath(); c.rect(0, 0, PX, PY); c.arc(540, 900, r, 0, 7); c.clip('evenodd'); c.fillStyle = '#e0e0dc'; c.fillRect(0, 0, PX, PY);
    c.strokeStyle = '#8f8f8b'; c.lineWidth = 2; c.beginPath(); for (let k = -PY; k < PX + PY; k += 12) { c.moveTo(k, 0); c.lineTo(k - PY, PY); } c.stroke(); c.restore();
    c.save(); c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.arc(540, 900, r, 0, 7); c.stroke(); c.restore(); }
}
// escaping air: dashes flying out from the pipe joint
function leak(t, t0, t1) {
  if (t < t0 || t > t1) return; const o = proj(-3.3, 9.6, 0);
  c.save(); c.strokeStyle = ACC; c.lineWidth = 6; c.lineCap = 'round';
  for (let i = 0; i < 9; i++) { const a = Math.PI * (0.75 + i / 16), u = (t * 2.6 + i * 0.37) % 1, r = 30 + u * 130;
    c.globalAlpha = 1 - u; c.beginPath(); c.moveTo(o[0] + Math.cos(a) * r, o[1] + Math.sin(a) * r); c.lineTo(o[0] + Math.cos(a) * (r + 34), o[1] + Math.sin(a) * (r + 34)); c.stroke(); }
  c.restore();
}

const END = [['Sem ar, o freio entra', 0], ['1896: 4 cavalos', 1], ['113 reboques', 2], ['450 toneladas', 3]];
function frame(t) {
  c.clearRect(0, 0, PX, PY);
  let i = 0; while (i < 5 && t >= C[i + 1]) i++;
  if (i === 0) {
    setBrake(t); look(0, 2.2, 0, lerp(70, 64, eio(seg(t, 0, C[1]))), lerp(0.22, 0.1, seg(t, 0, C[1])), 0.05); draw3d(brake);
    title(t, -1, 'SEM AR, O', 'FREIO ENTRA', true, 112); leak(t, 1.2, 2.9);
    if (!THUMB) { tag(t, 0.5, proj(-4.2, 9.6, 0.2), 130, 560, 'AR', null, true); tag(t, 2.6, proj(2.6, 0.6, -0.4), 780, 1370, 'LONA', 'encosta no tambor'); }
  } else if (i === 1) {
    setBrake(t); const u = eio(seg(t, C[1], C[1] + 1.2)), v = eio(seg(t, F[3], F[3] + 1.4));
    look(0, lerp(lerp(2.2, 6.6, u), 2.2, v), 0, lerp(lerp(64, 42, u), 66, v), lerp(0.1, -0.16, seg(t, C[1], C[2])), 0.08); draw3d(brake);
    title(t, F[1], 'O AR SEGURA', 'A MOLA');
    leak(t, F[2] + 0.1, F[2] + 2.0);
    if (t < F[3]) {
      tag(t, F[1] + 0.2, proj(1.1, 10.2, 0.6), 800, 540, 'MOLA', 'aciona o freio');
      tag(t, F[1] + 0.9, proj(-1.0, 6.7, 0), 240, 1070, 'AR', pressureAt(t) > 0.5 ? 'segurando' : 'vazando', true);
      tag(t, F[2] + 1.6, proj(0, B.piston.position.y - 3, 0.3), 850, 1060, 'HASTE', 'empurra a cunha');
    } else plate(230, 1368, 620, 66); text('Não é garantia de parada.', 540, 1416, 46, { align: 'center', p: seg(t, F[3], F[3] + 0.5) });
    foot(t, F[1], 'Fonte: manual CDL, Geórgia (EUA)');
  } else if (i === 2) {
    const u = seg(t, C[2], C[3]); O.wheels.forEach(w => w.rotation.z = -t * 1.6);
    look(-0.15, 1.0, 0, lerp(19, 16.5, eio(u)), lerp(0.75, 0.3, u), 0.2); draw3d(old);
    title(t, C[2] + 0.1, '1896', '4 CAVALOS', true, 112);
    tag(t, C[2] + 1.6, proj(-1.75, 0.8, 0.5), 200, 1300, 'MOTOR', '2 cilindros', true);
    tag(t, C[2] + 2.8, proj(1.35, 2.05, 0.25), 750, 640, 'DAIMLER', 'primeiro caminhão');
    foot(t, C[2] + 0.6, 'Fonte: Daimler Truck');
  } else if (i === 3) {
    const u = eio(seg(t, C[3] + 0.9, F[6])), n = Math.round(lerp(1, 113, u));
    trailers.forEach((g, k) => g.visible = k < n);
    const len = n * 13.0 + 8, d = Math.max(90, len * 3.9);
    look(0, 1, lerp(-6, -len / 2 + 4, u), d, lerp(0.75, 0.16, u), lerp(0.45, 1.25, u)); draw3d(train);
    title(t, C[3] + 0.1, `${n} REBOQUE${n > 1 ? 'S' : ''}`, '1 CAVALO MECÂNICO', true, 92);
    if (t >= F[6]) { const a = proj(-150, 0, 6), b = proj(-150, 0, -1468.3); dim(a, b, '1.474,3 m', eo(seg(t, F[6], F[6] + 0.8)));
      text('andou uns 150 m', 300, 1100, 48, { align: 'center', p: seg(t, F[6] + 1.6, F[6] + 2.1) }); }
    foot(t, C[3] + 0.6, 'Guinness: Austrália, 2006');
  } else if (i === 4) {
    const u = seg(t, C[4], C[5]); look(0.5, 3.6, 2, lerp(92, 82, eio(u)), lerp(0.85, 0.5, u), 0.17); draw3d(mine);
    const n = Math.round(450 * eo(seg(t, C[4] + 0.6, C[4] + 3.2)));
    title(t, C[4] + 0.1, 'BelAZ 75710', `${n} TONELADAS`, true, 100);
    tag(t, F[7] + 3.2, proj(-4, 7.2, 4.3), 430, 560, 'CARGA', 'segundo o fabricante');
    tag(t, F[8] + 0.2, proj(-4.6, 2, 4.8), 330, 1320, 'VAZIO: 360 t', null);
    tag(t, F[8] + 1.3, proj(9.5, 1.6, 10), 860, 1350, 'CARRO', 'em escala', true);
    foot(t, C[4] + 0.6, 'Fonte: Wikipédia (dado do fabricante)');
  } else {
    setBrake(t); look(0, 0, 0, 86, lerp(-0.2, 0.25, seg(t, C[5], TL.DUR)), 0.1); cam.setViewOffset(PX, PY, 0, 0, PX, PY); draw3d(brake);
    title(t, C[5] + 0.1, 'QUAL VOCÊ', 'NÃO SABIA?', true, 112);
    END.forEach(([s, k]) => { const p = seg(t, C[5] + 0.5 + k * 0.25, C[5] + 0.9 + k * 0.25); if (p <= 0) return;
      const y = 1200 + k * 66; c.save(); c.fillStyle = PAPER; c.fillRect(60, y - 48, 640 * eo(p), 62); c.restore();
      text(`${k + 1}  ${s}`, 80, y - 3, 44, { p }); });
    foot(t, C[5] + 1.2, 'Comenta aí');
  }
  subtitles(t); iris(t);
}

window.DUR = TL.DUR;
window.EV = [
  ...C.slice(1).map(t => ({ t: t - 0.25, type: 'whoosh' })),
  { t: 1.25, type: 'hiss' }, { t: F[2] + 0.2, type: 'hiss' }, { t: 2.5, type: 'clunk' }, { t: F[2] + 1.7, type: 'clunk' },
  ...[0.5, F[1] + 0.2, C[2] + 1.6, F[6], F[8] + 0.2].map(t => ({ t, type: 'ding' })),
];
// miniaturas (?thumb=1..3): a cena pronta e até 3 palavras
const THUMBS = [[3, 'SEM AR?', 'FREIA!'], [C[3] + 2.2, '113', 'REBOQUES'], [C[5] - 0.6, '450', 'TONELADAS']];
window.render = !THUMB ? frame : () => { const [t, a, b] = THUMBS[THUMB - 1]; frame(t); c.clearRect(0, 0, PX, PY); document.getElementById('gl').style.top = '130px'; title(t + 9, t, a, b, true, 170); };
await document.fonts.ready; window.render(0); window.READY = true;
