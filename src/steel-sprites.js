// Packed strips by name: first tile and number of animation frames.
export const valentine = load("./valentine.png", {
  idle: [0, 4],
  run: [4, 6],
  dash: [10, 2],
  jump: [12, 5],
  guard: [17, 1],
  shield: [18, 1],
  charge: [19, 2],
  hurt: [21, 4],
  fall: [25, 6],
  flag: [31, 16],
  salute: [47, 4],
  partner: [51, 1],
  wait: [52, 2],
  jab: [54, 4],
  pistol: [58, 10],
  kick: [68, 4],
  sweep: [72, 4],
  call: [76, 4],
  reach: [80, 3],
  point: [83, 4],
  thrust: [87, 4],
  lower: [91, 4],
  strike: [95, 4],
  duck: [99, 4],
  low: [103, 4],
  aerial: [107, 8],
  dive: [115, 9],
  return: [124, 11],
  rush: [135, 3],
  punches: [138, 10],
  cast: [148, 11],
  sheet: [159, 6],
  emerge: [165, 10],
  turn: [175, 6],
  summon: [181, 1],
  gate: [182, 6],
  duo: [188, 1],
  seal: [189, 1],
  pull: [190, 8],
  cloth: [198, 2],
  launch: [200, 6],
  seam: [206, 3],
  recall: [209, 3],
  retreat: [212, 3],
  vanish: [215, 3],
  escort: [218, 1],
  sink: [219, 8],
  clones: [227, 13],
  upper: [240, 4],
  rise: [244, 4],
  land: [248, 4],
  slide: [252, 4],
  wrap: [256, 19],
  escape: [275, 17],
  fold: [292, 5],
  warp: [297, 13],
  spareRush: [310, 3],
  spareRun: [313, 4],
  spareWait: [317, 4],
  spareFlag: [321, 11],
  spareFold: [332, 6],
  color0: [338, 1],
  color1: [339, 1],
  color2: [340, 1],
  color3: [341, 1],
  color4: [342, 1],
  color5: [343, 1],
  color6: [344, 1],
  color7: [345, 1],
  color8: [346, 1],
  color9: [347, 1],
});
export const johnny = load("./johnny.png", {
  idle: [0, 4],
  mount: [4, 2],
  leap: [6, 4],
  roll: [10, 11],
  tumble: [21, 8],
  sky: [29, 8],
  fall: [37, 5],
  fire: [42, 7],
  crawl: [49, 7],
  aim: [56, 6],
  dive: [62, 7],
  point: [69, 7],
  flick: [76, 8],
  ride: [84, 5],
  volleys: [89, 11],
  portal: [100, 13],
  emerge: [113, 3],
  shock: [116, 7],
  brace: [123, 7],
  tea: [130, 5],
  horse: [135, 6],
  buck: [141, 2],
  slide: [143, 6],
  awaken: [149, 2],
  pose: [151, 7],
  grow: [158, 7],
  advance: [165, 8],
  barrage: [173, 9],
  fists: [182, 10],
  arc: [192, 4],
  nails: [196, 6],
  vortex: [202, 1],
  strike: [203, 8],
  crash: [211, 9],
  lose: [220, 9],
});
const width = 136,
  height = 96;
function load(path, strips) {
  const img = new Image();
  img.src = new URL(path, import.meta.url).href;
  return { img, strips };
}
// Coordinates are the ground anchor. Flipping keeps the stand and its user facing the same target.
export function actor(ctx, atlas, mirrored) {
  const { a, e, f } = ctx.getTransform();
  return (
    key,
    phase,
    x,
    y = 0,
    scale = 1,
    opacity = 1,
    flip = mirrored,
    angle = 0,
  ) => {
    if (opacity <= 0) return;
    const { img, strips } = atlas;
    const [start, count] = strips[key];
    const id =
      start + Math.floor(Math.max(0, Math.min(0.99999, phase)) * count);
    ctx.save();
    // Keep an identical sampling grid while moving, including at fractional DPI.
    // Filter only when shrinking, so the stacked view retains thin outlines.
    const ratio = a * scale;
    ctx.setTransform(1, 0, 0, 1, Math.round(e + x * a), Math.round(f + y * a));
    if (angle) ctx.rotate(angle);
    ctx.imageSmoothingEnabled = ratio < 0.96;
    ctx.scale(flip ? -ratio : ratio, ratio);
    ctx.globalAlpha *= opacity;
    ctx.drawImage(
      img,
      (id % 20) * width,
      Math.floor(id / 20) * height,
      width,
      height,
      -width / 2,
      2 - height,
      width,
      height,
    );
    ctx.restore();
  };
}
