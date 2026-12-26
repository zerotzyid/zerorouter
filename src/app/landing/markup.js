import "server-only";

// Landing page markup — the "living" design (hero artwork, ticker, bento
// features, configurator, fallback simulator, pricing profiles, comparison
// table, FAQ, CTA). Rendered by both `/` (src/app/page.js) and `/landing`
// (src/app/landing/page.js) so the two URLs never drift apart.
//
// Header and footer are the responsive parts: on narrow screens the nav
// collapses to a hamburger and the footer grid stacks.

const BRAND = "ZR-ROUTER";

// Hero + CTA artwork (identical in both places in the reference).
function art() {
  const tower = (x, y, w, h, rows) => {
    const cells = [];
    for (let i = 0; i < rows; i++) {
      const rowY = y + 10 + i * 18;
      cells.push(
        `<rect x="${x + 7}" y="${rowY}" width="${w - 14}" height="9" fill="#1b2f66"/>` +
          `<circle class="led" style="animation-delay:${(i * 0.25) % 1.5}s" cx="${x + w - 7}" cy="${rowY + 4.5}" r="2" fill="#8fd0ff"/>`
      );
    }
    return (
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#0b1738"/>` +
      `<path d="M${x} ${y}l7-8h${w}l-7 8z" fill="#3c63b8"/>` +
      cells.join("")
    );
  };

  const waves = [
    ["M150 268h90", "#8fb4ff", 0],
    ["M300 280h130", "#4f7fe8", 0.3],
    ["M210 292h60", "#8fb4ff", 0.6],
    ["M520 276h100", "#4f7fe8", 0.9],
    ["M60 284h50", "#4f7fe8", 1.2],
  ]
    .map(
      ([d, stroke, delay]) =>
        `<path class="wave" style="animation-delay:${delay}s" d="${d}" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/>`
    )
    .join("");

  return (
    `<svg class="art" viewBox="0 0 800 300" aria-hidden="true">` +
    `<g class="moon"><circle cx="360" cy="118" r="70" fill="#2f6bff"/><circle cx="388" cy="96" r="62" fill="#dbe7ff"/></g>` +
    `<path d="M90 262L250 120l80 76 55-42 125 108z" fill="#8ea8d6"/>` +
    `<path d="M330 196l55-42 125 108h-120z" fill="#6d8ac4"/>` +
    `<path d="M0 262l120-78 90 52 70-30 150 56z" fill="#243f7a"/>` +
    tower(540, 128, 44, 134, 7) +
    tower(598, 78, 56, 184, 9) +
    tower(668, 46, 62, 216, 11) +
    `<rect y="260" width="800" height="40" fill="#0b1738"/>` +
    `<g fill="#0b1738"><path d="M36 188l13 34h-26z"/><path d="M62 205l9 23h-18z"/><path d="M470 196l11 29h-22z"/><path d="M744 186l14 36h-28z"/><path d="M772 206l9 23h-18z"/></g>` +
    waves +
    `<path d="M140 60q9-9 17 0q9-9 17 0M196 36q7-7 13 0q7-7 13 0" fill="none" stroke="#0b1738" stroke-width="2.5"/>` +
    `</svg>`
  );
}

const LOGO =
  `<svg class="nav-logo" viewBox="0 0 32 32" aria-hidden="true">` +
  `<rect x="2" y="2" width="6" height="28" rx="2" fill="#4f8cff"/>` +
  `<rect x="10" y="2" width="6" height="10" rx="2" fill="#4f8cff"/>` +
  `<rect x="10" y="14" width="6" height="8" rx="2" fill="#4f8cff"/>` +
  `<rect x="10" y="24" width="6" height="6" rx="2" fill="#4f8cff"/>` +
  `<path d="M20 6h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H20" fill="none" stroke="#4f8cff" stroke-width="2"/>` +
  `<circle cx="26" cy="10" r="2" fill="#4f8cff"/>` +
  `<circle cx="28" cy="20" r="2" fill="#4f8cff"/>` +
  `</svg>`;

