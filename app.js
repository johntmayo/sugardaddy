const $ = id => document.getElementById(id);
const stage = $("stage");
const canvas = $("sugar");
const surface = $("surface");
const spill = createSpill(canvas);
const guide = $("guide");
const editor = $("editor");
const alignment = $("alignment");
const file = $("file");
const samples = document.querySelector(".samples");
let playing = false;
let photo, draft;

function sample(name, label) {
  const button = document.createElement("button");
  button.className = "sample";
  button.dataset.name = name;
  button.innerHTML = `<span class="tile"><span class="texture ${name}"></span>
    <span class="tick"><svg><use href="#check"/></svg></span></span>${label}`;
  button.addEventListener("click", () => select(name));
  samples.append(button);
  return button;
}
function select(name) {
  for (const button of samples.children) {
    button.setAttribute("aria-pressed", button.dataset.name === name);
  }
  surface.className = `texture ${name}`;
  surface.replaceChildren();
  const custom = name === "photo";
  if (custom) showPhoto(surface, photo);
  $("choosePhoto").lastChild.textContent = custom ? "Adjust photo" : "Use photo";
  spill.restore();
}
for (const name of ["Walnut", "Oak", "Marble", "Slate", "Linen"]) sample(name.toLowerCase(), name);
select("walnut");

$("help").onclick = () => guide.showModal();
$("dismiss").onclick = $("gotIt").onclick = () => guide.close();
$("resetButton").onclick = spill.restore;

let contact, hold, lastTap;
function endContact() {
  clearTimeout(hold);
  contact = null;
}
function perform(active) {
  if (playing === active) return;
  endContact();
  lastTap = null;
  playing = active;
  document.body.classList.toggle("playing", playing);
  spill.restore();
  if (playing) {
    canvas.focus({preventScroll: true});
    // iPhone Safari uses standalone Home Screen mode instead of Fullscreen API.
    if (!navigator.standalone && !matchMedia("(display-mode: standalone)").matches) {
      stage.requestFullscreen?.().catch(() => {});
    }
  } else {
    if (document.fullscreenElement === stage) document.exitFullscreen().catch(() => {});
    $("start").focus({preventScroll: true});
  }
}
$("start").onclick = () => perform(true);
document.addEventListener("fullscreenchange", () => {
  if (!document.fullscreenElement) perform(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && playing) perform(false);
});
canvas.onkeydown = event => {
  if (event.key === " " || event.key === "Enter") {
    event.preventDefault();
    if (!event.repeat) spill.toggle();
  }
};

function point(event) {
  const box = canvas.getBoundingClientRect();
  return {x: event.clientX - box.left, y: event.clientY - box.top};
}
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
canvas.oncontextmenu = event => event.preventDefault();
canvas.onpointerdown = event => {
  if (!event.isPrimary || event.button !== 0) return;
  endContact();
  canvas.setPointerCapture(event.pointerId);
  const start = point(event);
  contact = {id: event.pointerId, start, prev: start, moving: false};
  if (playing) hold = setTimeout(() => perform(false), 950);
};
function move(event) {
  if (contact?.id !== event.pointerId) return;
  const next = point(event);
  if (!contact.moving) {
    if (distance(contact.start, next) < 10) return;
    clearTimeout(hold);
    lastTap = null;
    contact.moving = true;
  }
  spill.swipe(contact.prev, next);
  contact.prev = next;
}
canvas.onpointermove = move;
canvas.onpointerup = event => {
  if (contact?.id !== event.pointerId) return;
  move(event);
  if (!contact.moving) {
    const now = performance.now();
    if (lastTap && now - lastTap.time < 350 && distance(lastTap, contact.start) < 45) {
      spill.restore();
      lastTap = null;
    } else lastTap = {...contact.start, time: now};
  }
  endContact();
};
canvas.onlostpointercapture = canvas.onpointercancel = event => {
  if (contact?.id === event.pointerId) endContact();
};
window.addEventListener("blur", endContact);

// Photo placement is stored as a fraction of the available pan on each axis.
// The editor and performance use the same viewport and cover calculation.
function layout(box, settings) {
  const {width, height, zoom, turns} = settings;
  const rotated = turns % 2;
  const w = rotated ? height : width;
  const h = rotated ? width : height;
  const scale = zoom * Math.max(box.clientWidth / w, box.clientHeight / h);
  const extraX = Math.max(0, w * scale - box.clientWidth);
  const extraY = Math.max(0, h * scale - box.clientHeight);
  return {w, h, scale, extraX, extraY};
}
function place(box, settings) {
  const img = box.firstElementChild;
  if (!img) return;
  const {width, height, x, y, turns, light} = settings;
  const {w, h, scale, extraX, extraY} = layout(box, settings);
  Object.assign(img.style, {
    width: `${width * scale}px`, height: `${height * scale}px`,
    left: `${(w - width) * scale / 2 - x * extraX}px`,
    top: `${(h - height) * scale / 2 - y * extraY}px`,
    transform: `rotate(${turns * 90}deg)`, filter: `brightness(${light})`
  });
}
function showPhoto(box, settings) {
  const image = new Image();
  image.alt = "";
  image.src = settings.src;
  box.replaceChildren(image);
  place(box, settings);
}
new ResizeObserver(() => {
  if (photo) place(surface, photo);
}).observe(stage);
new ResizeObserver(() => {
  if (editor.open) place(alignment, draft);
}).observe(alignment);

