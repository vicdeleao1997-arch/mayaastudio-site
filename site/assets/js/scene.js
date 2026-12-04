// Palco 3D: o selo do gato da MAYAA STUDIO em vidro laranja, com uma lua que gira no anel aberto.
// O desenho do gato é o selo original (assets/img/selo-gato.svg), extrudado sem alterar o traço.
// Sem colisão por construção: cada peça ocupa uma esfera própria que nunca cruza a de outra.
// Peças só giram em torno do próprio centro; o grupo inteiro se move como um corpo rígido.
// Se o WebGL falhar, fica o fundo em CSS.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const M = window.MAYAA || { reduce: false, progress: 0, scene: 'hero' };
const canvas = document.getElementById('gl');
const small = matchMedia('(max-width: 720px)').matches;

// aparelho fraco ou economia de dados: fica só o fundo em CSS
if (navigator.connection?.saveData) { canvas.remove(); throw new Error('MAYAA: 3D desligado neste aparelho'); }
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: !small, powerPreference: 'high-performance' });
} catch (e) { canvas.remove(); throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;   // mais claro e luminoso (estilo produto Apple)

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 1, .1, 100);
camera.position.set(0, 0, 11);

// fundo pintado: cinzas do brandbook, brilho laranja suave e uma sombra grafite (o vidro refrata isso)
function backdrop() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024;
  const g = c.getContext('2d');
  const lin = g.createLinearGradient(0, 0, 0, 1024);
  lin.addColorStop(0, '#FFFFFF'); lin.addColorStop(.6, '#F6F6F8'); lin.addColorStop(1, '#ECECF0');
  g.fillStyle = lin; g.fillRect(0, 0, 1024, 1024);
  const rad = g.createRadialGradient(820, 880, 10, 820, 880, 640);
  rad.addColorStop(0, 'rgba(255,122,46,.55)'); rad.addColorStop(.45, 'rgba(255,180,138,.22)'); rad.addColorStop(1, 'rgba(255,106,26,0)');
  g.fillStyle = rad; g.fillRect(0, 0, 1024, 1024);
  const ink = g.createRadialGradient(960, 140, 10, 960, 140, 460);
  ink.addColorStop(0, 'rgba(38,38,43,.16)'); ink.addColorStop(1, 'rgba(38,38,43,0)');
  g.fillStyle = ink; g.fillRect(0, 0, 1024, 1024);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
scene.background = backdrop();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0).texture;   // reflexo nítido de estúdio

const key = new THREE.DirectionalLight(0xffffff, 3.2); key.position.set(-4, 6, 6); scene.add(key);
const rim = new THREE.PointLight(0xffb48a, 90, 30); rim.position.set(5, -3, 4); scene.add(rim);
const back = new THREE.PointLight(0xffffff, 50, 25); back.position.set(-5, 3, -4); scene.add(back);

// a peça: o selo do gato (diâmetro 2, igual ao lado do antigo quadrado) + uma lua que orbita o anel
const SIDE = 2, DEPTH = .16;
const svgText = await fetch('/assets/img/selo-gato.svg').then(r => r.text());
const data = new SVGLoader().parse(svgText);
const shapes = data.paths.flatMap(p => SVGLoader.createShapes(p));
const raw = new THREE.ExtrudeGeometry(shapes, { depth: 45, curveSegments: small ? 4 : 10, bevelEnabled: true, bevelThickness: 8, bevelSize: 2, bevelSegments: small ? 2 : 5 });
raw.computeBoundingBox();
const bb = raw.boundingBox, ctr = new THREE.Vector3(), size = new THREE.Vector3();
bb.getCenter(ctr); bb.getSize(size);
const k = SIDE / Math.max(size.x, size.y);
raw.translate(-ctr.x, -ctr.y, -ctr.z); raw.scale(k, -k, (DEPTH / size.z));   // SVG tem y para baixo
raw.computeVertexNormals();
const geo = raw;
const RING = SIDE / 2 * .972;           // raio do anel (eixo do traço), medido no selo original
const MOON_R = small ? .085 : .095;
const moonGeo = new THREE.SphereGeometry(MOON_R, 48, 24);
const glass = new THREE.MeshPhysicalMaterial({
  color: new THREE.Color('#FF6A1A'), metalness: 0, roughness: .06,
  transmission: .38, thickness: 1.1, ior: 1.52,
  attenuationColor: new THREE.Color('#FF6A1A'), attenuationDistance: .45,
  clearcoat: 1, clearcoatRoughness: .08, iridescence: .35, iridescenceIOR: 1.3,
  specularIntensity: 1, specularColor: new THREE.Color('#FFFFFF'),
  emissive: new THREE.Color('#FF5A0A'), emissiveIntensity: .14,
  envMapIntensity: 2.8, side: THREE.DoubleSide
});
// lua luminosa: brilha (bloom) e ilumina o vidro por onde passa
const moonMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#FFFFFF'), roughness: .15, clearcoat: 1, clearcoatRoughness: .05,
  emissive: new THREE.Color('#FFF1E6'), emissiveIntensity: 2.2, envMapIntensity: 1.8 });
