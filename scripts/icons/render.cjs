// Usage: node scripts/icons/render.cjs <outDir> '<json jobs>'  (requires playwright + network for Google Fonts)
const { chromium } = require('playwright');
const { ticketSVG } = require('./ticket.cjs');
const out = process.argv[2];
const jobs = JSON.parse(process.argv[3]);
(async () => {
  const b = await chromium.launch();
  const page = await b.newPage();
  for (const j of jobs) {
    await page.setViewportSize({ width: j.size, height: j.size });
    await page.setContent(
      `<html><head><link href="https://fonts.googleapis.com/css2?family=Shippori+Mincho+B1:wght@800&family=IBM+Plex+Mono:wght@600&display=block" rel="stylesheet"><style>html,body{margin:0;background:transparent}svg{display:block}</style></head><body>${ticketSVG(j)}</body></html>`,
    );
    await page.evaluate(async () => {
      await document.fonts.load("800 10px 'Shippori Mincho B1'");
      await document.fonts.load("600 10px 'IBM Plex Mono'");
      await document.fonts.ready;
    });
    await page.screenshot({
      path: `${out}/${j.name}`,
      omitBackground: !j.bg,
      clip: { x: 0, y: 0, width: j.size, height: j.size },
    });
  }
  await b.close();
})();
