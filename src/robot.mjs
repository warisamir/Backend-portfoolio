// The 3D robot and the event stream behind it.
// Build: npx esbuild src/robot.mjs --bundle --minify --format=esm --outfile=robot.js
import {
  ACESFilmicToneMapping, CanvasTexture, CapsuleGeometry, CatmullRomCurve3, Color, CylinderGeometry, DirectionalLight,
  Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, Object3D,
  HemisphereLight, PerspectiveCamera, PointLight, Raycaster, Scene, SphereGeometry, SRGBColorSpace, TorusGeometry,
  Vector2, Vector3, WebGLRenderer,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const CYAN = "#3ce6c8";
const VIOLET = "#8b7bff";
const AMBER = "#f6b14a";
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const canvas = document.getElementById("stage");
const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
renderer.toneMapping = ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new Scene();
const camera = new PerspectiveCamera(32, 1, 0.1, 60);
camera.position.z = 12;
const key = new DirectionalLight("#ffffff", 2.3);
key.position.set(3, 5, 6);
const fill = new DirectionalLight("#b9c4ff", 0.8);
fill.position.set(-5, 1, 5);
const sky = new HemisphereLight("#ffffff", "#5a5590", 1.5);
const rimLeft = new PointLight(VIOLET, 90, 14);
rimLeft.position.set(-4, 1.5, -2);
const rimRight = new PointLight(CYAN, 80, 14);
rimRight.position.set(4, -0.5, -1.5);
scene.add(key, fill, sky);

// ---------- robot ----------
const shell = new MeshPhysicalMaterial({ color: "#e9ece8", roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.18 });
const dark = new MeshPhysicalMaterial({ color: "#151a28", roughness: 0.4, clearcoat: 0.5 });
const joint = new MeshStandardMaterial({ color: "#59617a", roughness: 0.4, metalness: 0.25 });
const accent = new MeshStandardMaterial({ color: VIOLET, roughness: 0.4 });
const lamp = new MeshStandardMaterial({ color: CYAN, emissive: CYAN, emissiveIntensity: 1.6 });

function part(geometry, material, parent, x = 0, y = 0, z = 0) {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

const robot = new Group();
const head = new Group();
head.position.y = 0.62;
robot.add(head, rimLeft, rimRight);
part(new RoundedBoxGeometry(2.3, 1.85, 1.6, 8, 0.52), shell, head);
part(new RoundedBoxGeometry(1.86, 1.3, 0.3, 8, 0.15), dark, head, 0, -0.02, 0.72);
for (const side of [-1, 1]) {
  part(new CylinderGeometry(0.34, 0.34, 0.24, 40), accent, head, side * 1.2, 0, 0).rotation.z = Math.PI / 2;
  part(new TorusGeometry(0.2, 0.045, 12, 40), lamp, head, side * 1.33, 0, 0).rotation.y = Math.PI / 2;
}
part(new CylinderGeometry(0.035, 0.05, 0.42, 16), joint, head, 0, 1.1, 0);
const bulb = part(new SphereGeometry(0.13, 24, 24), lamp.clone(), head, 0, 1.36, 0);

const body = new Group();
body.position.y = -0.98;
robot.add(body);
part(new CylinderGeometry(0.28, 0.34, 0.3, 32), joint, body, 0, 0.56, 0);
part(new RoundedBoxGeometry(1.5, 1.2, 1.05, 8, 0.42), shell, body, 0, -0.12, 0);
part(new RoundedBoxGeometry(0.72, 0.4, 0.1, 6, 0.05), dark, body, 0, -0.04, 0.51);
const lights = [-0.2, 0, 0.2].map((x, i) =>
  part(new SphereGeometry(0.05, 16, 16), new MeshStandardMaterial({ color: [CYAN, VIOLET, AMBER][i], emissive: [CYAN, VIOLET, AMBER][i] }), body, x, -0.04, 0.57));
part(new TorusGeometry(0.36, 0.06, 12, 48), lamp, body, 0, -0.78, 0).rotation.x = Math.PI / 2;

const arms = [-1, 1].map((side) => {
  const shoulder = new Group();
  shoulder.position.set(side * 0.86, 0.16, 0);
  body.add(shoulder);
  part(new SphereGeometry(0.2, 24, 24), joint, shoulder);
  part(new CapsuleGeometry(0.15, 0.42, 8, 20), shell, shoulder, 0, -0.4, 0);
  const elbow = new Group();
  elbow.position.y = -0.72;
  shoulder.add(elbow);
  part(new SphereGeometry(0.15, 20, 20), joint, elbow);
  part(new CapsuleGeometry(0.14, 0.26, 8, 20), shell, elbow, 0, -0.28, 0);
  part(new SphereGeometry(0.19, 24, 24), accent, elbow, 0, -0.56, 0);
  return { shoulder, elbow, side };
});
scene.add(robot);

// ---------- face, drawn on a canvas ----------
const faceCanvas = document.createElement("canvas");
faceCanvas.width = 512;
faceCanvas.height = 336;
const pen = faceCanvas.getContext("2d");
const faceTexture = new CanvasTexture(faceCanvas);
faceTexture.colorSpace = SRGBColorSpace;
const face = part(new RoundedBoxGeometry(1.62, 1.063, 0.02, 4, 0.01), new MeshBasicMaterial({ map: faceTexture, transparent: true, toneMapped: false }), head, 0, -0.02, 0.88);
face.renderOrder = 2;
let mood = "idle";
// Loudness of the visitor or the robot, 0 to 1.
let level = 0;
let drawn = "";
// How open the mouth is, 0 to 1, while the robot speaks.
let mouth = 0;

function drawFace(lookX, lookY, open, now) {
  const frame = mood === "thinking" ? Math.floor(now / 220) % 3 : 0;
  const state = [mood, Math.round(lookX * 20), Math.round(lookY * 20), Math.round(open * 6), frame, Math.round(mouth * 12)].join();
  if (state === drawn) return;
  drawn = state;
  pen.clearRect(0, 0, 512, 336);
  pen.fillStyle = pen.strokeStyle = CYAN;
  pen.shadowColor = CYAN;
  pen.shadowBlur = 22;
  pen.lineWidth = 17;
  pen.lineCap = "round";
  const x = lookX * 38;
  const y = lookY * 24;
  if (mood === "thinking") {
    for (let i = 0; i < 3; i++) {
      pen.globalAlpha = i === frame ? 1 : 0.3;
      pen.beginPath();
      pen.arc(156 + i * 100, 168, 25, 0, Math.PI * 2);
      pen.fill();
    }
    pen.globalAlpha = 1;
  } else {
    for (const cx of [158, 354]) {
      pen.beginPath();
      if (mood === "happy") pen.arc(cx + x, 160 + y, 42, Math.PI * 1.1, Math.PI * 1.9);
      else pen.roundRect(cx - 34 + x, 142 - 48 * open + y, 68, Math.max(10, 96 * open), 30);
      mood === "happy" ? pen.stroke() : pen.fill();
    }
    pen.beginPath();
    if (mood === "speaking") {
      const height = 14 + mouth * 58;
      pen.roundRect(256 - 38 + x * 0.7, 244 + y - height / 2, 76, height, Math.min(28, height / 2));
      pen.fill();
    } else if (mood === "listening") {
      pen.arc(256 + x * 0.7, 244 + y, 13, 0, Math.PI * 2);
      pen.stroke();
    } else {
      pen.arc(256 + x * 0.7, 214 + y, mood === "happy" ? 46 : 32, Math.PI * 0.2, Math.PI * 0.8);
      pen.stroke();
    }
  }
  faceTexture.needsUpdate = true;
}

// ---------- event stream: a few events fail, loop back and rejoin ----------
const small = innerWidth < 760;
const COUNT = small ? 36 : 84;
const main = new CatmullRomCurve3([[-13, 2.6, -7], [-7, -1.4, -5], [-2, 0.8, -4], [3, -0.6, -4.5], [8, 1.8, -6], [14, -1, -8]].map((p) => new Vector3(...p)));
const retry = new CatmullRomCurve3([[3, -0.6, -4.5], [5, -2.6, -4], [1, -3.3, -3.5], [-2.6, -2, -3.7], [-2, 0.8, -4]].map((p) => new Vector3(...p)));
const events = new InstancedMesh(new RoundedBoxGeometry(0.17, 0.17, 0.17, 2, 0.04), new MeshStandardMaterial({ roughness: 0.4, emissiveIntensity: 0.4 }), COUNT);
events.frustumCulled = false;
const holder = new Object3D();
const point = new Vector3();
const colours = { ok: new Color("#2b8f80"), late: new Color(AMBER), other: new Color("#4a4391") };
scene.add(events);

function moveEvents(now) {
  for (let i = 0; i < COUNT; i++) {
    const fails = i % 12 === 5;
    const length = fails ? 1.5 : 1;
    const t = (now * 0.000022 + (i / COUNT) * length) % length;
    holder.scale.setScalar(Math.min(1, t * 14, (length - t) * 14));
    let colour = i % 4 === 0 ? colours.other : colours.ok;
    if (!fails || t < 0.6) main.getPoint(t, point);
    else if (t < 1.1) {
      retry.getPoint((t - 0.6) / 0.5, point);
      colour = colours.late;
    } else main.getPoint(0.4 + (t - 1.1) * 1.5, point);
    holder.position.copy(point);
    holder.position.y += Math.sin(i * 7.3) * 0.35;
    holder.position.z += Math.cos(i * 4.1) * 0.5;
    holder.rotation.set(now * 0.0003 + i, now * 0.0004 + i, 0);
    holder.updateMatrix();
    events.setMatrixAt(i, holder.matrix);
    events.setColorAt(i, colour);
  }
  events.instanceMatrix.needsUpdate = true;
  events.instanceColor.needsUpdate = true;
}

// ---------- where the robot stands in each section: x and y are fractions of the screen ----------
const POSES = {
  hero: { wide: [0.022, -0.03, 0.96, 0], tall: [0, 0.07, 0.72, 0] },
  ask: { wide: [-0.28, -0.04, 0.95, 0.35], tall: [0.27, 0.33, 0.36, -0.2] },
  work: { wide: [0.33, -0.05, 0.62, -0.45], tall: [0.5, 0.75, 0.3, 0] },
  projects: { wide: [0.62, -0.2, 0.5, -0.6], tall: [0.5, 0.75, 0.3, 0] },
  more: { wide: [0.62, -0.2, 0.5, -0.6], tall: [0.5, 0.75, 0.3, 0] },
  contact: { wide: [0.28, -0.05, 0.9, -0.3], tall: [0, 0.2, 0.55, 0] },
};
// How far right the event stream moves, so that it never runs behind text.
const STREAM = { hero: [0, 0], ask: [0, 0], work: [15, 30], projects: [0, 30], more: [30, 30], contact: [15, 30] };
const sections = [...document.querySelectorAll("[data-pose]")];
const pointer = new Vector2(0, 0);
const seen = new Vector2(0, 0);
const at = { x: 0, y: -4, s: 0.6, r: 0 };
let place = "hero";
let half = new Vector2(1, 1);
let blinkAt = 2200;
let waveUntil = 3200;
let running = false;

function resize() {
  const { clientWidth: w, clientHeight: h } = canvas;
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 1.75));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  const y = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
  half = new Vector2(y * camera.aspect, y);
}

