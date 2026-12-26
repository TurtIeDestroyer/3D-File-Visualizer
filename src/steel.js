import { actor, johnny, valentine } from "./steel-sprites.js";
import { ease, hit, halo, say, shadow, drawFrom } from "./battle.js";
const blue = "#8febff",
  rose = "#ff79aa",
  gold = "#ffdc70",
  cyan = "#51ffdf";
const tau = 2 * Math.PI;
const clamp = (t) => Math.max(0, Math.min(1, t));
const phase = (t, a, b) => clamp((t - a) / (b - a));
const step = (t, a, b) => ease(phase(t, a, b));
const pulse = (t, a, b, r = 0.35) =>
  step(t, a, a + r) * (1 - step(t, b - r, b));
const loop = (t, period) => Math.max(0, t / period) % 1;
const moves = [
  "tracking",
  "crossfire",
  "mirror",
  "ambush",
  "wormhole",
  "parry",
  "barrage",
  "vanishing",
  "sweep",
  "stampede",
  "reload",
];
const deck = [],
  endings = [];
let current,
  elapsed = 0,
  previous;
export function resetSteel() {
  current = previous = undefined;
  elapsed = 0;
}
export function deal() {
  const exchanges = [];
  for (let i = 0; i < 4; i++) exchanges.push(drawFrom(deck, moves, exchanges));
  return {
    exchanges,
    ending: drawFrom(endings, [0, 1, 2, 3]),
    tempo: 0.94 + Math.random() * 0.12,
    variant: Math.floor(Math.random() * 60),
  };
}
export function steelBattle(c, w, h, now, stacked, onRound, alternate) {
  if (!johnny.img.naturalWidth || !valentine.img.naturalWidth) return;
  if (previous !== undefined)
    elapsed += Math.min(0.1, now - previous) * current.tempo;
  previous = now;
  if (!current || elapsed >= 34) {
    if (current && alternate) return true;
    current = deal();
    elapsed = 0;
    onRound();
  }
  drawSteel(c, w, h, elapsed, stacked, current);
}
function spin(c, x, y, r, t, color, hole = false) {
  if (r < 0.1) return;
  c.save();
  c.translate(x, y);
  if (hole) {
    c.scale(1, 0.48);
    c.fillStyle = "#0a0824";
    c.beginPath();
    c.arc(0, 0, r, 0, tau);
    c.fill();
  }
  c.rotate(t * 6);
  for (let i = 0; i < 3; i++) {
    c.beginPath();
    c.strokeStyle = i === 1 ? "#ffffdd" : color;
    c.lineWidth = 1.6;
    c.arc(0, 0, r * (1 - i * 0.23), i * 2, i * 2 + 4.4);
    c.stroke();
  }
  c.restore();
}
function shot(c, j, p, x, y, to, ty, t) {
  if (p <= 0 || p >= 1) return;
  const xx = x + (to - x) * p,
    yy = y + (ty - y) * p;
  for (let i = 1; i <= 5; i++)
    j(
      "nails",
      loop(t, 0.25),
      xx - i * (to - x) * 0.022,
      yy + 4 - i * (ty - y) * 0.022,
      0.8,
      0.54 - i * 0.09,
    );
  j("nails", loop(t, 0.25), xx, yy + 4);
  spin(c, xx, yy, 7, t, gold);
}
function barrier(c, x, t, p, gap = 0) {
  if (p <= 0) return;
  c.save();
  c.globalAlpha *= p;
  halo(c, x, -35, 70, gold, 0.4);
  for (let i = -6; i <= 6; i++) {
    const h = 93 + 7 * Math.cos(i * 8 + t * 4);
    const shift = gap * (i < 0 ? -1 : 1);
    c.fillStyle = i % 3 ? "#ffd748ad" : "#fffee7";
    c.fillRect(x + shift + i * 2 + 3 * Math.sin(t * 5 + i), -h, 1.3, h + 2);
    c.fillRect(x + shift + i * 4, -((i * 73 + 1000 + t * 50) % 99), 1.6, 6);
  }
  c.restore();
}
// Saddle offsets follow the six gallop poses. The rider's hands and feet
// move with the saddle instead of following a separate vertical cycle.
const saddle = [
  [4, -33],
  [5, -36],
  [5, -37],
  [4, -37],
  [3, -36],
  [4, -34],
];
function ride(c, j, x, t, opacity = 1) {
  const p = loop(t, 0.62);
  const [dx, dy] = saddle[Math.floor(p * saddle.length)];
  shadow(c, x, 2);
  j("horse", p, x, 0, 0.84, opacity);
  j("ride", loop(t, 1.1), x + dx, dy + 22, 0.86, opacity);
  for (let i = 0; i < 6; i++) {
    const d = loop(t + i * 0.11, 0.72);
    c.fillStyle = "#f9c57480";
    c.fillRect(x - 31 - 34 * d, -12 * Math.sin(d * 3.14), 4 * (1 - d), 2);
  }
}
function fistRain(j, x, t) {
  for (let i = 0; i < 6; i++) {
    const p = loop(t + i * 0.08, 0.42);
    j(
      "fists",
      p,
      x + p * 45,
      -15 - 29 * loop(i * 0.37 + t, 0.87),
      0.86,
      1 - p * 0.45,
    );
  }
}
function encounter(c, j, v, move, u, seed) {
  const p = loop(u, 0.68),
    bob = 2 * Math.sin(u * 6);
  let x = -119,
    y = 119;
  const speak = (who, line, level = -61) =>
    say(c, who ? y : x, level, line, who ? rose : blue);
  const idle = () => j("idle", p, x);
  const clipped = phase(u, 1.65, 2.25);
  const recoil = pulse(u, 1.65, 3, 0.4);
  const dash = pulse(u, 0.4, 3.98, 0.8);
  const answer = (a, b) => (seed % 2 ? a : b);
  switch (move) {
    case "tracking": {
      const path = step(u, 1.16, 2.92);
      y += 30 * path - 35 * step(u, 3.1, 4.1);
      j("fire", phase(u, 0.3, 1.35), x);
      shot(c, j, phase(u, 0.68, 1.16), x + 27, -36, -23, -2, u);
      spin(c, -23 + path * 169, -3, pulse(u, 1.1, 3.35) * 17, u, rose, true);
      v(
        u < 1.6 ? "idle" : u < 2.9 ? "run" : "hurt",
        u < 2.9 ? p : phase(u, 2.89, 3.65),
        y,
        -Math.sin(Math.PI * step(u, 2.85, 3.7)) * 17,
        1,
        1,
        u < 1.6 || u > 2.9,
      );
      hit(c, 147, -11, (u - 2.9) / 0.6, gold);
      if (u < 1.4) speak(0, answer("Tusk! ACT 2!", "Keep spinning!"));
      else speak(1, answer("It follows me?!", "Even on the ground?"));
      break;
    }
    case "crossfire": {
      // Valentine draws a pistol as Johnny rolls clear and returns fire.
      x -= 39 * pulse(u, 0.8, 2.85, 0.62);
      // Two tiles on the pistol strip are isolated muzzle flashes.
      const fire = phase(u, 0, 2.34);
      const tile = Math.floor(fire * 10);
      if (tile === 4 || tile === 6) v("pistol", 0.25, y - 12);
      v(
        u < 2.34 ? "pistol" : u < 3.36 ? "hurt" : "guard",
        u < 2.34 ? fire : phase(u, 2.34, 3.36),
        y +
          22 * pulse(u, 2.34, 3.9) -
          ([0, 0, 12, 10, 49, 21, 49, 12, 0, 0][tile] || 0),
        tile === 4 || tile === 6 ? -35 : 0,
      );
      for (let i = 0; i < 3; i++) {
        const a = phase(u, 0.69 + i * 0.22, 1.24 + i * 0.22);
        if (a > 0 && a < 1) {
          c.fillStyle = gold;
          c.fillRect(y - 30 - 240 * a, -35 + i * 4, 17, 2);
        }
      }
      j(
        u < 0.77 ? "idle" : u < 1.78 ? "roll" : "point",
        u < 0.77 ? p : u < 1.78 ? phase(u, 0.77, 1.78) : phase(u, 1.78, 2.71),
        x,
      );
      shot(c, j, phase(u, 2, 2.42), x + 22, -32, y, -33, u);
      hit(c, y, -33, (u - 2.42) * 2, rose);
      speak(
        u < 1.66,
        u < 1.66 ? "One more shot." : answer("Missed me.", "My turn."),
      );
      break;
    }
    case "mirror": {
      // D4C can bring alternate Valentines through a folded flag.
      const gate = pulse(u, 0.35, 3.74, 0.65);
      v("cast", phase(u, 0, 1.56), y);
      v("sheet", phase(u, 0.63, 1.68), 42, 0, 1, pulse(u, 0.63, 2.1));
      for (let i = 0; i < 5; i++) {
        const xx = y - (i + 1) * 31 * gate;
        v("color" + ((i + seed) % 10), 0, xx, 0, 0.9, gate * 0.82);
      }
      v("clones", phase(u, 1, 3.4), y - 194 * gate, 0, 1, gate);
      v("emerge", phase(u, 2.6, 3.9), y - 65, 0, 1, pulse(u, 2.6, 4.2));
      j("brace", phase(u, 0.9, 2.4), x - 14 * gate);
      spin(c, y - 194 * gate, -3, 18 * gate, u, blue, true);
      speak(
        u < 1.95,
        u < 1.95 ? "Another me." : answer("Which one?!", "Parallel worlds…"),
      );
      break;
    }
    case "ambush": {
      const approach = pulse(u, 0.35, 3.95, 0.85);
      y -= 139 * approach;
      v(
        u < 1 ? "jump" : u < 2.6 ? "aerial" : "land",
        u < 1 ? u : u < 2.6 ? phase(u, 1, 2.6) : phase(u, 2.6, 3.8),
        y,
        -32 * Math.sin(Math.PI * step(u, 0.48, 2.7)),
      );
      v(
        "dive",
        phase(u, 0.77, 2.6),
        y - 53,
        -29 + 26 * ease(u - 1),
        0.94,
        pulse(u, 0.66, 3),
      );
      j(
        u < 1.65 ? "aim" : "tumble",
        u < 1.65 ? phase(u, 0.55, 1.6) : phase(u, 1.65, 3.38),
        x - 35 * recoil,
        -22 * Math.sin(clipped * Math.PI),
      );
      hit(c, x, -35, (u - 1.65) * 2, cyan);
      if (u < 1.2) speak(1, "D4C!", -77);
      else if (u > 2.55) speak(0, "From above?!");
      break;
    }
    case "wormhole": {
      const enter = step(u, 1.15, 1.62),
        exit = step(u, 2.1, 2.83);
      const hidden = enter - exit;
      x += 135 * pulse(u, 1.65, 3.99, 0.53);
      spin(c, -119, -3, pulse(u, 0.25, 2.16) * 24, u, rose, true);
      spin(c, 16, -3, pulse(u, 1.62, 3.5) * 24, u, rose, true);
      j(
        u < 2 ? "portal" : u < 2.73 ? "emerge" : "flick",
        u < 2 ? phase(u, 0.2, 1.43) : u < 2.73 ? exit : phase(u, 2.73, 3.6),
        x,
        0,
        1 - hidden,
        1 - hidden,
      );
      v("point", phase(u, 0.32, 1.6), y);
      v(
        "thrust",
        phase(u, 0.55, 1.88),
        y - 202 * pulse(u, 0.35, 2.43, 0.88),
        -6 + bob,
        1,
        pulse(u, 0.1, 2.8),
      );
      shot(c, j, phase(u, 2.97, 3.35), x + 21, -28, y, -31, u);
      hit(c, y, -31, (u - 3.35) * 2, gold);
      if (u < 1) speak(0, "ACT 3!");
      else if (u < 2.28) speak(1, "Where is he?");
      else if (u > 2.6) speak(0, "Right here.");
      break;
    }
    case "parry": {
      y -= 80 * dash;
      v(
        u < 1.64 ? "guard" : u < 2.6 ? "jab" : "kick",
        u < 1.64 ? p : u < 2.6 ? phase(u, 1.64, 2.6) : phase(u, 2.6, 3.68),
        y,
      );
      v("shield", p, y - 34, -4, 1, pulse(u, 0, 2.05));
      j("volleys", phase(u, 0, 2.33), x);
      j("arc", loop(u, 0.73), x + 94 * dash, -5, 1, pulse(u, 1.32, 3.84));
      for (let i = 0; i < 3; i++) {
        shot(
          c,
          j,
          phase(u, 0.32 + i * 0.34, 0.93 + i * 0.34),
          x + 20,
          -30,
          y - 34,
          -26,
          u,
        );
        hit(c, y - 34, -26, (u - 0.93 - i * 0.34) * 3, blue);
      }
      hit(c, -2, -29, (u - 2.8) * 1.8, gold);
      speak(u > 1.3, u < 1.3 ? "Three nails!" : "Too predictable.");
      break;
    }
    case "barrage": {
      idle();
      v("rush", loop(u, 0.56), y);
      const punch = loop(u, 0.92);
      if (punch >= 0.2 && punch < 0.7)
        v("reach", 0.68, y - 37 - 22 * dash, -7 + bob);
      v("punches", punch, y - 44 - 39 * dash, -7 + bob);
      j("barrage", loop(u, 0.87), x + 49 + 32 * dash, -5 - bob, 0.92);
      if (u > 0.84 && u < 3.41) {
        fistRain(j, -48, u);
        hit(
          c,
          0,
          -34 + Math.sin(u * 22) * 10,
          loop(u, 0.25),
          Math.floor(u * 4) % 2 ? blue : rose,
        );
      }
      speak(u < 1.75, u < 1.75 ? "Dirty Deeds!" : "ORA ORA ORA!");
      break;
    }
    case "vanishing": {
      const disappear = pulse(u, 0.82, 3.4, 0.75);
      v("vanish", phase(u, 0, 0.72), y, 0, 1, 1 - step(u, 0.5, 0.75));
      v("sink", phase(u, 0.68, 1.64), y, 0, 1, pulse(u, 0.5, 1.86, 0.17));
      v("escort", p, y - 165 * disappear, -6, 1, pulse(u, 0.34, 2.81));
      v(
        "warp",
        1 - phase(u, 2.4, 3.8),
        y - 144 * disappear,
        0,
        1,
        step(u, 2.38, 2.6),
      );
      j("sky", phase(u, 0, 1.87), x);
      shot(c, j, phase(u, 0.6, 1.6), x + 10, -46, y, -9, u);
      v("gate", loop(u, 0.7), y, -2, 1, disappear);
      v("fold", phase(u, 1.66, 2.52), y, 0, 1, pulse(u, 1.55, 2.73, 0.14));
      if (u < 1) speak(1, "Between surfaces!");
      else speak(0, answer("Another world…", "He slipped away!"));
      break;
    }
    case "sweep": {
      const lunge = pulse(u, 0.26, 3.92, 0.96);
      y -= 116 * lunge;
      const n = Math.min(2, Math.floor(u / 1.4));
      v(["duck", "sweep", "lower"][n], loop(u, 1.4), y);
      v(["low", "strike", "upper"][n], loop(u, 1.4), y - 74 * lunge, -4 + bob);
      j(
        u < 1.5 ? "crawl" : u < 2.5 ? "slide" : "leap",
        u < 1.5 ? u / 1.5 : u < 2.5 ? u - 1.5 : phase(u, 2.5, 4),
        x - 18 * recoil,
        -26 * Math.sin(Math.PI * step(u, 2.65, 3.75)),
      );
      hit(c, -108, -15, (u - 1.6) * 2, rose);
      if (u < 1.4) speak(1, "D4C, now!");
      else if (u < 2.8) speak(0, "Too close!");
      break;
    }
    case "reload": {
      // Chamomile helps Johnny regrow his ammunition.
      if (u < 1.6) {
        v("spareWait", p, y);
        j("tea", phase(u, 0, 1.6), x);
        halo(c, x + 11, -27, 24, gold, pulse(u, 0, 1.6));
        speak(0, "Chamomile…");
      } else {
        v("charge", p, y);
        v(
          "reach",
          phase(u, 1.65, 2.74),
          y - 191 * pulse(u, 1.65, 3.8, 0.89),
          -3,
        );
        j("shock", phase(u, 2.3, 3.98), x - 29 * pulse(u, 2.55, 4.2));
        hit(c, x, -32, (u - 2.57) * 2, cyan);
        speak(1, "No time for tea!");
      }
      break;
    }
    case "stampede": {
      const lunge = pulse(u, 0, 4, 0.9);
      // Leave space between the horse's nose, the impact and D4C's leading fist.
      x += 43 * lunge;
      if (u < 2.86) ride(c, j, x, u);
      else
        j(
          "horse",
          loop(u, 0.62),
          x + 112 * step(u, 2.86, 4.2),
          0,
          0.84,
          1 - step(u, 2.86, 3.8),
        );
      v(
        u < 1 ? "spareRun" : u < 2.88 ? "call" : "slide",
        u < 1 ? p : u < 2.88 ? phase(u, 1, 2.88) : phase(u, 2.88, 4.12),
        y + 31 * recoil,
      );
      v(
        u < 2 ? "reach" : "spareRush",
        u < 2 ? phase(u, 0.87, 2) : phase(u, 2, 3.6),
        y - 38 - 47 * dash,
        -3,
        1,
        pulse(u, 0.42, 3.94),
      );
      shot(c, j, phase(u, 1, 1.66), x + 17, -55, 2, -33, u);
      if (u > 2.86)
        j(
          "dive",
          phase(u, 2.86, 4.17),
          x,
          -27 * (1 - step(u, 2.86, 3.66)),
          0.9,
        );
      hit(c, 2, -33, (u - 1.66) * 2, gold);
      speak(1, answer("Stop that horse!", "Break his rhythm!"));
      break;
    }
  }
}
// The first two outcomes deny Johnny a clean rotation. Once ACT4 lands,
// changing dimensions can no longer save Valentine.
function loveTrain(c, j, v, t, outcome) {
  const p = loop(t, 0.65),
    x = -118,
    y = 120;
  const charged = outcome >= 2;
  const gallop = step(t, 2, 3.8);
  const wall = pulse(t, 0.36, 9.98, 0.65);
  const opening = charged ? step(t, 6.32, 7.46) : 0;
  barrier(c, 61, t, wall, opening * 42);
  if (t < 5.2) {
    v(t < 1.6 ? "return" : "wait", t < 1.6 ? t / 1.6 : p, y);
    v("summon", 0, y - 33, -3 + Math.sin(t * 6) * 2, 0.9, step(t, 0, 0.7));
    j("aim", phase(t, 0, 1.3), x, 0, 1, 1 - gallop);
    shot(c, j, phase(t, 0.68, 1.33), x + 27, -35, 60, -31, t);
    hit(c, 61, -31, (t - 1.33) * 2, gold);
    // Misfortune leaves the battlefield along another trajectory.
    shot(c, j, phase(t, 1.33, 2), 61, -31, 214, -85, t);
    if (t > 2) ride(c, j, -185 + 81 * gallop, t, gallop);
    if (t < 1.7) say(c, y, -64, "D4C! Love Train!", rose);
    else if (t < 3.3) say(c, x, -59, "It bent away!", blue);
    else say(c, y, -65, charged ? "That rhythm…" : "I took the napkin.", rose);
    if (t > 3.32) {
      const r = phase(t, 3.32, 5.2);
      c.strokeStyle = gold;
      c.lineWidth = 1.5;
      c.strokeRect(-152, -62, 91, 56);
      spin(c, -103, -35, r * 26, t, gold);
      if (charged) j("grow", 0.65 * r, -17, -6, 0.88, r);
    }
    return;
  }
  const u = t - 5.2;
  if (!charged) {
    const attack = pulse(u, 0.25, 3.49, 0.84);
    const knockout = step(u, 1.75, 3.6);
    const rider = x + (outcome === 0 ? 62 : -26) * knockout;
    if (outcome === 0) {
      // Flag substitution: the real Valentine appears behind the saddle.
      v("wrap", phase(u, 0, 1.64), y, 0, 1, 1 - step(u, 1.25, 1.73));
      v("spareFlag", phase(u, 0.46, 1.87), -178, 0, 1, pulse(u, 0.46, 2));
      v(
        "spareFold",
        phase(u, 1.87, 2.52),
        -178,
        0,
        1,
        pulse(u, 1.71, 2.7, 0.16),
      );
      v(
        "rise",
        phase(u, 1, 2.04),
        -175,
        0,
        1,
        pulse(u, 0.85, 3.76, 0.42),
        false,
      );
      v("flag", phase(u, 3.23, 4.74), y, 0, 1, step(u, 3, 3.41));
      v("punches", loop(u, 0.94), -145, -9, 0.92, attack, false);
    } else {
      v("lower", phase(u, 0, 1.2), y);
      v("launch", phase(u, 0.28, 2.5), y - 205 * attack, -3, 1, attack);
      v("seam", phase(u, 0.5, 2.23), y - 89 * attack, -1, 1, attack);
      v("cloth", phase(u, 0.35, 1.23), x + 61, -1, 1, attack);
    }
    if (u < 1.82) ride(c, j, x, u);
    else {
      j(
        "buck",
        phase(u, 1.82, 2.74),
        x + 45 * knockout,
        0,
        0.86,
        1 - step(u, 2.36, 3.29),
      );
      j(
        u < 3.1 ? "crash" : outcome === 0 ? "fall" : "lose",
        u < 3.1 ? phase(u, 1.82, 3.1) : phase(u, 3.1, 4.3),
        rider,
        -38 * Math.sin(knockout * Math.PI),
      );
    }
    hit(c, x, -40, (u - 1.8) * 1.8, cyan);
    if (u < 1.52)
      say(c, y, -64, outcome ? "No Golden Spin!" : "Look behind you.", rose);
    else if (u > 2.9) say(c, -123, -55, "Slow Dancer!", blue);
    return;
  }
  // Either a perfect stride or a kick transfers the horse's rotation.
  if (u < 1.4) {
    if (outcome === 2) ride(c, j, x, u);
    else if (u > 0.82) j("awaken", phase(u, 0.82, 1.4), x, 0);
    else {
      j("buck", phase(u, 0, 0.8), x + 42, 0, 0.83);
      j(
        "leap",
        phase(u, 0.2, 0.82),
        x - 14,
        -30 * Math.sin(Math.PI * step(u, 0.15, 0.84)),
      );
      hit(c, x, -9, (u - 0.32) * 2, gold);
    }
  } else j("idle", p, x);
  spin(c, x + 12, -33, 29 * (1 - step(u, 1.4, 2.34)), t, gold);
  const path = step(u, 0.45, 2.38);
  const escape = outcome === 3 ? step(u, 3.05, 3.25) : 0;
  v(
    u < 2.2 ? "guard" : "hurt",
    phase(u, 2.22, 3.17),
    y + 28 * step(u, 2.22, 3.4),
    0,
    1,
    1 - escape,
  );
  v("shield", p, y - 34, -4, 1, 1 - step(u, 2.19, 2.58));
  const punch = loop(u, 0.73);
  const tx = -34 + 104 * path - 72 * step(u, 3.21, 4.38);
  if (u >= 2.33 && punch >= 0.75 && punch < 0.875)
    j("strike", 0.62, tx, -7, 0.89);
  j(
    u < 1.29 ? "grow" : u < 2.33 ? "advance" : "strike",
    u < 1.29 ? u / 1.29 : u < 2.33 ? phase(u, 1.29, 2.33) : punch,
    tx,
    u >= 2.33 && punch >= 0.75 && punch < 0.875 ? -32 : -7,
    0.89,
  );
  if (u > 1.92 && u < 3.35) {
    fistRain(j, 81, u);
    hit(c, 118, -34 + Math.sin(t * 20) * 12, loop(u, 0.21), gold);
  }
  if (u < 1.45) say(c, y, -67, "The wall…?!", rose);
  else if (u < 3.15) say(c, x, -63, "TUSK! ACT 4!", blue);
  else {
    const d = phase(u, 3.15, 4.8);
    spin(c, 145, -31, 36, u * 2, rose);
    if (outcome === 3) v("escape", d, 145, 0, 1, escape);
    else v("gate", d, 145, -10, 1.1, 0.3);
    j(
      "vortex",
      0,
      145 + 36 * Math.cos(u * 6),
      -27 + 36 * Math.sin(u * 6),
      0.64,
      0.9,
      false,
      u * 9,
    );
    say(c, x, -63, "Infinite Rotation!", blue);
  }
}
function victory(c, j, v, u, n) {
  const p = step(u, 0, 0.76),
    won = n >= 2;
  if (won) {
    const fade = 1 - step(u, 0.5, 2.15);
    spin(c, 131, -4, 30 * fade, u, gold, true);
    v(n === 2 ? "fall" : "sink", phase(u, 0, 1.75), 131, 0, 1, fade);
    j("pose", phase(u, 0, 2.3), -98);
    if (n === 2) j("grow", 0.34, -157, -5 + 2 * Math.sin(u * 4), 0.92, p);
    else {
      j("horse", 0.4, -164, -1, 0.7, p);
      spin(c, -113, -32, 23 * (1 - p), u, gold);
    }
    say(
      c,
      -108,
      -62,
      n === 2 ? "Thank you, Gyro." : "We did it, partner.",
      blue,
    );
  } else {
    j("lose", 1, -143);
    const x = 103;
    if (n === 0) {
      v("pull", phase(u, 0, 1.2), x, 0, 1, 1 - step(u, 0.98, 1.36));
      v("duo", 0, x, 0, 0.84, pulse(u, 1, 2.26, 0.4));
      const separate = step(u, 1.9, 2.4);
      v("partner", 0, x + 33 * separate, -3, 0.9, separate);
      v("idle", loop(u, 0.7), x, 0, 1, separate);
      v("seal", 0, x + 60, -9, 0.83, p * (1 - separate));
    } else {
      v(u < 1.4 ? "recall" : "salute", u < 1.4 ? u / 1.4 : loop(u, 0.94), x);
      v(
        u < 1.4 ? "retreat" : "partner",
        u < 1.4 ? u / 1.4 : 0,
        x + 39,
        -6 + Math.sin(u * 4) * 2,
      );
    }
    say(c, x, -69, n ? "My heart is clear." : "For my country.", rose);
  }
  c.save();
  c.textAlign = "center";
  c.lineJoin = "round";
  c.font = "900 14px system-ui";
  c.lineWidth = 4;
  const title = won ? "Johnny wins" : "Valentine wins";
  c.strokeStyle = "#160b20";
  c.fillStyle = won ? blue : rose;
  c.strokeText(title, 0, -24);
  c.fillText(title, 0, -24);
  c.restore();
}
export function drawSteel(c, w, h, t, stacked, plan) {
  const { ending, exchanges, variant } = plan;
  c.save();
  c.imageSmoothingEnabled = false;
  const unit = Math.min(w / 452, h / (stacked ? 1160 : 752), 2.6);
  c.translate(w * 0.5, h * (stacked ? 0.875 : 0.813));
  c.scale(unit, unit);
  c.globalAlpha *= step(t, 0, 0.46) * (1 - step(t, 33, 34));
  const j = actor(c, johnny, false),
    v = actor(c, valentine, true);
  if (t < 3.2) {
    const x = -185 + 66 * step(t, 0, 1.62),
      y = -x;
    ride(c, j, x, t, 1 - step(t, 1.42, 2.24));
    j("mount", phase(t, 1.36, 2.24), x, 0, 1, step(t, 1.36, 1.91));
    v(
      t < 1.64 ? "flag" : t < 2.18 ? "dash" : "turn",
      t < 1.64 ? t / 1.64 : t < 2.18 ? loop(t, 0.27) : phase(t, 2.18, 3.18),
      y,
    );
    if (t < 1.58)
      say(c, y, -70, variant % 2 ? "Welcome, Joestar." : "Mr. Joestar…", rose);
    else say(c, x, -63, variant % 2 ? "Where is Gyro?" : "Valentine!", blue);
  } else if (t < 20) {
    const i = Math.min(3, Math.floor((t - 3.2) / 4.2));
    encounter(c, j, v, exchanges[i], t - 3.2 - i * 4.2, variant + i);
  } else if (t < 30) loveTrain(c, j, v, t - 20, ending);
  else victory(c, j, v, t - 30, ending);
  c.restore();
}
