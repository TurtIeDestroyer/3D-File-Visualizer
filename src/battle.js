import { pixel, tree, butterfly, frogCall } from "./pixels.js";
// The supplied pixel-art atlas uses 80px cells, aligned at the feet.
const sheet = new Image();
export function setSprites(uri) {
  if (uri) sheet.src = uri;
  else sheet.src = new URL("./fighters.png", import.meta.url).href;
  elapsed = 0;
  round = undefined;
  previous = undefined;
}
const TAU = Math.PI * 2;
const gold = "#ffdc72",
  crimson = "#ff386e";
const clamp = (x) => Math.min(1, Math.max(0, x));
export function ease(x) {
  const u = clamp(x);
  return u * u * (3 - 2 * u);
}
const seq = (t, rate, frames) =>
  frames[Math.floor(Math.max(0, t) * rate) % frames.length];
const pose = (t, rate, frames) =>
  frames[Math.min(frames.length - 1, Math.floor(Math.max(0, t) * rate))];

function sprite(
  c,
  id,
  x,
  y,
  flip = false,
  scale = 1,
  opacity = 1,
  rotation = 0,
) {
  if (opacity <= 0) return;
  c.save();
  c.globalAlpha *= opacity;
  c.translate(x, y);
  c.rotate(rotation);
  c.scale(flip ? -scale : scale, scale);
  c.drawImage(
    sheet,
    (id % 10) * 80,
    Math.floor(id / 10) * 80,
    80,
    80,
    -40,
    -76,
    80,
    80,
  );
  c.restore();
}
export function halo(c, x, y, r, color, alpha) {
  c.save();
  c.globalAlpha *= alpha;
  const light = c.createRadialGradient(x, y, 0, x, y, r);
  light.addColorStop(0, color);
  light.addColorStop(1, color + "00");
  c.fillStyle = light;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
  c.restore();
}
export function hit(c, x, y, phase, color) {
  if (phase < 0 || phase > 1) return;
  c.save();
  c.translate(x, y);
  c.globalAlpha *= 1 - phase;
  halo(c, 0, 0, 36, color, 0.75);
  for (let i = 0; i < 13; i++) {
    c.rotate(TAU / 13);
    const start = phase * 31,
      end = start + (1 - phase) * (i % 3 === 0 ? 37 : 16);
    c.fillStyle = i % 2 ? color : "#fff9df";
    c.beginPath();
    c.moveTo(start, -1.5);
    c.lineTo(end, 0);
    c.lineTo(start, 1.5);
    c.fill();
  }
  c.restore();
}
export function shadow(c, x, scale = 1) {
  c.fillStyle = "#0805168c";
  c.beginPath();
  c.ellipse(x, 1, 20 * scale, 3.2, 0, 0, TAU);
  c.fill();
}

// A broken, star-filled sky replaces the mountains during erased time.
function erased(c, w, h, u, reversal) {
  const depth = ease(u * 2.4) * (1 - ease((u - 5.3) * 2));
  if (!depth) return;
  const reverse = reversal && u > 2.95;
  const clock = reverse ? 5.9 - u : u;
  c.save();
  c.globalAlpha *= depth;
  c.fillStyle = "#080417";
  c.fillRect(0, 0, w, h);
  halo(c, w * 0.35, h * 0.75, h * 0.8, reverse ? "#6958d9" : "#9d0b38", 0.88);
  halo(c, w * 0.82, h * 0.24, h * 0.51, reverse ? "#1ab798" : "#cb285e", 0.6);
  for (let i = 0; i < 220; i++) {
    const x = ((i * 0.618034 + 1 + clock * 0.006) % 1) * w;
    const y = ((i * i * 0.03717) % 1) * h;
    c.fillStyle = i % 5 ? "#fff4eea8" : "#ffaac6";
    c.fillRect(x, y, i % 4 === 0 ? 2 : 1, 1.4);
  }
  for (let i = 0; i < 30; i++) {
    const a = (TAU * i) / 30 + clock * 0.045;
    const r = (0.36 + ((i * 0.317) % 1) * 0.6) * (1 + 0.08 * clock);
    c.save();
    c.translate(
      w * (0.5 + Math.cos(a) * r * 0.69),
      h * (0.53 + Math.sin(a) * r * 0.66),
    );
    c.rotate(i + clock * 0.32);
    const s = h * (0.022 + ((i * 0.754) % 1) * 0.09);
    c.scale(s, s);
    c.fillStyle = reverse ? "#2d2850" : "#4a0d26";
    c.strokeStyle = reverse ? "#8e98e1" : "#e74f69";
    c.lineWidth = 0.024;
    c.beginPath();
    c.moveTo(-1, -0.28);
    c.lineTo(-0.5, -0.75);
    c.lineTo(0.9, -0.35);
    c.lineTo(0.6, 0.58);
    c.lineTo(0.1, 0.85);
    c.lineTo(-0.86, 0.37);
    c.closePath();
    c.fill();
    c.stroke();
    c.beginPath();
    c.moveTo(-1, -0.28);
    c.lineTo(0.28, -0.04);
    c.lineTo(0.9, -0.35);
    c.moveTo(0.28, -0.04);
    c.lineTo(0.1, 0.85);
    c.stroke();
    c.restore();
  }
  if (reverse) {
    // Receding copies converge toward a single vanishing point, then unwind.
    const progress = ease((u - 2.95) / 0.65) * (1 - ease((u - 4.8) / 0.55));
    c.globalAlpha *= progress;
    for (let i = 30; i >= 0; i--) {
      const d = i + (5.35 - u) * 0.35;
      const ratio = 1 / (1 + d * 0.22);
      const x = w * (1.02 - 0.94 * ratio);
      const height = h * 1.03 * ratio;
      sprite(c, 90, x, h * 0.47 + height * 0.56, false, height / 58, 0.82);
    }
  }
  c.restore();
}

