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

function parseArray(s) {
  const inner = s.slice(1, -1);
  const parts = [];
  const re = /\((?:\\.|[^\\)])*\)|<(?:[0-9A-Fa-f]+)>|-?\d*\.?\d+/g;
  let m;
  while ((m = re.exec(inner))) parts.push(m[0]);
  return parts;
}

function mul(a, b) {
  return [
    a[0] * b[0] + a[1] * b[2],
    a[0] * b[1] + a[1] * b[3],
    a[2] * b[0] + a[3] * b[2],
    a[2] * b[1] + a[3] * b[3],
    a[4] * b[0] + a[5] * b[2] + b[4],
    a[4] * b[1] + a[5] * b[3] + b[5]
  ];
}

function apply(m, x, y) {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}

const wanted = /Line|udge|APPR|Name|Country|Signature|corer|Assistant|Captains|eferees|REMARK|AL\b|^st$|^nd$|^1$|^2$|^3$|^4$|^or$/;

const hits = [];
for (let si = 0; si < arr.length; si++) {
  const stream = pdf.context.lookup(arr[si]);
  if (!(stream instanceof PDFRawStream)) continue;
  const text = Buffer.from(decodePDFRawStream(stream).decode()).toString('latin1');
  const toks = tokenize(text);
  const gs = [[1, 0, 0, 1, 0, 0]];
  let ctm = gs[0];
  let tm = [1, 0, 0, 1, 0, 0];
  let inText = false;
  for (let t = 0; t < toks.length; t++) {
    const tok = toks[t];
    if (tok === 'q') {
      gs.push(ctm.slice());
    } else if (tok === 'Q') {
      ctm = gs.pop() || [1, 0, 0, 1, 0, 0];
      if (!gs.length) gs.push(ctm.slice());
    } else if (tok === 'cm' && t >= 6) {
      const m = toks.slice(t - 6, t).map(Number);
      ctm = mul(m, ctm);
    } else if (tok === 'BT') {
      inText = true;
      tm = [1, 0, 0, 1, 0, 0];
    } else if (tok === 'ET') {
      inText = false;
    } else if (tok === 'Tm' && t >= 6) {
      tm = toks.slice(t - 6, t).map(Number);
    } else if ((tok === 'Td' || tok === 'TD') && t >= 2) {
      const tx = parseFloat(toks[t - 2]);
      const ty = parseFloat(toks[t - 1]);
      tm = mul([1, 0, 0, 1, tx, ty], tm);
    } else if (tok === 'Tj' || tok === "'" || tok === '"') {
      const s = toks[t - 1];
      if (s && s.startsWith('(')) {
        const str = s.slice(1, -1);
        if (wanted.test(str)) {
          const [x, y] = apply(mul(tm, ctm), 0, 0);
          hits.push({ str, xmm: +(x * 25.4 / 72).toFixed(2), ymm: +(297 - y * 25.4 / 72).toFixed(2) });
        }
      }
    } else if (tok === 'TJ' && toks[t - 1] && toks[t - 1].startsWith('[')) {
      const parts = parseArray(toks[t - 1]);
      let str = '';
      for (const p of parts) if (p.startsWith('(')) str += p.slice(1, -1);
      if (wanted.test(str)) {
        const [x, y] = apply(mul(tm, ctm), 0, 0);
        hits.push({ str, xmm: +(x * 25.4 / 72).toFixed(2), ymm: +(297 - y * 25.4 / 72).toFixed(2) });
      }
    }
  }
}

const region = hits.filter((h) => h.ymm > 200 && h.xmm < 260 && h.xmm > 70);
region.sort((a, b) => a.ymm - b.ymm || a.xmm - b.xmm);
for (const h of region) console.log(JSON.stringify(h));
console.log('--- line/judge ---');
for (const h of hits.filter((h) => /Line|udge/i.test(h.str))) console.log(JSON.stringify(h));