function findPlace() {
  const middle = innerHeight * 0.55;
  const now = sections.findLast((section) => section.getBoundingClientRect().top < middle)?.dataset.pose ?? "hero";
  if (now === place) return;
  place = now;
  if (now === "contact") waveUntil = performance.now() + 2600;
}

const ease = (from, to, amount) => from + (to - from) * amount;

function render(now, step = 0.06) {
  const [x, baseY, size, turn] = POSES[place][innerWidth < 900 ? "tall" : "wide"];
  // Short phones: a smaller robot, higher up, so it stays clear of the text.
  const short = innerWidth < 900 && innerHeight < 720 && (place === "hero" || place === "contact");
  const y = short ? baseY + 0.07 : baseY;
  const scale = innerWidth < 900 ? size * (short ? 0.62 : 1) : size * Math.min(1, camera.aspect / 1.6 + 0.12);
  at.x = ease(at.x, x * 2 * half.x, step);
  at.y = ease(at.y, y * 2 * half.y, step);
  at.s = ease(at.s, scale, step);
  at.r = ease(at.r, turn, step);
  const tall = innerWidth < 900 ? 1 : 0;
  events.position.x = ease(events.position.x, STREAM[place][tall], step);
  events.position.y = tall * 0.6;
  const float = still ? 0 : Math.sin(now * 0.0014) * 0.07;
  robot.position.set(at.x, at.y + float, 0);
  robot.scale.setScalar(at.s);

  // Look from where the robot is towards the pointer.
  seen.x = ease(seen.x, Math.max(-1, Math.min(1, pointer.x - at.x / half.x)), 0.08);
  seen.y = ease(seen.y, Math.max(-1, Math.min(1, pointer.y + at.y / half.y)), 0.08);
  robot.rotation.y = at.r + seen.x * 0.18;
  head.rotation.set(seen.y * 0.3, seen.x * 0.42, still ? 0 : mood === "listening" ? 0.14 : Math.sin(now * 0.0009) * 0.03);
  if (now > blinkAt + 130) blinkAt = now + 2400 + Math.random() * 2600;
  mouth = ease(mouth, level, 0.45);
  drawFace(seen.x, seen.y, now > blinkAt && !still ? 0.1 : 1, now);

  const waving = now < waveUntil && !still;
  for (const { shoulder, elbow, side } of arms) {
    const wave = waving && side === 1;
    shoulder.rotation.z = ease(shoulder.rotation.z, wave ? 2.25 : side * 0.28 + float * side * 0.6, 0.1);
    elbow.rotation.z = ease(elbow.rotation.z, wave ? 0.45 + Math.sin(now * 0.011) * 0.45 : side * -0.12, 0.2);
    elbow.rotation.x = ease(elbow.rotation.x, mood === "thinking" ? -0.9 : -0.25, 0.08);
  }
  const pulse = 0.5 + 0.5 * Math.sin(now * (mood === "thinking" ? 0.014 : 0.003));
  bulb.material.emissiveIntensity = 0.5 + (mood === "listening" ? level * 3 : pulse * 2);
  lights.forEach((light, i) => (light.material.emissiveIntensity = Math.floor(now / 420) % 3 === i ? 2.4 : 0.25));
  moveEvents(still ? 40000 : now);
  renderer.render(scene, camera);
}

