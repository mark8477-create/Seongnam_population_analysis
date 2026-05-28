const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('console', msg => console.log('CONSOLE', msg.type(), msg.text()));
  page.on('pageerror', err => console.log('PAGEERROR', err.message));
  await page.goto('http://localhost:8000/prototype_geojson/?v=inspect', { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(3000);
  const info = await page.evaluate(() => {
    const map = document.querySelector('#map');
    const canvas = document.querySelector('.maplibregl-canvas');
    const canvasContainer = document.querySelector('.maplibregl-canvas-container');
    return {
      mapRect: map?.getBoundingClientRect().toJSON(),
      canvasRect: canvas?.getBoundingClientRect().toJSON(),
      canvasWidth: canvas?.width,
      canvasHeight: canvas?.height,
      containerRect: canvasContainer?.getBoundingClientRect().toJSON(),
      status: document.querySelector('#status')?.textContent,
      maplibre: !!window.maplibregl
    };
  });
  console.log(JSON.stringify(info, null, 2));
  await browser.close();
})();