const TICKER = [
  "Satu endpoint untuk 40+ provider",
  "Fallback otomatis saat kena limit",
  "Kombinasi model dan round-robin",
  "Kuota dan batas per API key",
  "OAuth dan API key terpusat",
  "Sinkronisasi konfigurasi cloud",
  "Statistik token dan biaya real-time",
  "Database SQLite mandiri",
];

const FEATURES = [
  {
    cls: "wide ice",
    eye: "Pemakaian",
    title: "Semua angka di satu tempat",
    body: "Token, biaya, dan latensi per key dan per akun.",
    bars: true,
  },
  {
    cls: "blue",
    eye: "Keamanan",
    title: "Kunci pintunya",
    body: "Perlindungan untuk akun dan key.",
    pills: ["2FA", "SSO", "Enkripsi"],
  },
  { cls: "", eye: "Fallback", title: "Limit bukan akhir", body: "Akun cadangan mengambil alih." },
  { cls: "", eye: "Kombinasi", title: "Satu nama, banyak model", body: "Fallback atau round-robin." },
  { cls: "", eye: "Media", title: "Lebih dari teks", body: "Tersedia penyedia media, termasuk suara." },
];

const PLANS = [
  {
    name: "Pribadi",
    rpm: "60 RPM",
    rows: [
      ["Model", "Semua"],
      ["IP", "Bebas"],
    ],
    hot: false,
    msg: "Profil Pribadi dipilih (contoh)",
  },
  {
    name: "Bot",
    rpm: "30 RPM",
    rows: [
      ["Model", "4 pilihan"],
      ["IP", "1 alamat"],
    ],
    hot: true,
    msg: "Profil Bot dipilih (contoh)",
  },
  {
    name: "Tim",
    rpm: "120 RPM",
    rows: [
      ["Model", "Semua"],
      ["IP", "Kantor"],
    ],
    hot: false,
    msg: "Profil Tim dipilih (contoh)",
  },
];

const COMPARE = [
  ["Kena limit", "Permintaan gagal", "Pindah ke akun cadangan"],
  ["Ganti model", "Ubah kode aplikasi", "Ubah kombinasi di dasbor"],
  ["Banyak pemakai", "Berbagi satu key", "Key dan kuota per orang"],
  ["Pemakaian", "Cek di tiap provider", "Satu dasbor"],
];

const STEPS = [
  ["01", "Hubungkan provider", "Login OAuth atau tempel API key."],
  ["02", "Buat API key", "Tentukan kuota, model, dan IP yang diizinkan."],
  ["03", "Arahkan aplikasimu", "Ganti base URL, selesai."],
];

const FAQS = [
  [
    "Apakah harus mengubah kode aplikasi?",
    "Kalau aplikasimu mendukung format OpenAI, cukup ganti base URL dan API key.",
  ],
  ["Datanya disimpan di mana?", "Di database SQLite pada server yang kamu jalankan sendiri."],
  ["Bisa dipakai banyak orang?", "Bisa. Buat satu API key untuk tiap orang, lengkap dengan batasnya."],
];

