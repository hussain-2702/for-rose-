const $ = s => document.querySelector(s);
const all = s => document.querySelectorAll(s);
all("[data-name]").forEach(e => e.textContent = CONFIG.name);
all("[data-full]").forEach(e => e.textContent = CONFIG.fullName);
$("#final").textContent = CONFIG.finalMessage;

/* ---------- Moving between screens ---------- */
let current = "s-open", fireTimer, busy = false;
async function go(id) {
  if (busy) return;
  busy = true;
  clearInterval(fireTimer);
  clearTimeout(typeTimer);
  const old = $(".scene.on");
  const out = old.animate({ opacity: [1, 0], translate: ["0 0", "0 -18px"] },
    { duration: 500, easing: "ease-in-out", fill: "forwards" });
  await out.finished;
  old.classList.remove("on");
  out.cancel();
  current = id;
  scrollTo(0, 0);
  $("#" + id).classList.add("on");
  busy = false;
  if (id === "s-cake") { lightCandles(); burst(innerWidth / 2, innerHeight / 3, 60); }
  if (id === "s-letter") typeLetter();
  if (id === "s-end") { firework(); fireTimer = setInterval(firework, 1100); }
}
all("[data-go]").forEach(b => b.onclick = () => go(b.dataset.go));

/* ---------- Cake ---------- */
function lightCandles() {
  $("#candles").innerHTML = "";
  $("#toLetter").classList.add("hide");
  $("#hint").textContent = "Close your eyes, make a wish, then tap each candle.";
  for (let i = 0; i < 5; i++) {
    const c = document.createElement("button");
    c.className = "candle";
    c.setAttribute("aria-label", "Blow out candle " + (i + 1));
    c.onclick = () => {
      c.classList.add("out");
      c.disabled = true;
      if (!$(".candle:not(.out)")) {
        $("#hint").textContent = "Ameen. May every wish of yours come true.";
        $("#toLetter").classList.remove("hide");
        burst(innerWidth / 2, innerHeight / 2, 100);
      }
    };
    $("#candles").append(c);
  }
}

/* ---------- Typed letter ---------- */
let typeTimer;
function typeLetter() {
  // Lay out the whole letter first, then fade in letter by letter: no jumping
  const spans = Array.from(CONFIG.letter, ch => {
    const s = document.createElement("span");
    s.textContent = ch;
    return s;
  });
  $("#typed").replaceChildren(...spans);
  ["#sign", "#toMem"].forEach(s => $(s).classList.add("hide"));
  $("#skip").classList.remove("hide");
  let i = 0;
  const done = () => {
    clearTimeout(typeTimer);
    spans.forEach(s => s.classList.add("seen"));
    ["#sign", "#toMem"].forEach(s => $(s).classList.remove("hide"));
    $("#skip").classList.add("hide");
  };
  $("#skip").onclick = done;
  typeTimer = setTimeout(function next() {
    if (i >= spans.length) return done();
    const s = spans[i++];
    s.classList.add("seen");
    typeTimer = setTimeout(next, ".,\n".includes(s.textContent) ? 220 : 32);
  }, 900);
}

/* ---------- Photos and timeline ---------- */
let p = 0;
function showPhoto(step) {
  const n = CONFIG.photos.length;
  p = (p + step + n) % n;
  const photo = CONFIG.photos[p], img = $("#img"), card = $("#card");
  img.hidden = false;
  img.onerror = () => img.hidden = true;
  img.src = photo.src;
  img.alt = photo.caption;
  $("#empty").textContent = "Add " + photo.src;
  $("#cap").textContent = photo.caption;
  $("#count").textContent = (p + 1) + " of " + n;
  if (step) card.animate({ opacity: [0, 1], translate: [step * 50 + "px 0", "0 0"], rotate: [step * 5 + "deg", "0deg"] },
    { duration: 700, easing: "cubic-bezier(.22,1,.36,1)" });
}
$("#prev").onclick = () => showPhoto(-1);
$("#next").onclick = () => showPhoto(1);
let startX = 0;
$("#card").ontouchstart = e => startX = e.touches[0].clientX;
$("#card").ontouchend = e => {
  const dx = e.changedTouches[0].clientX - startX;
  if (Math.abs(dx) > 40) showPhoto(dx < 0 ? 1 : -1);
};
CONFIG.photos.forEach(ph => new Image().src = ph.src);
showPhoto(0);
CONFIG.timeline.forEach(t => {
  const li = document.createElement("li"), b = document.createElement("b");
  b.textContent = t.when;
  li.append(b, t.what);
  $("#timeline").append(li);
});

