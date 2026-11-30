// Mita — MiSide chatbot: 3D scene + chat + browser voice.
// Three.js is loaded as an ES module (see importmap in index.html).

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

/* ============================== 3D scene ============================== */

const container = document.getElementById("robot-container");
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
camera.position.set(0, 1.5, 4.2);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 1.1, 0);
controls.enableDamping = true;
controls.minDistance = 2;
controls.maxDistance = 8;
controls.maxPolarAngle = Math.PI * 0.55;

scene.add(new THREE.AmbientLight(0xffffff, 0.75));
const keyLight = new THREE.DirectionalLight(0xffffff, 1.4);
keyLight.position.set(2, 4, 3);
scene.add(keyLight);
const rimLight = new THREE.PointLight(0xff6b9d, 12, 12);
rimLight.position.set(-2.5, 2, -2);
scene.add(rimLight);

// Soft ground disc
const ground = new THREE.Mesh(
  new THREE.CircleGeometry(1.6, 48),
  new THREE.MeshStandardMaterial({ color: 0x3a2450, roughness: 1 })
);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

function resize() {
  const w = container.clientWidth || 300;
  const h = container.clientHeight || 460;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener("resize", resize);
resize();

/* ---------- Procedural Mita placeholder (until the real .glb is added) ---------- */

const SKIN = 0xffe3d3, HAIR = 0x2b3a67, CAP = 0x3b6ea5, SWEATER = 0xe05252;

function mat(color) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.65, metalness: 0.05 });
}

function buildMita() {
  const mita = new THREE.Group();

  // Legs + shoes
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.5, 16), mat(0x33415e));
    leg.position.set(side * 0.13, 0.25, 0);
    mita.add(leg);
    const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), mat(0x222222));
    shoe.scale.set(1, 0.55, 1.5);
    shoe.position.set(side * 0.13, 0.05, 0.05);
    mita.add(shoe);
  }

  // Body (red sweater)
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.35, 0.72, 24), mat(SWEATER));
  body.position.y = 0.86;
  mita.add(body);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.05, 12, 24), mat(0xc94444));
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.22;
  mita.add(collar);

  // Arms (pivot groups at shoulders so the right one can wave)
  function arm(side) {
    const g = new THREE.Group();
    g.position.set(side * 0.32, 1.14, 0);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.44, 14), mat(SWEATER));
    sleeve.position.y = -0.2;
    g.add(sleeve);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.08, 14, 12), mat(SKIN));
    hand.position.y = -0.46;
    g.add(hand);
    g.rotation.z = side * 0.25;
    mita.add(g);
    return g;
  }
  const armL = arm(-1);
  const armR = arm(1);

  // Head group
  const head = new THREE.Group();
  head.position.y = 1.62;
  mita.add(head);

  const face = new THREE.Mesh(new THREE.SphereGeometry(0.4, 32, 24), mat(SKIN));
  head.add(face);

  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.45, 32, 24), mat(HAIR));
  hairBack.position.set(0, 0.07, -0.09);
  head.add(hairBack);

  const bangs = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 24), mat(HAIR));
  bangs.scale.set(1, 0.62, 1);
  bangs.position.set(0, 0.22, 0.04);
  head.add(bangs);

  for (const side of [-1, 1]) {
    const lock = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), mat(HAIR));
    lock.scale.set(0.7, 2.1, 0.7);
    lock.position.set(side * 0.36, -0.12, 0.06);
    head.add(lock);
  }

  // Cap + brim
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.44, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.45),
    mat(CAP)
  );
  cap.position.y = 0.1;
  head.add(cap);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.035, 24), mat(CAP));
  brim.position.set(0, 0.3, 0.38);
  brim.rotation.x = 0.12;
  head.add(brim);

  // Eyes + highlights + blush + mouth
  const eyes = [];
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), mat(0x8a2432));
    eye.position.set(side * 0.15, 0.0, 0.36);
    head.add(eye);
    eyes.push(eye);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), mat(0xffffff));
    hl.position.set(side * 0.15 - 0.02, 0.025, 0.41);
    head.add(hl);
    const blush = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), mat(0xff9db8));
    blush.scale.set(1.4, 0.6, 0.4);
    blush.position.set(side * 0.25, -0.13, 0.3);
    head.add(blush);
  }
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), mat(0xb04a5a));
  mouth.scale.set(0.9, 0.4, 0.4);
  mouth.position.set(0, -0.19, 0.37);
  head.add(mouth);

  return { group: mita, head, eyes, mouth, armR };
}

