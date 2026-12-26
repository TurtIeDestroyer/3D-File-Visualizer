import { setSprites } from "./battle.js";
import { makeAtlas } from "./sprites.js";
import { play } from "./sounds.js";
import { resize, animate, landscape, chooseFight } from "./art.js";
const $ = (s) => document.querySelector(s);
const world = $("#world"),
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
  nodes = [],
  ghosts = [],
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
const capacity = 12,
  search = $("#search"),
  results = $("#results");
let items = [],
  matches = [],
  cursor = 0,
  tiers = [];
function closeSearch() {
  results.hidden = true;
  results.replaceChildren();
  search.setAttribute("aria-expanded", "false");
  search.removeAttribute("aria-activedescendant");
}
function highlight(index) {
  if (!matches.length) return;
  results.children[cursor]?.setAttribute("aria-selected", "false");
  cursor = (index + matches.length) % matches.length;
  if (cursor >= results.childElementCount) appendMatches(cursor + 1);
  const row = results.children[cursor];
  row.setAttribute("aria-selected", "true");
  search.setAttribute("aria-activedescendant", row.id);
  row.scrollIntoView({ block: "nearest" });
}
function choose(index) {
  const node = items[index];
  search.blur();
  closeSearch();
  jumpTo(index);
  select(node);
}
function appendMatches(end = results.childElementCount + 60) {
  const list = document.createDocumentFragment();
  for (
    let i = results.childElementCount;
    i < Math.min(end, matches.length);
    i++
  ) {
    const index = matches[i],
      node = items[index];
    const row = add(list, "button", "", "result");
    row.id = "result-" + i;
    row.tabIndex = -1;
    row.setAttribute("role", "option");
    badge(row, node);
    add(row, "span", node.name);
    add(row, "small", "Row " + (Math.floor(index / capacity) + 1));
    row.onclick = () => choose(index);
  }
  results.append(list);
}
results.onscroll = () => {
  if (
    !results.hidden &&
    results.scrollHeight - results.scrollTop - results.clientHeight < 140
  )
    appendMatches();
};
function browse() {
  keys.clear();
  const query = search.value.trim().toLowerCase();
  matches = [];
  items.forEach((node, index) => {
    if (node.name.toLowerCase().includes(query)) matches.push(index);
  });
  results.replaceChildren();
  appendMatches();
  if (!matches.length) add(results, "p", "No matches in this folder");
  results.hidden = false;
  search.setAttribute("aria-expanded", "true");
  search.removeAttribute("aria-activedescendant");
  highlight(0);
}
search.onfocus = search.oninput = browse;
search.onkeydown = (e) => {
  e.stopPropagation();
  if (e.key === "Escape") {
    e.preventDefault();
    search.value = "";
    search.blur();
    closeSearch();
  }
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    highlight(cursor + (e.key === "ArrowDown" ? 1 : -1));
  }
  if (e.key === "Enter" && matches.length) {
    e.preventDefault();
    play();
    choose(matches[cursor]);
  }
};
results.onmousedown = (e) => e.preventDefault();
$("#browser").onfocusout = (e) => {
  if (!$("#browser").contains(e.relatedTarget)) closeSearch();
};
document.addEventListener("pointerdown", (e) => {
  if (!e.target.closest("#browser")) {
    search.blur();
    closeSearch();
  }
});

function actions(section, node) {
  if (node.demo !== undefined) {
    add(section, "p", "Choose a local folder to use desktop actions.", "hint");
    return;
  }
  const bar = add(section, "div", "", "actions");
  const report = add(section, "div", "", "hint");
  report.setAttribute("role", "status");
  const reveal = /Mac/.test(navigator.platform)
    ? "Show in Finder"
    : /Win/.test(navigator.platform)
      ? "Find in Explorer"
      : "Show in file manager";
  for (const [action, label] of [
    ["open", "Open in default app"],
    ["code", "Open in VS Code"],
    ["reveal", reveal],
  ]) {
    const button = add(bar, "button", label);
    button.onclick = async () => {
      report.textContent = "";
      button.disabled = true;
      try {
        await invoke("file_action", { path: node.rel, action });
      } catch (e) {
        report.textContent = String(e);
      } finally {
        button.disabled = false;
      }
    };
  }
}

