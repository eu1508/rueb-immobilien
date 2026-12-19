// RÜB Altbau-Hero – kinoreife 3D-Szene (three.js r160)
import * as THREE from 'three';
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export async function start(ui) {
  const { canvas, stage, N, getProgress, onFrame, isPaused, beforeMode, setLoad } = ui;
  const small = innerWidth < 760;
  const R = new THREE.WebGLRenderer({ canvas, antialias: small, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 1.6));
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = .9;
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const S = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(32, 1, .1, 400);

  // ---------- Himmel & Umgebungslicht (HDRI, CC0) ----------
  const pmrem = new THREE.PMREMGenerator(R);
  async function loadEXR(url, w) {
    const b64 = (await import('./' + url + '.js')).default; setLoad(w[0] + w[1] * .6);
    const bin = atob(b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    const buf = u8.buffer; setLoad(w[0] + w[1]);
    const t = new EXRLoader().parse(buf); const tex = new THREE.DataTexture(t.data, t.width, t.height, THREE.RGBAFormat, t.type);
    tex.mapping = THREE.EquirectangularReflectionMapping; tex.colorSpace = THREE.LinearSRGBColorSpace; tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true; return tex;
  }
  const [hdrDawn, hdrSunset] = await Promise.all([loadEXR('dawn.exr', [.2, .35]), loadEXR('sunset.exr', [.55, .35])]);
  const envDawn = pmrem.fromEquirectangular(hdrDawn).texture, envSunset = pmrem.fromEquirectangular(hdrSunset).texture;
  S.environment = envDawn; S.environmentIntensity = .7;
  S.fog = new THREE.FogExp2(0x6f7c8a, .009);
  // Himmelskuppel mit Verlauf und Sonnenhof
  const skyU = { uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3(0, .3, 1) }, uG: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(180, 48, 24), new THREE.ShaderMaterial({ uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vD; void main(){ vD=normalize(position); vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: 'uniform vec3 uTop,uHor,uGlow,uSun; uniform float uG; varying vec3 vD; float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);} void main(){ float y=max(vD.y,0.); vec3 c=mix(uHor,uTop,pow(y,.55)); float s=max(dot(normalize(vD),normalize(uSun)),0.); c+=uGlow*(pow(s,6.)*.55+pow(s,48.)*1.2)*uG; c=mix(c,uHor*.55,smoothstep(0.,-.08,vD.y)); c+=(h(gl_FragCoord.xy)-.5)/255.; gl_FragColor=vec4(c,1.); }' }));
  sky.renderOrder = -1; S.add(sky);
  setLoad(.92);

  // ---------- Texturen (prozedural, inkl. Normal-Maps) ----------
  const rnd = (a, b) => a + Math.random() * (b - a);
  function canvasTex(w, h, paint, srgb = true, rep = [1, 1]) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); paint(g, w, h);
    const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; t.userData.canvas = c; return t;
  }
  function normalFrom(heightTex, strength = 2) {
    const src = heightTex.userData.canvas, w = src.width, h = src.height, d = src.getContext('2d').getImageData(0, 0, w, h).data;
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), o = g.createImageData(w, h);
    const H = (x, y) => d[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = (H(x + 1, y) - H(x - 1, y)) * strength, dy = (H(x, y + 1) - H(x, y - 1)) * strength, l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
      o.data[i] = (-dx / l * .5 + .5) * 255; o.data[i + 1] = (dy / l * .5 + .5) * 255; o.data[i + 2] = (1 / l * .5 + .5) * 255; o.data[i + 3] = 255;
    }
    g.putImageData(o, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.copy(heightTex.repeat); t.anisotropy = 8; return t;
  }
  const noise = (g, w, h, n, a, b, alpha) => { for (let i = 0; i < n; i++) { const v = rnd(a, b) | 0; g.fillStyle = `rgba(${v},${v},${v},${alpha})`; g.fillRect(rnd(0, w), rnd(0, h), rnd(1, 3), rnd(1, 3)); } };

  // Altputz
  const oldPlasterH = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); noise(g, w, h, 26000, 40, 220, .25);
    g.strokeStyle = '#202020'; g.lineWidth = 2; for (let i = 0; i < 9; i++) { let x = rnd(0, w), y = rnd(0, h); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 10; k++) { x += rnd(-14, 14); y += rnd(5, 16); g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(30,30,30,.5)'; g.beginPath(); g.arc(rnd(0, w), rnd(0, h), rnd(2, 9), 0, 7); g.fill(); } }, false, [2.5, 1.5]);
  const oldPlaster = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#b3a487'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 12000; i++) { g.fillStyle = `rgba(${rnd(70, 140) | 0},${rnd(60, 120) | 0},${rnd(40, 90) | 0},${rnd(.04, .14)})`; g.fillRect(rnd(0, w), rnd(0, h), rnd(1, 4), rnd(1, 4)); }
    for (let i = 0; i < 22; i++) { const x = rnd(0, w), y = rnd(0, h * .7), gr = g.createLinearGradient(x, y, x, y + rnd(90, 260)); gr.addColorStop(0, 'rgba(55,45,32,.38)'); gr.addColorStop(1, 'rgba(55,45,32,0)'); g.fillStyle = gr; g.fillRect(x, y, rnd(5, 24), 260); }
    const gr = g.createLinearGradient(0, h * .75, 0, h); gr.addColorStop(0, 'rgba(48,52,34,0)'); gr.addColorStop(1, 'rgba(48,52,34,.5)'); g.fillStyle = gr; g.fillRect(0, h * .75, w, h); }, true, [2.5, 1.5]);
  const oldPlasterN = normalFrom(oldPlasterH, 3);
  // Neuputz
  const newPlasterH = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); noise(g, w, h, 14000, 90, 170, .35); }, false, [6, 4]);
  const newPlasterN = normalFrom(newPlasterH, 1.2);
  // Ziegel alt
  const tileH = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) for (let x = (y / 16 % 2) * 10; x < w + 20; x += 20) { const gr = g.createLinearGradient(x, 0, x + 18, 0); gr.addColorStop(0, '#333'); gr.addColorStop(.5, '#ddd'); gr.addColorStop(1, '#333'); g.fillStyle = gr; g.fillRect(x, y, 18, 14); } }, false, [7, 5]);
  const tileC = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#5a3426'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) for (let x = (y / 16 % 2) * 10; x < w + 20; x += 20) { g.fillStyle = `rgb(${rnd(92, 122) | 0},${rnd(58, 74) | 0},${rnd(48, 60) | 0})`; g.fillRect(x, y, 18, 14); g.fillStyle = 'rgba(15,8,5,.6)'; g.fillRect(x, y + 13, 18, 3); }
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(${rnd(60, 90) | 0},${rnd(75, 95) | 0},${rnd(40, 55) | 0},${rnd(.25, .55)})`; g.beginPath(); g.arc(rnd(0, w), rnd(0, h), rnd(3, 12), 0, 7); g.fill(); } }, true, [7, 5]);
  const tileN = normalFrom(tileH, 4);
  // Stehfalz neu
  const seamH = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#7a7a7a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(w / 2 - 2, 0, 4, h); g.fillStyle = '#555'; g.fillRect(w / 2 + 2, 0, 2, h); }, false, [22, 1]);
  const seamN = normalFrom(seamH, 5);
  // Rasen
  const grassC = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#2d3a24'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40000; i++) { g.fillStyle = `rgba(${rnd(30, 70) | 0},${rnd(50, 85) | 0},${rnd(25, 40) | 0},.35)`; g.fillRect(rnd(0, w), rnd(0, h), 1, rnd(2, 5)); } }, true, [30, 30]);
  const grassH = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); noise(g, w, h, 20000, 30, 230, .4); }, false, [60, 60]);
  const grassN = normalFrom(grassH, 2);
  // PV-Zellen
  const pvC = canvasTex(256, 384, (g, w, h) => { g.fillStyle = '#0d1a33'; g.fillRect(0, 0, w, h); for (let y = 0; y < 6; y++) for (let x = 0; x < 4; x++) { const gx = 6 + x * 62, gy = 6 + y * 62; const gr = g.createLinearGradient(gx, gy, gx + 58, gy + 58); gr.addColorStop(0, '#1a2f57'); gr.addColorStop(1, '#0b1730'); g.fillStyle = gr; g.fillRect(gx, gy, 58, 58); g.fillStyle = 'rgba(170,185,210,.35)'; for (let k = 1; k < 4; k++) g.fillRect(gx + k * 14.5, gy, 1, 58); } });
  // Holz
  const woodC = canvasTex(128, 512, (g, w, h) => { g.fillStyle = '#9b6a42'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(${rnd(60, 90) | 0},${rnd(35, 50) | 0},${rnd(20, 30) | 0},${rnd(.2, .5)})`; g.lineWidth = rnd(.5, 2); g.beginPath(); const x = rnd(0, w); g.moveTo(x, 0); g.bezierCurveTo(x + rnd(-8, 8), h / 3, x + rnd(-8, 8), h * .66, x + rnd(-6, 6), h); g.stroke(); } });

  // ---------- Materialien ----------
  const M = {
    oldWall: new THREE.MeshStandardMaterial({ map: oldPlaster, normalMap: oldPlasterN, normalScale: new THREE.Vector2(.9, .9), roughness: .96, transparent: true }),
    newWall: new THREE.MeshStandardMaterial({ color: 0xe6e2da, normalMap: newPlasterN, normalScale: new THREE.Vector2(.35, .35), roughness: .86 }),
    stone: new THREE.MeshStandardMaterial({ color: 0x6c665d, roughness: .95, normalMap: oldPlasterN, transparent: true }),
    oldRoof: new THREE.MeshStandardMaterial({ color: 0xd2c4b8, map: tileC, normalMap: tileN, normalScale: new THREE.Vector2(1.4, 1.4), roughness: .85, transparent: true }),
    newRoof: new THREE.MeshStandardMaterial({ color: 0x2c3137, normalMap: seamN, roughness: .38, metalness: .65 }),
    oldWood: new THREE.MeshStandardMaterial({ color: 0x8f8574, roughness: .9, transparent: true }),
    shutter: new THREE.MeshStandardMaterial({ color: 0x5b4636, roughness: .9, normalMap: seamN, transparent: true }),
    anth: new THREE.MeshStandardMaterial({ color: 0x272b30, roughness: .45, metalness: .5 }),
    alu: new THREE.MeshStandardMaterial({ color: 0x8e949b, roughness: .3, metalness: .9 }),
    oldGlass: new THREE.MeshPhysicalMaterial({ color: 0x1a222b, roughness: .12, metalness: .1, envMapIntensity: 1.4, transparent: true }),
    newGlass: new THREE.MeshPhysicalMaterial({ color: 0x0f1a24, roughness: .04, metalness: .15, envMapIntensity: 2, emissive: 0xffa95c, emissiveIntensity: 0, clearcoat: 1 }),
    clearGlass: new THREE.MeshPhysicalMaterial({ color: 0xdfeaf3, roughness: .02, metalness: 0, transparent: true, opacity: .16, envMapIntensity: 2.2, side: THREE.DoubleSide, depthWrite: false }),
    gutterOld: new THREE.MeshStandardMaterial({ color: 0x6e5a40, roughness: .6, metalness: .6, transparent: true }),
    grass: new THREE.MeshStandardMaterial({ map: grassC, normalMap: grassN, roughness: 1 }),
    paving: new THREE.MeshStandardMaterial({ color: 0x8b857b, roughness: .9 }),
    deck: new THREE.MeshStandardMaterial({ map: woodC, roughness: .7 }),
    wood: new THREE.MeshStandardMaterial({ map: woodC, roughness: .6 }),
    leaf: new THREE.MeshStandardMaterial({ color: 0x3b4f2c, roughness: .85, normalMap: oldPlasterN, normalScale: new THREE.Vector2(1.5, 1.5) }),
    leafDark: new THREE.MeshStandardMaterial({ color: 0x1f2b1c, roughness: .95, flatShading: true }),
    bark: new THREE.MeshStandardMaterial({ color: 0x3b2e25, roughness: 1 }),
    pv: new THREE.MeshPhysicalMaterial({ map: pvC, roughness: .18, metalness: .35, clearcoat: 1, envMapIntensity: 1.6 }),
    lamp: new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffc48a, emissiveIntensity: 0 }),
    scaffold: new THREE.MeshStandardMaterial({ color: 0x9aa1a8, roughness: .4, metalness: .85 }),
    plank: new THREE.MeshStandardMaterial({ color: 0x8a6a45, roughness: .9 }),
  };
  const oldMats = [M.oldWall, M.stone, M.oldRoof, M.oldWood, M.shutter, M.oldGlass, M.gutterOld];

  const box = (w, h, d, m, x = 0, y = 0, z = 0, p, cast = true) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; p && p.add(o); return o; };
  const cyl = (r, h, m, x, y, z, p, seg = 12) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m); o.position.set(x, y, z); o.castShadow = true; p && p.add(o); return o; };

  // ---------- Maße ----------
  const W = 10.5, D = 8.5, FH = 2.85, PL = .6, H = PL + 2 * FH, OV = .55, INS = .16;
  const RH = Math.tan(THREE.MathUtils.degToRad(42)) * (D / 2 + OV), pitch = Math.atan2(RH, D / 2 + OV), slope = Math.hypot(RH, D / 2 + OV), DROP = RH * OV / (D / 2 + OV);
  const world = new THREE.Group(); S.add(world);
  const house = new THREE.Group(); world.add(house);

  // ---------- Gelände ----------
  const ground = new THREE.Mesh(new THREE.CircleGeometry(170, 96), M.grass); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; world.add(ground);
  // Baumreihe in der Ferne
  const far = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), M.leafDark, 90); const dm = new THREE.Object3D();
  for (let i = 0; i < 90; i++) { const a = i / 90 * Math.PI * 2 + rnd(-.03, .03), r = rnd(40, 56), s = rnd(.8, 1.6); dm.position.set(Math.cos(a) * r, 3.2 * s, Math.sin(a) * r); dm.scale.set(2.8 * s, 4.2 * s, 2.8 * s); dm.updateMatrix(); far.setMatrixAt(i, dm.matrix); }
  world.add(far);
  // Bäume
  const blobs = [0, 1, 2].map(k => { const g = new THREE.IcosahedronGeometry(1, 3), a = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); const n = 1 + .16 * Math.sin(v.x * 4.1 + k) * Math.sin(v.y * 3.7 + k * 2) + .09 * Math.sin(v.z * 7.3 + v.x * 5 + k); v.multiplyScalar(n); a.setXYZ(i, v.x, v.y * .86, v.z); }
    g.computeVertexNormals(); return g; });
  function tree(x, z, s, p = world) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s);
    cyl(.18, 3, M.bark, 0, 1.5, 0, g, 8);
    [[0, 3.6, 0, 1.6], [.9, 3.2, .3, 1.1], [-.8, 3.4, -.2, 1.2], [.2, 4.5, -.3, 1.15], [-.3, 3, .8, 1]].forEach(([a, b, c, r]) => { const m = new THREE.Mesh(blobs[(Math.random() * 3) | 0], M.leaf); m.scale.setScalar(r); m.rotation.y = rnd(0, 6); m.position.set(a, b, c); m.castShadow = true; m.receiveShadow = true; g.add(m); });
    p.add(g); return g;
  }
  const trees = [tree(-11, -4, 1.4), tree(-9.5, 6.5, 1.05), tree(12.5, -6, 1.6), tree(-14, 1.5, .9)];
  // Weg
  for (let i = 0; i < 7; i++) box(1.3, .06, .7, M.paving, 0, .03, D / 2 + 1.4 + i * 1.05, world, false);

  // ---------- Altbau ----------
  const old = new THREE.Group(); house.add(old);
  const body = box(W, H - PL, D, M.oldWall, 0, PL + (H - PL) / 2, 0, old);
  box(W + .1, PL, D + .1, M.stone, 0, PL / 2, 0, old);
  box(W + .12, .12, D + .12, M.oldWood, 0, PL + FH, 0, old); // Gurtgesims
  function roof(mat, lift, thick, parent) {
    const g = new THREE.Group(); g.position.y = H - DROP + lift; parent.add(g);
    [-1, 1].forEach(sd => { const p = box(W + 2 * OV, thick, slope + .1, mat, 0, RH / 2, sd * (D / 2 + OV) / 2, g); p.rotation.x = sd * pitch; });
    const gable = new THREE.Shape([new THREE.Vector2(-D / 2, 0), new THREE.Vector2(D / 2, 0), new THREE.Vector2(0, RH - .2)]);
    return g;
  }
  const oldRoof = roof(M.oldRoof, 0, .22, old);
  // Giebeldreiecke (gehören zum Mauerwerk)
  const gShape = new THREE.Shape([new THREE.Vector2(-D / 2, 0), new THREE.Vector2(D / 2, 0), new THREE.Vector2(0, RH - DROP - .12)]);
  const gableGeo = new THREE.ExtrudeGeometry(gShape, { depth: W, bevelEnabled: false }); gableGeo.translate(0, 0, -W / 2); gableGeo.rotateY(Math.PI / 2);
  const oldGable = new THREE.Mesh(gableGeo, M.oldWall); oldGable.position.y = H; oldGable.castShadow = true; old.add(oldGable);
  // Ortgang-/Traufbretter
  [-1, 1].forEach(sd => { const f = box(W + 2 * OV + .05, .25, .06, M.oldWood, 0, H - DROP - .05, sd * (D / 2 + OV), old); });
  // Dachrinnen + Fallrohre (alt)
  [-1, 1].forEach(sd => { const r = cyl(.08, W + 2 * OV, M.gutterOld, 0, H - DROP - .12, sd * (D / 2 + OV + .05), old); r.rotation.z = Math.PI / 2; cyl(.045, H, M.gutterOld, sd * (W / 2 - .2), H / 2, D / 2 + .12, old, 8); });
  // Schornstein + Antenne
  const chim = new THREE.Group(); chim.position.set(2.6, H, -1.1); old.add(chim);
  box(.75, RH - DROP + 1.1, .75, new THREE.MeshStandardMaterial({ map: tileC, color: 0xb08070, roughness: 1, transparent: true }), 0, (RH - DROP + 1.1) / 2, 0, chim);
  box(.95, .12, .95, M.stone, 0, RH - DROP + 1.15, 0, chim);
  const ant = new THREE.Group(); ant.position.set(-3.2, H + RH - DROP - .1, 0); old.add(ant);
  cyl(.025, 2, M.gutterOld, 0, 1, 0, ant, 6); [.9, 1.3, 1.7].forEach((y, i) => { const b = cyl(.012, 1.2 - i * .25, M.gutterOld, 0, y, 0, ant, 5); b.rotation.z = Math.PI / 2; });
  ant.rotation.z = .12;

  // Fenster
  function oldWindow(w, h) {
    const g = new THREE.Group();
    box(w + .2, h + .2, .06, M.stone, 0, 0, -.01, g, false); // Faschen
    box(w, h, .02, M.oldGlass, 0, 0, -.06, g, false);
    const t = .07; [[0, h / 2, w, t], [0, -h / 2, w, t], [-w / 2, 0, t, h], [w / 2, 0, t, h], [0, 0, t * .7, h], [0, h * .18, w, t * .7]].forEach(([x, y, a, b]) => box(a, b, .08, M.oldWood, x, y, -.03, g, false));
    box(w + .3, .07, .18, M.stone, 0, -h / 2 - .12, .06, g); // Bank
    [-1, 1].forEach(sd => { const sh = new THREE.Group(); sh.position.set(sd * (w / 2 + .12), 0, .02); const p = box(w / 2 + .06, h + .05, .05, M.shutter, sd * (w / 4 + .03), 0, 0, sh); sh.rotation.y = sd * rnd(.15, .55); g.add(sh); });
    return g;
  }
  function newWindow(w, h) {
    const g = new THREE.Group();
    box(w + .08, h + .08, .3, M.anth, 0, 0, -.12, g, false); // Laibungsrahmen
    const gl = box(w - .06, h - .06, .02, M.newGlass, 0, 0, .04, g, false);
    if (w > 1.8) box(.05, h, .05, M.anth, 0, 0, .05, g, false);
    box(w + .2, .04, .3, M.alu, 0, -h / 2 - .06, .12, g);
    return g;
  }
  const front = D / 2, sideX = W / 2, f1 = PL + 1.45, f2 = PL + FH + 1.45;
  const oldWins = new THREE.Group(); old.add(oldWins);
  [[-3.6, f1], [-1.6, f1], [2.1, f1], [3.9, f1], [-3.6, f2], [-1.6, f2], [.25, f2], [2.1, f2], [3.9, f2]].forEach(([x, y]) => { const w = oldWindow(.85, 1.2); w.position.set(x, y, front + .03); oldWins.add(w); });
  [[-2.2, f1], [1.6, f1], [-2.2, f2], [1.6, f2]].forEach(([z, y]) => { const w = oldWindow(.85, 1.2); w.position.set(-sideX - .03, y, z); w.rotation.y = -Math.PI; w.rotation.y = -Math.PI / 2; oldWins.add(w); });
  [[-1.5, f1], [1.8, f1], [0, f2]].forEach(([z, y]) => { const w = oldWindow(.85, 1.2); w.position.set(sideX + .03, y, z); w.rotation.y = Math.PI / 2; oldWins.add(w); });
  // Alte Tür + Vordach + Stufen
  const oDoor = new THREE.Group(); oDoor.position.set(.25, PL, front); old.add(oDoor);
  box(1.05, 2.1, .08, new THREE.MeshStandardMaterial({ color: 0x4a2f1f, roughness: .8, transparent: true }), 0, 1.05, .02, oDoor);
  const can = box(1.6, .08, .8, M.oldWood, 0, 2.45, .4, oDoor); can.rotation.x = .12;
  box(1.5, .18, .5, M.stone, 0, -.3, .35, oDoor); box(1.5, .18, .35, M.stone, 0, -.48, .75, oDoor);
  // Alter Zaun + wilde Büsche
  const oldGarden = new THREE.Group(); world.add(oldGarden);
  for (let i = -9; i <= 9; i++) { if (Math.abs(i) < 1) continue; const p = box(.09, rnd(.8, 1.05), .04, M.oldWood, i * .55, .45, D / 2 + 4.2, oldGarden); p.rotation.z = rnd(-.12, .12); }
  [-1, 1].forEach(sd => { const r = box(4.6, .07, .04, M.oldWood, sd * 2.75, .7, D / 2 + 4.2, oldGarden); r.rotation.z = sd * .03; });
  [[-6.3, 2.6, 1.3], [6.2, 3, 1.1], [-5.8, -2, 1.5], [4.5, D / 2 + 2.6, .8]].forEach(([x, z, r]) => { const b = new THREE.Mesh(blobs[1], M.leafDark); b.scale.setScalar(r); b.position.set(x, r * .7, z); b.scale.y = r * .8; b.castShadow = true; oldGarden.add(b); });

  // ---------- Röntgen ----------
  const xray = new THREE.Group(); house.add(xray);
  const glowGold = new THREE.Color(0xd9b56a).multiplyScalar(1.35);
  const xLine = new THREE.LineBasicMaterial({ color: glowGold, transparent: true, opacity: 0, depthTest: false, toneMapped: false });
  const edges = (geo, x, y, z) => { const l = new THREE.LineSegments(new THREE.EdgesGeometry(geo), xLine); l.position.set(x, y, z); l.renderOrder = 20; xray.add(l); };
  edges(new THREE.BoxGeometry(W, H - PL, D), 0, PL + (H - PL) / 2, 0);
  edges(new THREE.BoxGeometry(W, .28, D), 0, PL + FH, 0); edges(new THREE.BoxGeometry(W, .28, D), 0, H, 0);
  edges(new THREE.BoxGeometry(.3, H - PL, D), -.8, PL + (H - PL) / 2, 0); edges(new THREE.BoxGeometry(W, H - PL, .3), 0, PL + (H - PL) / 2, -.6);
  edges(new THREE.BoxGeometry(W + .8, .9, D + .8), 0, -.25, 0);
  for (let i = -4.5; i <= 4.5; i += .9) edges(new THREE.BoxGeometry(.14, .24, D), i, H - .14, 0);
  for (let i = -5; i <= 5; i += 1.25) { [-1, 1].forEach(sd => { const g = new THREE.BoxGeometry(.12, .16, slope); const l = new THREE.LineSegments(new THREE.EdgesGeometry(g), xLine); l.position.set(i, H + RH / 2, sd * (D / 2 + OV) / 2); l.rotation.x = sd * pitch; l.renderOrder = 20; xray.add(l); }); }
  // Fresnel-Hülle mit Scanlinie
  const xUni = { uT: { value: 0 }, uO: { value: 0 }, uScan: { value: 0 }, uC: { value: new THREE.Color(0xd9b56a) } };
  const xMat = new THREE.ShaderMaterial({ uniforms: xUni, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vN; varying vec3 vW; varying vec3 vV; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: 'uniform float uT,uO,uScan; uniform vec3 uC; varying vec3 vN; varying vec3 vW; varying vec3 vV; void main(){ float f=pow(1.-abs(dot(vN,vV)),2.2); float grid=step(.96,fract(vW.y*2.))*.35+step(.97,fract((vW.x+vW.z)*1.))*.2; float scan=smoothstep(.3,0.,abs(vW.y-uScan))*.55; float a=(f*.4+grid*.22+scan)*uO; gl_FragColor=vec4(uC*(.9+scan),a); }' });
  const xShell = new THREE.Mesh(new THREE.BoxGeometry(W + .02, H - PL, D + .02), xMat); xShell.position.y = PL + (H - PL) / 2; xShell.renderOrder = 19; xray.add(xShell);
  const xRoof = new THREE.Mesh(gableGeo, xMat); xRoof.position.y = H; xRoof.renderOrder = 19; xRoof.scale.set(1.0, 1.04, 1.04); xray.add(xRoof);
  const grid = new THREE.GridHelper(36, 36, 0xd9b56a, 0x3b5675); grid.material.transparent = true; grid.material.opacity = 0; grid.position.y = .02; world.add(grid);

  // ---------- Leitungen (fließendes Licht) ----------
  const pipeMats = [];
  function pipe(pts, col, r) {
    const path = new THREE.CurvePath(); for (let i = 0; i < pts.length - 1; i++) path.add(new THREE.LineCurve3(new THREE.Vector3(...pts[i]), new THREE.Vector3(...pts[i + 1])));
    const u = { uT: { value: 0 }, uP: { value: 0 }, uO: { value: 1 }, uC: { value: new THREE.Color(col).multiplyScalar(1.6) } };
    const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthTest: false, toneMapped: false,
      vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform float uT,uP,uO; uniform vec3 uC; varying vec2 vU; void main(){ if(vU.x>uP) discard; float pulse=pow(.5+.5*sin(vU.x*60.-uT*5.),6.); float head=smoothstep(uP-.04,uP,vU.x)*2.; gl_FragColor=vec4(uC*(.8+pulse*1.4+head),uO); }' });
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(path, pts.length * 30, r, 8, false), m); mesh.renderOrder = 21; house.add(mesh); pipeMats.push(u); return mesh;
  }
  const y1 = PL + .3, y2 = PL + FH + .3;
  pipe([[-7.2, .35, -2], [-4.4, .35, -2], [-4.4, y1, -2], [-1.2, y1, -2], [-1.2, y2, -2], [2.6, y2, -2], [2.6, y2, 1.8]], 0x7fb2e6, .075);
  pipe([[-4.4, y1, -2.4], [-4.4, y1, 2.8], [3.8, y1, 2.8], [3.8, y2 + 1, 2.8], [3.8, y2 + 1, -2.8]], 0xa9cdf0, .055);
  pipe([[-4.8, PL + 1, -3.8], [-4.8, PL + 2.5, -3.8], [4.8, PL + 2.5, -3.8], [4.8, PL + 2.5, 3.8], [-4.8, PL + 2.5, 3.8], [-4.8, PL + FH + 2.5, 3.8], [4.8, PL + FH + 2.5, 3.8], [4.8, PL + FH + 2.5, -3.8]], 0xe8c66d, .05);
  pipe([[-4.8, PL + 2.5, -3.8], [-4.8, PL + FH + 2.5, -3.8], [2, PL + FH + 2.5, -3.8], [2, H + 1.4, -2.4]], 0xe8c66d, .05);
  // Wärmepumpe
  const hp = new THREE.Group(); hp.position.set(-7.4, 0, -2); house.add(hp);
  hp.add(new THREE.Mesh(new RoundedBoxGeometry(.7, 1.1, 1.3, 3, .05), new THREE.MeshStandardMaterial({ color: 0xe4e6e8, roughness: .45 }))); hp.children[0].position.y = .58; hp.children[0].castShadow = true;
  const fan = new THREE.Group(); fan.position.set(-.36, .6, 0); hp.add(fan);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.4, .03, 8, 32), M.anth); ring.rotation.y = Math.PI / 2; fan.add(ring);
  for (let i = 0; i < 4; i++) { const b = box(.02, .36, .12, M.anth, 0, 0, 0, fan, false); b.rotation.x = i * Math.PI / 2; b.position.y = 0; b.geometry.translate(0, .18, 0); }
  box(.6, .1, 1.4, M.paving, 0, .05, 0, hp);

  // ---------- Neubau-Hülle ----------
  const neu = new THREE.Group(); house.add(neu);
  const shellPivot = new THREE.Group(); shellPivot.position.y = PL; neu.add(shellPivot);
  const shell = box(W + 2 * INS, H - PL, D + 2 * INS, M.newWall, 0, (H - PL) / 2, 0, shellPivot);
  const newGable = new THREE.Mesh(gableGeo.clone().scale(1, 1, 1), M.newWall); newGable.scale.set(1 + 2 * INS / W, 1, 1 + 2 * INS / D); newGable.position.y = H; newGable.castShadow = true; neu.add(newGable);
  const nPlinth = box(W + 2 * INS + .02, PL, D + 2 * INS + .02, M.anth, 0, PL / 2, 0, neu);
  const newRoof = roof(M.newRoof, .05, .16, neu);
  [-1, 1].forEach(sd => { const r = box(W + 2 * OV + .1, .18, .14, M.anth, 0, H - .05, sd * (D / 2 + OV + .03), newRoof); r.position.y = -.05; cyl(.05, H, M.anth, sd * (W / 2 + INS - .15), H / 2, D / 2 + INS + .1, neu, 10); });
  // Holzlamellen OG rechts
  const slats = new THREE.Group(); neu.add(slats);
  for (let i = 0; i < 16; i++) box(.12, FH - .1, .07, M.wood, 2.0 + i * .21, PL + FH * 1.5, D / 2 + INS + .05, slats);
  // PV
  const pv = new THREE.Group(); newRoof.add(pv);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 7; c++) {
    const m = new THREE.Group(); const along = 1.0 + r * 1.85;
    const panel = box(1.1, .04, 1.75, M.pv, 0, 0, 0, m); box(1.14, .05, 1.79, M.alu, 0, -.01, 0, m, false);
    const d0 = slope / 2 - along; m.position.set(-3.9 + c * 1.2, RH / 2 + Math.sin(pitch) * d0 + .14, (D / 2 + OV) / 2 - Math.cos(pitch) * d0); m.rotation.x = pitch; m.userData.k = r * 7 + c; pv.add(m);
  }
  // neue Fenster
  const nf = D / 2 + INS + .01, ns = W / 2 + INS + .01;
  const newWins = new THREE.Group(); neu.add(newWins);
  [[-3.3, PL + 1.3, 2.6, 2.45], [3.2, PL + 1.3, 2.6, 2.45], [-3.3, f2, 2.0, 1.75], [0, PL + FH + 1.3, 1.7, 2.4], [3.2, f2, 1.6, 1.75]].forEach(([x, y, w, h]) => { const m = newWindow(w, h); m.position.set(x, y, nf); newWins.add(m); });
  [[-2.2, f1, 1.7, 1.9], [-2.2, f2, 1.7, 1.7], [1.8, f2, 1.7, 1.7]].forEach(([z, y, w, h]) => { const m = newWindow(w, h); m.position.set(-ns, y, z); m.rotation.y = -Math.PI / 2; newWins.add(m); });
  [[0, PL + 1.3, 3.2, 2.45], [0, f2, 2, 1.7]].forEach(([z, y, w, h]) => { const m = newWindow(w, h); m.position.set(ns, y, z); m.rotation.y = Math.PI / 2; newWins.add(m); });
  const nDoor = newWindow(1.15, 2.35); nDoor.position.set(0, PL + 1.18, nf); newWins.add(nDoor);
  const lamps = []; [-1, 1].forEach(sd => { const l = box(.12, .35, .1, M.lamp, sd * 1.0, PL + 2.1, nf + .06, neu, false); lamps.push(l); });
  const doorLight = new THREE.PointLight(0xffc48a, 0, 7, 2); doorLight.position.set(0, PL + 2.3, nf + .8); neu.add(doorLight);
  // Garten neu: Hecke + Leuchten
  const newGarden = new THREE.Group(); world.add(newGarden);
  [-1, 1].forEach(sd => { const h = new THREE.Mesh(new RoundedBoxGeometry(5, 1.1, .8, 3, .3), M.leaf); h.position.set(sd * 3.4, .55, D / 2 + 4.3); h.castShadow = true; newGarden.add(h); });
  const gLights = []; [[-1.2, D / 2 + 2], [1.2, D / 2 + 3.6], [-1.2, D / 2 + 5.2]].forEach(([x, z]) => { cyl(.05, .6, M.anth, x, .3, z, newGarden, 8); const b = box(.1, .1, .1, M.lamp, x, .62, z, newGarden, false); gLights.push(b); });

  // ---------- Gerüst ----------
  const scaf = new THREE.Group(); house.add(scaf);
  (() => {
    const tubes = [], planks = [], off = 1.0, X = W / 2 + off, Z = D / 2 + off, top = H + .8;
    const v = (x, z) => { const g = new THREE.CylinderGeometry(.035, .035, top, 6); g.translate(x, top / 2, z); tubes.push(g); };
    for (let x = -X; x <= X + .01; x += (2 * X) / 6) { v(x, Z); v(x, -Z); v(x, Z - .75); v(x, -Z + .75); }
    for (let z = -Z; z <= Z + .01; z += (2 * Z) / 5) { v(X, z); v(-X, z); }
    for (let y = 2; y < top; y += 2) {
      [[0, Z, 2 * X, 0], [0, -Z, 2 * X, 0], [X, 0, 2 * Z, 1], [-X, 0, 2 * Z, 1]].forEach(([x, z, len, rot]) => { const g = new THREE.CylinderGeometry(.03, .03, len, 6); g.rotateZ(Math.PI / 2); if (rot) g.rotateY(Math.PI / 2); g.translate(x, y, z); tubes.push(g); const p = new THREE.BoxGeometry(rot ? .7 : len, .05, rot ? len : .7); p.translate(x - (rot ? Math.sign(x) * .37 : 0), y, z - (rot ? 0 : Math.sign(z) * .37)); planks.push(p); });
    }
    const t = new THREE.Mesh(mergeGeometries(tubes), M.scaffold); t.castShadow = true; scaf.add(t);
    const p = new THREE.Mesh(mergeGeometries(planks), M.plank); p.castShadow = true; scaf.add(p);
  })();

  // ---------- Anbau: Wintergarten + Balkon + Terrasse ----------
  const wg = new THREE.Group(); house.add(wg);
  const WGW = 3.6, WGH = 2.8, WGD = 5.4;
  box(WGW, .12, WGD, M.paving, 0, .06, 0, wg);
  const gl = new THREE.Mesh(new THREE.BoxGeometry(WGW, WGH, WGD), M.clearGlass); gl.position.y = WGH / 2 + .12; wg.add(gl);
  for (let i = 0; i <= 4; i++) { const z = -WGD / 2 + i * WGD / 4; box(.07, WGH, .07, M.anth, WGW / 2, WGH / 2 + .12, z, wg); }
  [[0, WGH + .12, WGD / 2, WGW, .08, .08], [0, WGH + .12, -WGD / 2, WGW, .08, .08], [WGW / 2, WGH + .12, 0, .08, .08, WGD], [0, .14, WGD / 2, WGW, .06, .06], [0, .14, -WGD / 2, WGW, .06, .06]].forEach(([x, y, z, a, b, c]) => box(a, b, c, M.anth, x, y, z, wg));
  for (let i = 1; i < 4; i++) box(WGW, .05, .05, M.anth, 0, WGH + .14, -WGD / 2 + i * WGD / 4, wg, false);
  // Möbel
  const sofa = new THREE.Mesh(new RoundedBoxGeometry(1.8, .45, .8, 3, .1), new THREE.MeshStandardMaterial({ color: 0xc9c1b4, roughness: .9 })); sofa.position.set(.2, .35, -1.2); sofa.castShadow = true; wg.add(sofa);
  const pot = cyl(.25, .5, M.anth, 1.2, .37, 1.8, wg, 16); const pl = new THREE.Mesh(blobs[2], M.leaf); pl.scale.setScalar(.45); pl.position.set(1.2, 1.05, 1.8); wg.add(pl);
  const wgLight = new THREE.PointLight(0xffc48a, 0, 9, 2); wgLight.position.set(0, 2.3, 0); wg.add(wgLight);
  const deck = new THREE.Group(); wg.add(deck);
  for (let i = 0; i < 18; i++) box(.16, .06, 4.2, M.deck, WGW / 2 + .15 + i * .18, .05, .3, deck, false);
  const WGX0 = W / 2 + INS - WGW / 2, WGX1 = W / 2 + INS + WGW / 2 + .01;
  wg.position.set(WGX0, 0, .5);
  const balc = new THREE.Group(); house.add(balc);
  box(4.4, .2, 1.7, M.anth, 0, 0, 0, balc);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1, .03), M.clearGlass); rail.position.set(0, .62, .84); balc.add(rail);
  box(4.44, .05, .07, M.alu, 0, 1.13, .84, balc);
  const BZ0 = D / 2 + INS - .86, BZ1 = D / 2 + INS + .86;
  balc.position.set(-.8, PL + FH, BZ0);

  // ---------- Licht ----------
  const hemi = new THREE.HemisphereLight(0xb7c6d8, 0x1a2216, .35); S.add(hemi);
  const sun = new THREE.DirectionalLight(0xdde6f0, 1.5); sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 90 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; sun.shadow.radius = 4;
  S.add(sun, sun.target);
  const interior = []; [[-3, f1 - .4, 1], [3, f1 - .4, 1], [0, f2 - .4, 1]].forEach(([x, y, z]) => { const l = new THREE.PointLight(0xffb873, 0, 10, 2); l.position.set(x, y, z + 2.2); neu.add(l); interior.push(l); });

  // Staub im Licht
  const dustN = small ? 140 : 360, dg = new THREE.BufferGeometry(), dp = new Float32Array(dustN * 3);
  for (let i = 0; i < dustN; i++) { dp[i * 3] = rnd(-12, 12); dp[i * 3 + 1] = rnd(0, 10); dp[i * 3 + 2] = rnd(-6, 14); }
  dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const dot = canvasTex(32, 32, (g) => { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,240,210,1)'); gr.addColorStop(1, 'rgba(255,240,210,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); });
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ size: .07, map: dot, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); world.add(dust);

  // ---------- Nachbearbeitung ----------
  let composer = null, bloom = null, film = null;
  if (!small) {
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    composer = new EffectComposer(R, rt);
    composer.addPass(new RenderPass(S, cam));
    bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), .45, .55, .88); composer.addPass(bloom);
    composer.addPass(new OutputPass());
    film = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uT: { value: 0 }, uV: { value: .9 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform sampler2D tDiffuse; uniform float uT,uV; varying vec2 vUv; float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);} void main(){ vec4 c=texture2D(tDiffuse,vUv); vec2 d=vUv-.5; float v=1.-dot(d,d)*uV; c.rgb*=v; c.rgb+=(h(vUv*vec2(1920.,1080.)+uT)-.5)*.035; gl_FragColor=c; }' });
    composer.addPass(film);
  }

  // ---------- 3D-Hinweise ----------
  const TAGS = [
    [0, 1, [2.6, H + RH + 1.4, -1.1], 'Schornstein, Ölheizung im Keller'],
    [0, 1, [-3.6, f2, front + .1], 'Einfachverglasung, Holz verzogen'],
    [0, 1, [-3.4, H + RH * .45, 2.2], 'Ziegel porös, Moos auf dem Dach'],
    [1, 2, [-.8, PL + 3.2, D / 2], 'Tragende Innenwand bleibt'],
    [1, 2, [3.6, H - .1, D / 2], 'Holzbalkendecke wird geprüft'],
    [1, 2, [4.8, -.3, D / 2 + .4], 'Fundament'],
    [2, 3, [2.6, y2, 1.8], 'Bad: neue Wasserleitung'],
    [2, 3, [4.8, PL + FH + 2.5, 3.8], 'Elektrik neu, Wallbox-fähig'],
    [2, 3, [-7.4, 1.3, -2], 'Wärmepumpe statt Öltank'],
    [3, 4, [-W / 2 - INS, PL + 3.8, -3.2], '16\u00a0cm Dämmung'],
    [3, 4, [3.2, PL + 1.3, nf], 'Dreifachverglasung'],
    [3, 4, [0, H + RH * .5, 2.6], 'Solardach, 21 Module'],
    [4, 5.2, [WGX1 + WGW / 2 - .2, WGH + .3, 1.8], 'Wintergarten'],
    [4, 5.2, [-2.4, PL + FH + 1.2, BZ1], 'Balkon'],
  ].map(([a, b, p, t]) => { const el = document.createElement('div'); el.className = 'tag'; el.innerHTML = '<i></i><b></b>'; el.lastChild.textContent = t; ui.tags.appendChild(el); return { a, b, p: new THREE.Vector3(...p), el, w: 0 }; });

  // ---------- Kamera ----------
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const D2R = Math.PI / 180;
  // [Azimut, Höhe, Abstand, Blickziel]
  const K = [
    [33, 9, 29, V(0, 4.4, 0)],
    [18, 19, 27, V(0, 4.4, 0)],
    [-38, 15, 27, V(-1.2, 3.8, 0)],
    [-10, 7, 28.5, V(0, 4.6, 0)],
    [44, 8, 29, V(2.6, 3.6, .5)],
    [34, 10, 32, V(2, 4.4, 0)],
  ];
  const INTRO = [78, 34, 72, V(0, 2, 0)];
  const sph = (az, el, d, t, out) => out.set(t.x + Math.sin(az * D2R) * Math.cos(el * D2R) * d, t.y + Math.sin(el * D2R) * d, t.z + Math.cos(az * D2R) * Math.cos(el * D2R) * d);
  const pos = V(), look = V(), tgt = V(0, 4, 0);
  let vw = 1, vh = 1, dist = 1, elAdd = 0;
  function resize() {
    vw = canvas.clientWidth; vh = canvas.clientHeight; R.setSize(vw, vh, false); composer && composer.setSize(vw, vh); bloom && bloom.resolution.set(vw, vh);
    cam.aspect = vw / vh; cam.fov = vw < 760 ? 46 : 32;
    if (vw < 760) cam.setViewOffset(vw, vh, 0, vh * .25, vw, vh); else cam.setViewOffset(vw, vh, -vw * .16, 0, vw, vh);
    dist = vw < 760 ? 2.05 : vw < 1100 ? 1.6 : vw / vh > 1.9 ? 1.22 : 1.34; elAdd = vw < 760 ? 7 : 0; cam.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas); resize();

  // ---------- Animation ----------
  const cl = (x, a = 0, b = 1) => Math.min(Math.max(x, a), b), seg = (p, a, b) => cl((p - a) / (b - a));
  const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, eo = t => 1 - (1 - t) ** 3, mix = (a, b, t) => a + (b - a) * t;
  const sc = (o, k) => { o.visible = k > .002; return Math.max(k, .002); };
  const cSunOld = new THREE.Color(0xc4cfdc), cSunGold = new THREE.Color(0xffa85a), cSunBlue = new THREE.Color(0x6f86b8), cFogOld = new THREE.Color(0x6f7c8a), cFogGold = new THREE.Color(0x8d6f63), cFogBlue = new THREE.Color(0x1a2840), tc = new THREE.Color();
  const cTopOld = new THREE.Color(0x56677d), cHorOld = new THREE.Color(0xaab5c0), cTopGold = new THREE.Color(0x2b4468), cHorGold = new THREE.Color(0xe9a873), cGlow = new THREE.Color(0xffc98a), cTopBlue = new THREE.Color(0x081631), cHorBlue = new THREE.Color(0x34507c);
  let visible = true; new IntersectionObserver(([e]) => visible = e.isIntersecting).observe(stage);
  let sp = 0, mo = 1, t0 = performance.now(), introT = getProgress() > .02 ? 1 : 0, mx = 0, my = 0, smx = 0, smy = 0, envIsSunset = false;
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  const tv = new THREE.Vector3();

  function loop() {
    requestAnimationFrame(loop);
    if (!visible) return;
    const now = performance.now(), dt = Math.min((now - t0) / 1000, .05); t0 = now;
    const paused = isPaused(), target = getProgress() * N * .9999;
    sp += (target - sp) * (paused ? 1 : Math.min(1, dt * 3.2));
    mo += ((beforeMode() ? 0 : 1) - mo) * Math.min(1, dt * (paused ? 60 : 3));
    if (target > .03) introT = Math.max(introT, .999);
    introT = Math.min(1, introT + dt / 3.6 * (paused ? 100 : 1));
    const s = sp * mo, T = now / 1000;
    onFrame(target, introT);

    // Etappe Statik: Röntgen
    const xr = ease(seg(s, .95, 1.45)) * (1 - ease(seg(s, 2.85, 3.2)));
    oldMats.forEach(m => { m.opacity = 1 - .88 * xr; m.depthWrite = xr < .4; });
    chim.children[0].material.opacity = 1 - .88 * xr;
    oDoor.children[0].material.opacity = 1 - .88 * xr;
    xUni.uO.value = xr * (1 - .5 * seg(s, 2.1, 2.6)); xUni.uT.value = T; xUni.uScan.value = PL + ((T * .35) % 1.15) * (H + RH);
    xLine.opacity = Math.min(1, xr * 1.3) * (1 - .5 * seg(s, 2.1, 2.6));
    grid.material.opacity = .28 * xr;
    // Etappe Technik
    const tp = seg(s, 2.0, 2.8), tf = 1 - ease(seg(s, 2.95, 3.15));
    pipeMats.forEach((u, i) => { u.uP.value = ease(seg(tp, i * .12, i * .12 + .62)) * 1.001; u.uO.value = tf; u.uT.value = T; });
    house.children.forEach(c => { if (c.material && c.material.uniforms && c.material.uniforms.uP) c.visible = c.material.uniforms.uP.value > 0 && tf > 0; });
    const hk = eo(seg(s, 2.35, 2.75)); hp.scale.setScalar(sc(hp, hk)); fan.rotation.x += paused ? 0 : dt * 7 * hk;
    const ck = 1 - ease(seg(s, 2.25, 2.65)); chim.scale.set(1, sc(chim, ck), 1); ant.visible = ck > .5;
    // Etappe Hülle: Gerüst, Dämmung, Fenster, Dach, PV
    const sf = ease(seg(s, 2.9, 3.15)) * (1 - ease(seg(s, 3.75, 3.95))); scaf.scale.y = sc(scaf, sf);
    const sh = ease(seg(s, 3.12, 3.55)); shellPivot.scale.y = sc(shellPivot, sh); nPlinth.scale.y = sc(nPlinth, sh); newGable.scale.y = sc(newGable, ease(seg(s, 3.45, 3.6)));
    old.visible = sh < .995 || s < 3; body.visible = oldGable.visible = true;
    const nr = ease(seg(s, 3.35, 3.65)); newRoof.scale.y = sc(newRoof, nr); oldRoof.visible = nr < .99; oldWins.visible = sh < .99;
    newWins.children.forEach((w, i) => { const k = eo(seg(s, 3.5 + i * .015, 3.7 + i * .015)); w.scale.setScalar(sc(w, k)); });
    slats.children.forEach((b, i) => { const k = eo(seg(s, 3.6 + i * .008, 3.72 + i * .008)); b.scale.y = sc(b, k); });
    pv.children.forEach(m => { const k = eo(seg(s, 3.66 + m.userData.k * .006, 3.8 + m.userData.k * .006)); m.scale.setScalar(sc(m, k)); });
    // Garten-Wechsel
    const gk = ease(seg(s, 3.55, 3.85)); oldGarden.scale.setScalar(sc(oldGarden, 1 - gk)); newGarden.scale.setScalar(sc(newGarden, gk));
    // Etappe Anbau
    const an = ease(seg(s, 4.0, 4.45)); wg.position.x = mix(WGX0, WGX1, an); sc(wg, an); wg.scale.y = Math.max(.002, eo(seg(s, 4.0, 4.15)));
    deck.scale.x = sc(deck, ease(seg(s, 4.3, 4.6)));
    const bl = ease(seg(s, 4.2, 4.6)); balc.position.z = mix(BZ0, BZ1, bl); sc(balc, bl);

    // Tageslicht: grau → Goldene Stunde → Blaue Stunde
    const gold = ease(seg(s, 2.9, 3.9)), blue = ease(seg(s, 4.35, 4.95));
    if (gold > .5 !== envIsSunset) { envIsSunset = gold > .5; S.environment = envIsSunset ? envSunset : envDawn; }
    const swap = 1 - Math.abs(gold - .5) * 2; // kurze Abdunklung beim Wechsel
    tc.copy(cSunOld).lerp(cSunGold, gold).lerp(cSunBlue, blue); sun.color.copy(tc);
    sun.intensity = mix(mix(2.1, 2.3, gold), .3, blue);
    const saz = mix(-.6, .9, gold) + blue * .2, sel = mix(.95, .32, gold) - blue * .12;
    sun.position.set(Math.sin(saz) * 30 * Math.cos(sel), Math.sin(sel) * 30, Math.cos(saz) * 30 * Math.cos(sel)); sun.target.position.set(0, 2, 0);
    S.environmentIntensity = mix(mix(.85, .8, gold), .28, blue) * (1 - .3 * swap);
    skyU.uTop.value.copy(cTopOld).lerp(cTopGold, gold).lerp(cTopBlue, blue); skyU.uHor.value.copy(cHorOld).lerp(cHorGold, gold).lerp(cHorBlue, blue);
    skyU.uGlow.value.copy(cGlow).lerp(cSunBlue, blue); skyU.uG.value = gold * (1 - blue * .7); skyU.uSun.value.set(-.62, .1 - blue * .12, -.78);
    tc.copy(cFogOld).lerp(cFogGold, gold).lerp(cFogBlue, blue); S.fog.color.copy(tc);
    hemi.intensity = mix(.35, .15, blue);
    const night = blue;
    M.newGlass.emissiveIntensity = night * 1.5; M.lamp.emissiveIntensity = night * 6;
    interior.forEach(l => l.intensity = night * 14); wgLight.intensity = night * 18 * an; doorLight.intensity = night * 10;
    R.toneMappingExposure = mix(1.0, .9, gold) + blue * .2;
    dust.material.opacity = .55 * gold * (1 - blue * .6);
    if (!paused) { const a = dg.attributes.position.array; for (let i = 0; i < dustN; i++) { a[i * 3 + 1] += dt * .06; if (a[i * 3 + 1] > 10) a[i * 3 + 1] = 0; a[i * 3] += Math.sin(T + i) * dt * .02; } dg.attributes.position.needsUpdate = true;
      trees.forEach((t, i) => t.rotation.z = Math.sin(T * .8 + i) * .012); }

    // Kamera
    const ks = Math.min(s, N - .001), ki = Math.floor(ks), kt = ease(ks - ki);
    const A = K[ki], B = K[ki + 1], it = ease(introT);
    let az = mix(A[0], B[0], kt), elv = mix(A[1], B[1], kt), ds = mix(A[2], B[2], kt) * dist; look.lerpVectors(A[3], B[3], kt);
    if (it < 1) { az = mix(INTRO[0], az, it); elv = mix(INTRO[1], elv, it); ds = mix(INTRO[2], ds, it); look.lerp(INTRO[3], 1 - it); }
    sph(az, elv + elAdd, ds, look, pos);
    if (!paused) { smx += (mx - smx) * dt * 1.6; smy += (my - smy) * dt * 1.6; }
    const hand = paused ? 0 : 1;
    cam.position.set(pos.x + smx * 1.3 + Math.sin(T * .31) * .25 * hand, pos.y - smy * .8 + Math.sin(T * .47) * .12 * hand, pos.z + Math.sin(T * .23) * .2 * hand);
    tgt.lerp(look, paused ? 1 : Math.min(1, dt * 4)); cam.lookAt(tgt);

    // Hinweise
    house.updateMatrixWorld();
    TAGS.forEach(t => {
      const k = Math.min(seg(s, t.a + .3, t.a + .5), 1 - seg(s, t.b - .12, t.b)) * (introT >= 1 ? 1 : 0);
      if (k <= 0) { t.el.style.opacity = 0; return; }
      tv.copy(t.p).applyMatrix4(house.matrixWorld).project(cam);
      const x = (tv.x * .5 + .5) * vw, y = (-tv.y * .5 + .5) * vh, w = t.w || (t.w = t.el.offsetWidth), flip = x + w > vw - 12;
      t.el.classList.toggle('flip', flip);
      t.el.style.transform = `translate(${flip ? x - w + 4.5 : x - 4.5}px,${y - 12}px)`;
      t.el.style.opacity = tv.z < 1 && x > 8 && x < vw - 8 && y > 70 ? k : 0;
    });

    if (film) film.uniforms.uT.value = T % 100;
    composer ? composer.render() : R.render(S, cam);
  }
  setLoad(1);
  requestAnimationFrame(loop);
}