/* ---------- Hearts, sparkles, fireworks ---------- */
const cv = $("#sky"), ctx = cv.getContext("2d");
let bits = [], last = 0;
function size() {
  const d = Math.min(devicePixelRatio || 1, 2);
  cv.width = innerWidth * d; cv.height = innerHeight * d;
  ctx.setTransform(d, 0, 0, d, 0, 0);
}
addEventListener("resize", size); size();
// Each colour of heart is drawn once, then reused: much faster
const sprites = ["#ff8fbd", "#ffd9e8", "#ffd59a", "#d9a8ff"].map(color => {
  const s = document.createElement("canvas");
  s.width = s.height = 64;
  const c = s.getContext("2d");
  c.fillStyle = color; c.font = "60px serif"; c.textAlign = "center"; c.textBaseline = "middle";
  c.fillText("\u2665", 32, 34);
  return s;
});
const pick = () => sprites[Math.random() * sprites.length | 0];
function burst(x, y, n) {
  const img = pick();
  for (let i = 0; i < n && bits.length < 450; i++) {
    const a = Math.random() * 6.28, v = 1 + Math.random() * 4;
    bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: .035, life: 100, s: 6 + Math.random() * 10, img: i % 3 ? img : pick() });
  }
}
function firework() { if (!document.hidden) burst(innerWidth * (.15 + Math.random() * .7), innerHeight * (.1 + Math.random() * .45), 55); }
addEventListener("pointerdown", e => { if (current === "s-end") burst(e.clientX, e.clientY, 60); });
setInterval(() => {
  if (document.hidden || bits.length > 300) return;
  bits.push({ x: Math.random() * innerWidth, y: innerHeight + 10, vx: Math.random() * .6 - .3, vy: -.4 - Math.random() * .7, g: 0, life: 700, s: 7 + Math.random() * 14, img: pick() });
}, 420);
requestAnimationFrame(function draw(now) {
  // Same speed on 60Hz and 120Hz screens
  const k = Math.min((now - last) / 16.7, 3); last = now;
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  bits = bits.filter(b => (b.life -= k) > 0);
  for (const b of bits) {
    b.x += b.vx * k; b.y += b.vy * k; b.vy += b.g * k;
    ctx.globalAlpha = Math.max(0, Math.min(.85, b.life / 60));
    ctx.drawImage(b.img, b.x, b.y, b.s, b.s);
  }
  requestAnimationFrame(draw);
});

/* ---------- Music (starts only when tapped) ---------- */
const btn = $("#music");
let playing = false, audio, ac, loop;
function musicBox() {
  const notes = [392,392,440,392,523,494, 392,392,440,392,587,523, 392,392,784,659,523,494,440, 698,698,659,523,587,523];
  notes.forEach((f, i) => {
    const t = ac.currentTime + i * .5, o = ac.createOscillator(), g = ac.createGain();
    o.frequency.value = f;
    g.gain.setValueAtTime(.12, t);
    g.gain.exponentialRampToValueAtTime(.001, t + 1);
    o.connect(g).connect(ac.destination);
    o.start(t); o.stop(t + 1);
  });
}
function stopMusic() {
  playing = false;
  if (audio) audio.pause();
  clearInterval(loop);
  if (ac) { ac.close(); ac = null; }
  btn.textContent = "♪ Play music";
  btn.setAttribute("aria-pressed", "false");
}
btn.onclick = () => {
  if (playing) return stopMusic();
  playing = true;
  btn.textContent = "❚❚ Pause music";
  btn.setAttribute("aria-pressed", "true");
  if (CONFIG.music) {
    audio = audio || new Audio(CONFIG.music);
    audio.loop = true;
    audio.play().catch(stopMusic);
  } else {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    musicBox();
    loop = setInterval(musicBox, 14000);
  }
};

