import { resize, animate, landscape } from "./art.js";
const $ = (s) => document.querySelector(s);
const world = $("#world"),
  stage = $("#stage"),
  dialog = $("dialog"),
  keys = new Set();
const invoke = (cmd, args) => window.__TAURI__.core.invoke(cmd, args);
const { instance } = await WebAssembly.instantiate(
  await (await fetch("./scene.wasm")).arrayBuffer(),
);
const scene = instance.exports;
scene.init(Math.random() * 4294967296);
let folder,
  page = 0,
  cols,
  scale,
  fx = !matchMedia("(prefers-reduced-motion: reduce)").matches;
let cards = [],
  pending = [],
  busy = 0,
  drag,
  jumping = false,
  previous = 0,
  noticeTimer;
function notice(message) {
  clearTimeout(noticeTimer);
  $("output").hidden = false;
  $("output").textContent = message;
  noticeTimer = setTimeout(() => ($("output").hidden = true), 4200);
}
function add(parent, tag, text = "", cls = "") {
  const el = document.createElement(tag);
  el.textContent = text;
  el.className = cls;
  parent.append(el);
  return el;
}
function tree(scan) {
  const root = {
    name: scan.name,
    children: new Map(),
    truncated: scan.truncated,
  };
  for (const file of scan.files) {
    const parts = file.rel.split("/"),
      name = parts.pop();
    let dir = root;
    for (const part of parts) {
      if (!dir.children.has(part))
        dir.children.set(part, {
          name: part,
          parent: dir,
          children: new Map(),
        });
      dir = dir.children.get(part);
    }
    dir.children.set(name, { ...file, name });
  }
  return root;
}
function kind(node) {
  if (node.children) return "folder";
  if (/\.(png|jpe?g|gif|webp)$/i.test(node.name)) return "image";
  if (
    /\.(md|txt|js|jsx|tsx?|json|html|css|py|rs|toml|csv|xml|ya?ml|log|sh|c|cpp|java|go)$/i.test(
      node.name,
    )
  )
    return "text";
  return "file";
}
function size(n) {
  return n == null
    ? "Demo file"
    : n < 1024
      ? n + " B"
      : (n / 1024).toFixed(1) + " KB";
}
async function fill(el, node, detail) {
  const image = kind(node) === "image";
  try {
    let value = node.demo;
    if (value === undefined) {
      const bytes = await invoke("read_preview", {
        path: node.rel,
        image,
        detail,
      });
      if (!el.isConnected) return;
      value = image
        ? URL.createObjectURL(new Blob([bytes], { type: "image/png" }))
        : new TextDecoder().decode(bytes);
    }
    el.replaceChildren();
    if (image) {
      const img = add(el, "img");
      img.alt = node.name;
      img.draggable = false;
      img.onload = img.onerror = () => URL.revokeObjectURL(value);
      img.src = value;
    } else add(el, "pre", value || "Empty file");
  } catch {
    el.textContent = "Preview unavailable";
  }
}
// Two concurrent reads, including during fast page changes.
function pump() {
  while (busy < 2 && pending.length) {
    const job = pending.shift();
    if (!job[0].isConnected) continue;
    busy++;
    fill(...job).finally(() => {
      busy--;
      pump();
    });
  }
}
function select(node) {
  if (node.children) {
    folder.page = page;
    show(node);
    return;
  }
  const section = $("section");
  section.replaceChildren();
  add(section, "h2", node.name);
  add(section, "small", node.rel + "  ·  " + size(node.size));
  if (kind(node) === "file")
    add(section, "p", "No content preview for this file type.");
  else pending.unshift([add(section, "div", "Loading…"), node, true]);
  dialog.showModal();
  keys.clear();
  pump();
}
function card(node) {
  const type = kind(node),
    ext =
      type === "folder"
        ? "DIR"
        : node.name.includes(".")
          ? node.name.split(".").pop().slice(0, 5).toUpperCase()
          : "FILE";
  const button = add(world, "button", "", "card");
  button.title = node.name;
  button.style.setProperty(
    "--accent",
    { image: "#78efe1", folder: "#ffcb80", text: "#bea6ff", file: "#ff95c6" }[
      type
    ],
  );
  const face = add(button, "span", "", "face"),
    box = add(face, "span", "", "preview");
  if (node.children) {
    const list = add(box, "span", "", "listing");
    add(list, "b", "▰  FOLDER   ·   " + node.children.size);
    for (const name of [...node.children.keys()].slice(0, 3))
      add(list, "div", "›  " + name);
  } else if (type === "file")
    box.textContent = ext + "   ·   " + size(node.size);
  else {
    box.textContent = "…";
    pending.push([box, node, false]);
  }
  const label = add(face, "span", "", "label");
  add(label, "span", ext, "tag");
  add(label, "b", node.name);
  button.onclick = (e) => {
    if (!e.detail || !drag?.moved) select(node);
  };
  return button;
}
function show(dir, start = 0) {
  folder = dir;
  scene.home();
  const items = [...dir.children.values()];
  const capacity = cols * 2,
    pages = Math.max(1, Math.ceil(items.length / capacity));
  page = Math.max(0, Math.min(start, pages - 1));
  const names = [];
  for (let d = dir; d; d = d.parent) names.unshift(d.name);
  $("#path").title = $("#path").textContent = names.join("  /  ");
  $("#count").textContent =
    items.length +
    " item" +
    (items.length === 1 ? "" : "s") +
    (dir.truncated ? " · first 4,000 files" : "");
  $("#back").disabled = !dir.parent;
  $("#pages").style.display = pages > 1 ? "flex" : "none";
  $("#page").textContent = page + 1 + " / " + pages;
  $("#prev").disabled = !page;
  $("#next").disabled = page === pages - 1;
  world.replaceChildren();
  pending = [];
  cards = items.slice(page * capacity, (page + 1) * capacity).map(card);
  pump();
  if (!items.length) notice("No visible files in this folder");
  if (fx) world.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 280 });
}
$("#pick").onclick = async () => {
  const button = $("#pick");
  button.disabled = true;
  keys.clear();
  try {
    const scan = await invoke("pick_folder");
    if (scan) {
      dialog.close();
      show(tree(scan));
    }
  } catch (e) {
    notice(
      window.__TAURI__
        ? String(e)
        : "Open the desktop app to choose a local folder.",
    );
  } finally {
    button.disabled = false;
  }
};
$("#prev").onclick = () => show(folder, page - 1);
$("#next").onclick = () => show(folder, page + 1);
$("#back").onclick = () => {
  if (folder.parent) show(folder.parent, folder.parent.page);
};
$("#close").onclick = () => dialog.close();
dialog.onclose = () => $("section").replaceChildren();
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close();
};
$("#reset").onclick = () => scene.home();
$("#jump").onclick = () => (jumping = true);
$("#fx").setAttribute("aria-pressed", fx);
$("#fx").onclick = () => $("#fx").setAttribute("aria-pressed", (fx = !fx));
addEventListener("keydown", (e) => {
  if (dialog.open || e.altKey || e.ctrlKey || e.metaKey) return;
  keys.add(e.code);
  if (e.code === "Space") {
    e.preventDefault();
    if (!e.repeat) jumping = true;
  }
  if (e.code === "KeyR") scene.home();
  if (e.code === "Backspace") $("#back").click();
  if (e.code === "PageDown") $("#next").click();
  if (e.code === "PageUp") $("#prev").click();
});
addEventListener("keyup", (e) => keys.delete(e.code));
addEventListener("blur", () => {
  keys.clear();
  drag = null;
});
const main = $("main");
main.onpointerdown = (e) => {
  drag = { x: e.clientX, last: e.clientX, y: e.clientY, moved: false };
  e.target.setPointerCapture(e.pointerId);
};
main.onpointermove = (e) => {
  if (!drag || !e.buttons) return;
  drag.moved ||= Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 5;
  if (drag.moved) scene.move_by(0, 0, (e.clientX - drag.last) * 0.11);
  drag.last = e.clientX;
};
main.onwheel = (e) =>
  scene.move_by(
    0,
    -Math.sign(e.deltaY) *
      Math.min(90, Math.abs(e.deltaY) * (e.deltaMode ? 24 : 0.8)),
    0,
  );