function barrage(c, t, x, color, fromRight) {
  const tick = t * 9;
  for (let i = 0; i < 5; i++) {
    const p = (tick + i / 5) % 1,
      sign = fromRight ? -1 : 1;
    const dx = x + sign * (p * 51 - 26);
    const dy = -35 + Math.sin(i * 9.3 + Math.floor(tick + i / 5) * 7) * 13;
    c.save();
    c.globalAlpha *= Math.sin(Math.PI * p) * 0.95;
    c.strokeStyle = color;
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(dx - sign * 28, dy + 2);
    c.lineTo(dx, dy);
    c.stroke();
    if (fromRight) sprite(c, 72, dx, dy + 3, true, 0.69);
    else pixel(c, "fist", dx, dy, 0.86);
    c.restore();
  }
}
function clash(c, t, full) {
  const wave = Math.sin(t * 3.1),
    x = wave * 26;
  const kick = Math.floor(t * 1.4) % 3 === 1;
  const beat = (t * 4) % 1;
  const left = x - 30 - Math.max(0, -wave) * 13;
  const right = x + 32 + Math.max(0, wave) * 9;
  const y = -6 + Math.sin(t * 6) * 4;
  halo(c, left, y - 30, 44, gold, 0.4);
  const ge = seq(
    t,
    14,
    kick ? [27, 28, 29, 30, 31, 24] : [24, 25, 26, 32, 25, 24],
  );
  sprite(c, ge, left - 9, y, false, 1, 0.28);
  sprite(c, ge, left, y);
  if (full) {
    halo(c, right, -36, 43, crimson, 0.4);
    const kc = seq(t, 13, [98, 94, 95, 96, 95, 86]);
    sprite(c, kc, right + 9, -6, true, 1, 0.33);
    sprite(c, kc, right, -6, true);
  }
  // Doppio borrows the Stand's arms before the full manifestation.
  if (!kick) barrage(c, t, x - 9, gold, false);
  barrage(c, t + 0.05, x + 10, crimson, true);
  hit(
    c,
    x,
    -38 + Math.sin(Math.floor(t * 4) * 4) * 12,
    beat,
    wave > 0 ? gold : crimson,
  );
}

const moves = [
  "vault",
  "scorpion",
  "epitaph",
  "phone",
  "snake",
  "mirror",
  "heal",
  "overload",
];
const deck = [],
  outcomes = [];
export function drawFrom(pool, choices, exclude = []) {
  if (!pool.length) pool.push(...choices);
  const possible = pool.filter((x) => !exclude.includes(x));
  const pick = possible[Math.floor(Math.random() * possible.length)];
  if (pick === undefined) return choices.find((x) => !exclude.includes(x));
  pool.splice(pool.indexOf(pick), 1);
  return pick;
}
function choreography() {
  const exchanges = [];
  for (let i = 0; i < 3; i++) exchanges.push(drawFrom(deck, moves, exchanges));
  const late = moves.filter(
    (name) => name !== "phone" && !exchanges.includes(name),
  );
  for (let i = 0; i < 2; i++)
    exchanges.push(late.splice(Math.floor(Math.random() * late.length), 1)[0]);
  return {
    exchanges,
    line: Math.floor(Math.random() * 60),
    tempo: 0.93 + Math.random() * 0.17,
  };
}
const defaultPlan = { exchanges: moves, line: 0, tempo: 1 };
const windowed = (t, a, b, fade = 0.25) =>
  ease((t - a) / fade) * ease((b - t) / fade);
