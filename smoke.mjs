import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 740, height: 370 },
    hasTouch: true,
  });
  p.on("pageerror", console.error);
  p.on("console", (m) => {
    if (m.type() === "error") console.error(m.text());
  });
  await p.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (fn) => (fn.name === "frame" ? 0 : raf(fn));
  });
  await p.goto("http://localhost:5173");
  await p.waitForSelector("body>canvas", { timeout: 12000 });
  await p.waitForTimeout(1100);
  await p.evaluate(async () => {
    const { renderer, scene, camera } = await import("/src/core/view.ts");
    renderer.render(scene, camera);
  });
  const result = await p.evaluate(async () => {
    const g = await import("/src/systems/game.ts"),
      a = await import("/src/entities/actors.ts");
    const tick = (n, y = 0) => {
      for (let i = 0; i < n; i++) g.step(1 / 60, 0, y, false, 0);
    };
    g.act();
    const entered = !!g.state.ride;
    g.act();
    a.hero.position.set(24, 0, 44);
    tick(180, 1);
    g.act();
    tick(302);
    return [entered, g.state.cash, g.state.stars, g.player().z];
  });
  console.log(result);
  assert.deepEqual(result.slice(0, 3), [true, 4200, 2]);
  await p.tap("#mobile");
  await p.getByText("Банк", { exact: true }).tap();
  await p.getByText(/Отмыть/).tap();
  await p.getByText(/3570/).waitFor({ timeout: 10000 });
  console.log("bank OK");
} finally {
  await browser.close();
}
