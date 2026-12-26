// Painted into the static sky layer only on atmosphere changes and resizes.
export const palettes = {
  mesa: [
    "#18112d",
    "#a64359",
    "#ed8648",
    "#ffc77a",
    "#773452",
    "#381e3b",
    "#77404a",
  ],
  naples: [
    "#141024",
    "#71306a",
    "#ff9761",
    "#ffdf94",
    "#803f62",
    "#341e49",
    "#66325e",
  ],
  rome: [
    "#080b28",
    "#243174",
    "#888bf3",
    "#ffbd97",
    "#51447b",
    "#1c193d",
    "#403865",
  ],
  fate: [
    "#15051f",
    "#4b0d38",
    "#e73357",
    "#fd9062",
    "#551033",
    "#1d0a29",
    "#400c2e",
  ],
};
export function arena(c, theme, w, h) {
  const horizon = 0.795 * h;
  function fill(color, x, y, width, height) {
    c.fillStyle = color;
    c.fillRect(x, y, width, height);
  }
  function disk(color, x, y, r) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  function glow(x, y, r, color) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, color + "00");
    fill(g, x - r, y - r, r * 2, r * 2);
  }
  function poly(color, path) {
    c.fillStyle = color;
    c.beginPath();
    path.forEach(([x, y]) => c.lineTo(x, y));
    c.fill();
  }
  function pine(x, y, s) {
    fill("#1a1331", x - 1, y - s, 2, s);
    for (let i = 1; i < 6; i++)
      disk("#1a1331", x, y - (s * i) / 6, s * (0.13 - i * 0.012));
  }
  const u = h / 800;
  if (theme === "mesa") {
    glow(w * 0.78, h * 0.32, h * 0.34, "#ff9b37");
    disk("#ffe2a1", w * 0.78, h * 0.32, h * 0.092);
    for (let i = 0; i < 17; i++)
      fill(
        "#ffe4a526",
        w * ((i * 0.62) % 1),
        h * (0.24 + i * 0.024),
        w * 0.27,
        2 * u,
      );
    // Sandstone buttes with a sunlit rim and a shaded face.
    for (const [x0, scale] of [
      [0.33, 0.4],
      [0.59, 0.28],
      [0.74, 0.65],
      [0.19, 0.88],
      [0.94, 1.26],
      [0.01, 1.54],
    ]) {
      c.save();
      c.translate(x0 * w, horizon);
      c.scale((scale * w) / 1200, scale * u);
      poly(scale < 0.7 ? "#a84f4c" : "#65304a", [
        [-150, 0],
        [-66, -58],
        [-48, -114],
        [-41, -119],
        [-38, -180],
        [-23, -183],
        [-22, -195],
        [27, -195],
        [30, -162],
        [44, -159],
        [53, -69],
        [73, -57],
        [142, 0],
      ]);
      poly("#f99252", [
        [-22, -195],
        [27, -195],
        [30, -162],
        [22, -163],
        [17, -190],
        [-22, -190],
      ]);
      poly("#3a1c394d", [
        [-38, -180],
        [-9, -180],
        [-25, -71],
        [-58, -40],
        [-80, 0],
        [-150, 0],
        [-66, -58],
        [-48, -114],
        [-41, -119],
      ]);
      for (let i = 0; i < 5; i++)
        fill("#ffab5d52", -32, -132 + i * 13, 57 + i * 4, 2);
      c.restore();
    }
    for (const [pos, s] of [
      [0.09, 1],
      [0.22, 0.51],
      [0.85, 0.78],
      [0.96, 1.28],
    ]) {
      c.save();
      c.translate(pos * w, horizon);
      c.scale(s * u, s * u);
      c.lineCap = "round";
      c.lineWidth = 9;
      c.strokeStyle = "#351733";
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(0, -95);
      for (const sign of [-1, 1]) {
        c.moveTo(0, -33);
        c.quadraticCurveTo(20 * sign, -33, 20 * sign, -45);
        c.lineTo(20 * sign, -65 - sign * 8);
      }
      c.stroke();
      c.restore();
    }
  } else if (theme === "naples") {
    const x = w * 0.16;
    glow(x, h * 0.32, h * 0.3, "#ffb554");
    disk("#ffdc94", x, h * 0.32, h * 0.096);
    for (let i = 0; i < 15; i++)
      fill(
        "#f5bc931c",
        w * ((i * 0.617) % 1),
        h * (0.2 + i * 0.024),
        w * 0.21,
        h * 0.004,
      );
    poly("#643061", [
      [0, horizon],
      [0, h * 0.66],
      [w * 0.3, h * 0.55],
      [w * 0.36, h * 0.56],
      [w * 0.42, h * 0.51],
      [w * 0.51, h * 0.58],
      [w * 0.82, h * 0.72],
      [w, h * 0.64],
      [w, horizon],
    ]);
    for (let i = 0; i < 95; i++) {
      const x = (w * i) / 94,
        s = (22 + 23 * Math.sin(i * 1.6) ** 2) * u;
      fill("#3d2455", x, horizon - s, w / 88, s);
      fill("#ffd389", x + 2, horizon - s + 6, 2, 2);
    }
    for (const dir of [-1, 1]) {
      c.save();
      c.translate(dir === 1 ? 0 : w, horizon);
      c.scale(dir, 1);
      for (let i = 0; i < 7; i++) {
        const x = i * 0.042 * w,
          bw = 0.045 * w,
          top = -(158 - i * 19 + 15 * Math.cos(i * 5)) * u;
        fill(i % 2 ? "#36204a" : "#48234d", x, top, bw, -top);
        fill("#d26455", x - 2, top, bw + 4, 3);
        fill("#371937", x + 6, top - 12, 7, 12);
        for (let j = 0; j < 3; j++)
          for (let y = top + 13; y < -6; y += 20)
            fill(
              (i + j + Math.floor(y)) % 3 ? "#1e193c" : "#ffc46a",
              x + (bw * (j + 0.45)) / 3,
              y,
              bw * 0.15,
              10,
            );
      }
      pine(0.265 * w, 0, 88 * u);
      pine(0.28 * w, 0, 67 * u);
      c.restore();
    }
    for (let i = 0; i < 4; i++) {
      const x = w * (0.36 + i * 0.1),
        y = horizon - 3;
      poly("#ffdfb6", [
        [x, y - 28],
        [x, y - 5],
        [x - 11, y - 5],
      ]);
      poly("#341836", [
        [x - 15, y - 4],
        [x + 10, y - 4],
        [x + 6, y],
        [x - 10, y],
      ]);
    }
  } else if (theme === "rome") {
    glow(w * 0.83, h * 0.31, 0.26 * h, "#989cff");
    disk("#fff2d6", w * 0.83, h * 0.31, 0.082 * h);
    for (let i = 0; i < 44; i++)
      fill("#403563", (i * w) / 44, horizon - 42 * u, w / 43, 42 * u);
    for (const dir of [-1, 1]) {
      c.save();
      c.translate(dir === 1 ? 0 : w, horizon);
      c.scale(dir, 1);
      const span = Math.min(w * 0.41, 520 * u);
      for (let i = 0; i < 11; i++) {
        const size = span / 11,
          x = i * size,
          levels = i < 3 ? 4 : i < 7 ? 3 : i < 9 ? 2 : 1;
        for (let j = 0; j < levels; j++) {
          const y = -(j + 1) * size * 1.23;
          fill("#584366", x, y, size + 1, size * 1.23);
          fill("#ad7982", x, y, size + 1, 2);
          fill("#302246", x + 3, y + 3, 4, size * 1.17);
          const r = 0.31 * size;
          disk("#1a1739", x + size * 0.54, y + size * 0.58, r);
          fill("#1a1739", x + size * 0.23, y + size * 0.58, 2 * r, size * 0.62);
          fill("#f3ae67", x + size * 0.3, y + size * 1.05, 3, 5);
          glow(x + size * 0.34, y + size * 1.06, 12, "#ff7426");
        }
      }
      pine(span * 0.77, 0, 124 * u);
      pine(span * 0.81, 0, 92 * u);
      c.restore();
    }
  } else {
    const x = w * 0.5,
      y = h * 0.38,
      r = h * 0.25;
    glow(x, y, r * 1.6, "#ff3353");
    disk("#ff6746", x, y, r);
    disk("#1e0828", x + u * 5, y - u * 7, r * 0.98);
    c.save();
    c.translate(x, y);
    for (let i = 0; i < 60; i++) {
      c.rotate(Math.PI / 30);
      fill("#ffbb78", -1, r + 6, i % 5 ? 2 : 5, i % 5 ? 5 : 15);
    }
    c.restore();
    for (let i = 0; i < 48; i++) {
      const x = (w * i) / 47,
        s = (28 + 75 * Math.cos(8 * i) ** 2) * u,
        bw = w / 42;
      poly("#2b0d30", [
        [x, horizon],
        [x + 2, horizon - s],
        [x + bw * 0.55, horizon - s - 21 * u],
        [x + bw, horizon - s],
        [x + bw, horizon],
      ]);
      fill("#e94157", x + 4, horizon - s, 2, s * 0.6);
    }
    for (let i = 0; i < 26; i++) {
      const x = w * ((i * 0.618) % 1),
        y = h * (0.12 + ((i * 3.71) % 1) * 0.52),
        s = ((i % 7) + 1) * 3;
      poly("#ff686750", [
        [x, y - s],
        [x + s, y + 3],
        [x + 4, y + s],
        [x - s, y],
      ]);
    }
  }
}