const line = (seed, ...lines) => lines[seed % lines.length];

// Draw bubbles at screen resolution, even when the fight occupies a narrow strip.
export function say(c, x, y, words, color) {
  const scale = c.getTransform().a / (Math.min(devicePixelRatio, 2) || 1);
  const factor = Math.max(0.78, Math.min(1.65, 1 / scale));
  c.save();
  c.font = "bold 12px system-ui";
  const width = c.measureText(words).width + 18;
  const center = Math.max(
    -213 + (width * factor) / 2,
    Math.min(213 - (width * factor) / 2, x),
  );
  c.translate(center, y - 6);
  c.scale(factor, factor);
  const tip = (x - center) / factor;
  c.beginPath();
  c.moveTo(-width / 2 + 7, 0);
  c.lineTo(tip - 4, 0);
  c.lineTo(tip, 6);
  c.lineTo(tip + 5, 0);
  c.lineTo(width / 2 - 7, 0);
  c.quadraticCurveTo(width / 2, 0, width / 2, -7);
  c.lineTo(width / 2, -15);
  c.quadraticCurveTo(width / 2, -22, width / 2 - 7, -22);
  c.lineTo(-width / 2 + 7, -22);
  c.quadraticCurveTo(-width / 2, -22, -width / 2, -15);
  c.lineTo(-width / 2, -7);
  c.quadraticCurveTo(-width / 2, 0, -width / 2 + 7, 0);
  c.closePath();
  c.fillStyle = "#100d26f2";
  c.fill();
  c.strokeStyle = color;
  c.lineWidth = 1.5;
  c.stroke();
  c.textAlign = "center";
  c.fillStyle = "#fff9f0";
  c.fillText(words, 0, -7);
  c.restore();
}
function burst(c, x, y, t) {
  if (t < 0 || t > 1) return;
  for (let i = 0; i < 12; i++) {
    const a = i * 2.39;
    pixel(
      c,
      i % 4 ? "leaf" : "rose",
      x + Math.sin(a) * t * 54,
      y + Math.cos(a) * t * 36 + 20 * t * t,
      1.3 * (1 - t),
      a + t * 5,
    );
  }
}
function chain(c, x, y, tx, ty, progress) {
  const count = Math.floor(36 * progress);
  for (let i = 0; i <= count; i++) {
    const k = i / 36,
      px = x + (tx - x) * k,
      py = y + (ty - y) * k + Math.sin(k * 17) * 6;
    c.fillStyle = "#0f2239";
    c.fillRect(px - 4, py - 4, 8, 8);
    c.fillStyle = i % 3 ? "#7ac14f" : "#e9df52";
    c.fillRect(px - 3, py - 3, 6, 5);
    if (i === count) pixel(c, "snake", px, py - 4, 1.4, 0.7);
  }
}
function duel(c, move, u, full, seed) {
  const lift = windowed(u, 0.46, 2.77, 0.5),
    recoil = windowed(u, 1.65, 2.67, 0.32);
  let gx = -119,
    dx = 119,
    gy = 0,
    dy = 0;
  let gp = seq(u, 3, [8, 9, 10, 9]),
    dp = full ? seq(u, 3, [73, 74, 75, 76]) : seq(u, 3, [61, 62, 63, 62]);
  let speech,
    side = 0;
  const boss = full ? 86 : 72;
  const bob = Math.sin(u * 6) * 1.25;
  switch (move) {
    case "phone": {
      const ring = windowed(u, 0, 1.04, 0.2);
      const listen = windowed(u, 0.88, 3.32, 0.2);
      const leap = ease(u / 0.94);
      if (u < 1)
        pixel(
          c,
          "frog",
          42 + 65 * leap,
          -6 - 38 * Math.sin(leap * Math.PI) - 39 * leap,
          1.5,
        );
      sprite(c, 24, gx + 42, -6 + bob);
      dp = u < 0.6 ? 50 : 61;
      shadow(c, dx);
      shadow(c, gx);
      sprite(c, dp, dx, 0, true);
      if (listen) frogCall(c, dx, 0, u - 0.88);
      sprite(c, u > 2.6 ? 5 : 9, gx, bob);
      if (ring) say(c, dx, -64, "Tururururu!", crimson);
      else if (u < 2.6)
        say(
          c,
          dx,
          -64,
          line(seed, "Boss? Hello?!", "Yes, Boss!", "A frog, Boss?!"),
          crimson,
        );
      else say(c, gx, -64, line(seed, "That's a frog.", "Wrong number."), gold);
      return;
    }
    case "vault": {
      const growth = windowed(u, 0.38, 2.85, 0.58);
      const jump = clamp((u - 1.42) / 1.21);
      gx += 83 * Math.sin(Math.PI * jump);
      gy =
        -53 * growth * (1 - ease(jump * 1.6)) - 45 * Math.sin(jump * Math.PI);
      gp = jump > 0 && jump < 1 ? seq(jump, 5, [12, 13, 14, 15, 12]) : 6;
      tree(c, -119, growth, u);
      burst(c, -119, -56, u - 1.48);
      const dash = windowed(u, 0.61, 2.69, 0.75);
      dx -= 95 * dash;
      if (full)
        sprite(c, seq(u, 9, [94, 95, 96]), dx - 38 - 68 * dash, -5, true);
      barrage(c, u, dx - 48 - 81 * dash, crimson, true);
      hit(c, -104, -20, (u - 1.34) * 2, crimson);
      sprite(c, seq(u, 7, [27, 29, 30]), gx + 39, gy - 7);
      if (u < 1.6) {
        side = 1;
        speech = line(seed, "Stand still!", "He went up?!");
      } else if (u > 2.55) speech = line(seed, "Too slow!", "My turn.");
      break;
    }
    case "scorpion": {
      const p = ease((u - 0.56) / 1.12);
      gp = pose(u, 6, [8, 9, 11, 7, 5, 4, 5, 6, 7, 8]);
      sprite(c, p < 0.01 ? 24 : 32, gx + 38, -8);
      if (p < 1) {
        const x = gx + 57 + 169 * p,
          y = -42 - 26 * Math.sin(Math.PI * p);
        halo(c, x, y, 19, gold, 0.78);
        pixel(c, "rock", x, y, 1.5, p * 12);
      } else {
        dx += 34 * recoil;
        dy = -13 * recoil;
        hit(c, 104, -39, (u - 1.68) * 2, gold);
        if (u < 3.28)
          pixel(
            c,
            "scorpion",
            dx - 20,
            -35 + dy + 28 * ease((u - 2.6) * 2),
            1.2,
            0.25 * Math.sin(u * 19),
          );
        dp = full ? 46 : 50;
      }
      side = u > 1.68 ? 1 : 0;
      speech = side
        ? line(seed, "It stings!", "A scorpion?!")
        : line(seed, "Just a pebble.", "Watch closely.");
      break;
    }
    case "epitaph": {
      const glimpse = windowed(u, 0, 1.75);
      const dash = windowed(u, 1.15, 3.4, 0.52);
      dx -= 136 * dash;
      for (let j = 0; j < 4; j++)
        sprite(
          c,
          full ? 79 : 50,
          106 - j * 35,
          -j * 2,
          true,
          1,
          0.46 * glimpse,
        );
      const thrust = windowed(u, 0.96, 2.9, 0.85);
      sprite(c, thrust > 0.6 ? 25 : 24, gx + 54 + 156 * thrust, -7);
      if (thrust > 0.75) barrage(c, u, 99, gold, false);
      if (u > 1.75 && u < 2.68) {
        if (full) sprite(c, 95, dx - 36, -4, true);
        barrage(c, u, dx - 58, crimson, true);
        hit(c, gx, -32, (u - 2.08) * 2.5, crimson);
        gx -= 23 * windowed(u, 2.08, 3.25, 0.25);
      }
      dp = dash > 0 && dash < 1 ? (full ? 44 : 50) : dp;
      side = 1;
      speech =
        u < 1.35 ? "EPITAPH!" : line(seed, "I saw that.", "Already dodged!");
      break;
    }
    case "snake": {
      gp = 5;
      sprite(c, 32, gx + 40, -3);
      const strike = windowed(u, 0.3, 3.2, 1.12);
      dx += 26 * recoil;
      chain(c, gx + 43, -5, dx - 6, -11, strike);
      if (strike > 0.86) {
        dp = full ? 70 : 50;
        dy = -17 * recoil;
        hit(c, dx - 10, -9, (u - 1.5) * 2, gold);
      }
      side = u > 1.44 ? 1 : 0;
      speech = side
        ? "Get it off!"
        : line(seed, "Follow his scent.", "Go find him!");
      break;
    }
    case "mirror": {
      const strike = windowed(u, 0.55, 2.75, 0.87);
      dx -= 78 * strike;
      dx += 45 * recoil;
      sprite(c, 24, gx + 29, -6);
      if (full) sprite(c, boss, dx - 32, -3, true);
      pixel(c, "frogTalk", -37, -10, 2.1, 0, true);
      if (strike > 0.35) barrage(c, u, dx - 54, crimson, true);
      if (u > 1.48) {
        const p = ease((u - 1.48) / 0.34);
        halo(
          c,
          -37 + (dx + 37) * p,
          -10 - p * 25,
          22,
          gold,
          1 - ease(u - 1.85),
        );
        hit(c, dx, -33, (u - 1.82) * 2, crimson);
        dp = full ? 46 : 50;
        dy = -16 * recoil;
      }
      speech =
        u < 1.62
          ? "Careful."
          : line(seed, "Right back at you.", "Life fights back.");
      break;
    }
    case "heal": {
      gx -= 21 * windowed(u, 0, 1.6, 0.33);
      gp = u < 1.65 ? 9 : 7;
      sprite(c, u < 1.8 ? 32 : 24, gx - 28, bob - 5);
      halo(c, gx, -30, 42, "#94ff83", lift * 0.78);
      for (let i = 0; i < 10; i++) {
        const p = (u * 0.75 + i * 0.1) % 1;
        pixel(
          c,
          "leaf",
          gx + Math.sin(i + u * 5) * 17,
          -5 - 57 * p,
          lift * 1.25,
          p * 5,
        );
      }
      if (u < 1.48) pixel(c, "bug", gx + 11, -27, 1.2);
      burst(c, gx + 12, -29, u - 1.4);
      if (u > 1.4)
        butterfly(c, gx + 15 + (u - 1.4) * 58, -39 - 17 * Math.sin(u * 4), u);
      side = u > 1.85 ? 1 : 0;
      speech = side
        ? "He rebuilt it?!"
        : line(seed, "A replacement.", "Grow back!");
      break;
    }
    case "overload": {
      const p = windowed(u, 0.2, 2.73, 0.8);
      sprite(c, p > 0.45 ? 25 : 24, gx + 45 + 155 * p, -3);
      hit(c, dx, -37, (u - 1) * 2, gold);
      if (u > 1) {
        const lag = windowed(u, 1, 3.5, 0.67);
        for (let i = 1; i <= 5; i++)
          sprite(
            c,
            full ? 44 : 50,
            dx - lag * i * 32,
            -i * 4,
            true,
            1,
            (6 - i) * 0.12,
          );
        halo(c, dx, -37, 38, gold, lag * 0.58);
      }
      side = u > 1.2 ? 1 : 0;
      speech = side ? "My body...!" : "Life shot!";
      break;
    }
  }
  shadow(c, gx);
  shadow(c, dx);
  sprite(c, gp, gx, gy + bob);
  sprite(c, dp, dx, dy - bob, true);
  if (move === "epitaph" && u < 1.76) {
    halo(c, dx, -51, 20, crimson, 0.8);
    pixel(c, "eye", dx, -51, 1.3);
  }
  if (speech && u > 0.08 && u < 3.35)
    say(
      c,
      side ? dx : gx,
      Math.max(-72, (side ? dy : gy) - 62),
      speech,
      side ? crimson : gold,
    );
}

