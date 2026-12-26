// Convert the local green-screen sheet to an atlas with 80px cells.
// Only the cropped animation frames are retained in the app's local storage.
export async function makeAtlas(file) {
  if (
    !["image/webp", "image/png", "image/jpeg"].includes(file.type) ||
    file.size > 8000000
  )
    throw Error("Choose a WebP, PNG or JPEG under 8 MB.");
  const sheet = new Image();
  const url = URL.createObjectURL(file);
  try {
    sheet.src = url;
    await sheet.decode();
  } finally {
    URL.revokeObjectURL(url);
  }
  if (sheet.naturalWidth !== 1038 || sheet.naturalHeight !== 1232)
    throw Error("Choose the original 1038 × 1232 green sprite sheet.");
  const c = document.createElement("canvas"),
    g = c.getContext("2d");
  c.width = 800;
  c.height = 880;
  const frames = [];
  function row(top, bottom, ...bounds) {
    for (let i = 1; i < bounds.length; i++)
      frames.push([
        bounds[i - 1],
        top,
        bounds[i] - bounds[i - 1],
        bottom - top,
      ]);
  }
  row(13, 79, 10, 45, 79, 116, 157); // 0
  row(117, 192, 10, 45, 77, 107, 148, 193, 236); //4
  row(128, 192, 279, 325, 370, 422, 463, 532, 595); //10
  row(212, 281, 425, 469, 513, 545, 586, 621); //16
  row(291, 361, 20, 62, 107, 161); //21
  row(369, 447, 14, 62, 119, 180); //24
  row(451, 519, 14, 56, 95, 156, 217, 257); //27
  row(448, 519, 327, 385); //32
  row(452, 522, 710, 756, 818, 880, 950, 1016); //33
  row(575, 645, 12, 56, 104, 151, 197, 243, 284); //38
  row(583, 639, 313, 375, 437); //44
  row(677, 744, 12, 64, 117, 174, 230, 283, 322); //46
  row(768, 842, 11, 65, 123, 181, 235, 290, 344, 399, 455, 510); //52
  row(872, 940, 14, 58, 102, 146, 185, 221, 262, 311, 342, 380); //61
  row(883, 946, 420, 470, 550, 600, 646, 695, 744, 794); //70
  row(963, 1036, 10, 63, 128, 194, 266, 335); //77
  row(970, 1046, 357, 404, 454, 530, 577, 620); //82
  row(975, 1045, 654, 700, 745, 788, 834, 890, 949, 993); //87
  row(1050, 1122, 15, 76, 138, 196); //94
  row(1134, 1214, 532, 609, 688, 704, 754, 808, 859, 920); //97
  frames[72] = [39, 1141, 34, 19];
  frames[99] = [308, 1140, 27, 42];
  frames[12] = [422, 128, 41, 64];
  frames.forEach(([x, y, w, h], i) => {
    g.drawImage(
      sheet,
      x,
      y,
      w,
      h,
      (i % 10) * 80 + Math.floor((80 - w) / 2),
      Math.floor(i / 10) * 80 + 80 - h,
      w,
      h,
    );
  });
  const d = g.getImageData(0, 0, c.width, c.height);
  for (let i = 0; i < d.data.length; i += 4) {
    const [r, g, b] = d.data.subarray(i, i + 3);
    if (g > r + 15 && g > b + 14) d.data[i + 3] = 0;
    else if (g > r && g > b) d.data[i + 1] = Math.max(r, b);
  }

  g.putImageData(d, 0, 0);
  return c.toDataURL();
}