function edit(settings) {
  draft = {...settings};
  $("zoom").value = draft.zoom;
  $("light").value = draft.light;
  if (!editor.open) editor.showModal();
  showPhoto(alignment, draft);
}
$("choosePhoto").onclick = () => {
  if (surface.classList.contains("photo")) edit(photo);
  else file.click();
};
$("replace").onclick = () => file.click();
file.onchange = async () => {
  const [image] = file.files;
  if (!image) return;
  file.value = "";
  const src = URL.createObjectURL(image);
  $("error").hidden = true;
  $("choosePhoto").disabled = $("replace").disabled = true;
  try {
    const original = new Image();
    original.src = src;
    await original.decode();
    const copy = document.createElement("canvas");
    const scale = Math.min(1, 2560 / Math.max(original.naturalWidth, original.naturalHeight));
    copy.width = Math.max(1, Math.round(original.naturalWidth * scale));
    copy.height = Math.max(1, Math.round(original.naturalHeight * scale));
    copy.getContext("2d").drawImage(original, 0, 0, copy.width, copy.height);
    const data = copy.toDataURL("image/jpeg", .94);
    if (data === "data:,") throw new Error("Image could not be resized");
    edit({src: data, width: copy.width, height: copy.height, zoom: 1, light: 1, x: .5, y: .5, turns: 0});
  } catch {
    if (editor.open) editor.close();
    $("error").textContent = "This photo couldn’t be opened. Try a different photo or a smaller JPEG.";
    $("error").hidden = false;
  } finally {
    URL.revokeObjectURL(src);
    $("choosePhoto").disabled = $("replace").disabled = false;
  }
};
$("cancel").onclick = () => editor.close();
$("apply").onclick = () => {
  photo = draft;
  if (!samples.querySelector(".photo")) sample("photo", "Photo");
  samples.querySelector(".photo").style.backgroundImage = `url("${photo.src}")`;
  select("photo");
  editor.close();
};
$("rotate").onclick = () => {
  draft.turns = (draft.turns + 3) % 4;
  [draft.x, draft.y] = [draft.y, 1 - draft.x];
  place(alignment, draft);
};
for (const key of ["zoom", "light"]) {
  $(key).oninput = () => {
    draft[key] = $(key).valueAsNumber;
    place(alignment, draft);
  };
}

const touches = new Map();
const clamp = n => Math.min(1, Math.max(0, n));
function gesture() {
  const [a, b = a] = touches.values();
  return {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, span: distance(a, b)};
}
alignment.onpointerdown = event => {
  alignment.setPointerCapture(event.pointerId);
  touches.set(event.pointerId, {x: event.clientX, y: event.clientY});
  editor.classList.add("dragging");
};
alignment.onpointermove = event => {
  if (!touches.has(event.pointerId)) return;
  const before = gesture();
  touches.set(event.pointerId, {x: event.clientX, y: event.clientY});
  const after = gesture();
  const old = layout(alignment, draft);
  const oldZoom = draft.zoom;
  if (before.span > 0) {
    draft.zoom = Math.max(1, Math.min(6, oldZoom * after.span / before.span));
    $("zoom").value = draft.zoom;
  }
  const ratio = draft.zoom / oldZoom;
  const {extraX, extraY} = layout(alignment, draft);
  if (extraX) draft.x = clamp(((before.x + draft.x * old.extraX) * ratio - after.x) / extraX);
  if (extraY) draft.y = clamp(((before.y + draft.y * old.extraY) * ratio - after.y) / extraY);
  place(alignment, draft);
};
alignment.onlostpointercapture = event => {
  touches.delete(event.pointerId);
  if (!touches.size) editor.classList.remove("dragging");
};
editor.onclose = () => {
  touches.clear();
  editor.classList.remove("dragging");
  alignment.replaceChildren();
  draft = null;
};

if ("serviceWorker" in navigator && location.protocol === "https:") {
  navigator.serviceWorker.register("./sw.js").catch(() => {
    console.warn("Offline mode unavailable.");
  });
}