// Transform only in the two longer branches. The shirt follows a thrown arc.
function reveal(c, u, seed) {
  shadow(c, -119);
  shadow(c, 119);
  sprite(c, 8, -119, 0);
  sprite(c, 24, -75, -7);
  const change = ease((u - 1.6) / 0.55);
  halo(c, 119, -33, 58, crimson, change * 0.7);
  sprite(c, pose(u, 3, [61, 62, 64, 65, 66, 67, 52, 55, 57, 60]), 119, 0, true);
  if (u > 1.3) {
    const p = clamp((u - 1.3) / 1.1);
    sprite(
      c,
      p < 0.88 ? 68 : 69,
      119 + p * 68,
      -42 * (1 - p) - 28 * Math.sin(Math.PI * p),
      false,
      1,
      1,
      p * TAU,
    );
  }
  if (u > 1.8) {
    sprite(c, 86, 119 - 60 * change, -12 * change, true, 1, change);
    hit(c, 76, -40, (u - 1.88) * 1.8, crimson);
  }
  say(
    c,
    119,
    -63,
    u < 1.6 ? line(seed, "Boss… now?", "Take over, Boss!") : "KING CRIMSON!",
    crimson,
  );
}

function victory(c, t, outcome, seed) {
  const wins = outcome % 2 === 1,
    late = outcome >= 2;
  const name = wins ? "Giorno" : late ? "Diavolo" : "Doppio";
  const color = wins ? gold : crimson;
  const x = wins ? -103 : late ? -120 : 98;
  const p = ease(t / 0.5);
  const loser = wins ? 153 : late ? 124 : -153;
  shadow(c, loser);
  sprite(
    c,
    wins ? (late ? 46 : 50) : 9,
    loser,
    -4,
    wins,
    1,
    1,
    wins || late ? 1.52 : -1.52,
  );
  shadow(c, x);
  let words,
    bounce = 0;
  if (wins) {
    halo(c, x, -38, 72, gold, 0.5 * p);
    sprite(c, pose(t, 4, [9, 8, 6, 7]), x, 0);
    sprite(c, late ? 32 : 24, x - 46, -9 + 3 * Math.sin(t * 4), false, 1, p);
    if (late) {
      // Requiem winds a broken clock back to zero around Giorno.
      for (let i = 0; i < 12; i++) {
        const a = (i * TAU) / 12 - (1 - ease(t / 2)) * TAU;
        const r = 30 + 26 * (1 - p);
        pixel(
          c,
          i % 3 ? "leaf" : "bug",
          x + r * Math.cos(a),
          -31 + r * Math.sin(a),
          (i % 3 ? 0.7 : 1) * p,
          a,
        );
      }
      hit(c, x, -30, (t - 1.94) / 0.58, gold);
    } else {
      // Gold Experience blooms a victory garden.
      for (let i = 0; i < 8; i++) {
        const px = x - 56 + i * 16,
          hh = (11 + 6 * Math.cos(i)) * ease((t - i * 0.075) / 0.6);
        c.fillStyle = "#57c664";
        c.fillRect(px, -hh, 2, hh);
        pixel(c, "rose", px, -hh, hh / 11);
      }
      for (let i = 0; i < 3; i++)
        butterfly(
          c,
          x + Math.cos(i * 2 + t * 2) * 64,
          -42 + Math.sin(i * 2 + t * 3) * 18,
          t + i,
        );
    }
    words = late
      ? line(seed, "Back to zero.", "You never got there.")
      : line(seed, "I have a dream.", "Life goes on.");
  } else if (!late) {
    bounce = Math.abs(Math.sin((Math.min(t, 1.52) * Math.PI * 2) / 1.52)) * 23;
    sprite(c, bounce > 5 ? 50 : 61, x, -bounce, true);
    if (t > 1.48) frogCall(c, x, 0, t);
    else pixel(c, "frog", x - 24, -8 - 42 * ease((t - 0.83) / 0.68), 1.37);
    words =
      t < 1.48 ? "I did it!" : line(seed, "Boss! I won!", "Did you see that?");
  } else {
    for (let i = 1; i < 5; i++)
      sprite(
        c,
        79,
        x + 23 * i * p,
        0,
        false,
        1,
        0.1 * (5 - i) * (1 - ease(t / 1.2)),
      );
    halo(c, x, -33, 65, crimson, 0.6 * p);
    sprite(c, pose(t, 5, [77, 78, 79, 80, 81, 91, 92, 93]), x, 0);
    sprite(c, 98, x - 47, -10 + 4 * Math.sin(t * 4), false, 1, p);
    pixel(c, "crown", 0, -49 - 10 * (1 - p) + 2 * Math.sin(t * 4), 2 * p);
    words = line(
      seed,
      "Only the result remains.",
      "Fate chose me.",
      "I stand above fate!",
    );
  }
  if (t > 0.18) say(c, x, -64 - bounce, words, color);
  c.save();
  c.translate(0, -29);
  c.scale(0.7 + 0.3 * p, 0.7 + 0.3 * p);
  c.font = "900 14px system-ui";
  c.textAlign = "center";
  c.lineWidth = 4;
  c.strokeStyle = "#160b20";
  c.fillStyle = color;
  c.strokeText(name + " wins", 0, 0);
  c.fillText(name + " wins", 0, 0);
  c.restore();
}

