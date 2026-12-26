import { arena, palettes } from "./arenas.js";
import { battle, resetBattle } from "./battle.js";
import { steelBattle, resetSteel } from "./steel.js";

let selection, active;
export function chooseFight(value) {
  selection = value;
  active = value === "mix" ? (Math.random() < 0.5 ? "steel" : "gold") : value;
  resetBattle();
  resetSteel();
}

let shuffled = "naples";
function changeArena() {
  if (document.querySelector("#theme").value !== "shuffle") return;
  const options = Object.keys(palettes).filter((k) => k !== shuffled);
  shuffled = options[Math.floor(Math.random() * options.length)];
  paintSky();
}
const sky = document.querySelector("#sky"),
  life = document.querySelector("#life");
const g = life.getContext("2d");
let w, h;
const stars = Array.from({ length: 160 }, () => [
  Math.random(),
  Math.random(),
  Math.random() * 6,
]);
function gradient(c, height, colors) {
  const grad = c.createLinearGradient(0, 0, 0, height);
  colors.forEach(([p, color]) => grad.addColorStop(p, color));
  c.fillStyle = grad;
  c.fillRect(0, 0, c.canvas.width, height);
}
function circle(c, x, y, r, color) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
}
function mountains(c, width, height, base, amp, color, seed) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(0, height);
  for (let i = 0; i <= 180; i++) {
    const x = i / 180,
      a = x * 15 + seed;
    const ridge =
      Math.sin(a) +
      0.47 * Math.sin(2.4 * a) +
      0.19 * Math.sin(7 * a) +
      0.12 * Math.cos(23 * a);
    c.lineTo(x * width, height * (base + amp * ridge));
  }
  c.lineTo(width, height);
  c.fill();
}
export function landscape(i) {
  const canvas = document.createElement("canvas"),
    c = canvas.getContext("2d");
  canvas.width = 800;
  canvas.height = 480;
  const [a, b, d, e] = [
    ["#422485", "#ff967f", "#8a4069", "#2b1d50"],
    ["#063054", "#6df8cf", "#1a717a", "#092c4a"],
    ["#391879", "#e688ff", "#6b4db2", "#281856"],
  ][i];
  gradient(c, 480, [
    [0, a],
    [0.58, b],
    [1, d],
  ]);
  for (const [x, y] of stars) circle(c, x * 800, y * 230, 1, "#fff9");
  circle(c, i === 1 ? 260 : 536, 184, 80, "#fff1c9");
  mountains(c, 800, 480, 0.52, 0.085, d, i + 1);
  mountains(c, 800, 480, 0.66, 0.08, e, i + 3);
  c.save();
  c.translate(0, 333);
  gradient(c, 147, [
    [0, b],
    [1, a],
  ]);
  c.restore();
  for (let k = 0; k < 55; k++) {
    c.fillStyle = "#ffefd6a0";
    c.fillRect(
      (i === 1 ? 260 : 536) + Math.sin(k * 6.8) * k - 38,
      335 + k * 2.7,
      30 + 26 * Math.cos(k),
      2,
    );
  }
  mountains(c, 800, 480, 0.94, 0.06, e, i + 6);
  return canvas.toDataURL();
}
export function resize() {
  w = innerWidth;
  h = innerHeight;
  const ratio = Math.min(devicePixelRatio, 2);
  for (const canvas of [sky, life]) {
    canvas.width = w * ratio;
    canvas.height = h * ratio;
    canvas.getContext("2d").scale(ratio, ratio);
  }
  paintSky();
}
function paintSky() {
  const c = sky.getContext("2d");
  const selection = document.querySelector("#theme").value;
  const theme = selection === "shuffle" ? shuffled : selection;
  const [night, mid, glow, light, ridge, base, water] = {
    ...palettes,
    violet: [
      "#06071c",
      "#251958",
      "#a559bf",
      "#fd93ae",
      "#613c92",
      "#382459",
      "#49347b",
    ],
    aurora: [
      "#041329",
      "#073945",
      "#228e89",
      "#88ffdb",
      "#1d6370",
      "#0b3847",
      "#0e5969",
    ],
    dawn: [
      "#211535",
      "#793657",
      "#f07a65",
      "#ffe786",
      "#a94c56",
      "#562647",
      "#8e4359",
    ],
    void: [
      "#01040f",
      "#060f23",
      "#122751",
      "#34476f",
      "#101d39",
      "#0a1326",
      "#0c192e",
    ],
  }[theme];
  gradient(c, h, [
    [0, night],
    [0.42, mid],
    [0.71, glow],
    [0.77, light],
    [0.8, base],
    [1, night],
  ]);
  if (theme === "aurora") {
    for (let i = 0; i < w; i += 2) {
      const y =
        h *
        (0.25 + 0.09 * Math.sin((i / w) * 8) + 0.035 * Math.cos((i / w) * 20));
      const ray = c.createLinearGradient(0, y - h * 0.25, 0, y + h * 0.09);
      ray.addColorStop(0, "#52ffed00");
      ray.addColorStop(0.7, "#52ffed35");
      ray.addColorStop(1, "#52ffed00");
      c.fillStyle = ray;
      c.fillRect(i, 0, 2, h);
    }
  }
  if (theme === "dawn") circle(c, w * 0.73, h * 0.69, h * 0.085, light);
  if (theme === "void") {
    circle(c, w * 0.18, h * 0.28, h * 0.085, "#c6def8");
    circle(c, w * 0.18 + h * 0.024, h * 0.26, h * 0.084, "#060e20");
  }
  for (const [x, y, s] of stars)
    circle(c, x * w, y * h * 0.74, s * 0.21, "#eee9ffaa");
  if (palettes[theme]) arena(c, theme, w, h);
  else {
    mountains(c, w, h, 0.73, 0.041, ridge, 2);
    mountains(c, w, h, 0.77, 0.038, base, 5);
  }
  const horizon = h * 0.795;
  c.save();
  c.translate(0, horizon);
  gradient(c, h - horizon, [
    [0, water],
    [0.32, base],
    [1, night],
  ]);
  c.strokeStyle = "#ab8aff36";
  c.beginPath();
  for (let i = -30; i <= 30; i++) {
    c.moveTo(w / 2 + i * w * 0.022, 0);
    c.lineTo(w / 2 + i * w * 0.13, h - horizon);
  }
  for (let i = 0; i < 13; i++) {
    const y = (h - horizon) * (i / 13) ** 2;
    c.moveTo(0, y);
    c.lineTo(w, y);
  }
  c.stroke();
  c.restore();
}
// Pixel turtle, facing right. Offset opposing feet on alternate steps.
const shell = [
  "      ddddd        ",
  "    ddgggggdd      ",
  "   dglggdgglgd     ",
  "  dggdddgdggggd dd ",
  " dgddgggggddgdadllD",
  " dggdgggggdggaallld",
  "dggggdddddgggaalDld",
  " ddyyyyyyyydaaaalld",
  "   daaaaaaaaaddddd ",
  "    ddddddddd      ",
];
const loaf = [
  "        d     d ",
  "       dod   dod",
  "   ddddooodddood",
  "  dootoootootoood",
  " doottoooooooooood",
  "dootooooDDoooDDod",
  "dooooooocccpcccod",
  " dtttooccccccccd",
  "  ddddddddddddd ",
];
const colors = {
  o: "#ffae55",
  t: "#d86a32",
  c: "#fff0cd",
  p: "#f58289",
  D: "#0c1530",
  d: "#132442",
  g: "#249887",
  a: "#51dba2",
  l: "#aaf490",
  y: "#ffe8a6",
};
function turtle(x, y, scale, phase) {
  g.save();
  g.translate(x, y);
  g.scale(scale, Math.abs(scale));
  g.fillStyle = "#08072088";
  g.beginPath();
  g.ellipse(0, 0, 10, 1.3, 0, 0, 7);
  g.fill();
  for (let i = 0; i < 4; i++) {
    const angle = phase + (i === 0 || i === 3 ? 0 : Math.PI);
    const px = [-7, -5, 2, 4][i] + Math.round(Math.sin(angle)),
      py = -4 - Math.max(0, Math.round(Math.cos(angle)));
    g.fillStyle = colors.d;
    g.fillRect(px, py, 3, 4);
    g.fillStyle = i % 2 ? colors.a : colors.g;
    g.fillRect(px + 0.5, py, 2, 3.5);
  }
  g.translate(-9, -12 + Math.sin(phase * 2) * 0.24);
  loaf.forEach((row, j) =>
    [...row].forEach((key, i) => {
      if (colors[key]) {
        g.fillStyle = colors[key];
        g.fillRect(i, j - 8, 1.05, 1.05);
      }
    }),
  );
  shell.forEach((row, j) =>
    [...row].forEach((key, i) => {
      if (colors[key]) {
        g.fillStyle = colors[key];
        g.fillRect(i, j, 1.05, 1.05);
      }
    }),
  );
  g.restore();
}
export function animate(t, f, fx, stacked) {
  g.clearRect(0, 0, w, h);
  if (fx) {
    for (const [x, y, s] of stars) {
      const px = x * w + Math.sin(t * 0.3 + s) * 9,
        py = ((y + 1 - ((t * 0.012) % 1)) % 1) * h + f[1] * 0.16;
      const r = 1.6 + Math.sin(s + t * 2);
      if (s > 3.7) {
        g.fillStyle = s > 5 ? "#8bffefbc" : "#ffcffc99";
        g.fillRect(px - r, py, r * 2, 1);
        g.fillRect(px, py - r, 1, 2 * r);
      }
    }
    const p = (t % 7) / 1.8;
    if (p < 1) {
      const x = w * (0.95 - p * 0.55),
        y = p * h * 0.34;
      const streak = g.createLinearGradient(x, y, x + 110, y - 50);
      streak.addColorStop(0, "#c7ffff");
      streak.addColorStop(1, "#998aff00");
      g.strokeStyle = streak;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 110, y - 50);
      g.stroke();
    }
  }
  if (fx && active !== "off") {
    const render = active === "steel" ? steelBattle : battle;
    if (render(g, w, h, t, stacked, changeArena, selection === "mix")) {
      active = active === "steel" ? "gold" : "steel";
      resetBattle();
      resetSteel();
    }
  }
  const x = w * (0.5 + f[4] / 1240),
    y =
      h * ((stacked ? 0.888 : 0.856) + f[5] / (stacked ? 3000 : 1200)) +
      f[1] * 0.26;
  turtle(
    x,
    y,
    f[6] * Math.min(5, h / (stacked ? 290 : 178)) * (1 + f[5] / 180),
    f[7],
  );
}
