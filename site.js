const landscapes = [
  ["Bahamas", "bahamas.jpg", "Águas turquesa das Bahamas vistas do espaço.", "NASA Johnson Space Center", "https://commons.wikimedia.org/wiki/File:Turquoise_Waters_in_the_Bahamas_(iss069e060929).jpg"],
  ["Denali", "denali.jpg", "Montanhas do Denali ao pôr do sol.", "Emily Mesner / NPS", "https://commons.wikimedia.org/wiki/File:Clouds_imitate_mountains_as_the_sun_sets_after_midnight_seen_from_Denali%27s_backcountry_Unit_13_on_June_14%2C_2019._%28df3609d9-1e8e-4ba2-914b-4c1f3e8e7071%29.JPG"],
  ["Lago Van", "lago-van.jpg", "O Lago Van, na Turquia, fotografado do espaço.", "NASA Johnson Space Center", "https://eol.jsc.nasa.gov/SearchPhotos/photo.pl?frame=3464&mission=ISS049&roll=E"]
];

const controls = document.querySelector(".gallery-controls");
const buttons = [...controls.querySelectorAll("button")];
const photo = document.querySelector("#paisagem");
const name = document.querySelector("#paisagem-nome");
const credit = document.querySelector("#paisagem-credito");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const page = document.documentElement;
const readingLine = document.querySelector(".reading-line");
const assemblyTrack = document.querySelector(".assembly-track");
const assemblyPin = document.querySelector(".assembly-pin");
const runningEffects = new Set();
let motionEnabled = false;
let scrollFrame = 0;

function paintReadingLine() {
  scrollFrame = 0;
  if (!motionEnabled) return;
  const distance = page.scrollHeight - innerHeight;
  const fraction = distance > 0 ? Math.min(1, Math.max(0, scrollY / distance)) : 0;
  readingLine.style.setProperty("--progress", fraction);
  paintAssembly();
  page.style.setProperty("--hero-travel", Math.min(1, scrollY / innerHeight));
}

function clampProgress(value) {
  return Math.min(1, Math.max(0, value));
}

function paintAssembly() {
  const box = assemblyTrack.getBoundingClientRect();
  if (box.top > innerHeight || box.bottom < 0) return;
  const start = innerHeight * .74;
  const end = Math.min(160, innerHeight * .25);
  const progress = clampProgress((start - box.top) / (Math.max(1, box.height + start - end - assemblyPin.offsetHeight)));
  const phase = (from, to) => {
    const position = clampProgress((progress - from) / (to - from));
    return position * position * (3 - 2 * position);
  };
  const frame = phase(0, .30);
  const tabs = phase(.12, .40);
  const screen = phase(.22, .52);
  const address = phase(.34, .60);
  const settings = phase(.61, .85);
  const layers = {
    progress,
    "bracket-scale": 1.16 - .16 * frame,
    "bracket-opacity": frame * (1 - settings),
    "panel-zoom": .82 + settings * .18,
    scan: (progress * 102) + "%",
    "frame-turn": ((1 - frame) * -19 + settings * 4) + "deg",
    aura: (progress * 110) + "deg",
    lift: (29 * (1 - frame)) + "px",
    "pitch-build": (15 * (1 - frame)) + "deg",
    "body-scale": .84 + frame * .16,
    "tabs-y": (-24 * (1 - tabs)) + "px",
    "tabs-opacity": tabs,
    "screen-opacity": screen,
    "screen-scale": 1.09 - screen * .09,
    "address-x": (38 * (1 - address)) + "px",
    "address-opacity": address,
    "panel-opacity": settings,
    "panel-x": (75 * (1 - settings)) + "px"
  };
  for (const [layer, value] of Object.entries(layers)) {
    assemblyTrack.style.setProperty("--" + layer, value);
  }
}

function scheduleReadingLine() {
  if (motionEnabled && !scrollFrame) scrollFrame = requestAnimationFrame(paintReadingLine);
}

function applyMotionChoice() {
  motionEnabled = !reducedMotion.matches;
  page.dataset.motion = motionEnabled ? "on" : "off";
  page.classList.toggle("motion-on", motionEnabled);
  if (!motionEnabled) {
    for (const effect of runningEffects) effect.finish();
  }
  scheduleReadingLine();
}

function animateUi(element, frames, options) {
  if (!motionEnabled || !element.animate) return null;
  const effect = element.animate(frames, options);
  runningEffects.add(effect);
  effect.finished.then(() => runningEffects.delete(effect), () => runningEffects.delete(effect));
  return effect;
}

applyMotionChoice();
reducedMotion.addEventListener("change", applyMotionChoice);
addEventListener("scroll", scheduleReadingLine, {passive: true});
addEventListener("resize", scheduleReadingLine);