const CSS = `.landing *{box-sizing:border-box}
.landing{scroll-behavior:smooth;margin:0;background:radial-gradient(#4f8cff22 1px,transparent 1.5px) 0 0/26px 26px,#05070e;color:#eaf0ff;font-family:"Plus Jakarta Sans",system-ui,sans-serif;line-height:1.55}
.landing .w{max-width:1080px;margin:auto;padding:0 18px}
.landing a{color:inherit}
.landing .mono,.landing pre,.landing .tab{font-family:"JetBrains Mono",ui-monospace,monospace}
.landing .eye{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#6f9bff;font-weight:700}
.landing .btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:0 22px;border-radius:12px;border:1px solid #2a3c6e;background:none;color:inherit;font:700 15px "Bricolage Grotesque",system-ui,sans-serif;text-decoration:none;cursor:pointer;transition:transform .15s,box-shadow .2s}
.landing .btn.p{background:#4f8cff;border-color:#4f8cff;color:#030a1c;box-shadow:0 4px 0 #1f4cae}
.landing .btn:hover{transform:translateY(-2px)}
.landing .btn.p:active{transform:translateY(3px);box-shadow:0 1px 0 #1f4cae}
.landing .hero{background:#e4ecff;color:#0b1738;border-radius:28px;overflow:hidden;animation:up .7s backwards}
.landing .hero .txt{padding:clamp(24px,6vw,60px) clamp(22px,6vw,60px) 10px}
.landing .hero .eye{color:#1f4cae}
.landing h1{font-family:"Bricolage Grotesque",system-ui,sans-serif;font-size:clamp(40px,8.5vw,88px);line-height:.95;letter-spacing:-.04em;margin:14px 0 18px;font-weight:800}
.landing h1 span{color:#1f56d6;display:block}
.landing .hero p{max-width:44ch;font-size:17px;margin:0 0 24px;font-family:"Bricolage Grotesque",system-ui,sans-serif}
.landing .hero .btn{border-color:#0b1738}
.landing .hero .btn.p{border-color:#4f8cff}
.landing .acts{display:flex;gap:12px;flex-wrap:wrap}
.landing .art{display:block;width:100%;height:auto}
.landing .moon{animation:float 5s ease-in-out infinite alternate}
.landing .led{animation:blink 1.2s infinite alternate}
.landing .wave{animation:drift 3s ease-in-out infinite alternate}
.landing h2{font-size:clamp(30px,5vw,48px);line-height:1.05;letter-spacing:-.03em;margin:8px 0 22px}
.landing section{padding-top:80px}
.landing .two{display:grid;gap:18px;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr))}
.landing .box{min-width:0;background:#0a1020;border:1px solid #1b2846;border-radius:18px;padding:22px;transition:transform .25s,border-color .25s}
.landing .box:hover{transform:translateY(-4px);border-color:#4f8cff}
.landing .box h3{margin:6px 0;font-size:22px}
.landing .box p{margin:0;color:#9aabd0}
.landing .tabs{display:flex;gap:8px;margin-bottom:14px}
.landing .tab{min-height:44px;padding:0 16px;border-radius:10px;border:1px solid #2a3c6e;background:none;color:#9aabd0;cursor:pointer}
.landing .tab[aria-pressed=true]{background:#4f8cff;border-color:#4f8cff;color:#030a1c;font-weight:700}
.landing pre{margin:0 0 14px;background:#02040a;border-radius:12px;padding:16px;overflow-x:auto;font-size:13px;line-height:1.8;min-height:132px}
.landing .log div{animation:up .35s backwards}
.landing .ok{color:#5ee29a}
.landing .no{color:#ff8b8b}
.landing .dim{color:#7385ad}
.landing table{width:100%;border-collapse:collapse}
.landing td,.landing th{text-align:left;padding:16px 10px;border-bottom:1px solid #1b2846;vertical-align:top}
.landing th{color:#6f9bff;font-size:14px}
.landing td:first-child{font-weight:700}
.landing td:nth-child(2){color:#7385ad}
.landing ol{list-style:none;padding:0;margin:0}
.landing ol li{display:flex;gap:22px;padding:22px 0;border-top:1px solid #1b2846}
.landing ol b{font:800 44px/1 "JetBrains Mono",monospace;color:#2f56b0}
.landing ol h3{margin:0;font-size:22px}
.landing ol p{margin:4px 0 0;color:#9aabd0}
.landing details{border-bottom:1px solid #1b2846;padding:16px 0}
.landing summary{cursor:pointer;font-weight:700;font-size:18px}
.landing details p{color:#9aabd0;margin:10px 0 0}
.landing .tick{overflow:hidden;border-block:1px solid #1b2846;margin-top:22px;padding:12px 0;white-space:nowrap}
.landing .tick div{display:inline-block;animation:move 22s linear infinite}
.landing .tick span{margin:0 22px;color:#9aabd0}
.landing .tick span::before{content:"\\2726 ";color:#4f8cff}
.landing .bento{display:grid;gap:14px;grid-template-columns:repeat(6,1fr)}
.landing .bento>*{grid-column:span 2}
.landing .bento .wide{grid-column:span 4}
.landing .ice{background:#e4ecff;color:#0b1738;border-color:#e4ecff}
.landing .ice p,.landing .ice .eye{color:#1f4cae}
.landing .blue{background:#2f6bff;border-color:#2f6bff;color:#fff}
.landing .blue p,.landing .blue .eye{color:#e4ecff}
.landing .bars{display:flex;gap:7px;align-items:flex-end;height:74px;margin-top:14px}
.landing .bars i{flex:1;background:#4f8cff;border-radius:4px 4px 0 0;animation:grow 1.4s ease-in-out infinite alternate;transform-origin:bottom}
.landing .pill{display:inline-block;border:1px solid currentColor;border-radius:99px;padding:3px 12px;font-size:12px;margin:8px 6px 0 0}
.landing .node{display:flex;justify-content:space-between;gap:10px;padding:13px 0;border-top:1px solid #1b2846}
.landing .dot::before{content:"";display:inline-block;width:8px;height:8px;border-radius:50%;background:currentColor;margin-right:8px;animation:blink 1s infinite alternate}
.landing .plan .big{font:800 38px/1.1 "JetBrains Mono",monospace;margin:12px 0}
.landing .plan .btn{width:100%;margin-top:16px}
.landing .hot{border:2px solid #4f8cff;box-shadow:0 0 40px #4f8cff33}
.landing .queue{display:flex;justify-content:space-between;margin-top:20px;border-top:3px solid #1b2846}
.landing .queue span{padding-top:12px;font-size:13px;color:#7385ad;position:relative}
.landing .queue span::before{content:"";position:absolute;top:-10px;left:0;width:17px;height:17px;border-radius:50%;background:#0a1020;border:3px solid #2a3c6e}
.landing .queue .on{color:#eaf0ff}
.landing .queue .on::before{background:#4f8cff;border-color:#4f8cff}
.landing input,.landing select{width:100%;min-height:48px;border-radius:12px;border:1px solid #2a3c6e;background:#02040a;color:#eaf0ff;padding:0 14px;font:inherit}
.landing label{display:grid;gap:6px;margin-bottom:12px;color:#9aabd0;font-size:14px}
.landing .cta{margin-top:80px;border-radius:28px;overflow:hidden;background:#e4ecff;color:#0b1738;text-align:center}
.landing .cta h2{padding:40px 18px 0;margin:0 0 20px}
.landing .cta .btn{margin-bottom:8px}
@keyframes up{from{opacity:0;translate:0 18px}}
@keyframes float{to{translate:0 -10px}}
@keyframes blink{to{opacity:.2}}
@keyframes drift{to{translate:22px 0}}
@keyframes move{to{translate:-50% 0}}
@keyframes grow{from{scale:1 .55;transform-origin:bottom}}

/* ---- Header (responsive) ---- */
.landing nav{display:flex;justify-content:space-between;align-items:center;gap:16px;padding:16px 0;position:relative}
.landing .nav-brand{display:flex;align-items:center;gap:10px;min-width:0}
.landing .nav-logo{width:28px;height:28px;flex:none}
.landing .brand{font-family:"Bricolage Grotesque",system-ui,sans-serif;font-weight:800;letter-spacing:-.02em;color:#fff;background:linear-gradient(90deg,#4f8cff,#f97815);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;white-space:nowrap}
.landing .nav-links{display:flex;gap:22px;align-items:center}
.landing .nav-links a{color:#9aabd0;text-decoration:none;font-size:14px;white-space:nowrap}
.landing .nav-links a:hover{color:#fff}
.landing .nav-actions{display:flex;gap:10px;align-items:center;flex:none}
.landing .nav-actions .btn{min-height:40px;padding:0 16px;font-size:14px}
.landing .nav-toggle{display:none;flex-direction:column;gap:5px;background:none;border:0;padding:8px;cursor:pointer}
.landing .nav-toggle span{display:block;width:22px;height:2px;background:#eaf0ff;border-radius:2px}
.landing .nav-links.open{display:flex}

/* ---- Footer (responsive) ---- */
.landing footer{margin-top:80px;padding:30px 0 44px;border-top:1px solid #1b2846;color:#7385ad}
.landing .footer-grid{display:grid;grid-template-columns:2fr 1fr 1fr 1fr;gap:40px}
.landing .footer-brand .brand{font-size:20px;background:none;-webkit-text-fill-color:#fff;color:#fff;-webkit-background-clip:unset;margin:10px 0;display:block}
.landing .footer-tagline{color:#7385ad;font-size:14px;line-height:1.6;max-width:340px}
.landing .footer-link-group{display:flex;flex-direction:column;gap:10px;min-width:0}
.landing .footer-link-group strong{font-weight:700;color:#fff;font-size:15px;margin-bottom:4px}
.landing .footer-link-group a{color:#9aabd0;text-decoration:none;font-size:14px}
.landing .footer-link-group a:hover{color:#4f8cff}
.landing .footer-links{display:contents}
.landing .footer-copy{grid-column:1/-1;display:flex;flex-wrap:wrap;align-items:center;gap:8px;border-top:1px solid #1b2846;padding-top:24px;color:#7385ad;font-size:13px}
.landing .footer-copy a{color:#4f8cff;text-decoration:none}
.landing .footer-copy a:hover{text-decoration:underline}
.landing .footer-divider{color:#3a4a6e}

/* ---- Breakpoints ---- */
@media(max-width:900px){
.landing .footer-grid{grid-template-columns:1fr 1fr;gap:32px}
.landing .footer-brand{grid-column:1/-1}
}
@media(max-width:760px){
.landing .bento>*,.landing .bento .wide{grid-column:span 6}
.landing .nav-toggle{display:flex}
.landing .nav-links{display:none;position:absolute;top:100%;left:0;right:0;flex-direction:column;align-items:stretch;gap:0;background:#05070e;border:1px solid #1b2846;border-radius:14px;padding:8px;z-index:20;box-shadow:0 12px 30px #000a}
.landing .nav-links.open{display:flex}
.landing .nav-links a{padding:12px 14px;border-radius:10px;font-size:15px}
.landing .nav-links a:hover{background:#0a1020;color:#fff}
.landing .nav-actions .btn{min-height:38px;padding:0 12px;font-size:13px}
.landing .nav-actions .btn:not(.p){display:none}
}
@media(max-width:560px){
.landing .footer-grid{grid-template-columns:1fr;gap:26px}
.landing .footer-copy{flex-direction:column;align-items:flex-start;gap:6px}
.landing .footer-divider{display:none}
}
@media(prefers-reduced-motion:reduce){.landing *{animation:none!important;scroll-behavior:auto!important}}`;

