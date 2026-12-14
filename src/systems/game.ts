import { Car, cars, hero, legs, beam } from "../entities/actors";
import { blocked, clearance, targets, V } from "../world/city";
import { beep, sound } from "./audio";
type Target = (typeof targets)[number];
export const state = {
  cash: 0,
  account: 0,
  stars: 0,
  hidden: 0,
  contract: null as Target | null,
  ride: null as Car | null,
  message: "Идите к ромбу в проходе банка",
  ttl: 5,
};
export const player = () => state.ride?.position ?? hero.position;
export const patrols = Array.from(
  { length: 5 },
  () => new Car(0, 0, 0x20365a, [], true),
);
patrols.forEach((c) => (c.visible = false));
let job: Target | undefined,
  time = 0,
  stride = 0,
  caught = 0,
  clock = 0;
export function toast(msg: string) {
  state.message = msg;
  state.ttl = 3;
  beep();
}
const nearby = () =>
  targets.find((t) => !t.cool && player().distanceTo(t.pos) < 2);
const car = () => cars.find((c) => c.position.distanceTo(player()) < 4.2);
export function label() {
  return state.ride
    ? "Выйти"
    : job
      ? "Отмена " + Math.ceil(time) + " с"
      : nearby()?.bank
        ? "Взломать"
        : nearby()
          ? "Собрать"
          : car()
            ? "Сесть"
            : "Действие";
}
export function act() {
  const c = state.ride;
  if (c) {
    if (Math.abs(c.speed) > 3) return toast("Сначала затормозите");
    for (const s of [-1, 1]) {
      const exit = c.position
        .clone()
        .add(new V(s * 2.1, 0, 0).applyQuaternion(c.quaternion));
      if (!blocked(exit, 0.4)) {
        hero.position.copy(exit);
        hero.visible = true;
        state.ride = null;
        c.speed = c.drift = 0;
        c.remove(beam, beam.target);
        return;
      }
    }
    return toast("Нет места для выхода");
  }
  if (job) {
    job = undefined;
    return;
  }
  job = nearby();
  if (job) {
    time = job.bank ? 5 : 3;
    beep(330);
    return;
  }
  const vehicle = car();
  if (vehicle) {
    hero.visible = false;
    state.ride = vehicle;
    vehicle.route = [];
    vehicle.add(beam, beam.target);
  } else toast("Подойдите к машине или ромбу");
}
function loot(t: Target) {
  const bonus = state.contract === t ? 500 : 0;
  if (bonus) state.contract = null;
  state.cash += t.value + bonus;
  t.cool = 60;
  const alarm = t.bank || Math.random() < 0.35;
  if (alarm) {
    state.stars = Math.min(5, state.stars + (t.bank ? 2 : 1));
    state.hidden = 0;
  }
  toast("+$" + (t.value + bonus) + (alarm ? " • Тревога" : " • Тихий выход"));
}
// Grid flow field shared by all patrols. Each cell spans 4 metres.
const nodes = Array.from(
  { length: 53 * 53 },
  (_, i) => new V((i % 53) * 4 - 104, 0, Math.floor(i / 53) * 4 - 104),
);
const free = nodes.map((p) => !blocked(p, 2.5)),
  prev = new Int32Array(nodes.length);
function flood() {
  let root = 0,
    best = Infinity;
  nodes.forEach((p, i) => {
    const d = p.distanceToSquared(player());
    if (free[i] && d < best) {
      root = i;
      best = d;
    }
  });
  prev.fill(-1);
  prev[root] = root;
  const queue = [root];
  for (const i of queue)
    for (const j of [i + 1, i - 1, i + 53, i - 53])
      if (free[j] && prev[j] < 0 && nodes[i].distanceToSquared(nodes[j]) < 17) {
        prev[j] = i;
        queue.push(j);
      }
}
let refresh = 0;
function pursuit(dt: number) {
  let seen = false,
    min = Infinity;
  const p = player();
  if (state.stars && (refresh -= dt) <= 0) {
    flood();
    refresh = 0.32;
  }
  patrols.forEach((c, i) => {
    if (i >= state.stars) {
      c.visible = false;
      return;
    }
    if (!c.visible) {
      const options = nodes.filter(
        (n, j) => free[j] && n.distanceTo(p) > 31 && n.distanceTo(p) < 44,
      );
      c.position.copy(options[Math.floor(Math.random() * options.length)]);
      c.visible = true;
    }
    const d = c.position.distanceTo(p);
    min = Math.min(min, d);
    const visible = d < 48 && clearance(c.position, p) >= d - 0.01;
    seen ||= visible;
    c.beacon!.material.color.set(
      Math.sin(clock * 16) > 0 ? 0xff1233 : 0x158aff,
    );
    const j =
      Math.round((c.position.x + 104) / 4) +
      53 * Math.round((c.position.z + 104) / 4);
    const dest = visible && d < 10 ? p : (nodes[prev[j]] ?? p);
    if (d > 2) c.follow(dt, dest, 11 + state.stars * 1.6);
  });
  sound(state.ride?.speed, min);
  if (!state.stars) {
    caught = 0;
    refresh = 0;
    return;
  }
  caught = seen && min < 3 ? caught + dt : 0;
  if (caught > 2) {
    state.cash = state.stars = 0;
    job = undefined;
    toast("Задержание • Наличные потеряны");
  }
  state.hidden = seen ? 0 : state.hidden + dt;
  if (state.hidden > 7) {
    state.stars = Math.max(0, state.stars - 1);
    state.hidden = 0;
    refresh = 0;
  }
}
export function step(
  dt: number,
  x: number,
  y: number,
  fast: boolean,
  yaw: number,
) {
  clock += dt;
  state.ttl -= dt;
  if (state.ride) state.ride.drive(dt, x, y, fast);
  else {
    const v = new V(x, 0, -y)
      .applyAxisAngle(new V(0, 1, 0), -yaw)
      .multiplyScalar(dt * (fast ? 8 : 4));
    if (v.lengthSq()) {
      hero.rotation.y = Math.atan2(-v.x, -v.z);
      stride += v.length() * 2.8;
    }
    for (const k of ["x", "z"] as const) {
      hero.position[k] += v[k];
      if (blocked(hero.position, 0.39)) hero.position[k] -= v[k];
    }
    legs.forEach(([a, b], i) => {
      a.rotation.x =
        (i ? 1 : -1) * Math.sin(stride) * Math.min(0.6, v.length() * 8);
      b.rotation.x = -a.rotation.x;
    });
  }
  for (const c of cars)
    if (c.route.length) {
      const dest = c.route[c.next];
      c.follow(dt, dest, 7);
      if (c.position.distanceTo(dest) < 0.3) c.next = (c.next + 1) % 4;
    }
  targets.forEach((t) => {
    t.cool = Math.max(0, t.cool - dt);
    t.marker.visible = !t.cool;
    t.marker.rotation.y = clock * 2;
  });
  if (job) {
    if (job !== nearby() || (!job.bank && fast)) {
      job = undefined;
      toast("Операция прервана");
    } else {
      const tick = Math.ceil(time * 3);
      time -= dt;
      if (Math.ceil(time * 3) !== tick) beep(280 + tick * 22);
      if (time <= 0) {
        loot(job);
        job = undefined;
      }
    }
  }
  pursuit(dt);
}