if ("IntersectionObserver" in window) {
  const visibility = new IntersectionObserver(entries => {
    for (const entry of entries) entry.target.classList.toggle("motion-away", !entry.isIntersecting);
  }, {rootMargin: "50px"});
  for (const surface of document.querySelectorAll(".hero,.studio,.session,.gallery,.closing")) {
    visibility.observe(surface);
  }
}

let galleryRequest = 0;
let outgoingPhoto;

async function showLandscape(button) {
  const request = ++galleryRequest;
  const [title, file, description, author, source] = landscapes[Number(button.dataset.landscape)];
  if (button.getAttribute("aria-pressed") === "true") return;
  const next = new Image();
  next.src = "assets/" + file;
  try {
    await next.decode();
  } catch {
    return;
  }
  if (request !== galleryRequest) return;
  outgoingPhoto?.remove();
  if (motionEnabled && photo.animate) {
    const previous = photo.cloneNode(false);
    previous.removeAttribute("id");
    previous.alt = "";
    previous.style.transform = getComputedStyle(photo).transform;
    previous.className = "previous-landscape";
    photo.after(previous);
    outgoingPhoto = previous;
    const fade = animateUi(previous, [{opacity: 1}, {opacity: 0}], {duration: 650, easing: "ease-in-out", fill: "forwards"});
    fade.onfinish = () => previous.remove();
  }
  photo.src = next.src;
  photo.alt = description;
  name.textContent = title;
  animateUi(name, [{opacity: .3, transform: "translateY(12px)"}, {opacity: 1, transform: "none"}], {duration: 420});
  credit.textContent = author;
  credit.href = source;
  for (const option of buttons) option.setAttribute("aria-pressed", String(option === button));
}

controls.hidden = false;
for (const button of buttons) button.addEventListener("click", () => showLandscape(button));

const previewDialog = document.querySelector(".preview-dialog");
const openPreview = document.querySelector("#ampliar");
if (typeof previewDialog.showModal === "function") {
  openPreview.hidden = false;
  openPreview.addEventListener("click", () => previewDialog.showModal());
  previewDialog.querySelector(".dialog-close").addEventListener("click", () => previewDialog.close());
  previewDialog.addEventListener("click", event => {
    if (event.target !== previewDialog) return;
    const box = previewDialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) {
      previewDialog.close();
    }
  });
}

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("shown");
      observer.unobserve(entry.target);
    }
  }, {threshold: .12});
  for (const element of document.querySelectorAll("[data-reveal]")) {
    if (element.getBoundingClientRect().top < innerHeight) continue;
    element.classList.add("reveal");
    observer.observe(element);
  }
}

const exampleModes = {
  inicio: {
    title: "Uma nova aba só tua.",
    description: "Move o relógio, a pesquisa e os atalhos para onde te dão mais jeito. Escolhe uma paisagem para completar a tua página."
  },
  protecao: {
    title: "Decide site a site.",
    description: "Usa o escudo para ver os pedidos bloqueados e gerir as exceções de proteção contra anúncios e rastreadores.",
    headings: ["Proteção desligada", "Proteção ativa"],
    states: ["Ativar proteção", "Desativar proteção"],
    messages: ["Este site tem uma exceção.", "O bloqueio está ligado neste site."],
    items: [["Exceção neste site"], ["Anúncios", "Rastreadores"]],
    enabled: true
  },
  gaming: {
    title: "Reserva espaço para o jogo.",
    description: "Ativa o Modo Gaming para aplicar a suspensão às abas inativas. As abas com áudio, fixadas ou com downloads continuam ativas.",
    headings: ["Modo Gaming desligado", "Modo Gaming ligado"],
    states: ["Ativar Modo Gaming", "Desativar Modo Gaming"],
    messages: ["As abas seguem as regras normais.", "As abas inativas podem ser suspensas."],
    items: [["Stream ativa", "Loja em segundo plano"], ["Stream ativa", "Loja elegível para suspensão"]],
    enabled: false
  },
  abas: {
    title: "Retoma a tua sessão.",
    description: "Guarda as abas num espaço de trabalho com uma nota. Experimenta reabrir um espaço de exemplo.",
    headings: ["Espaço guardado", "Espaço aberto"],
    states: ["Reabrir espaço", "Fechar espaço"],
    messages: ["O espaço está guardado.", "O espaço está aberto."],
    items: [["Sessão de fim de semana"], ["Twitch", "Guia de jogo", "Steam"]],
    enabled: false
  }
};

const demoOptions = [...document.querySelectorAll("[data-demo]")];
const showcase = document.querySelector("#showcase");
const demoSwitch = document.querySelector("#demo-switch");
const example = document.querySelector(".example");
const screenshot = document.querySelector(".screenshot");
const gamingSwitch = document.querySelector("#gaming-switch");
let activeDemo = "inicio";

