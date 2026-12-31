import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {test} from 'node:test';
import assert from 'node:assert/strict';
const read = f => readFile(new URL(`./${f}`, import.meta.url), 'utf8');

test('The installed app entry point places an initially hidden monthly reach before Apple highlights', async () => {
  const html = await read('index.html');
  const monthly = html.indexOf('<section class="monthly-reach monthly-reach--app"');
  assert.ok(monthly > html.indexOf('</section>',html.indexOf('<section class="hero"')));
  assert.ok(monthly < html.indexOf('<section class="apple-top10 apple-top10--app"'));
  assert.match(html, /data-monthly-reach hidden aria-labelledby="monthly-reach-title"/);
  assert.match(html, /<h2 id="monthly-reach-title">O nosso alcance no mundo<\/h2>/);
  assert.match(html, /<p data-reach-month><\/p><div class="monthly-reach__flags" data-reach-flags><\/div>/);
  assert.match(html, /matchMedia\('\(display-mode: standalone\)'\).*navigator\.standalone === true/);
  assert.match(html, /data-reach-flags><\/div><p class="monthly-reach__source">Plataformas de podcast e site<\/p><\/section>/);
  const css = await read('monthly-reach.css');
  assert.match(css, /html:not\(\.standalone-mode\) \.monthly-reach--app\{display:none!important\}/);
  assert.match(css, /width:24px;height:16px/);
  assert.match(css, /\.monthly-reach__source\{margin:10px 0 0;font-size:11px;line-height:1\.3;color:#adb7b6;font-weight:400\}/);
  assert.match(css, /flex-wrap:wrap;justify-content:center;max-width:1010px/);
});

test('All changed opening-page assets are versioned in the installable app shell, not the live data feed', async () => {
  const html = await read('index.html');
  const sw = await read('sw.js');
  assert.match(sw, /prazeres-app-shell-v29/);
  for (const asset of ['monthly-reach.css','monthly-reach.js','apple-top10.js']) {
    const version = createHash('sha256').update(await read(asset)).digest('hex').slice(0,12);
    assert.ok(html.includes(`./${asset}?v=${version}`), `${asset} HTML version`);
    assert.ok(sw.includes(`'./${asset}?v=${version}'`), `${asset} SW precache`);
  }
  assert.ok(!sw.includes('/api/reach/'));
  assert.match(sw, /url\.origin !== self\.location\.origin/);
});