/* ---------- Roses, petals and sparkles ---------- */
document.querySelectorAll(".rose").forEach(rose => {
  for (let i = 0; i < 20; i++) {
    const p = document.createElement("i"), size = 82 - i * 3.3, a = i * 137.5;
    p.style.cssText = `width:${size}px;height:${size}px;transform:translate(-50%,-50%) rotate(${a}deg) translateY(${(i - 19) * 1.7}px);animation-delay:${.3 + i * .07}s`;
    rose.append(p);
  }
});
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
for (let i = 0; i < (calm ? 0 : 18); i++) {
  const p = document.createElement("span"), size = 9 + Math.random() * 13, x = Math.random() * 100;
  p.className = "petal";
  p.style.cssText = `width:${size}px;height:${size}px`;
  document.body.append(p);
  const time = 9000 + Math.random() * 9000;
  p.animate([
    { transform: `translate3d(${x}vw,-8vh,0) rotate(0deg) rotateX(0deg)` },
    { transform: `translate3d(${x + 12}vw,50vh,0) rotate(200deg) rotateX(180deg)` },
    { transform: `translate3d(${x - 4}vw,108vh,0) rotate(400deg) rotateX(360deg)` }
  ], { duration: time, iterations: Infinity, delay: -Math.random() * time });
}
let lastSpark = 0;
function sparkle(e) {
  if (calm || Date.now() - lastSpark < 70) return;
  lastSpark = Date.now();
  const s = document.createElement("span");
  s.className = "spark";
  s.textContent = "✦";
  document.body.append(s);
  const at = `${e.clientX - 8}px,${e.clientY - 12}px`;
  s.animate([
    { transform: `translate(${at}) scale(.3)`, opacity: 1 },
    { transform: `translate(${at}) translateY(-35px) scale(1.5) rotate(120deg)`, opacity: 0 }
  ], { duration: 900, easing: "ease-out" }).onfinish = () => s.remove();
}
addEventListener("pointerdown", sparkle);
addEventListener("pointermove", sparkle);