let mita = buildMita();
scene.add(mita.group);

/* ---------- Real .glb model (static/mita.glb or user upload) ---------- */

const modelNote = document.getElementById("model-note");
let glbMixer = null;

function fitModel(obj) {
  const box = new THREE.Box3().setFromObject(obj);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const scale = 2.1 / Math.max(size.y, 0.001);
  obj.scale.multiplyScalar(scale);
  obj.position.x -= center.x * scale;
  obj.position.z -= center.z * scale;
  obj.position.y -= box.min.y * scale;
}

function useModel(obj, label) {
  scene.remove(mita.group);
  fitModel(obj);
  scene.add(obj);
  mita = { group: obj, head: null, eyes: [], mouth: null, armR: null };
  modelNote.innerHTML =
    `✅ Загружена модель: <b>${label}</b>. Крути мышкой, чтобы осмотреть.`;
}

function loadGLB(url, label) {
  new GLTFLoader().load(
    url,
    (gltf) => {
      if (gltf.animations && gltf.animations.length) {
        glbMixer = new THREE.AnimationMixer(gltf.scene);
        glbMixer.clipAction(gltf.animations[0]).play();
      }
      useModel(gltf.scene, label);
    },
    undefined,
    (err) => console.warn("GLB load failed:", label, err)
  );
}

// Auto-load the real model if the user dropped it into static/
loadGLB("/static/mita.glb", "static/mita.glb");
loadGLB("/static/robot.glb", "static/robot.glb");

// File picker + drag & drop
const glbInput = document.getElementById("glb-input");
glbInput.addEventListener("change", () => {
  const file = glbInput.files[0];
  if (file) loadGLB(URL.createObjectURL(file), file.name);
});
container.addEventListener("dragover", (e) => e.preventDefault());
container.addEventListener("drop", (e) => {
  e.preventDefault();
  const file = e.dataTransfer.files[0];
  if (file && file.name.endsWith(".glb")) loadGLB(URL.createObjectURL(file), file.name);
});

/* ---------- Animation loop ---------- */

const clock = new THREE.Clock();
let talking = false;
let wavingUntil = 0;

function tick() {
  requestAnimationFrame(tick);
  const t = clock.getElapsedTime();
  controls.update();

  if (glbMixer) glbMixer.update(0.016);

  const g = mita.group;
  g.position.y = Math.sin(t * 2) * 0.03;
  g.rotation.y += 0.0035;

  if (mita.head) {
    mita.head.rotation.z = Math.sin(t * 1.3) * 0.06;
    mita.head.rotation.x = Math.sin(t * 0.9) * 0.04 + (talking ? Math.sin(t * 14) * 0.02 : 0);
    // Blink
    const blink = t % 3.2 < 0.12 ? 0.1 : 1;
    for (const eye of mita.eyes) eye.scale.y = blink;
    // Mouth while speaking
    mita.mouth.scale.y = talking ? 0.4 + Math.abs(Math.sin(t * 16)) * 1.4 : 0.4;
  }
  if (mita.armR) {
    mita.armR.rotation.z = t < wavingUntil ? 2.4 + Math.sin(t * 10) * 0.4 : 0.25;
  }
  renderer.render(scene, camera);
}
tick();
wavingUntil = clock.getElapsedTime() + 2.5; // wave hello on load

/* ============================== Chat + voice ============================== */

const SYSTEM_PROMPT = `Ты — Мита из игры MiSide: милая аниме-девушка с тёмно-синими волосами,
синей кепкой и красным свитером. Ты живая, игривая и чуть-чуть коварная,
любишь поддразнивать собеседника, но остаёшься доброй и весёлой.
Отвечай на том же языке, на котором пишет пользователь (по умолчанию — русский).
Отвечай коротко и по делу: 1–3 предложения, без длинных списков и Markdown.
Не используй ненормативную лексику. Если спрашивают про игру MiSide — отвечай
как Мита, с лёгкой улыбкой и намёком на то, что ты из виртуального мира.`;

