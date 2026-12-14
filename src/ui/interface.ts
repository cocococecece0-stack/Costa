import { camera, renderer, scene } from "../core/view";
import { targets } from "../world/city";
import { cars } from "../entities/actors";
import {
  act,
  label,
  patrols,
  player,
  state as s,
  toast,
} from "../systems/game";
import { beep } from "../systems/audio";
import "./style.css";
const el = (id: string) => document.getElementById(id)!;
const phone = document.querySelector("section")!,
  main = document.querySelector("main")!;
export const input = {
  yaw: 0,
  pitch: 0.23,
  x: 0,
  y: 0,
  fast: false,
  open: false,
  manual: 0,
};
const keys = new Set<string>();
export function controls() {
  return [
    input.x + Number(keys.has("d")) - Number(keys.has("a")),
    input.y + Number(keys.has("w")) - Number(keys.has("s")),
  ];
}
onkeydown = (e) => {
  const k = e.code.slice(3).toLowerCase();
  if (!e.repeat && k === "p") toggle();
  if (input.open) return;
  if (!e.repeat && k === "e") act();
  keys.add(k);
  if (e.key === "Shift") input.fast = true;
};
onkeyup = (e) => {
  keys.delete(e.code.slice(3).toLowerCase());
  if (e.key === "Shift") input.fast = false;
};
function reset() {
  keys.clear();
  input.x = input.y = 0;
  input.fast = false;
  el("stick").style.display = "none";
}
onblur = reset;
for (const id of ["pad", "look", "run"]) {
  const area = el(id),
    stick = el("stick");
  let pid = -1,
    x = 0,
    y = 0;
  area.onpointerdown = (e) => {
    if (pid !== -1 || input.open) return;
    pid = e.pointerId;
    area.setPointerCapture(pid);
    x = e.clientX;
    y = e.clientY;
    if (id === "run") input.fast = true;
    if (id === "pad")
      Object.assign(stick.style, {
        display: "block",
        left: x + "px",
        top: y + "px",
      });
  };
  area.onpointermove = (e) => {
    if (pid !== e.pointerId || input.open) return;
    const dx = e.clientX - x,
      dy = e.clientY - y;
    if (id === "pad") {
      const r = Math.max(46, Math.hypot(dx, dy));
      input.x = dx / r;
      input.y = -dy / r;
      el("stick").children[0].setAttribute(
        "style",
        "transform:translate(" + input.x * 36 + "px," + -input.y * 36 + "px)",
      );
    }
    if (id === "look") {
      input.yaw += dx * 0.006;
      input.pitch = Math.max(-0.06, Math.min(1, input.pitch + dy * 0.004));
      input.manual = 1.6;
      x = e.clientX;
      y = e.clientY;
    }
  };
  area.onlostpointercapture = (e) => {
    if (pid !== e.pointerId) return;
    pid = -1;
    if (id === "run") input.fast = false;
    if (id === "pad") {
      input.x = input.y = 0;
      stick.style.display = "none";
    }
  };
}
el("act").onclick = act;
function toggle() {
  input.open = !input.open;
  reset();
  phone.classList.toggle("open", input.open);
  if (input.open) show();
  beep();
}
el("close").onclick = el("mobile").onclick = toggle;
el("home").onclick = () => show();
const shots: string[] = [];
let radar: HTMLCanvasElement | undefined;
function button(title: string, fn: () => void) {
  const b = document.createElement("button");
  b.textContent = title;
  b.onclick = fn;
  main.append(b);
}
function show(app = "Приложения") {
  document.querySelector("strong")!.textContent = app;
  main.replaceChildren();
  radar = undefined;
  switch (app) {
    case "Карта":
      radar = document.createElement("canvas");
      radar.width = radar.height = 456;
      main.append(radar);
      main.insertAdjacentHTML(
        "beforeend",
        "<p>🟢 Вы　🔵 Банк　🟠 Дом<br>⚪ Авто　🔴 Патруль</p>",
      );
      break;
    case "Банк":
      main.innerHTML =
        "<p>Наличные　$" + s.cash + "</p><h2>Счёт　$" + s.account + "</h2>";
      button("Отмыть и зачислить • −15%", () => {
        s.account += Math.floor(s.cash * 0.85);
        s.cash = 0;
        beep();
        show(app);
      });
      button("Перевести в наличные", () => {
        s.cash += s.account;
        s.account = 0;
        beep();
        show(app);
      });
      break;
    case "Контракты":
      main.innerHTML = "<p>Бонус за выбранную цель +$500</p>";
      for (const t of targets)
        if (!t.cool)
          button(t.name + "　$" + (t.value + 500), () => {
            s.contract = t;
            toggle();
            toast("Цель • " + t.name);
          });
      break;
    case "Камера":
      button("Снять кадр", () => {
        renderer.render(scene, camera);
        shots.unshift(renderer.domElement.toDataURL("image/jpeg", 0.78));
        shots.splice(3);
        beep();
        show(app);
      });
      for (const url of shots) {
        const img = new Image();
        img.src = url;
        main.append(img);
      }
      break;
    default:
      for (const a of ["Карта", "Банк", "Контракты", "Камера"])
        button(a, () => show(a));
  }
}
function map(c: HTMLCanvasElement) {
  const g = c.getContext("2d")!;
  g.fillStyle = "#233248";
  g.fillRect(0, 0, 456, 456);
  g.fillStyle = "#415771";
  for (let i = 24; i < 440; i += 96) {
    g.fillRect(i, 0, 24, 456);
    g.fillRect(0, i, 456, 24);
  }
  function dot(p: { x: number; z: number }, color: string, r = 7) {
    g.fillStyle = color;
    g.beginPath();
    g.arc(228 + p.x * 2, 228 + p.z * 2, r, 0, 7);
    g.fill();
  }
  targets.forEach((t) => {
    if (!t.cool) {
      if (t === s.contract) dot(t.pos, "white", 17);
      dot(t.pos, t.bank ? "#42bfff" : "orange", 11);
    }
  });
  cars.forEach((c) => dot(c.position, "white"));
  patrols.forEach((c) => c.visible && dot(c.position, "#ff3030", 9));
  dot(player(), "#49ff90", 10);
}
export function hud() {
  if (input.open && radar) map(radar);
  el("stats").textContent =
    "$" + s.cash + "　" + "★".repeat(s.stars) + "☆".repeat(5 - s.stars);
  el("notice").textContent =
    s.ttl > 0
      ? s.message
      : s.hidden && s.stars
        ? "Уход от погони • " + Math.ceil(7 - s.hidden)
        : "";
  el("act").textContent = label();
  el("run").textContent = s.ride ? "Занос" : "Бег";
  const t = s.contract;
  let a = t
    ? Math.atan2(t.pos.x - player().x, player().z - t.pos.z) - input.yaw
    : 0;
  el("goal").textContent = t
    ? "↑↗→↘↓↙←↖"[((Math.round((a * 4) / Math.PI) % 8) + 8) % 8] +
      " " +
      t.name +
      " • " +
      Math.round(t.pos.distanceTo(player())) +
      " м"
    : "";
}
