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

const segs = [];
for (let si = 0; si < arr.length; si++) {
  const stream = pdf.context.lookup(arr[si]);
  if (!(stream instanceof PDFRawStream)) continue;
  const text = Buffer.from(decodePDFRawStream(stream).decode()).toString('latin1');
  const toks = tokenize(text);
  const gs = [[1, 0, 0, 1, 0, 0]];
  let ctm = gs[0];
  let px = 0, py = 0;
  for (let t = 0; t < toks.length; t++) {
    const tok = toks[t];
    if (tok === 'q') gs.push(ctm.slice());
    else if (tok === 'Q') {
      ctm = gs.pop() || [1, 0, 0, 1, 0, 0];
      if (!gs.length) gs.push(ctm.slice());
    } else if (tok === 'cm' && t >= 6) ctm = mul(toks.slice(t - 6, t).map(Number), ctm);
    else if (tok === 'm' && t >= 2) {
      const [x, y] = apply(ctm, parseFloat(toks[t - 2]), parseFloat(toks[t - 1]));
      px = x; py = y;
    } else if (tok === 'l' && t >= 2) {
      const [x, y] = apply(ctm, parseFloat(toks[t - 2]), parseFloat(toks[t - 1]));
      const xmm1 = px * 25.4 / 72, ymm1 = 297 - py * 25.4 / 72;
      const xmm2 = x * 25.4 / 72, ymm2 = 297 - y * 25.4 / 72;
      px = x; py = y;
      const horiz = Math.abs(ymm1 - ymm2) < 0.35;
      const vert = Math.abs(xmm1 - xmm2) < 0.35;
      if ((horiz || vert) && Math.min(ymm1, ymm2) > 268 && Math.max(ymm1, ymm2) < 292 && Math.min(xmm1, xmm2) > 70 && Math.max(xmm1, xmm2) < 250) {
        segs.push({
          kind: horiz ? 'H' : 'V',
          x1: +Math.min(xmm1, xmm2).toFixed(2),
          y1: +Math.min(ymm1, ymm2).toFixed(2),
          x2: +Math.max(xmm1, xmm2).toFixed(2),
          y2: +Math.max(ymm1, ymm2).toFixed(2)
        });
      }
    }
  }
}
segs.sort((a, b) => a.kind.localeCompare(b.kind) || a.y1 - b.y1 || a.x1 - b.x1);
const uniq = [];
for (const s of segs) {
  if (!uniq.some((u) => u.kind === s.kind && Math.abs(u.x1 - s.x1) < 0.3 && Math.abs(u.y1 - s.y1) < 0.3 && Math.abs(u.x2 - s.x2) < 0.3 && Math.abs(u.y2 - s.y2) < 0.3)) uniq.push(s);
}
for (const s of uniq) console.log(JSON.stringify(s));
console.log('count', uniq.length);
