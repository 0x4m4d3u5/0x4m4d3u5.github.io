import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const origin = new URL(process.env.DEMO_URL ?? 'http://127.0.0.1:8765').origin;
const path = '/Notes/sail-onelake/';
const mapUrl = origin + '/static/search/map.html';
const browser = await chromium.launch({ channel: 'chrome', chromiumSandbox: true });
try {
  const graphResponse = await fetch(origin + '/graph.json');
  assert.ok(graphResponse.ok, 'the same deployment must serve graph.json');
  const graph = await graphResponse.json();
  assert.ok(graph.nodes.some(note => note.url === path), 'graph includes the authored Sail note');

  for (const route of new Set(['/', ...graph.nodes.map(note => note.url)])) {
    const response = await fetch(new URL(route, origin));
    assert.ok(response.ok, `published page is reachable: ${route}`);
    assert.doesNotMatch(await response.text(), /data-local-graph=|Connections around this note/, `no embedded graph on ${route}`);
  }

  for (const width of [1280, 390]) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      reducedMotion: width === 390 ? 'reduce' : 'no-preference',
    });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => {
      const NativeWorker = window.Worker;
      window.mapHasFrame = false;
      window.Worker = class extends NativeWorker {
        constructor(...args) {
          super(...args);
          this.addEventListener('message', ({ data }) => {
            if (data.type === 'frame') window.mapHasFrame = true;
          });
        }
      };
    });
    assert.ok((await page.goto(origin + path)).ok());
    const typography = await page.evaluate(async () => {
      const prose = document.querySelector('article p');
      const code = document.createElement('code');
      code.textContent = 'O0 I1l';
      prose.append(code);
      const family = getComputedStyle(prose).fontFamily;
      const codeFamily = getComputedStyle(code).fontFamily;
      code.remove();
      const faces = await Promise.all(['400', '700', 'italic 400', 'italic 700'].map(style =>
        document.fonts.load(style + ' 16px "Atkinson Hyperlegible"', 'O0 I1l')));
      return { family, codeFamily, loaded: faces.every(set => set.some(face => face.status === 'loaded')) };
    });
    assert.match(typography.family, /^"Atkinson Hyperlegible"/);
    assert.match(typography.codeFamily, /monospace/i);
    assert.ok(typography.loaded, 'all four local reading font faces load');

    if (width === 390) await page.getByRole('button', { name: 'Browse & search' }).click();
    await page.getByRole('link', { name: 'Map', exact: true }).click();
    await page.waitForURL(mapUrl);
    await page.getByText(String(graph.nodes.length) + ' published notes', { exact: false }).waitFor();
    await page.waitForFunction(() => window.mapHasFrame);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await page.locator('#map-query').fill('sail');
    await page.locator('#map-notes button').click();
    assert.equal(await page.locator('#map-open').getAttribute('href'), origin + path);
    await page.locator('#map-open').click();
    await page.waitForURL(origin + path);
    assert.deepEqual(errors, []);
    await page.close();
  }
  console.log('Fieldnotes map verified: ' + graph.nodes.length + ' published notes, desktop and mobile navigation, worker frames, and a search-to-note round trip.');
} finally {
  await browser.close();
}