/* ---------- Bouquets, grand cake, crown and gold sparkles ---------- */
function makeRose(deep) {
  const rose = document.createElement("div");
  rose.className = deep ? "rose deep" : "rose";
  for (let i = 0; i < 20; i++) {
    const p = document.createElement("i"), size = 82 - i * 3.3;
    p.style.cssText = `width:${size}px;height:${size}px;transform:translate(-50%,-50%) rotate(${i * 137.5}deg) translateY(${(i - 19) * 1.7}px)`;
    rose.append(p);
  }
  return rose;
}
["tl", "bl", "br"].forEach(corner => {
  const box = document.createElement("div");
  box.className = "bouquet " + corner;
  [[85, 4, 20], [20, 90, 70], [72, 72, 45]].forEach(([x, y, turn]) => {
    const leaf = document.createElement("b");
    leaf.style.cssText = `left:${x}px;top:${y}px;rotate:${turn}deg`;
    box.append(leaf);
  });
  [[0, 0, 1, true], [66, -8, .6, false], [-6, 68, .55, false]].forEach(([x, y, s, deep]) => {
    const r = makeRose(deep);
    r.style.cssText = `left:${x}px;top:${y}px;scale:${s}`;
    box.append(r);
  });
  document.body.append(box);
});
const cake = document.querySelector(".cake"), mid = document.createElement("div");
mid.className = "tier mid";
cake.insertBefore(mid, cake.querySelector(".bottom"));
[[20, 140, true], [215, 205, false], [250, 215, true]].forEach(([x, y, deep]) => {
  const r = makeRose(deep);
  r.style.cssText = `left:${x}px;top:${y}px`;
  cake.style.position = "relative";
  cake.append(r);
});
const crown = document.querySelector("svg.crown");
if (crown) crown.innerHTML = `<defs><linearGradient id="au" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff1bd"/><stop offset=".5" stop-color="#d9a441"/><stop offset="1" stop-color="#ffe7a3"/></linearGradient></defs>
<g fill="url(#au)" stroke="#fff3d6"><path d="M14 56 4 20 30 38 40 12 49 37 60 3 71 37 80 12 90 38 116 20 106 56Z"/><rect x="13" y="56" width="94" height="10" rx="4"/></g>
<g fill="#ff5f9e" stroke="#fff"><circle cx="4" cy="19" r="4"/><circle cx="40" cy="12" r="4"/><circle cx="60" cy="5" r="5"/><circle cx="80" cy="12" r="4"/><circle cx="116" cy="19" r="4"/><ellipse cx="60" cy="45" rx="6" ry="8"/></g>
<g fill="#fff"><circle cx="28" cy="61" r="2.5"/><circle cx="44" cy="61" r="2.5"/><circle cx="60" cy="61" r="2.5"/><circle cx="76" cy="61" r="2.5"/><circle cx="92" cy="61" r="2.5"/></g>`;
// Redraw the floating hearts as soft golden sparkles
sprites.forEach((s, i) => {
  const c = s.getContext("2d");
  c.clearRect(0, 0, 64, 64);
  const glow = c.createRadialGradient(32, 32, 0, 32, 32, 30);
  glow.addColorStop(0, ["#ffe3a6", "#ffffff", "#ffc4dc", "#f7d28a"][i]);
  glow.addColorStop(1, "transparent");
  c.fillStyle = glow;
  c.beginPath();
  c.moveTo(32, 0);
  [[64, 32], [32, 64], [0, 32], [32, 0]].forEach(([x, y]) => c.quadraticCurveTo(32, 32, x, y));
  c.fill();
});

/* ---------- A different photo on each page ---------- */
function framed(src, before) {
  const box = document.createElement("div"), img = new Image();
  box.className = "arch";
  box.style.cssText = "width:min(220px,62vw);aspect-ratio:4/5;overflow:hidden;flex:none;margin:12px 0;border:2px solid #ffd59a;border-radius:999px 999px 22px 22px;isolation:isolate";
  img.style.cssText = "display:block;width:100%;height:100%;object-fit:cover";
  img.src = src;
  img.alt = "Rose";
  img.onerror = () => box.remove();
  box.append(img);
  before.parentNode.insertBefore(box, before);
}
framed("red.jpg", document.querySelector("#s-letter .paper"));
framed("office.jpg", document.querySelector("#final"));
document.querySelector("#s-end .rose")?.remove();
// Gallery: only real photos, and never show unfinished [placeholder] text
const captions = ["Yeh muskurahat", "Simply you", "Meri princess"];
const mine = CONFIG.photos.map(x => x.caption).filter(c => !c.startsWith("["));
CONFIG.photos.splice(0, CONFIG.photos.length, ...["photos/2.jpg", "photos/3.jpg", "photos/1.jpg"]
  .map((src, i) => ({ src, caption: mine[i] || captions[i] })));
p = 0;
showPhoto(0);
document.querySelectorAll("#timeline li").forEach(li => { if (li.textContent.includes("[")) li.remove(); });

/* ---------- Memories page: only the text screenshot ---------- */
(() => {
  const page = document.querySelector("#s-mem");
  page.querySelectorAll("#card, .nav, h3, #timeline").forEach(el => el.style.display = "none");
  const shot = new Image();
  shot.alt = "A message to remember";
  shot.style.cssText = "width:100%;max-width:360px;height:auto;border-radius:18px;border:2px solid #ffd59a;box-shadow:0 0 45px #ff7eb377";
  shot.onerror = () => { shot.onerror = null; shot.src = "chat.png"; };
  shot.src = "chat.jpg";
  page.querySelector("[data-go]").before(shot);
})();

