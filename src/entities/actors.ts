import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { scene } from "../core/view";
import { blocked, V, paint } from "../world/city";
export const hero = new T.Group();
scene.add(hero);
hero.position.set(24, 0, 44);
function limb(
  color: number,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z = 0,
) {
  const part = new T.Mesh(
    new T.BoxGeometry(w, h, d).translate(0, -h / 2, 0),
    paint(color),
  );
  part.position.set(x, y, z);
  hero.add(part);
  part.castShadow = true;
  return part;
}
limb(0x17ada9, 0.54, 0.69, 0.32, 0, 1.48);
limb(0xc18160, 0.35, 0.38, 0.35, 0, 1.86);
limb(0x211932, 0.39, 0.18, 0.39, 0, 1.93, 0.02);
export const legs = [-1, 1].map((s) => [
  limb(0x192642, 0.21, 0.78, 0.27, s * 0.14, 0.84),
  limb(0xbd7353, 0.15, 0.65, 0.2, s * 0.35, 1.45),
]);
const rubber = paint(0x171725),
  tyre = new T.CylinderGeometry(0.36, 0.36, 0.24, 12).rotateZ(Math.PI / 2);
export class Car extends T.Group {
  speed = 0;
  drift = 0;
  heading = 0;
  next = 0;
  wheels: T.Mesh[] = [];
  beacon?: T.Mesh<T.BoxGeometry, T.MeshBasicMaterial>;
  constructor(
    x: number,
    z: number,
    color: number,
    public route: T.Vector3[] = [],
    public cop = false,
  ) {
    super();
    this.position.set(x, 0, z);
    const parts: T.BoxGeometry[] = [];
    function box(
      c: number,
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
      z: number,
    ) {
      const g = new T.BoxGeometry(w, h, d).translate(x, y, z);
      g.setAttribute(
        "color",
        new T.Float32BufferAttribute(
          Array.from({ length: 24 }, () => new T.Color(c).toArray()).flat(),
          3,
        ),
      );
      parts.push(g);
    }
    box(color, 1.96, 0.69, 4.2, 0, 0.72, 0);
    box(0x223447, 1.73, 0.6, 2.42, 0, 1.29, 0.17);
    box(color, 1.78, 0.12, 2.42, 0, 1.61, 0.17);
    box(0x181b28, 1.2, 0.23, 0.08, 0, 0.68, -2.1);
    for (const s of [-1, 1]) {
      box(0xff2211, 0.64, 0.19, 0.08, 0.61 * s, 0.86, 2.1);
      box(0xffffcf, 0.54, 0.21, 0.08, 0.69 * s, 0.86, -2.1);
      box(color, 0.09, 0.56, 0.12, 0.86 * s, 1.3, 0.3);
      for (const t of [-1, 1]) {
        const wheel = new T.Mesh(tyre, rubber);
        wheel.position.set(0.94 * s, 0.4, t * 1.32);
        this.add(wheel);
        this.wheels.push(wheel);
      }
    }
    const body = new T.Mesh(
      mergeGeometries(parts),
      new T.MeshStandardMaterial({
        vertexColors: true,
        metalness: 0.5,
        roughness: 0.23,
      }),
    );
    body.castShadow = true;
    this.add(body);
    if (cop) {
      this.beacon = new T.Mesh(
        new T.BoxGeometry(1, 0.21, 0.44),
        new T.MeshBasicMaterial(),
      );
      this.beacon.position.y = 1.79;
      this.add(this.beacon);
    }
    scene.add(this);
  }
  move(dt: number, steer: number) {
    this.rotation.y = -this.heading;
    const p = this.position,
      old = p.clone(),
      a = this.heading;
    p.x += (Math.sin(a) * this.speed + Math.cos(a) * this.drift) * dt;
    p.z += (-Math.cos(a) * this.speed + Math.sin(a) * this.drift) * dt;
    if (blocked(p, 2)) {
      p.copy(old);
      this.speed *= -0.23;
      this.drift = 0;
    }
    for (const w of this.wheels) {
      w.rotation.order = "YXZ";
      w.rotation.y = w.position.z < 0 ? -steer * 0.48 : 0;
      w.rotation.x -= (this.speed * dt) / 0.36;
    }
  }
  drive(dt: number, x: number, y: number, slide: boolean) {
    this.speed = T.MathUtils.clamp(
      this.speed +
        (y * (this.speed * y < 0 ? 25 : 13) -
          this.speed * (slide ? 1.3 : 0.38)) *
          dt,
      -10,
      32,
    );
    const turn =
      x *
      Math.min(1.9, Math.abs(this.speed) * 0.23) *
      Math.sign(this.speed) *
      dt;
    this.heading += turn;
    this.drift =
      (this.drift - turn * this.speed) * Math.exp(-dt * (slide ? 1.6 : 10));
    this.move(dt, x);
  }
  follow(dt: number, dest: T.Vector3, v: number) {
    const d = dest.clone().sub(this.position);
    this.heading = Math.atan2(d.x, -d.z);
    this.speed = Math.min(v, d.length() / dt);
    this.move(dt, 0);
  }
}
export const cars = [new Car(27, 45, 0xff461a)];
for (let i = 0; i < 6; i++) {
  const x = -96 + (i % 3) * 48,
    z = i < 3 ? -96 : 0;
  const route = [
    [x, z],
    [x + 96, z],
    [x + 96, z + 96],
    [x, z + 96],
  ].map(([a, b]) => new V(a + 2, 0, b + 2));
  cars.push(
    new Car(x + 20 + i * 9, z + 2, [0xffcc55, 0x32bbcf, 0xfafafa][i % 3], [
      ...route.slice(1),
      route[0],
    ]),
  );
}
export const beam = new T.SpotLight(0xffefcc, 160, 24, 0.52, 0.55);
beam.position.set(0, 0.94, -2.2);
beam.target.position.set(0, 0, -12);
