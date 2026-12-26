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
function ease(x) {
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
function halo(c, x, y, r, color, alpha) {
  c.save();
  c.globalAlpha *= alpha;
  const light = c.createRadialGradient(x, y, 0, x, y, r);
  light.addColorStop(0, color);
  light.addColorStop(1, color + "00");
  c.fillStyle = light;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
  c.restore();
}
function hit(c, x, y, phase, color) {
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
function shadow(c, x, scale = 1) {
  c.fillStyle = "#0805168c";
  c.beginPath();
  c.ellipse(x, 1, 20 * scale, 3.2, 0, 0, TAU);
  c.fill();
}

// A broken, star-filled sky replaces the mountains during erased time.
function erased(c, w, h, u, reversal) {
  const depth = ease(u * 2.4) * (1 - ease((u - 5.3) * 2));
  if (!depth) return;
  const reverse = reversal && u > 2.6;
  const clock = reverse ? 5.2 - u : u;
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
    const progress = ease((u - 2.6) / 0.65) * (1 - ease((u - 4.8) / 0.55));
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
    else {
      c.fillStyle = "#ffe387";
      c.fillRect(dx - 4, dy - 3, 9, 6);
      c.fillStyle = "#fff";
      c.fillRect(dx + 1, dy - 3, 4, 3);
    }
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

// Outcomes 0/1 resolve against Doppio, 2/3 against Diavolo. Odd rounds go to Giorno.
export const duration = (outcome) => (outcome < 2 ? 17 : 31);
export function drawFight(c, w, h, t, outcome, stacked) {
  if (!sheet.naturalWidth) return;
  const late = outcome >= 2,
    giorno = outcome % 2 === 1;
  const finish = late ? 24.8 : 10.4;
  const end = t - finish;
  const time = t - 19;
  const erasedTime = late && time >= 0 && time < 5.8;
  const fade = ease(t * 2) * (1 - ease((t - duration(outcome) + 1.4) / 1.4));
  c.save();
  c.imageSmoothingEnabled = false;
  c.globalAlpha *= fade;
  if (erasedTime) erased(c, w, h, time, giorno);
  const unit = Math.min(w / 440, h / (stacked ? 1260 : 740), 2.6);
  const floor = h * (stacked ? 0.853 : 0.797);
  c.translate(w / 2, floor);
  c.scale(unit, unit);
  const approach = ease(t / 1.9);
  const base = 159 - 38 * approach;
  const transformed = late && t >= 12.5;
  const punch = ease(end / 0.75);
  const knock = ease((end - 1.08) / 0.88);
  const flight = Math.sin(knock * Math.PI);
  const dodge = t >= 10 ? 0 : Math.pow(Math.max(0, Math.sin(t * 3.1)), 4);
  const freeze = erasedTime && time > 0.45;
  // Diavolo slips behind the target. Requiem restores his previous position.
  const shift = late
    ? ease((time - 0.85) / 1.55) * (giorno ? 1 - ease((time - 2.8) / 1.65) : 1)
    : 0;
  let gx = -base,
    dx = base + 12 * dodge - 282 * shift;
  if (end > 0) {
    if (giorno) dx += knock * 56;
    else gx += (late ? 1 : -1) * knock * (late ? 228 : 58);
  }
  if (!late && !giorno && end > 0)
    dx -= 151 * punch * (1 - ease((end - 1.6) / 1.1));
  const bob = Math.sin((freeze ? 19.45 : t) * 5) * 1.3;
  shadow(c, gx);
  shadow(c, dx);
  if (t > 4 && t < 9.5) {
    for (let i = 1; i < 4; i++)
      sprite(c, 63, dx + i * 9, -4 * i, true, 1, 0.15);
    halo(c, dx, -51, 14, crimson, 0.7);
  }
  const gPose =
    t < 1.6
      ? seq(t, 7, [0, 1, 2, 3])
      : t < 2.8
        ? pose(t - 1.6, 6, [4, 5, 6, 7, 8, 11])
        : freeze
          ? 10
          : seq(t, 2, [8, 9, 10, 9, 16, 19, 20]);
  if (!giorno && end > 1.08) {
    sprite(c, 9, gx, -37 * flight, false, 1, 1, (late ? 1 : -1) * knock * 1.51);
  } else sprite(c, giorno && end > 1 ? 7 : gPose, gx, bob);
  if (late && t >= 10 && t < 12.5) {
    const u = t - 10;
    sprite(c, pose(u, 2.4, [61, 62, 64, 65, 66, 67]), dx, 0, true);
    if (u > 1.65) {
      const p = clamp((u - 1.65) / 0.81);
      sprite(
        c,
        p < 0.88 ? 68 : 69,
        dx + p * 62,
        -42 * (1 - p) - 28 * Math.sin(Math.PI * p),
        false,
        1,
        1,
        p * TAU,
      );
    }
    halo(c, dx, -32, 45, crimson, ease(u / 2) * 0.55);
  } else if (giorno && end > 1.08) {
    sprite(c, transformed ? 46 : 50, dx, -35 * flight, true, 1, 1, knock * 1.5);
  } else if (transformed) {
    if (shift > 0 && shift < 1)
      for (let i = 1; i <= 5; i++)
        sprite(
          c,
          79,
          dx + (time < 2.6 ? 1 : -1) * i * 15,
          -2,
          true,
          1,
          0.33 - i * 0.05,
        );
    const diavolo = erasedTime
      ? seq(t, 10, [38, 39, 40, 41, 42, 43])
      : t < 14
        ? pose(t - 12.5, 6, [52, 53, 54, 55, 56, 57, 58, 59, 60])
        : seq(t, 3, [73, 74, 75, 76, 82, 83]);
    sprite(c, diavolo, dx, bob, shift < 0.55);
  } else
    sprite(
      c,
      t < 1.7 ? seq(t, 5, [50, 51, 61]) : seq(t, 3, [61, 62, 63, 62]),
      dx,
      bob,
      true,
    );
  if (t < 3) {
    const p = ease((t - 1.6) / 1.4);
    sprite(c, seq(t, 10, [21, 22, 23]), gx + 75 * p, -12 * p, false, 1, p);
  } else if (t < 10 || (!late && end < 0)) {
    clash(c, t, false);
  } else if (late && t < 14.2) {
    sprite(c, 24, -64, -9 + bob);
    if (t > 12.5) {
      const u = ease((t - 12.5) / 1.2);
      halo(c, dx - 55 * u, -36, 54, crimson, 0.65 * u);
      sprite(c, 86, dx - 55 * u, -12 * u, true, 1, u);
    }
  } else if (late && t < 19) {
    clash(c, t, true);
  } else if (erasedTime) {
    const v = giorno ? ease((time - 2.6) / 1.2) : 0;
    sprite(c, 26, -32 - 32 * v, -10);
    sprite(c, 98, dx - 60 + 110 * shift, -7, shift < 0.55);
    if (v > 0) halo(c, -62, -38, 58, gold, v * 0.75);
  } else if (end >= 0) {
    const direction = giorno || late ? 1 : -1;
    const start = giorno ? -85 : late ? -192 : 85;
    const target = giorno ? 91 : late ? -145 : -91;
    const x =
      start +
      (target - start) * punch +
      (late && !giorno ? 58 * ease(end - 1.35) : 0);
    if (giorno) {
      halo(c, x, -37, 51, gold, 0.44);
      sprite(c, end < 1.4 ? seq(t, 18, [25, 26, 32]) : 24, x, -6 + bob);
    } else if (late)
      sprite(c, end < 1.4 ? seq(t, 14, [94, 95, 96]) : 86, x, -7);
    if (!late && !giorno && end < 1.38) {
      halo(c, x, -34, 39, crimson, 0.56);
      sprite(c, 72, x + 9, -36, true, 1.3);
    }
    if (end < 1.4)
      barrage(c, t, x + direction * 15, giorno ? gold : crimson, direction < 0);
    hit(
      c,
      target + direction * 25,
      -33,
      (end - 1.08) / 0.6,
      giorno ? gold : crimson,
    );
    if (end > 1.9) {
      const winner = giorno ? "Giorno" : late ? "Diavolo" : "Doppio";
      c.fillStyle = giorno ? gold : "#ffa4c3";
      c.textAlign = "center";
      c.font = "bold 13px system-ui";
      c.shadowColor = "#0b0925";
      c.shadowBlur = 5;
      c.fillText(winner + " wins", 0, -34);
    }
  }
  c.restore();
}

// Shuffle without replacement so all four outcomes play in each set.
let bag = [],
  round,
  elapsed = 0,
  previous;
export function battle(c, w, h, now, stacked) {
  if (!sheet.naturalWidth) return;
  if (previous !== undefined) elapsed += Math.min(0.1, now - previous);
  previous = now;
  if (round === undefined || elapsed >= duration(round)) {
    if (!bag.length) bag = [0, 1, 2, 3];
    round = bag.splice(Math.floor(Math.random() * bag.length), 1)[0];
    elapsed = 0;
  }
  drawFight(c, w, h, elapsed, round, stacked);
}