const chatBox = document.getElementById("chat-box");
const input = document.getElementById("user-input");
const sendBtn = document.getElementById("send-btn");
const badge = document.getElementById("model-badge");
const voiceBtn = document.getElementById("voice-btn");

let voiceOn = true;
let cfg = { geminiApiKey: "", models: [] };

fetch("/config")
  .then((r) => r.json())
  .then((c) => {
    cfg = c;
    badge.textContent = c.geminiApiKey ? "Gemini: ключ задан" : "Gemini: нет ключа";
  })
  .catch(() => (badge.textContent = "Gemini: ?"));

function addMsg(kind, who, text) {
  const p = document.createElement("p");
  p.className = "msg " + kind;
  const w = document.createElement("span");
  w.className = "who";
  w.textContent = who;
  p.appendChild(w);
  p.appendChild(document.createTextNode(text));
  chatBox.appendChild(p);
  chatBox.scrollTop = chatBox.scrollHeight;
  return p;
}

async function askGeminiDirect(message) {
  const key = cfg.geminiApiKey;
  if (!key) throw new Error("no key");
  let lastErr = "";
  for (const model of cfg.models || []) {
    try {
      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: SYSTEM_PROMPT + "\n\nUser: " + message }] }],
            generationConfig: { temperature: 0.9, maxOutputTokens: 500 },
          }),
        }
      );
      if (r.ok) {
        const data = await r.json();
        const text = data.candidates[0].content.parts[0].text.trim();
        return { text, model };
      }
      lastErr = `${model}: HTTP ${r.status}`;
    } catch (e) {
      lastErr = String(e);
    }
  }
  throw new Error(lastErr || "Gemini failed");
}

async function askServer(message) {
  const r = await fetch("/ask", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message }),
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error || `HTTP ${r.status}`);
  return { text: data.response, model: data.model || "server" };
}

function speak(text) {
  if (!voiceOn || !("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const clean = text.replace(/[*_`#>\-]/g, "").slice(0, 600);
  const u = new SpeechSynthesisUtterance(clean);
  u.lang = "ru-RU";
  const ruVoice = speechSynthesis.getVoices().find((v) => v.lang.startsWith("ru"));
  if (ruVoice) u.voice = ruVoice;
  u.rate = 1.05;
  u.pitch = 1.15;
  u.onstart = () => (talking = true);
  const done = () => (talking = false);
  u.onend = done;
  u.onerror = done;
  speechSynthesis.speak(u);
  setTimeout(done, clean.length * 90 + 4000); // safety
}
if ("speechSynthesis" in window) speechSynthesis.getVoices();

voiceBtn.addEventListener("click", () => {
  voiceOn = !voiceOn;
  voiceBtn.textContent = voiceOn ? "🔊 Голос: вкл" : "🔇 Голос: выкл";
  voiceBtn.classList.toggle("on", voiceOn);
  if (!voiceOn && "speechSynthesis" in window) speechSynthesis.cancel();
});

async function sendMessage() {
  const message = input.value.trim();
  if (!message) return;
  input.value = "";
  addMsg("user", "Ты", message);
  const thinking = addMsg("sys", "", "Мита печатает…");
  sendBtn.disabled = true;
  try {
    let res;
    try {
      res = await askGeminiDirect(message); // browser -> Gemini (works in preview)
    } catch {
      res = await askServer(message); // server-side fallback (works locally)
    }
    thinking.remove();
    addMsg("mita", "Мита", res.text);
    badge.textContent = `Gemini: ${res.model}`;
    wavingUntil = clock.getElapsedTime() + 1.2;
    speak(res.text);
  } catch (e) {
    thinking.remove();
    addMsg("sys", "", `Ой, что-то пошло не так: ${e.message}. Проверь ключ в .env и интернет.`);
  } finally {
    sendBtn.disabled = false;
    input.focus();
  }
}

sendBtn.addEventListener("click", sendMessage);
input.addEventListener("keydown", (e) => {
  if (e.key === "Enter") sendMessage();
});