function jumpTo(index) {
  const target = Math.floor(index / capacity);
  if (page !== target) show(folder, target);
  scene.focus(index % capacity, cards.length);
}
function stack(pages) {
  const layer = $("#tiers");
  layer.replaceChildren();
  tiers = [];
  document.body.classList.toggle("stacked", pages > 1);
  // Only the two nearest rows on each side need DOM elements. No preview reads here.
  for (const delta of [-2, -1, 1, 2]) {
    const target = page + delta;
    if (target < 0 || target >= pages) continue;
    const start = target * capacity;
    const row = add(layer, "div", "", "tier");
    row.setAttribute("aria-label", "Row " + (target + 1));
    row.classList.toggle("far", Math.abs(delta) > 1);
    const buttons = items.slice(start, start + capacity).map((node, i) => {
      const button = add(row, "button", "", "tile");
      badge(button, node);
      add(button, "span", node.name);
      button.title = "Row " + (target + 1) + " · " + node.name;
      button.onclick = () => jumpTo(start + i);
      return button;
    });
    tiers.push({ delta, buttons });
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
  actions(section, node);
  if (kind(node) === "file")
    add(section, "p", "No content preview for this file type.");
  else pending.unshift([add(section, "div", "Loading…"), node, true]);
  dialog.showModal();
  keys.clear();
  pump();
}
const accents = {
  PY: "#69baff",
  JS: "#ffe568",
  JSX: "#ffe568",
  TS: "#50caff",
  TSX: "#50caff",
  RS: "#ff926a",
  HTML: "#ff8064",
  CSS: "#ce9cff",
  JSON: "#a4ef84",
  MD: "#d2b2ff",
  TXT: "#b0c9fa",
  PDF: "#ff667d",
  CSV: "#59e59e",
  ZIP: "#fba1d7",
  GO: "#5dddf3",
  JAVA: "#fc9264",
};
function fileLabel(node) {
  if (node.children) return "DIR";
  const dot = node.name.lastIndexOf(".");
  if (dot <= 0 || dot === node.name.length - 1) return "FILE";
  return node.name.slice(dot + 1, dot + 6).toUpperCase();
}
function badge(button, node, container = button) {
  const type = kind(node),
    ext = fileLabel(node);
  button.style.setProperty(
    "--accent",
    accents[ext] ??
      { image: "#78efe1", folder: "#ffcb80", text: "#bea6ff", file: "#ff95c6" }[
        type
      ],
  );
  add(container, "span", ext, "tag");
}
function card(node) {
  const type = kind(node);
  const button = document.createElement("button");
  button.className = "card";
  button.title = node.name;
  const face = add(button, "span", "", "face"),
    box = add(face, "span", "", "preview");
  if (node.children) {
    const list = add(box, "span", "", "listing");
    add(list, "b", "▰  FOLDER   ·   " + node.children.size);
    for (const name of [...node.children.keys()].slice(0, 3))
      add(list, "div", "›  " + name);
  } else if (type === "file")
    box.textContent = fileLabel(node) + "   ·   " + size(node.size);
  else {
    box.textContent = "…";
    pending.push([box, node, false]);
  }
  const label = add(face, "span", "", "label");
  badge(button, node, label);
  add(label, "b", node.name);
  button.onclick = (e) => {
    if (!e.detail || !drag?.moved) select(node);
  };
  return button;
}
function show(dir, start = 0) {
  const change = folder === dir ? Math.sign(start - page) : 0;
  if (change) play("slide");
  closeSearch();
  search.value = "";
  keys.clear();
  jumping = false;
  zoom = 1;
  points = [];
  lastView = "";
  folder = dir;
  $("#hub").textContent = dir.name;
  scene.home();
  items = [...dir.children.values()];
  const pages = Math.max(1, Math.ceil(items.length / capacity));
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
  $("#page").textContent = "Row " + (page + 1) + " / " + pages;
  stack(pages);
  $("#prev").disabled = !page;
  $("#next").disabled = page === pages - 1;
  pending = [];
  nodes = items.slice(page * capacity, (page + 1) * capacity);
  cards = nodes.map(card);
  // Rebuild from the actual parent, even after Back or a sibling jump.
  ghosts = [];
  if (pages === 1 && dir.parent) {
    const first = (dir.parent.page ?? 0) * capacity;
    const siblings = [...dir.parent.children.values()].slice(
      first,
      first + capacity,
    );
    ghosts = siblings.map((node) => {
      const el = card(node);
      el.title = dir.parent.name + " / " + node.name;
      el.onclick = (event) => {
        if (event.detail && drag?.moved) return;
        if (node.children) show(node);
        else select(node);
      };
      return el;
    });
  }
  $("#ghosts").replaceChildren(...ghosts);
  world.replaceChildren(...cards);
  map.replaceChildren(document.createElement("i"));
  cards.forEach((button, i) => {
    const dot = add(map, "button");
    dot.style.setProperty(
      "--accent",
      button.style.getPropertyValue("--accent"),
    );
    dot.title = "Face " + nodes[i].name;
    dot.setAttribute("aria-label", dot.title);
    dot.onclick = () => scene.focus(i, cards.length);
  });
  pump();
  if (!items.length) notice("No visible files in this folder");
  if (fx)
    world.animate(
      [
        { opacity: 0.25, transform: "translateY(" + -change * 86 + "px)" },
        { opacity: 1, transform: "translateY(0)" },
      ],
      { duration: 260, easing: "ease-out" },
    );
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
function expand(enabled) {
  dialog.classList.toggle("expanded", enabled);
  $("#expand").textContent = enabled ? "Restore" : "Expand";
  $("#expand").setAttribute("aria-pressed", enabled);
}
$("#expand").onclick = () => expand(!dialog.classList.contains("expanded"));
dialog.onclose = () => {
  expand(false);
  $("section").replaceChildren();
};
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close();
};
$("#jump").onclick = () => (jumping = true);
$("#fx").setAttribute("aria-pressed", fx);
$("#fx").onclick = () => $("#fx").setAttribute("aria-pressed", (fx = !fx));
const main = $("main"),
  map = $("#map"),
  links = $("#links").getContext("2d");
let zoom = 1,
  full = false,
  points = [],
  lastView = "";
function setFull(value) {
  full = value;
  $("#full").setAttribute("aria-pressed", value);
  $("#full").title = value ? "Exit fullscreen (F11)" : "Fullscreen (F11)";
}
$("#full").onclick = async () => {
  try {
    if (window.__TAURI__) {
      await invoke("fullscreen", { enabled: !full });
      setFull(!full);
    } else if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    notice("Fullscreen unavailable");
  }
};
document.onfullscreenchange = () => setFull(!!document.fullscreenElement);
const theme = $("#theme");
const fight = $("#fight");
if ([...fight.options].some((o) => o.value === localStorage.fight))
  fight.value = localStorage.fight;
chooseFight(fight.value);
fight.onchange = () => {
  chooseFight(fight.value);
  localStorage.fight = fight.value;
  if (fight.value !== "off" && !fx) $("#fx").click();
  fight.blur();
};
if ([...theme.options].some((o) => o.value === localStorage.atmosphere))
  theme.value = localStorage.atmosphere;
const removeOption = theme.querySelector("[value=forget]");
function useSprites(data) {
  setSprites(data);
  removeOption.disabled = !data;
}
useSprites(localStorage.getItem("battleAtlas"));
$("#sprites").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  e.target.value = "";
  try {
    const data = await makeAtlas(file);
    useSprites(data);
    fight.value = "gold";
    fight.onchange();
    try {
      localStorage.setItem("battleAtlas", data);
    } catch {
      notice("Sprites loaded for this session only.");
      return;
    }
    notice("Battle sprites saved on this device. Toggle FX to pause.");
  } catch (err) {
    notice(err.message);
  }
};
theme.onchange = () => {
  if (theme.value === "import" || theme.value === "forget") {
    const action = theme.value;
    theme.value = localStorage.atmosphere || "violet";
    theme.blur();
    if (action === "import") $("#sprites").click();
    else {
      localStorage.removeItem("battleAtlas");
      useSprites(null);
      notice("Built-in battle sprites restored.");
    }
    return;
  }
  localStorage.atmosphere = theme.value;
  resize();
  theme.blur();
};
function stepTurn(direction) {
  if (!cards.length) return;
  const sorted = points
    .map(([angle], i) => ({
      i,
      delta: (direction * angle + Math.PI * 2) % (Math.PI * 2),
    }))
    .filter((p) => p.delta > 0.02)
    .sort((a, b) => a.delta - b.delta);
  scene.focus(sorted[0]?.i ?? 0, cards.length);
}
$("#left").onclick = () => stepTurn(-1);
$("#right").onclick = () => stepTurn(1);
$("#reset").onclick = () => {
  scene.home();
  zoom = 1;
};
addEventListener("keydown", (e) => {
  if (
    !dialog.open &&
    ((e.code === "KeyF" && (e.ctrlKey || e.metaKey)) || e.key === "/")
  ) {
    e.preventDefault();
    search.focus();
    search.select();
    return;
  }
  if (e.code === "F11" || (e.code === "Escape" && full && !dialog.open)) {
    e.preventDefault();
    if (!e.repeat) $("#full").click();
    return;
  }
  if (
    dialog.open ||
    e.altKey ||
    e.ctrlKey ||
    e.metaKey ||
    e.target === theme ||
    e.target === fight
  )
    return;
  if (e.code === "Space") e.preventDefault();
  if (e.repeat) return;
  keys.add(e.code);
  if (e.code === "Space") {
    jumping = true;
  }
  if (e.code === "KeyR") $("#reset").click();
  if (e.code === "Backspace") $("#back").click();
  if (e.code === "ArrowUp" && items.length > capacity) $("#next").click();
  if (e.code === "ArrowDown" && items.length > capacity) $("#prev").click();
  if (e.code === "PageDown") $("#next").click();
  if (e.code === "PageUp") $("#prev").click();
});
addEventListener("keyup", (e) => keys.delete(e.code));
addEventListener("blur", () => {
  keys.clear();
  drag = null;
});
main.onpointerdown = (e) => {
  if (e.target.closest("#map,#left,#right,#tiers")) return;
  drag = { x: e.clientX, last: e.clientX, y: e.clientY, moved: false };
  e.target.setPointerCapture(e.pointerId);
};
main.onpointermove = (e) => {
  if (!drag || !e.buttons) return;
  drag.moved ||= Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 5;
  if (drag.moved) scene.look((drag.last - e.clientX) * 0.005);
  drag.last = e.clientX;
};
main.onwheel = (e) =>
  (zoom = Math.max(
    0.74,
    Math.min(1.7, zoom * Math.exp(-e.deltaY * (e.deltaMode ? 0.04 : 0.001))),
  ));