const SCRIPT = `
(function(){
  var C={
    env:"OPENAI_BASE_URL=http://localhost:20127/v1\\nOPENAI_API_KEY=API_KEY_KAMU",
    py:'from openai import OpenAI\\n\\nclient = OpenAI(\\n  base_url="http://localhost:20127/v1",\\n  api_key="API_KEY_KAMU")',
    js:"import OpenAI from 'openai';\\n\\nconst client = new OpenAI({\\n  baseURL: 'http://localhost:20127/v1',\\n  apiKey: 'API_KEY_KAMU' });"
  };
  var code=document.getElementById('code'),copy=document.getElementById('copy');
  if(!code||!copy)return;
  code.textContent=C.env;
  var tabs=document.querySelectorAll('.tab');
  tabs.forEach(function(b){b.onclick=function(){tabs.forEach(function(x){x.setAttribute('aria-pressed',x===b)});code.textContent=C[b.dataset.k];copy.textContent='Salin'}});
  copy.onclick=async function(){try{await navigator.clipboard.writeText(code.textContent);copy.textContent='Tersalin'}catch(e){copy.textContent='Gagal, salin manual'}};
  var L=[['dim','> POST /v1/chat/completions'],['dim','  coba akun A'],['no','  429 kena limit'],['dim','  coba akun B'],['ok','  200 berhasil'],['dim','  (ilustrasi)']];
  var log=document.getElementById('log'),t=[];
  function run(){t.forEach(clearTimeout);log.textContent='';t=L.map(function(x,i){return setTimeout(function(){var d=document.createElement('div');d.className=x[0];d.textContent=x[1];log.append(d)},i*550)})}
  var btn=document.getElementById('run');
  if(btn){btn.onclick=run;run()}
  document.querySelectorAll('[data-msg]').forEach(function(b){b.onclick=function(){b.textContent='Dipilih (contoh)'}});

  // Header hamburger (mobile only — the media query decides what is visible).
  var toggle=document.querySelector('.nav-toggle'),links=document.querySelector('.nav-links');
  if(toggle&&links){
    toggle.setAttribute('aria-expanded','false');
    toggle.onclick=function(){
      var open=links.classList.toggle('open');
      toggle.setAttribute('aria-expanded',open?'true':'false');
    };
    links.addEventListener('click',function(e){
      if(e.target.tagName==='A'){links.classList.remove('open');toggle.setAttribute('aria-expanded','false')}
    });
  }
})();`;