// raio da esfera que envolve a peça (selo + lua) em qualquer rotação
const HALF_DIAG = Math.hypot(SIDE / 2 + MOON_R, DEPTH / 2 + MOON_R);
const BOB = .1;          // flutuação vertical máxima de cada peça
const GAP = .3;          // folga extra entre esferas

// sorteio determinístico (sempre o mesmo arranjo)
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function layout(count, seed) {
  const R = rng(seed), out = [];
  let tries = 0;
  while (out.length < count && tries < 20000) {
    tries++;
    const s = .8 + R() * .55;
    const p = new THREE.Vector3((R() - .5) * 5.2, (R() - .5) * 8.5, (R() - .5) * 4.5);
    const r = HALF_DIAG * s;
    const ok = out.every(o => o.p.distanceTo(p) > o.r + r + 2 * BOB + GAP);
    if (ok) out.push({ p, s, r });
  }
  return out;
}
const slots = layout(small ? 4 : 5, 20261204);

// conferência: nenhuma esfera cruza outra (aparece no console se algo mudar no arranjo)
let minGap = Infinity;
for (let i = 0; i < slots.length; i++) for (let j = i + 1; j < slots.length; j++)
  minGap = Math.min(minGap, slots[i].p.distanceTo(slots[j].p) - slots[i].r - slots[j].r - 2 * BOB);
console.assert(minGap > 0, 'MAYAA: peças com risco de colisão', minGap);
M.minGap = +minGap.toFixed(3); M.pieces = slots.length;

const group = new THREE.Group(); scene.add(group);
const pieces = slots.map((o, i) => {
  const m = new THREE.Group();
  m.add(new THREE.Mesh(geo, glass));
  const moon = new THREE.Mesh(moonGeo, moonMat); m.add(moon);
  if (!small) { const ml = new THREE.PointLight(0xffd2b0, 2.2, 1.6, 2); moon.add(ml); }
  m.scale.setScalar(o.s);
  m.position.copy(o.p);
  group.add(m);
  // o gato fica de frente (oscila no máximo ~25°); quem gira é a lua, no plano do anel
  return { m, moon, hover: 0, spin: 0, spinV: 0, boost: 0, home: o.p.clone(), base: new THREE.Vector3((i % 3 - 1) * .12, (i % 4 - 1.5) * .1, 0), orbit: (i % 2 ? 1 : -1) * (.45 + (i % 3) * .12), phase: i * 1.3 };
});

// pose do grupo por seção (corpo rígido: só posição, giro e escala uniforme)
const POSES = {
  hero:    { x: small ? .6 : 2.7,  y: 0,   z: 0,    s: 1,    rx: -.12, ry: .1,  focus: 12 },
  lift:    { x: 0,                 y: .6,  z: -1.5, s: 1.1,  rx: .1,   ry: -.3, focus: 13 },
  clients: { x: small ? 0 : -3.2,  y: 0,   z: -2,   s: .85,  rx: -.2,  ry: .35,  focus: 14 },
  dark:    { x: 0,                 y: 0,   z: -3,   s: .8,   rx: 0,    ry: .2, focus: 14 },
  stack:   { x: small ? 0 : 2.6,   y: -.3, z: 0,    s: 1.05, rx: .15,  ry: -.25, focus: 11.5 },
  stats:   { x: small ? 0 : 2.4,   y: .3,  z: .5,   s: 1.15, rx: -.1,  ry: .3, focus: 11 },
  finale:  { x: small ? 0 : 1.2,   y: 0,   z: .8,   s: 1.3,  rx: .05,  ry: -.1,   focus: 12 },
};
const cur = { ...POSES.hero };

// pós: antisserrilhado 4x + brilho suave só no que é claro (reflexos e lua)
const rt = new THREE.WebGLRenderTarget(1, 1, { samples: small ? 2 : 4, type: THREE.HalfFloatType });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
// trava o HDR: reflexo especular muito forte vira Inf/NaN em meia precisão e o bloom espalha preto
composer.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); c.rgb = clamp(c.rgb, 0.0, 12.0); if (any(isnan(c.rgb))) c.rgb = vec3(1.0); gl_FragColor = c; }' }));
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), small ? .22 : .3, .5, .93);
composer.addPass(bloom);
composer.addPass(new OutputPass());

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); composer.setSize(w, h); bloom.setSize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

const mouse = new THREE.Vector2();
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') mouse.set(e.clientX / innerWidth - .5, e.clientY / innerHeight - .5); }, { passive: true });
// toque: sem cursor, a câmera passeia sozinha e acompanha a inclinação do celular quando o aparelho deixa
const touch = !matchMedia('(pointer:fine)').matches;
let tilt = null;
if (touch) addEventListener('deviceorientation', e => { if (e.gamma != null) tilt = { x: Math.max(-.5, Math.min(.5, e.gamma / 60)), y: Math.max(-.5, Math.min(.5, (e.beta - 45) / 90)) }; }, { passive: true });
let visible = true;
document.addEventListener('visibilitychange', () => { visible = !document.hidden; });