function fit() {
  resize();
  const ratio = Math.min(devicePixelRatio, 2);
  links.canvas.width = innerWidth * ratio;
  links.canvas.height = innerHeight * ratio;
  links.scale(ratio, ratio);
  lastView = "";
}
function render(f) {
  const w = innerWidth,
    h = innerHeight,
    n = cards.length;
  const view = [f[0], f[1], f[2], f[3], zoom].join();
  if (view === lastView) return;
  lastView = view;
  points = cards.map((_, i) => f.subarray(8 + i * 4, 12 + i * 4));
  const radius = map.clientWidth * 0.4;
  const player = map.firstElementChild;
  player.style.transform = "translate(-50%,-50%) rotate(" + f[3] + "rad)";
  player.style.left = map.clientWidth / 2 + (radius * f[0]) / 540 + "px";
  player.style.top = map.clientHeight / 2 - (radius * f[2]) / 540 + "px";
  links.clearRect(0, 0, w, h);
  const center = w / 2,
    hub = h * (tiers.length ? 0.37 : 0.26);
  // Project world bearings onto a panoramic strip, wrapping behind the camera.
  const spread = Math.min(Math.max(n, 6), 12);
  const unit =
    Math.min(w / (w < 700 ? 1.55 : 3.75), h * (tiers.length ? 0.316 : 0.4)) *
    zoom;
  const spacing = (unit * spread) / (2 * Math.PI);
  function project(el, a, d, ghost) {
    const x = center + a * spacing;
    const scale =
      (unit / 265) *
      Math.min(1.42, Math.pow(540 / d, 0.72)) *
      (ghost ? 0.64 : 1);
    const y =
      h * (ghost ? 0.318 : 0.53) -
      Math.min(1, a * a * 0.44) * h * 0.06 +
      f[1] * 0.62;
    el.hidden =
      Math.abs(x - center) > center + 110 * scale || Math.abs(a) > 2.7;
    if (el.hidden) return;
    el.style.transform =
      "translate(" +
      x +
      "px," +
      y +
      "px) perspective(900px) rotateY(" +
      -a * 19 +
      "deg) scale(" +
      scale +
      ")";
    el.style.zIndex = Math.round(1100 - d);
    if (ghost) return;
    const color = el.style.getPropertyValue("--accent");
    const end = y - 94 * scale;
    const grad = links.createLinearGradient(center, hub, x, end);
    grad.addColorStop(0, "#ccc0ff");
    grad.addColorStop(1, color);
    links.strokeStyle = grad;
    links.lineWidth = 1.6;
    links.beginPath();
    links.moveTo(center, hub);
    links.bezierCurveTo(center + (x - center) * 0.44, hub, x, hub, x, end);
    links.stroke();
    links.fillStyle = color;
    links.beginPath();
    links.arc(x, end, 4, 0, Math.PI * 2);
    links.fill();
  }
  points.forEach(([a, d, x, z], i) => {
    const dot = map.children[i + 1];
    dot.style.left = 50 + (x / 540) * 40 + "%";
    dot.style.top = 50 - (z / 540) * 40 + "%";
    project(cards[i], a, d, false);
  });
  for (const { delta, buttons } of tiers) {
    const far = Math.abs(delta) > 1;
    const width = Math.min(208, w / (w < 700 ? 2.3 : 5.3)) * (far ? 0.86 : 1);
    const y = h * (delta > 0 ? (far ? 0.225 : 0.295) : far ? 0.749 : 0.687);
    buttons.forEach((el, i) => {
      const angle = (2 * Math.PI * i) / buttons.length - f[3];
      const a = Math.atan2(Math.sin(angle), Math.cos(angle));
      const x =
        center +
        (a * width * 1.1 * Math.max(buttons.length, 6)) / (2 * Math.PI);
      el.hidden =
        Math.abs(a) > 2.8 || Math.abs(x - center) > center + width / 2;
      if (el.hidden) return;
      el.style.width = width + "px";
      el.style.transform =
        "translate(" +
        x +
        "px," +
        (y - Math.min(1, a * a) * h * 0.014) +
        "px) translate(-50%,-50%) perspective(650px) rotateY(" +
        -a * 14 +
        "deg)";
    });
  }
  ghosts.forEach((el, i) => {
    const a =
      (2 * Math.PI * (i + (ghosts.length === 1 ? 0 : 0.5))) / ghosts.length -
      f[3];
    project(el, Math.atan2(Math.sin(a), Math.cos(a)), 540, true);
  });
}
function frame(ms) {
  const held = (a, b) => Number(keys.has(a) || keys.has(b));
  const right = held("KeyD") - held("KeyA"),
    forward =
      items.length > capacity
        ? held("KeyW") - held("KeyS")
        : held("KeyW", "ArrowUp") - held("KeyS", "ArrowDown");
  const turn = held("KeyE", "ArrowRight") - held("KeyQ", "ArrowLeft");
  const ptr = scene.frame(
    (ms - previous) / 1000,
    right,
    forward,
    +jumping,
    cards.length,
    turn,
  );
  const f = new Float32Array(scene.memory.buffer, ptr, 56);
  previous = ms;
  jumping = false;
  render(f);
  animate(ms / 1000, f, fx, page > 0);
  if ((right || forward) && !dialog.open) {
    const hit = points.findIndex(
      ([, distance], i) => distance < 116 && nodes[i].children,
    );
    if (hit >= 0) select(nodes[hit]);
  }
  requestAnimationFrame(frame);
}
addEventListener("resize", fit);
fit();
show(
  tree({
    name: "Demo",
    files: [
      {
        rel: "Projects/sky.py",
        demo: "from math import sin\n\ndef tide(t):\n    return sin(t)",
      },
      { rel: "Projects/Sketches/Sunset.png", demo: landscape(0) },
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
        rel: "stars.py",
        demo: "import random\n\nfor i in range(120):\n    star(random.random())",
      },
      {
        rel: "colors.css",
        demo: ":root {\n  --sky: #0e1025;\n  --stars: #fff;\n}",
      },
      { rel: "orbit.js", demo: "const radius = 540;\nconst x = Math.sin(t);" },
      { rel: "Lake.png", demo: landscape(1) },
      {
        rel: "Palette.txt",
        demo: "Midnight    #090921\nLavender    #BCA8FF\nSeafoam     #78EFE1\nApricot     #FFCB80",
      },
    ],
  }),
);
requestAnimationFrame(frame);