function fit() {
  resize();
  const old = cols;
  cols = innerWidth < 700 ? 2 : 4;
  scale = Math.max(
    0.15,
    Math.min(
      innerWidth / (cols * 281),
      (innerHeight * 0.49 - (innerHeight <= 650 ? 110 : 145)) / 215,
      (innerHeight * 0.3) / 215,
      1.65,
    ),
  );
  stage.style.transform = "scale(" + scale + ")";
  if (folder && old !== cols) show(folder, Math.floor((page * old) / cols));
}
function frame(ms) {
  const held = (a, b) => Number(keys.has(a) || keys.has(b));
  const ptr = scene.frame(
    (ms - previous) / 1000,
    held("KeyD", "ArrowRight") - held("KeyA", "ArrowLeft"),
    held("KeyW", "ArrowUp") - held("KeyS", "ArrowDown"),
    +jumping,
    cards.length,
    cols,
  );
  const f = new Float32Array(scene.memory.buffer, ptr, 40);
  previous = ms;
  jumping = false;
  const transform =
    "translate3d(" +
    -f[0] +
    "px," +
    f[1] +
    "px," +
    f[2] +
    "px) rotateY(" +
    f[3] +
    "deg)";
  if (world.style.transform !== transform) world.style.transform = transform;
  cards.forEach((card, i) => {
    if (card.style.transform) return;
    const [x, y, z, angle] = f.subarray(8 + i * 4, 12 + i * 4);
    card.style.transform =
      "translate3d(" +
      x +
      "px," +
      y +
      "px," +
      z +
      "px) rotateY(" +
      angle +
      "deg)";
  });
  animate(ms / 1000, f, fx);
  requestAnimationFrame(frame);
}
addEventListener("resize", fit);
fit();
show(
  tree({
    name: "Demo",
    files: [
      { rel: "Sunset.png", demo: landscape(0) },
      {
        rel: "Field notes.md",
        demo: "# Field notes\n\nFollow the ridge west.\nThe lake is still at dusk.\n\n★ Bring a camera",
      },
      {
        rel: "Projects/orbit.rs",
        demo: 'fn main() {\n    println!("Orbit");\n}',
      },
      { rel: "Projects/ideas.txt", demo: "Map the night sky" },
      { rel: "Projects/plan.md", demo: "Sketch a constellation" },
      { rel: "Glacier.png", demo: landscape(1) },
      {
        rel: "orbit.rs",
        demo: "fn orbit(t: f32) {\n    let x = t.cos();\n    let y = t.sin();\n    draw_star(x, y);\n}",
      },
      { rel: "Twilight.png", demo: landscape(2) },
      { rel: "Journal/January.md", demo: "A new year." },
      { rel: "Journal/February.md", demo: "Snow on the trail." },
      { rel: "Journal/March.md", demo: "First signs of spring." },
      {
        rel: "Palette.txt",
        demo: "Midnight    #090921\nLavender    #BCA8FF\nSeafoam     #78EFE1\nApricot     #FFCB80",
      },
    ],
  }),
);
requestAnimationFrame(frame);