// reativo: o cursor (ou o dedo) acende o gato que toca, a lua acelera; clique/toque dá um giro
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(9, 9);
// alvo invisível do tamanho do anel (o traço do gato é fino demais para mirar)
const hitGeo = new THREE.CircleGeometry(SIDE / 2, 32), hitMat = new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide });
const hitMeshes = pieces.map(c => { const d = new THREE.Mesh(hitGeo, hitMat); c.m.add(d); return d; });
addEventListener('pointermove', e => ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), { passive: true });
addEventListener('pointerleave', () => ndc.set(9, 9));
addEventListener('pointerdown', e => {
  if (M.reduce || e.target.closest('a,button,input,textarea,select,label,summary')) return;
  ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(hitMeshes, false)[0];
  if (hit) { const c = pieces[hitMeshes.indexOf(hit.object)]; c.spinV += 9; c.boost = 1; }
}, { passive: true });
let lastP = 0, scrollV = 0;

const clock = new THREE.Clock();
const lerp = (a, b, k) => a + (b - a) * k;
function frame() {
  const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime;
  const target = POSES[M.scene] || POSES.hero;
  const k = M.reduce ? 1 : 1 - Math.pow(.03, dt);
  for (const key in cur) cur[key] = lerp(cur[key], target[key], k);

  if (touch && !M.reduce) { if (tilt) mouse.set(tilt.x, tilt.y); else mouse.set(Math.sin(t * .25) * .35, Math.cos(t * .2) * .25); }
  const p = M.reduce ? 0 : M.progress;
  // grupo rígido: a rolagem gira e desce o conjunto inteiro, nunca peça contra peça
  group.position.set(cur.x, cur.y - p * 1.2, cur.z);
  group.scale.setScalar(cur.s);
  group.rotation.set(cur.rx + mouse.y * .1, cur.ry + p * .9, mouse.x * -.06);

  // velocidade da rolagem acelera as luas
  scrollV = lerp(scrollV, Math.min(Math.abs((M.progress || 0) - lastP) / Math.max(dt, .001), 3), .1); lastP = M.progress || 0;
  let hovered = null;
  if (!M.reduce && ndc.x < 2) { ray.setFromCamera(ndc, camera); const h = ray.intersectObjects(hitMeshes, false)[0]; if (h) hovered = pieces[hitMeshes.indexOf(h.object)]; }
  document.documentElement.classList.toggle('gl-hover', !!hovered);

  for (const c of pieces) {
    c.hover = lerp(c.hover, c === hovered ? 1 : 0, 1 - Math.pow(.002, dt));
    c.boost = lerp(c.boost, 0, 1 - Math.pow(.2, dt));
    // giro do clique com mola (volta sempre de frente)
    c.spinV += (-c.spin * 40 - c.spinV * 7) * dt; c.spin += c.spinV * dt;
    const par = M.reduce ? 0 : 1;
    c.m.position.set(
      c.home.x + par * mouse.x * (c.home.z + 3) * .12,
      c.home.y + (M.reduce ? 0 : Math.sin(t * .6 + c.phase) * BOB) - par * mouse.y * (c.home.z + 3) * .08,
      c.home.z + c.hover * .35);
    c.m.scale.setScalar(slots[pieces.indexOf(c)].s * (1 + c.hover * .1));
    const w = M.reduce ? 0 : 1;
    c.m.rotation.x = c.base.x + w * Math.sin(t * .35 + c.phase) * .22 * (1 - c.hover) + c.hover * mouse.y * .6;
    c.m.rotation.y = c.base.y + w * Math.sin(t * .28 + c.phase * 1.7) * .28 * (1 - c.hover) - group.rotation.y * .9 + c.hover * mouse.x * .8 + c.spin;
    c.m.rotation.z = 0;
    // lua: corre pelo anel; mais rápida no hover, no clique e na rolagem; no reduce fica parada na abertura do selo
    c.ang = (c.ang ?? c.phase) + dt * c.orbit * (1 + c.hover * 2.5 + c.boost * 4 + scrollV * 1.5);
    const a = M.reduce ? -.70 : c.ang;
    c.moon.position.set(Math.cos(a) * RING, Math.sin(a) * RING, Math.sin(a * 2) * .05);
    c.moon.scale.setScalar(1 + c.hover * .35);
  }
  // a luz principal segue o cursor: o reflexo corre pelo vidro
  key.position.set(-4 + mouse.x * 10, 6 - mouse.y * 8, 6);
  glass.emissiveIntensity = .14 + Math.max(...pieces.map(c => c.hover)) * .12;
  camera.position.x = lerp(camera.position.x, mouse.x * .6, .05);
  camera.position.y = lerp(camera.position.y, -mouse.y * .4, .05);
  camera.lookAt(0, 0, 0);

  if (visible && M.scene !== 'dark') composer.render(dt);
  if (!M.reduce) requestAnimationFrame(frame); else setTimeout(() => requestAnimationFrame(frame), 250);
}
frame();