// In the text-only sections the robot is out of view, so stop drawing once it has left.
let leftAt = 0;

function loop(now) {
  if (!running) return;
  if (place !== "more") leftAt = now;
  if (now - leftAt < 2500) render(now);
  requestAnimationFrame(loop);
}

function start() {
  if (still || running || document.hidden) return;
  running = true;
  requestAnimationFrame(loop);
}

function drawStill() {
  findPlace();
  render(1000, 1);
}

resize();
addEventListener("resize", () => { resize(); if (still) drawStill(); });
addEventListener("scroll", () => { findPlace(); if (still) drawStill(); }, { passive: true });
addEventListener("pointermove", (event) => {
  pointer.set((event.clientX / innerWidth) * 2 - 1, (event.clientY / innerHeight) * 2 - 1);
}, { passive: true });
document.addEventListener("visibilitychange", () => { running = false; start(); });
document.addEventListener("robot:mood", (event) => { mood = event.detail; if (still) drawStill(); });
document.addEventListener("robot:level", (event) => { level = event.detail; });

// The canvas ignores the pointer, so test clicks on empty space against the robot.
const ray = new Raycaster();
const hit = (event) => {
  if (event.target.closest("a, button, input, label, p, h2, h3, li, article")) return false;
  ray.setFromCamera(new Vector2((event.clientX / innerWidth) * 2 - 1, 1 - (event.clientY / innerHeight) * 2), camera);
  return ray.intersectObject(robot, true).length > 0;
};
addEventListener("click", (event) => { if (hit(event)) document.dispatchEvent(new CustomEvent("robot:click")); });

findPlace();
// Let the browser prepare the shaders in the background before the first frame.
moveEvents(0);
await renderer.compileAsync(scene, camera);
if (still) drawStill();
else start();
document.documentElement.classList.add("has-robot");
