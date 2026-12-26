// Small original effect sprites. Each map is rasterized just once at native resolution.
const colors = {
  k: "#1a102c",
  w: "#fff3ce",
  y: "#ffce4d",
  o: "#d76421",
  g: "#23904d",
  l: "#a8ef4a",
  d: "#144343",
  p: "#fd6099",
  r: "#bd1847",
  b: "#662054",
  a: "#9281bd",
  s: "#433261",
  c: "#a4f6e2",
  v: "#5534a3",
  h: "#efa771",
  m: "#cf4099",
};
const maps = {
  frog: [
    "..kkk...kkk..",
    ".klwlkkklwlk.",
    ".klkklllkkgk.",
    "klgllllllllgk",
    "kgkkkkkkkkkgk",
    ".kgwwwwwwwgk.",
    "kgklgyyyglkgk",
    "kkkglllllgkkk",
    ".kgkgggggkgk.",
    "kkk.kkkkk.kkk",
  ],
  frogTalk: [
    "..kkk...kkk..",
    ".klwlkkklwlk.",
    ".klkklllkkgk.",
    "kllllllllllgk",
    "kgkkkkkkkkkgk",
    ".kgrrrrrrrgk.",
    "kgkwwwwwwwkgk",
    "kkkglyyylgkkk",
    ".kgkgggggkgk.",
    "kkk.kkkkk.kkk",
  ],
  rock: ["..kkk..", ".kwwak.", "kwaaask", "kassssk", ".ksssk.", "..kkk.."],
  scorpion: [
    "...kkkk..........",
    "..kyyyok.........",
    ".kyok.kyk........",
    "kyok...ko........",
    "kok.....k...kk..k",
    "kok........kyykkk",
    ".kok..kkk.kkook..",
    "..kkkkyyyooykk...",
    "...koyoyoyookkk..",
    "....kkkokkkkyykkk",
    "....k.k.k.k.kk..k",
    "...k.k.k..k......",
  ],
  leaf: ["....kk", "..kllk", ".klggk", "klggk.", "kgkk..", "kk...."],
  rose: [
    "..kk.kk..",
    ".krrkrpk.",
    "krppprprk",
    "kprkrprrk",
    ".krrprrk.",
    "..krrrk..",
    "kgkkgkkgk",
    ".kglglgk.",
    "...kgk...",
  ],
  bug: [
    "....k.k....",
    "...kkkkk...",
    "..krwkprk..",
    ".kprrkrrrk.",
    "kprkpkpkrbk",
    "krppkkpprbk",
    "krkrpkrkrbk",
    ".krrrkrrbk.",
    "..kkkbkkk..",
  ],
  wing: [
    "kk......",
    "kykk..kk",
    "kowykkok",
    ".koyyok.",
    "..kkok..",
    "..kokkk.",
    ".kykywok",
    ".kk.kkk.",
  ],
  eye: [
    ".....kkk.....",
    "...kkprpkk...",
    "..kppwywrpk..",
    ".kkwwykywwkk.",
    "kprwwykywwrpk",
    ".kkwwykywwkk.",
    "..krrwywrrk..",
    "...kkrrrkk...",
    ".....kkk.....",
  ],
  snake: [
    "..kkkkk..",
    ".klwlllk.",
    "kglkkgllk",
    "kgggggggk",
    ".kkkkkkk.",
    "...kgk...",
    "..kglk...",
  ],
  fist: [
    "....kkkkk...",
    "...kywywykk.",
    "kkkkyyyyyyok",
    "wwyyooyoyyok",
    "oooykyyyookk",
    "kkkkywwyok..",
    "....kkkkk...",
  ],
  // Extra sleeve and grip overlays for the phone, casting and wind-up poses.
  sleeve: [
    ".kkk...",
    "kavvk..",
    "kvvvk..",
    ".kvvsk.",
    ".kavvsk",
    "..kvvsk",
    "...kkk.",
  ],
  hand: [".kkk.", "kwwhk", "khhhk", ".khk.", "..k.."],
  crown: ["k...k...k", "ky.kyk.yk", "kykywykyk", ".kyyyyyk.", ".kkkkkkk."],
};
const cache = new Map();
export function pixel(c, key, x, y, size = 1, angle = 0, mirror = false) {
  let tile = cache.get(key);
  if (!tile) {
    const rows = maps[key];
    tile = document.createElement("canvas");
    tile.width = Math.max(...rows.map((row) => row.length));
    tile.height = rows.length;
    const ctx = tile.getContext("2d");
    rows.forEach((row, j) =>
      [...row].forEach((v, i) => {
        if (v !== ".") {
          ctx.fillStyle = colors[v];
          ctx.fillRect(i, j, 1, 1);
        }
      }),
    );
    cache.set(key, tile);
  }
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.rotate(angle);
  c.scale(mirror ? -size : size, size);
  c.drawImage(tile, -Math.floor(tile.width / 2), -Math.floor(tile.height / 2));
  c.restore();
}
export function frogCall(c, x, y, t) {
  const lift = Math.min(1, t * 3),
    talk = Math.floor(t * 8) % 2;
  c.save();
  c.translate(x, y);
  for (let i = 0; i < 4; i++)
    pixel(c, "sleeve", -9 - i, -29 - i * lift * 4, 1, -0.35);
  pixel(c, "hand", -13, -30 - 13 * lift, 1.3);
  pixel(
    c,
    talk ? "frogTalk" : "frog",
    -12,
    -34 - 14 * lift + talk,
    1.3,
    -0.24,
    true,
  );
  for (let i = 0; i < 2; i++) {
    c.strokeStyle = "#c1ff92";
    c.lineWidth = 1.3;
    c.beginPath();
    c.arc(-13, -47, 13 + i * 5 + talk * 2, 2.9, 4);
    c.stroke();
  }
  c.restore();
}
export function butterfly(c, x, y, t, s = 1) {
  const flap = 0.22 + 0.78 * Math.abs(Math.sin(t * 13));
  c.save();
  c.translate(x, y);
  c.scale(flap * s, s);
  pixel(c, "wing", -4, 0);
  pixel(c, "wing", 4, 0, 1, 0, true);
  c.fillStyle = "#402055";
  c.fillRect(-1, -3, 2, 7);
  c.restore();
}
export function tree(c, x, height, t) {
  if (height <= 0) return;
  c.save();
  c.translate(x, 0);
  c.scale(1, height);
  // Forked trunk with lit bark, branches and a wind-tossed crown.
  for (const [color, width] of [
    ["#24132d", 12],
    ["#99502c", 8],
    ["#ed9946", 3],
  ]) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(-2, 1);
    c.lineTo(3, -23);
    c.lineTo(-2, -39);
    c.lineTo(1, -59);
    c.stroke();
    c.lineWidth = width * 0.47;
    for (const sign of [-1, 1]) {
      c.beginPath();
      c.moveTo(1, -26);
      c.lineTo(sign * 16, -37);
      c.lineTo(sign * 22, -51);
      c.stroke();
    }
  }
  for (let j = 0; j < 13; j++) {
    const px = Math.round(27 * Math.sin(j * 2.4) + 2 * Math.sin(t * 6 + j)),
      py = -46 - Math.round(Math.cos(j * 2.4) * 7 + j * 0.8);
    for (const [col, dy, r] of [
      ["#102e39", 4, 12],
      ["#167852", 1, 11],
      ["#50b845", -3, 9],
      ["#c2f460", -7, 5],
    ]) {
      c.fillStyle = col;
      c.fillRect(px - r, py + dy - 5, 2 * r, 10);
      c.fillRect(px - r * 0.6, py + dy - 8, r * 1.2, 15);
    }
    if (j % 3 === 0) pixel(c, "rose", px, py - 5, 0.9);
  }
  c.restore();
}
