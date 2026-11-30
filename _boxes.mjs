import { readFileSync } from 'fs';
import { PDFDocument, PDFRawStream, decodePDFRawStream } from 'pdf-lib';

const src = readFileSync('src/assets/fivbTemplateB64.js', 'utf8');
const start = src.indexOf('"');
const end = src.lastIndexOf('"');
const buf = Buffer.from(src.slice(start + 1, end).replace(/\s+/g, ''), 'base64');
const pdf = await PDFDocument.load(buf);
const page = pdf.getPages()[0];
const arr = page.node.Contents().asArray();

function tokenize(text) {
  const out = [];
  const re = /\/[A-Za-z0-9.\-]+|\[(?:\\.|[^\]])*\]|\((?:\\.|[^\\)])*\)|<(?:[0-9A-Fa-f]+)>|-?\d*\.?\d+|[A-Za-z]+\*?/g;
  let m;
  while ((m = re.exec(text))) out.push(m[0]);
  return out;
}
function mul(a, b) {
  return [
    a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3],
    a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3],
    a[4] * b[0] + a[5] * b[2] + b[4], a[4] * b[1] + a[5] * b[3] + b[5]
  ];
}
function apply(m, x, y) {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}

const rects = [];
for (let si = 0; si < arr.length; si++) {
  const stream = pdf.context.lookup(arr[si]);
  if (!(stream instanceof PDFRawStream)) continue;
  const text = Buffer.from(decodePDFRawStream(stream).decode()).toString('latin1');
  const toks = tokenize(text);
  const gs = [[1, 0, 0, 1, 0, 0]];
  let ctm = gs[0];
  let cx = 0, cy = 0;
  for (let t = 0; t < toks.length; t++) {
    const tok = toks[t];
    if (tok === 'q') gs.push(ctm.slice());
    else if (tok === 'Q') {
      ctm = gs.pop() || [1, 0, 0, 1, 0, 0];
      if (!gs.length) gs.push(ctm.slice());
    } else if (tok === 'cm' && t >= 6) ctm = mul(toks.slice(t - 6, t).map(Number), ctm);
    else if (tok === 'm' && t >= 2) {
      cx = parseFloat(toks[t - 2]); cy = parseFloat(toks[t - 1]);
    } else if (tok === 're' && t >= 4) {
      const x = parseFloat(toks[t - 4]);
      const y = parseFloat(toks[t - 3]);
      const w = parseFloat(toks[t - 2]);
      const h = parseFloat(toks[t - 1]);
      const [x1, y1] = apply(ctm, x, y);
      const [x2, y2] = apply(ctm, x + w, y + h);
      const xmm1 = x1 * 25.4 / 72, xmm2 = x2 * 25.4 / 72;
      const ymm1 = 297 - y1 * 25.4 / 72, ymm2 = 297 - y2 * 25.4 / 72;
      const left = Math.min(xmm1, xmm2), right = Math.max(xmm1, xmm2);
      const top = Math.min(ymm1, ymm2), bot = Math.max(ymm1, ymm2);
      if (top > 240 && bot < 295 && left > 70 && right < 250 && (right - left) > 8 && (bot - top) > 3) {
        rects.push({
          l: +left.toFixed(2), r: +right.toFixed(2), t: +top.toFixed(2), b: +bot.toFixed(2),
          w: +(right - left).toFixed(2), h: +(bot - top).toFixed(2)
        });
      }
    }
  }
}
rects.sort((a, b) => a.t - b.t || a.l - b.l);
const uniq = [];
for (const r of rects) {
  if (!uniq.some((u) => Math.abs(u.l - r.l) < 0.4 && Math.abs(u.t - r.t) < 0.4 && Math.abs(u.w - r.w) < 0.4)) uniq.push(r);
}
for (const r of uniq) console.log(JSON.stringify(r));
console.log('count', uniq.length);