function renderSession() {
  const enabled = exampleModes.gaming.enabled;
  gamingSwitch.setAttribute("aria-pressed", String(enabled));
  gamingSwitch.querySelector("span").textContent = enabled ? "Ligado" : "Desligado";
  gamingSwitch.closest(".session").dataset.gaming = String(enabled);
  for (const label of document.querySelectorAll("[data-idle]")) {
    label.textContent = enabled ? "Pode suspender" : "Regras normais";
  }
}

function renderDemo(animate = false) {
  const mode = exampleModes[activeDemo];
  const home = activeDemo === "inicio";
  const state = Number(Boolean(mode.enabled));
  document.querySelector("#demo-name").textContent = mode.title;
  document.querySelector("#demo-description").textContent = mode.description;
  openPreview.hidden = !home || typeof previewDialog.showModal !== "function";
  demoSwitch.hidden = home;
  example.hidden = home;
  screenshot.hidden = !home;
  showcase.dataset.mode = activeDemo;
  showcase.dataset.enabled = String(Boolean(mode.enabled));
  for (const option of demoOptions) {
    const selected = option.dataset.demo === activeDemo;
    option.setAttribute("aria-pressed", String(selected));
    if (selected) document.querySelector("#window-title").textContent = option.textContent;
  }
  document.querySelector("#demo-status").textContent = home ? "" : mode.messages[state];
  if (!home) {
    demoSwitch.textContent = mode.states[state];
    demoSwitch.setAttribute("aria-pressed", String(mode.enabled));
    document.querySelector("#example-title").textContent = mode.headings[state];
    const items = mode.items[state].map(text => {
      const item = document.createElement("li");
      item.textContent = text;
      return item;
    });
    document.querySelector("#example-items").replaceChildren(...items);
  }
  if (animate && motionEnabled) {
    const panel = home ? screenshot : example;
    animateUi(panel, [{opacity: .3, transform: "translateX(15px) scale(1.025)"}, {opacity: 1, transform: "none"}], {duration: 460, easing: "cubic-bezier(.2,.8,.2,1)"});
    animateUi(document.querySelector("#demo-name"), [{opacity: .35, transform: "translateY(9px)"}, {opacity: 1, transform: "none"}], {duration: 350});
  }
}

for (const option of demoOptions) {
  option.addEventListener("click", () => {
    if (option.dataset.demo === activeDemo) return;
    activeDemo = option.dataset.demo;
    renderDemo(true);
  });
}
demoSwitch.addEventListener("click", () => {
  const mode = exampleModes[activeDemo];
  mode.enabled = !mode.enabled;
  renderDemo();
  if (activeDemo === "gaming") renderSession();
  animateUi(example, [{filter: "brightness(1.35)"}, {filter: "brightness(1)"}], {duration: 420});
});
gamingSwitch.addEventListener("click", () => {
  exampleModes.gaming.enabled = !exampleModes.gaming.enabled;
  renderSession();
  if (activeDemo === "gaming") renderDemo();
});
renderDemo();
renderSession();

if ("IntersectionObserver" in window) {
  const links = [...document.querySelectorAll("#menu-site a")];
  const sections = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      for (const link of links) {
        if (link.hash === "#" + entry.target.id) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      }
    }
  }, {rootMargin: "-18% 0px -58% 0px"});
  for (const link of links) sections.observe(document.querySelector(link.hash));
}

const stage = document.querySelector(".window-stage");
const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
stage.addEventListener("pointermove", event => {
  if (!motionEnabled || !finePointer.matches || event.pointerType === "touch") return;
  const box = stage.getBoundingClientRect();
  const x = (event.clientX - box.left) / box.width - .5;
  const y = (event.clientY - box.top) / box.height - .5;
  stage.style.setProperty("--yaw", (x * 7) + "deg");
  stage.style.setProperty("--pitch", (-y * 5) + "deg");
}, {passive: true});
stage.addEventListener("pointerleave", () => {
  stage.style.removeProperty("--yaw");
  stage.style.removeProperty("--pitch");
});

const siteMenu = document.querySelector("#menu-site");
const menuButton = document.querySelector(".menu-toggle");
const mobileMenu = matchMedia("(max-width: 820px)");

function setMenu(open) {
  const mobile = mobileMenu.matches;
  siteMenu.hidden = mobile && !open;
  menuButton.hidden = !mobile;
  menuButton.setAttribute("aria-expanded", String(mobile && open));
  menuButton.setAttribute("aria-label", mobile && open ? "Fechar menu" : "Abrir menu");
}

menuButton.closest(".mast-inner").classList.add("menu-ready");
setMenu(false);
mobileMenu.addEventListener("change", () => setMenu(false));
menuButton.addEventListener("click", () => setMenu(siteMenu.hidden));
siteMenu.addEventListener("click", (event) => {
  if (!mobileMenu.matches || !event.target.closest("a")) return;
  setMenu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || !mobileMenu.matches || siteMenu.hidden) return;
  setMenu(false);
  menuButton.focus();
});