/**
 * The full landing page body markup (no <html>/<head> — the app shell owns
 * those; the font <link> and the page stylesheet are injected via the
 * App Router's metadata + a scoped <style> tag).
 */
export function landingBody() {
  const ticker = TICKER.map((t) => `<span>${t}</span>`).join("");
  const bars = Array.from({ length: 10 }, (_, i) => {
    const h = [35, 55, 45, 70, 60, 85, 50, 95, 65, 80][i];
    return `<i style="height:${h}%;animation-delay:${(i * 0.11).toFixed(2)}s"></i>`;
  }).join("");

  const features = FEATURES.map((f) => {
    const pills = (f.pills || []).map((p) => `<span class="pill">${p}</span>`).join("");
    const barsHtml = f.bars ? `<div class="bars" aria-hidden="true">${bars}</div>` : "";
    return (
      `<article class="box ${f.cls}">` +
      `<span class="eye mono">${f.eye}</span><h3>${f.title}</h3><p>${f.body}</p>` +
      barsHtml +
      pills +
      `</article>`
    );
  }).join("");

  const plans = PLANS.map((p) => {
    const rows = p.rows
      .map(([k, v]) => `<div class="node"><span>${k}</span><b>${v}</b></div>`)
      .join("");
    return (
      `<article class="box plan${p.hot ? " hot" : ""}"><h3>${p.name}</h3><div class="big">${p.rpm}</div>` +
      rows +
      `<button class="btn${p.hot ? " p" : ""}" data-msg="${p.msg}">Pakai profil</button></article>`
    );
  }).join("");

  const compare = COMPARE.map(
    ([s, a, b]) => `<tr><td>${s}</td><td>${a}</td><td>${b}</td></tr>`
  ).join("");

  const steps = STEPS.map(
    ([n, title, desc]) =>
      `<li><b>${n}</b><div><h3>${title}</h3><p>${desc}</p></div></li>`
  ).join("");

  const faqs = FAQS.map(
    ([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`
  ).join("");

  return `<div class="w">
<nav><div class="nav-brand">${LOGO}<strong class="brand">${BRAND}</strong></div><div class="nav-links"><a href="#coba">Konfigurasi</a><a href="#beda">Kenapa</a><a href="#faq">FAQ</a></div><div class="nav-actions"><button class="nav-toggle" type="button" aria-label="Buka menu"><span></span><span></span><span></span></button><a class="btn" href="/login">Masuk</a><a class="btn p" href="/dashboard">Buka dasbor</a></div></nav>
<header class="hero"><div class="txt"><span class="eye mono">Router AI milikmu sendiri</span><h1>Satu endpoint.<span>Banyak cadangan.</span></h1><p>Saat satu akun kena limit, permintaan pindah ke akun berikutnya.</p><div class="acts"><a class="btn p" href="/dashboard">Buka dasbor</a><a class="btn" href="#coba">Lihat cara pasang</a></div></div>${art()}</header>
<div class="tick" aria-hidden="true"><div>${ticker}${ticker}</div></div>
<section id="coba"><span class="eye mono">Konfigurator</span><h2>Pilih, salin, jalan.</h2><div class="two"><div class="box"><div class="tabs"><button class="tab" aria-pressed="true" data-k="env">env</button><button class="tab" aria-pressed="false" data-k="py">Python</button><button class="tab" aria-pressed="false" data-k="js">Node.js</button></div><pre id="code"></pre><button class="btn p" id="copy">Salin</button></div>
<div class="box"><div class="eye mono">Simulasi fallback</div><pre class="log" id="log" aria-live="polite"></pre><button class="btn" id="run">Putar ulang</button></div></div></section>
<section><span class="eye mono">Fitur</span><h2>Isi dasbornya</h2><div class="bento">${features}</div></section>
<section><span class="eye mono">Pantau</span><h2>Selalu tahu keadaannya</h2><div class="two"><article class="box"><span class="eye mono">Status akun (contoh)</span><div class="node"><span>Akun utama</span><span class="dot ok mono">aktif</span></div><div class="node"><span>Akun cadangan</span><span class="dot ok mono">aktif</span></div><div class="node"><span>Node sendiri</span><span class="dot no mono">cooldown</span></div></article><article class="box"><span class="eye mono">Tes koneksi (contoh)</span><h3>Sedang menguji</h3><div class="queue"><span class="on">Antre</span><span class="on">Siapkan</span><span class="on">Uji</span><span>Siap</span></div></article></div></section>
<section><span class="eye mono">Contoh profil key</span><h2>Atur sesuai pemakai</h2><div class="two" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr))">${plans}</div></section>
<section id="beda"><span class="eye mono">Perbandingan</span><h2>Bedanya terasa saat limit.</h2><table><tr><th scope="col">Situasi</th><th scope="col">Langsung ke provider</th><th scope="col">Lewat ${BRAND}</th></tr>${compare}</table></section>
<section><span class="eye mono">Mulai</span><h2>Tiga langkah.</h2><ol>${steps}</ol></section>
<section id="faq"><h2>Pertanyaan umum</h2>${faqs}</section>
<div class="cta"><h2>Pasang sekali, pakai di semua aplikasi.</h2><a class="btn p" href="/dashboard">Buka dasbor</a>${art()}</div>
<footer>
  <div class="footer-grid">
    <div class="footer-brand">
      ${LOGO}
      <strong class="brand">${BRAND}</strong>
      <p class="footer-tagline">Satu endpoint OpenAI-compatible untuk semua provider AI. Fallback otomatis, kombinasi model, kuota per key, dan dasbor pemakaian di servermu sendiri.</p>
    </div>
    <div class="footer-links">
      <div class="footer-link-group">
        <strong>Produk</strong>
        <a href="/dashboard">Dasbor</a>
        <a href="#coba">Konfigurasi</a>
        <a href="#beda">Kenapa ZR-ROUTER</a>
      </div>
      <div class="footer-link-group">
        <strong>Sumber daya</strong>
        <a href="https://github.com/zerotzyid/zerorouter" target="_blank" rel="noopener noreferrer">GitHub</a>
        <a href="https://www.npmjs.com/package/zr-router" target="_blank" rel="noopener noreferrer">NPM</a>
        <a href="https://github.com/zerotzyid/zerorouter/blob/master/CHANGELOG-PRO.md" target="_blank" rel="noopener noreferrer">Changelog</a>
      </div>
      <div class="footer-link-group">
        <strong>Hukum</strong>
        <a href="https://github.com/zerotzyid/zerorouter/blob/master/LICENSE" target="_blank" rel="noopener noreferrer">MIT License</a>
        <a href="#faq">FAQ</a>
      </div>
    </div>
    <div class="footer-copy">
      <span>© ${new Date().getFullYear()} ZR-ROUTER. Dibuat dengan ❤️ untuk komunitas AI lokal.</span>
      <span class="footer-divider">·</span>
      <span>Berdasarkan <a href="https://github.com/decolua/9router" target="_blank" rel="noopener noreferrer">9Router by decolua</a></span>
    </div>
  </div>
</footer></div>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="" />
<link
  rel="stylesheet"
  href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
/>
<link
  rel="stylesheet"
  href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,700;12..96,800&family=JetBrains+Mono:wght@400;700;800&display=swap"
/>
<style>${CSS}</style>`;
}

export { SCRIPT as LANDING_SCRIPT };

export default landingBody;