function finish(c, t, outcome, seed) {
  const late = outcome >= 2,
    wins = outcome % 2 === 1;
  // t=0 is the start of erased time in the Diavolo branches.
  // Contact at 2.62s and the reaction both precede the sky fading at 5.3s.
  const impact = late ? 2.62 : 1.04;
  const since = t - impact;
  const reverse = late && wins;
  const rewind = reverse ? ease((t - 2.95) / 1.36) : 0;
  const counter = t - 4.98;
  const decisive = reverse ? counter : since;
  if (decisive > 1.85 && (!late || t >= 5.8)) {
    victory(c, decisive - (late && !wins ? 3.18 : 1.85), outcome, seed);
    return;
  }
  const shift = late ? ease((t - 0.38) / 1.52) * (1 - rewind) : 0;
  const reaction = ease(since / 0.68) * (1 - rewind);
  const launch = ease(decisive / 0.85);
  const kick = Math.sin(launch * Math.PI);
  const gx = -119 + (late ? 247 * reaction : wins ? 0 : -35 * launch);
  const dx = 119 - 300 * shift + (wins ? 35 * launch : 0);
  shadow(c, gx);
  shadow(c, dx);
  if (late) {
    if (shift > 0 && shift < 1)
      for (let i = 1; i <= 5; i++)
        sprite(
          c,
          79,
          dx + (t < 2.95 ? 1 : -1) * i * 15,
          -2,
          true,
          1,
          0.33 - i * 0.05,
        );
    const charged = ease((t - 1.84) / 0.78) * (1 - rewind);
    const fist = dx - 56 + 66 * shift + 24 * charged;
    sprite(
      c,
      launch && wins
        ? 46
        : shift === 1
          ? 91
          : seq(t, 11, [38, 39, 40, 41, 42, 43]),
      dx,
      -35 * kick * Number(wins),
      shift < 0.5,
      1,
      1,
      wins ? launch * 1.52 : 0,
    );
    sprite(
      c,
      charged > 0.92 ? 95 : charged > 0.55 ? 94 : 98,
      fist,
      -5,
      shift < 0.55,
    );
    if (t > 2.32 && t < 3.13) barrage(c, t, fist + 20, crimson, false);
    hit(c, -119, -33, since / 0.56, crimson);
    if (t < 1.75)
      say(c, dx, -64, line(seed, "Time is erased!", "King Crimson!"), crimson);
    else if (t < 2.61) say(c, dx, -64, "Behind you!", crimson);
    if (reverse && t > 2.98 && t < 4.64) {
      halo(c, gx, -34, 70, gold, 0.85);
    }
  } else {
    const rush = wins ? 0 : 155 * windowed(t, 0.08, 2.52, 0.88);
    sprite(
      c,
      wins && launch ? 50 : 62,
      dx - rush,
      -35 * kick,
      true,
      1,
      1,
      wins ? launch * 1.52 : 0,
    );
    if (!wins) {
      const x = 76 - 166 * ease(t / 0.86);
      pixel(c, "fist", x, -32, 1.6, 0, true);
      barrage(c, t, x - 12, crimson, true);
    }
    if (t < 1)
      say(
        c,
        wins ? gx : dx,
        -63,
        wins ? "MUDA MUDA MUDA!" : "I saw the finish!",
        wins ? gold : crimson,
      );
  }
  const fall = late ? reaction : wins ? 0 : launch;
  sprite(
    c,
    fall ? 9 : 10,
    gx,
    -41 * Math.sin(fall * Math.PI),
    false,
    1,
    1,
    (late ? 1 : -1) * fall * 1.52,
  );
  if (wins) {
    const x = -68 + 155 * ease((decisive + 0.9) / 0.84);
    halo(c, x, -37, 50, gold, 0.53);
    sprite(c, decisive > -0.92 ? seq(t, 15, [25, 26, 32]) : 24, x, -5);
    if (decisive > -0.76 && decisive < 0.47) barrage(c, t, x + 21, gold, false);
  } else if (late && since < 0.39)
    sprite(c, 26, -42, -6, false, 1, 1 - ease(since / 0.39));
  if (!late || reverse) hit(c, wins ? 117 : -119, -35, decisive / 0.55, gold);
  if (reverse && t > 2.98 && t < 4.64)
    say(c, gx, -64 - 28 * Math.sin(fall * Math.PI), "Return to zero!", gold);
}

