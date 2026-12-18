// Draws the app icon, splash screens and Play Store images from one SVG design and writes them as PNG files:
// assets/ (sources), android/app/src/main/res/ (launcher icons and splash) and kauppa/ (Play Store).
// Run: node tools/kuvake.cjs  (needs Playwright with Chromium)
const { chromium } = require('playwright');
const { mkdirSync } = require('node:fs');
const { dirname, resolve } = require('node:path');

const ROOT = resolve(__dirname, '..');
const RES = ROOT + '/android/app/src/main/res/';
const FONT = 'data:font/woff2;base64,' + require('node:fs').readFileSync(ROOT + '/app/fonts/fredoka.woff2').toString('base64');

// the scene on a 1024 square: sky (background layer) and the flying phone (foreground layer, inside the 66/108 safe zone)
const sky = `
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f80dc"/><stop offset="1" stop-color="#8fd0ff"/></linearGradient>
  </defs>
  <rect width="1024" height="1024" fill="url(#sky)"/>
  <g fill="#fff" opacity=".55">
    <ellipse cx="190" cy="300" rx="120" ry="44"/><ellipse cx="250" cy="270" rx="80" ry="56"/>
    <ellipse cx="840" cy="760" rx="130" ry="46"/><ellipse cx="780" cy="735" rx="78" ry="52"/>
  </g>`;
const phone = `<g transform="translate(512 512) scale(0.9) translate(-512 -512)">
  <defs>
    <linearGradient id="scr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f93ea"/><stop offset="1" stop-color="#cdeeff"/></linearGradient>
    <clipPath id="clip"><rect x="-128" y="-238" width="256" height="476" rx="40"/></clipPath>
  </defs>
  <g transform="translate(512 500) rotate(-18)">
    <rect x="-152" y="-262" width="304" height="524" rx="62" fill="#132036"/>
    <rect x="-152" y="-262" width="304" height="524" rx="62" fill="none" stroke="#2b3c5a" stroke-width="6"/>
    <g clip-path="url(#clip)">
      <rect x="-128" y="-238" width="256" height="476" fill="url(#scr)"/>
      <rect x="-128" y="168" width="256" height="70" fill="#5bb05a"/>
      <path d="M -88 170 Q 0 -330 88 170" fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round" stroke-dasharray="1 30"/>
      <rect x="-22" y="-150" width="44" height="78" rx="11" fill="#132036" transform="rotate(24 0 -111)"/>
    </g>
  </g>
  <g fill="none" stroke="#ff7a2f" stroke-width="34" stroke-linecap="round">
    <path d="M 278 690 A 300 300 0 0 0 512 800"/>
    <path d="M 746 310 A 300 300 0 0 0 512 200"/>
  </g>
  <path d="M 492 760 L 566 806 L 486 846 Z" fill="#ff7a2f" stroke="#ff7a2f" stroke-width="10" stroke-linejoin="round"/>
  <path d="M 532 240 L 458 194 L 538 154 Z" fill="#ff7a2f" stroke="#ff7a2f" stroke-width="10" stroke-linejoin="round"/></g>`;

const svg = (body, w = 1024, h = 1024, vb = '0 0 1024 1024') =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb}">${body}</svg>`;

const out = [];
const add = (path, w, h, html) => out.push({ path, w, h, html });
const page = (inner, bg = 'transparent') => `<!doctype html><html><head><style>
  @font-face { font-family: Fredoka; src: url(${FONT}); font-weight: 300 700; }
  html, body { margin: 0; background: ${bg}; overflow: hidden; } svg { display: block; }
</style></head><body>${inner}</body></html>`;

// sources
add('assets/icon-background.png', 1024, 1024, page(svg(sky)));
add('assets/icon-foreground.png', 1024, 1024, page(svg(phone)));
add('assets/icon-only.png', 1024, 1024, page(svg(sky + phone)));

// launcher icons: legacy square and round (the whole scene, zoomed to the safe zone) and the adaptive layers
const dens = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
const zoom = '136 136 752 752';   // a little more than the 66/108 safe zone
for (const [d, k] of Object.entries(dens)) {
  const n = 48 * k, a = 108 * k;
  add(`${RES}mipmap-${d}/ic_launcher.png`, n, n, page(`<div style="width:${n}px;height:${n}px;border-radius:${n * 0.18}px;overflow:hidden">${svg(sky + phone, n, n, zoom)}</div>`));
  add(`${RES}mipmap-${d}/ic_launcher_round.png`, n, n, page(`<div style="width:${n}px;height:${n}px;border-radius:50%;overflow:hidden">${svg(sky + phone, n, n, zoom)}</div>`));
  add(`${RES}mipmap-${d}/ic_launcher_foreground.png`, a, a, page(svg(phone, a, a)));
  add(`${RES}mipmap-${d}/ic_launcher_background.png`, a, a, page(svg(sky, a, a)));
}

// splash screens (shown on Android 11 and older; newer ones show the launcher icon): the sky with the phone in the middle
const splash = (w, h) => {
  const s = Math.min(w, h) * 0.42;
  return page(`<div style="position:relative;width:${w}px;height:${h}px;background:linear-gradient(#2f80dc,#8fd0ff)">
    <div style="position:absolute;left:${(w - s) / 2}px;top:${(h - s) / 2}px">${svg(phone, s, s)}</div></div>`);
};
const port = { mdpi: [320, 480], hdpi: [480, 800], xhdpi: [720, 1280], xxhdpi: [960, 1600], xxxhdpi: [1280, 1920] };
for (const [d, [w, h]] of Object.entries(port)) {
  add(`${RES}drawable-port-${d}/splash.png`, w, h, splash(w, h));
  add(`${RES}drawable-land-${d}/splash.png`, h, w, splash(h, w));
}
add(`${RES}drawable/splash.png`, 480, 320, splash(480, 320));
add('assets/splash.png', 2732, 2732, splash(2732, 2732));

// Play Store: 512 icon (square, Play rounds it) and the 1024×500 feature graphic
add('kauppa/play-kuvake-512.png', 512, 512, page(svg(sky + phone, 512, 512)));
add('kauppa/play-mainoskuva-1024x500.png', 1024, 500, page(`<div style="position:relative;width:1024px;height:500px;overflow:hidden">
  <div style="position:absolute;inset:0">${svg(sky, 1024, 500, '0 262 1024 500')}</div>
  <div style="position:absolute;left:560px;top:-10px">${svg(phone, 520, 520)}</div>
  <div style="position:absolute;left:70px;top:150px;font:600 132px/1 Fredoka;color:#fff;letter-spacing:-1px;text-shadow:0 6px 24px rgba(10,40,90,.25)">Heitto</div>
  <div style="position:absolute;left:76px;top:300px;font:500 40px/1.2 Fredoka;color:#10213a">Heitä puhelin ilmaan.<br>Korkeus ja temput mitataan.</div>
</div>`));

(async () => {
const b = await chromium.launch();
const ctx = await b.newContext({ deviceScaleFactor: 1 });
const p = await ctx.newPage();
for (const o of out) {
  await p.setViewportSize({ width: o.w, height: o.h });
  await p.setContent(o.html, { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  const file = o.path.startsWith('/') ? o.path : ROOT + '/' + o.path;
  mkdirSync(dirname(file), { recursive: true });
  await p.screenshot({ path: file, omitBackground: true, clip: { x: 0, y: 0, width: o.w, height: o.h } });
}
await b.close();
console.log(`${out.length} kuvaa tehty`);
})();