/* ---------- Smoother on phones ---------- */
removeEventListener("pointermove", sparkle);
document.head.insertAdjacentHTML("beforeend", `<style>
h1,h2,.newyear,.scene.on>h1,.scene.on>h2,.scene.on>.newyear{filter:none;animation:rise 1.1s cubic-bezier(.22,1,.36,1) backwards}
.rose{filter:none}
#music{backdrop-filter:none;-webkit-backdrop-filter:none}
.petal,.bouquet,#sky{will-change:transform}
.gifts{display:flex;gap:14px}
.gift{font-size:3.4rem;background:none;border:0;transition:transform .4s cubic-bezier(.3,1.8,.5,1)}
.gift:active{transform:scale(1.25) rotate(8deg)}
.field{position:relative;width:100%;height:220px;border:1px solid #ffd59a88;border-radius:24px;background:#ffffff0d}
.catch{position:absolute;left:0;top:0;font-size:3rem;background:none;border:0;transition:transform .55s cubic-bezier(.22,1,.36,1)}
#wish{width:100%;padding:14px 18px;border-radius:30px;border:1px solid #ffd59a;background:#ffffff14;color:#fff;font:1rem Mulish,sans-serif;text-align:center}
</style>`);

/* ---------- Activities page ---------- */
const play = document.createElement("section");
play.className = "scene";
play.id = "s-play";
play.innerHTML = `<h2>Play, princess</h2>
<p id="giftText">Pick a gift. Open all three.</p>
<div class="gifts"><button class="gift">🎁</button><button class="gift">🎁</button><button class="gift">🎁</button></div>
<h3>Catch the rose</h3>
<p id="score">Catch it 7 times</p>
<div class="field"><button class="catch" aria-label="Catch the rose">🌹</button></div>
<h3>Your New Year wish</h3>
<input id="wish" maxlength="60" placeholder="Write it here…">
<button class="btn ghost" id="send">Send it to the stars ✨</button>
<button class="btn" id="finish">One last surprise</button>`;
document.querySelector("main").insertBefore(play, document.querySelector("#s-end"));
document.querySelector("#s-mem [data-go]").dataset.go = "s-play";
play.querySelector("#finish").onclick = () => go("s-end");

// Edit these three gifts in your own words
const gifts = ["🌹 One day planned only around you", "🍰 Your favourite treat, on me", "🤗 A hug whenever you ask"];
play.querySelectorAll(".gift").forEach((g, i) => g.onclick = () => {
  g.textContent = "💝";
  play.querySelector("#giftText").textContent = gifts[i];
  burst(innerWidth / 2, innerHeight / 3, 40);
});

let caught = 0;
const rosebud = play.querySelector(".catch"), field = play.querySelector(".field");
rosebud.onclick = e => {
  caught++;
  burst(e.clientX, e.clientY, 25);
  play.querySelector("#score").textContent = caught < 7 ? caught + " of 7" : "You caught it. Mera dil toh pehle hi pakad liya tha.";
  rosebud.style.transform = `translate(${Math.random() * (field.clientWidth - 70)}px,${Math.random() * (field.clientHeight - 80)}px)`;
};

play.querySelector("#send").onclick = () => {
  const input = play.querySelector("#wish");
  if (!input.value.trim()) return input.focus();
  input.animate([{ transform: "none", opacity: 1 }, { transform: "translateY(-260px) scale(.2)", opacity: 0 }], { duration: 1600, easing: "ease-in" })
    .onfinish = () => { input.value = ""; input.placeholder = "Ameen. Your wish is on its way."; firework(); firework(); };
};

