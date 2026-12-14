import * as T from "three";
export function pbr(kind: "road" | "tile" | "glass" | "sea", rx = 1, ry = 1) {
  const layers = [0, 1, 2].map((i) => {
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const g = c.getContext("2d")!;
    function rect(
      x: number,
      y: number,
      w: number,
      h: number,
      color: string,
      r = "#ddd",
      b = "#888",
    ) {
      g.fillStyle = [color, r, b][i];
      g.fillRect(x, y, w, h);
    }
    rect(
      0,
      0,
      512,
      512,
      { road: "#383641", tile: "#928985", glass: "#eed7be", sea: "#198596" }[
        kind
      ],
      kind === "sea" ? "#666" : "#ddd",
    );
    if (kind === "tile" || kind === "glass")
      for (let x = 0; x < 512; x += 64)
        for (let y = 0; y < 512; y += 64) {
          if (kind === "tile") rect(x, y, 62, 62, "#cebfb1", "#bbb", "#aaa");
          else {
            rect(x + 2, y + 2, 60, 49, "#243545", "#444", "#333");
            rect(
              x + 4,
              y + 4,
              56,
              42,
              Math.random() < 0.14 ? "#ffbc79" : "#437086",
              "#333",
              "#555",
            );
            rect(x + 31, y + 3, 2, 45, "#222e40");
          }
        }
    g.globalAlpha = kind === "glass" ? 0.035 : 0.19;
    for (let n = 0; n < 65000; n++) {
      g.fillStyle = Math.random() < 0.5 ? "white" : "black";
      g.fillRect(
        Math.random() * 512,
        Math.random() * 512,
        kind === "sea" ? 18 : 1,
        1,
      );
    }
    g.globalAlpha = 1;
    if (kind === "road") {
      for (let y = 0; y < 512; y += 128) rect(253, y, 6, 66, "#ffd684");
      for (let x of [19, 489]) rect(x, 0, 4, 512, "#eee");
    }
    const t = new T.CanvasTexture(c);
    if (!i) t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.anisotropy = 2;
    return t;
  });
  return new T.MeshStandardMaterial({
    map: layers[0],
    roughnessMap: layers[1],
    bumpMap: layers[2],
    bumpScale: kind === "glass" ? 0.15 : 0.035,
    metalness: kind === "glass" ? 0.53 : 0.06,
  });
}
