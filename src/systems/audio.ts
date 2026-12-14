let ctx: AudioContext;
function tone(f: number, level: number, type: OscillatorType) {
  const o = ctx.createOscillator(),
    g = ctx.createGain();
  o.type = type;
  o.frequency.value = f;
  g.gain.value = level;
  o.connect(g).connect(ctx.destination);
  o.start();
  return { o, g };
}
let motor: ReturnType<typeof tone>, siren: typeof motor;
addEventListener("pointerdown", () => {
  if (!ctx) {
    ctx = new AudioContext();
    motor = tone(60, 0, "triangle");
    siren = tone(600, 0, "sine");
  }
  void ctx.resume();
});
export function beep(f = 840) {
  if (!ctx) return;
  const { o, g } = tone(f, 0.055, "sine");
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.21);
  o.stop(ctx.currentTime + 0.22);
}
export function sound(speed: number | undefined, dist: number) {
  if (!ctx) return;
  motor.g.gain.value = speed === undefined ? 0 : 0.075;
  motor.o.frequency.value = 53 + Math.abs(speed || 0) * 5;
  siren.g.gain.value = 0.045 * Math.max(0, 1 - dist / 55);
  siren.o.frequency.value = 740 + 220 * Math.sin(ctx.currentTime * 7);
}
