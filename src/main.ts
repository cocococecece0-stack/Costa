import { camera, renderer, scene, sky, sun } from "./core/view";
import { V, clearance } from "./world/city";
import { state, step, player } from "./systems/game";
import { input as u, controls, hud } from "./ui/interface";
let last = performance.now(),
  acc = 0,
  radius = 5;
function frame(now: number) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  const [x, y] = controls(),
    norm = Math.max(1, Math.hypot(x, y));
  if (!u.open) acc += dt;
  while (acc >= 1 / 60) {
    step(1 / 60, x / norm, y / norm, u.fast, u.yaw);
    acc -= 1 / 60;
  }
  u.manual -= dt;
  if (state.ride && u.manual <= 0) {
    const a = state.ride.heading - u.yaw;
    u.yaw += Math.atan2(Math.sin(a), Math.cos(a)) * (1 - Math.exp(-5 * dt));
  }
  const p = player(),
    focus = p.clone().add(new V(0, state.ride ? 1.65 : 1.38, 0));
  const dir = new V(
    -Math.sin(u.yaw) * Math.cos(u.pitch),
    Math.sin(u.pitch),
    Math.cos(u.yaw) * Math.cos(u.pitch),
  );
  const limit =
    clearance(focus, focus.clone().addScaledVector(dir, state.ride ? 9 : 5.6)) -
    0.22;
  radius = Math.min(limit, radius + (limit - radius) * (1 - Math.exp(-7 * dt)));
  camera.position.copy(focus).addScaledVector(dir, Math.max(0.16, radius));
  camera.lookAt(focus);
  sky.position.copy(camera.position);
  sun.target.position.copy(p);
  sun.position.copy(p).add(new V(28, 38, -64));
  hud();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