/* ---------- More activities: scratch card, question ---------- */
(() => {
  const finish = play.querySelector("#finish");
  finish.insertAdjacentHTML("beforebegin", `
<h3>Scratch the secret</h3>
<div style="position:relative;width:300px;max-width:100%;height:130px">
  <p style="position:absolute;inset:0;display:grid;place-items:center;padding:14px;border-radius:20px;background:#fff0f6;color:#7d1f5c;font:italic 600 1.45rem/1.3 'Cormorant Garamond',serif">Tum meri sabse pyaari dua ho 🤍</p>
  <canvas id="scratch" width="300" height="130" style="position:absolute;inset:0;width:100%;height:100%;border-radius:20px;touch-action:none;transition:opacity 1s"></canvas>
</div>
<h3>Will you stay my princess forever?</h3>
<div style="display:flex;gap:18px">
  <button class="btn" id="yes">Yes</button>
  <button class="btn ghost" id="no" style="transition:transform .35s cubic-bezier(.22,1,.36,1)">No</button>
</div>
<p id="answer"></p>`);

  // Scratch card
  const cover = play.querySelector("#scratch"), c = cover.getContext("2d");
  const gold = c.createLinearGradient(0, 0, 300, 130);
  gold.addColorStop(0, "#b98532"); gold.addColorStop(.5, "#ffe9b0"); gold.addColorStop(1, "#b98532");
  c.fillStyle = gold; c.fillRect(0, 0, 300, 130);
  c.fillStyle = "#6e1446"; c.font = "600 20px serif"; c.textAlign = "center";
  c.fillText("Scratch with your finger ✨", 150, 72);
  c.globalCompositeOperation = "destination-out";
  let rubs = 0;
  cover.onpointermove = cover.onpointerdown = e => {
    const r = cover.getBoundingClientRect();
    c.beginPath();
    c.arc((e.clientX - r.left) * 300 / r.width, (e.clientY - r.top) * 130 / r.height, 24, 0, 6.3);
    c.fill();
    if (++rubs === 45) { cover.style.opacity = 0; cover.style.pointerEvents = "none"; firework(); }
  };

  // The "No" button runs away
  const no = play.querySelector("#no");
  no.onpointerdown = no.onclick = () => {
    no.style.transform = `translate(${Math.random() * 120 - 60}px,${Math.random() * 100 - 50}px)`;
  };
  play.querySelector("#yes").onclick = () => {
    play.querySelector("#answer").textContent = "Pakka? Ab toh wapas nahi le sakti. 💍🌹";
    no.style.visibility = "hidden";
    firework(); firework(); firework();
  };
})();

/* ---------- Her song, played by YouTube's own player ---------- */
(() => {
  const SONG = "MxfbUPpwDlw"; // I Think They Call This Love, official lyric video
  document.head.insertAdjacentHTML("beforeend", `<style>
  #player{position:fixed;right:14px;bottom:calc(14px + env(safe-area-inset-bottom));width:200px;height:200px;border:2px solid #ffd59a;border-radius:18px;z-index:5;box-shadow:0 0 30px #ff7eb377}
  body.playing .scene{padding-bottom:250px}
  </style>`);
  let player;
  function toggle() {
    if (player) { player.remove(); player = null; }
    else {
      player = document.createElement("iframe");
      player.id = "player";
      player.title = "I Think They Call This Love";
      player.allow = "autoplay; encrypted-media";
      player.referrerPolicy = "strict-origin-when-cross-origin";
      player.src = `https://www.youtube-nocookie.com/embed/${SONG}?autoplay=1&playsinline=1&loop=1&playlist=${SONG}`;
      document.body.append(player);
    }
    document.body.classList.toggle("playing", !!player);
    btn.textContent = player ? "❚❚ Stop music" : "♪ Play music";
    btn.setAttribute("aria-pressed", String(!!player));
  }
  stopMusic();
  btn.onclick = toggle;
  document.querySelector("#s-open [data-go]").addEventListener("click", () => { if (!player) toggle(); });
})();
