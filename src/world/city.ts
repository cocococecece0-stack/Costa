import * as T from "three";
import { scene } from "../core/view";
import { pbr } from "./material";
export const V = T.Vector3,
  walls: T.Box3[] = [],
  targets: {
    name: string;
    bank: boolean;
    pos: T.Vector3;
    value: number;
    cool: number;
    marker: T.Mesh;
  }[] = [];
const cube = new T.BoxGeometry(),
  batches = new Map<T.Material, T.Matrix4[]>(),
  dummy = new T.Object3D();
export const paint = (color: number) => new T.MeshStandardMaterial({ color });
function block(
  mat: T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  solid = false,
  az = 0,
  tilt = 0,
) {
  dummy.position.set(x, y, z);
  dummy.scale.set(w, h, d);
  dummy.rotation.set(0, az, tilt, "YXZ");
  dummy.updateMatrix();
  if (!batches.has(mat)) batches.set(mat, []);
  batches.get(mat)!.push(dummy.matrix.clone());
  if (solid)
    walls.push(new T.Box3().setFromCenterAndSize(dummy.position, dummy.scale));
}
const road = pbr("road", 1, 3),
  tile = pbr("tile", 3, 3),
  glass = pbr("glass"),
  high = pbr("glass", 1, 2),
  sand = paint(0xffdcad),
  trim = paint(0xffeee0),
  dark = paint(0x293548),
  wood = paint(0x986347),
  green = paint(0x357858),
  light = new T.MeshBasicMaterial({ color: 0xffecb0 }),
  blue = paint(0x126276),
  red = paint(0xdb6947);
block(pbr("sea", 16, 16), 0, -1, 0, 800, 1, 800);
block(sand, 0, -0.54, 0, 222, 1, 222);
block(paint(0x393741), 0, -0.02, 0, 204, 0.04, 204);
for (let a = -96; a <= 96; a += 48)
  for (let b = -72; b <= 72; b += 48) {
    block(road, a, 0.002, b, 12, 0.004, 36);
    block(road, b, 0.002, a, 12, 0.004, 36, false, Math.PI / 2);
  }
let index = 0;
for (let x = -72; x <= 72; x += 48)
  for (let z = -72; z <= 72; z += 48, index++) {
    block(tile, x, 0.04, z, 36, 0.08, 36);
    for (let side of [-1, 1]) {
      const X = x + side * 15,
        Z = z + side * 15;
      block(wood, X, 3.6, Z, 0.38, 7.2, 0.38, false, 0, 0.045);
      for (let i = 0; i < 10; i++) {
        const a = i * 2.4;
        for (let j = 0; j < 3; j++) {
          const r = 0.56 + j * 1.03;
          block(
            green,
            X - 0.16 + r * Math.cos(a),
            7.3 + [0.23, 0.33, -0.23][j] + (i % 2) * 0.32,
            Z - r * Math.sin(a),
            1.24,
            0.115,
            0.57 - j * 0.11,
            false,
            a,
            [0.52, -0.22, -0.84][j],
          );
        }
      }
      block(dark, x + side * 9, 2.6, z + side * 17, 0.14, 5.2, 0.14);
      block(light, x + side * 9, 5.2, z + side * 17, 0.42, 0.18, 1.7);
    }
    if ([1, 4, 10, 11, 13].includes(index)) {
      const bank = index === 10 || index === 1,
        m = bank ? blue : red;
      block(m, x, 2, z - 4, 24, 4, 16, true);
      for (const s of [-1, 1]) block(m, x + s * 7, 2, z + 8, 10, 4, 8, true);
      block(bank ? glass : trim, x, 6, z, 24, 4, 24, true);
      block(trim, x, 4.2, z + 12, 25, 0.42, 2);
      block(light, x, 3.82, z + 11.95, 4, 0.15, 0.2);
      const sign = document.createElement("canvas");
      sign.width = 512;
      sign.height = 96;
      const ctx = sign.getContext("2d")!;
      ctx.fillStyle = bank ? "#103f59" : "#852f1b";
      ctx.fillRect(0, 0, 512, 96);
      ctx.fillStyle = "white";
      ctx.font = "bold 58px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(
        bank ? "COSTA BANK" : "VILLA " + String.fromCharCode(65 + index),
        256,
        69,
      );
      const tex = new T.CanvasTexture(sign);
      tex.colorSpace = T.SRGBColorSpace;
      const plaque = new T.Mesh(
        new T.PlaneGeometry(7, 1.31),
        new T.MeshBasicMaterial({ map: tex }),
      );
      plaque.position.set(x, 4.58, z + 13.02);
      scene.add(plaque);
      for (const side of [-1, 1])
        for (let i = 0; i < 5; i++) {
          block(
            dark,
            x + side * (3.2 + i * 1.85),
            1.95,
            z + 12,
            1.68,
            2.95,
            0.08,
          );
          block(
            trim,
            x + side * (3.2 + i * 1.85),
            0.45,
            z + 12,
            1.8,
            0.13,
            0.36,
          );
        }
      const marker = new T.Mesh(
        new T.OctahedronGeometry(0.64),
        new T.MeshBasicMaterial({ color: bank ? 0x4efbff : 0xffbf36 }),
      );
      marker.position.set(x, 1.6, z + 8);
      scene.add(marker);
      targets.push({
        name: (bank ? "Банк " : "Вилла ") + [..."ABCDEFGHIJKLMNOP"][index],
        bank,
        pos: new V(x, 0, z + 8),
        value: bank ? 4200 : 950,
        cool: 0,
        marker,
      });
    } else {
      const h = 13 + ((index * 13) % 34);
      block(h > 27 ? high : glass, x, h / 2, z, 25, h, 24, true);
      for (const y of [h, 4]) block(trim, x, y, z, 26, 0.55, 25);
      block(dark, x, h + 1, z, 12, 2, 9);
    }
  }
for (const [mat, ms] of batches) {
  const obj = new T.InstancedMesh(cube, mat, ms.length);
  ms.forEach((m, i) => obj.setMatrixAt(i, m));
  obj.receiveShadow = true;
  obj.castShadow = mat !== road && mat !== tile;
  scene.add(obj);
}
const ray = new T.Ray(),
  hit = new V();
export function clearance(a: T.Vector3, b: T.Vector3) {
  let d = a.distanceTo(b);
  ray.set(a, new V().subVectors(b, a).normalize());
  for (const wall of walls)
    if (ray.intersectBox(wall, hit)) d = Math.min(d, a.distanceTo(hit));
  return d;
}
export function blocked(p: T.Vector3, r: number) {
  return (
    Math.max(Math.abs(p.x), Math.abs(p.z)) > 109 - r ||
    walls.some((w) => w.distanceToPoint(p) < r)
  );
}
