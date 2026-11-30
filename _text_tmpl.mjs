import { readFileSync } from 'fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const src = readFileSync('src/assets/fivbTemplateB64.js', 'utf8');
const start = src.indexOf('"');
const end = src.lastIndexOf('"');
const buf = Buffer.from(src.slice(start + 1, end).replace(/\s+/g, ''), 'base64');

const doc = await getDocument({ data: new Uint8Array(buf) }).promise;
const page = await doc.getPage(1);
const content = await page.getTextContent();
const items = content.items.map((it) => {
  const t = it.transform;
  const x = t[4];
  const y = t[5];
  const xmm = x * 25.4 / 72;
  const ymmTop = 297 - (y * 25.4 / 72);
  return { str: it.str, xmm: +xmm.toFixed(2), ymm: +ymmTop.toFixed(2), w: +(it.width * 25.4 / 72).toFixed(2) };
});
const interesting = items.filter((it) => /line|judge|ref|scor|approv|remark|1st|2nd|assist|L\d|official/i.test(it.str));
console.log('interesting', interesting.length);
for (const it of interesting) console.log(JSON.stringify(it));
console.log('--- all items y>240 ---');
for (const it of items.filter((it) => it.ymm > 210 && it.xmm < 250).sort((a, b) => a.ymm - b.ymm || a.xmm - b.xmm)) {
  if (it.str.trim()) console.log(JSON.stringify(it));
}