// Outcomes 0/1 resolve against Doppio, 2/3 against Diavolo. Odd rounds go to Giorno.
export const duration = (outcome) => (outcome < 2 ? 23 : 39);
export function drawFight(c, w, h, t, outcome, stacked, plan = defaultPlan) {
  if (!sheet.naturalWidth) return;
  const late = outcome >= 2;
  c.save();
  c.imageSmoothingEnabled = false;
  c.globalAlpha *=
    ease(t * 2) * (1 - ease((t - duration(outcome) + 1.2) / 1.2));
  if (late && t >= 28 && t < 33.8) erased(c, w, h, t - 28, outcome === 3);
  // Pull the camera back for aerial moves so the file cards leave room above the fighters.
  const vault = plan.exchanges.indexOf("vault");
  const start = vault < 3 ? 3 + vault * 3.6 : 19 + (vault - 3) * 3.6;
  const aerial = Math.max(
    vault >= 0 && (late || vault < 3)
      ? windowed(t, start, start + 3.4, 0.63)
      : 0,
    outcome === 3 ? windowed(t, 30.5, 33.2, 0.45) : 0,
    outcome === 0 ? windowed(t, 18.5, 20.9, 0.42) : 0,
  );
  const unit =
    Math.min(w / 440, h / (stacked ? 1160 : 752), 2.6) * (1 - 0.18 * aerial);
  c.translate(
    w / 2,
    h * (stacked ? 0.874 + 0.012 * aerial : 0.812 + 0.022 * aerial),
  );
  c.scale(unit, unit);
  if (t < 3) {
    const x = 165 - 46 * ease(t / 1.7);
    shadow(c, -x);
    shadow(c, x);
    sprite(
      c,
      t < 1.63
        ? seq(t, 7, [0, 1, 2, 3])
        : pose(t - 1.63, 6, [4, 5, 6, 7, 8, 11]),
      -x,
      0,
    );
    sprite(c, t < 1.63 ? seq(t, 5, [50, 51, 61]) : 62, x, 0, true);
    const p = ease((t - 1.5) / 1.5);
    sprite(c, seq(t, 10, [21, 22, 23]), -x + 75 * p, -12 * p, false, 1, p);
    if (t < 1.6)
      say(
        c,
        x,
        -62,
        line(plan.line, "Stay back!", "Who sent you?", "The Boss warned me."),
        crimson,
      );
    else
      say(
        c,
        -x,
        -63,
        line(
          plan.line,
          "Gold Experience!",
          "Show yourself.",
          "I know that voice.",
        ),
        gold,
      );
  } else if (t < 13.8 || (late && t >= 19 && t < 26.2)) {
    const full = t >= 19;
    const idx = Math.floor((t - (full ? 19 : 3)) / 3.6);
    duel(
      c,
      plan.exchanges[idx + (full ? 3 : 0)],
      t - (full ? 19 : 3) - idx * 3.6,
      full,
      plan.line + idx,
    );
  } else if (t < 16 || (late && t >= 26.2 && t < 28)) {
    const full = t >= 26;
    shadow(c, -119);
    shadow(c, 119);
    sprite(c, seq(t, 5, [8, 9, 10, 16]), -119, 0);
    sprite(c, full ? 83 : 63, 119, 0, true);
    clash(c, t, full);
    if (full)
      say(
        c,
        119,
        -64,
        line(plan.line, "Your fate is sealed!", "I see your end!"),
        crimson,
      );
    else say(c, -119, -64, "MUDA MUDA MUDA!", gold);
  } else if (late && t < 19) reveal(c, t - 16, plan.line);
  else finish(c, t - (late ? 28 : 16), outcome, plan.line);
  c.restore();
}
let round,
  plan,
  elapsed = 0,
  previous;
export function resetBattle() {
  round = previous = undefined;
  elapsed = 0;
}
export function battle(c, w, h, now, stacked, onRound, alternate) {
  if (!sheet.naturalWidth) return;
  if (previous !== undefined)
    elapsed += Math.min(0.1, now - previous) * (plan?.tempo ?? 1);
  previous = now;
  if (round === undefined || elapsed >= duration(round)) {
    if (round !== undefined && alternate) return true;
    round = drawFrom(outcomes, [0, 1, 2, 3]);
    plan = choreography();
    elapsed = 0;
    onRound?.();
  }
  drawFight(c, w, h, elapsed, round, stacked, plan);
}
