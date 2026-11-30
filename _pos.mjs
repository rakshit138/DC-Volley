import { readFileSync } from 'fs';
import { PDFDocument, PDFRawStream, decodePDFRawStream } from 'pdf-lib';

const src = readFileSync('src/assets/fivbTemplateB64.js', 'utf8');
const start = src.indexOf('"');
const end = src.lastIndexOf('"');
const buf = Buffer.from(src.slice(start + 1, end).replace(/\s+/g, ''), 'base64');
const pdf = await PDFDocument.load(buf);
const page = pdf.getPages()[0];
const arr = page.node.Contents().asArray();

function tokens(text) {
  const out = [];
  const re = /\/[A-Za-z0-9]+|\[(?:[^\]]*)\]|\((?:\\.|[^\\)])*\)|<(?:[0-9A-Fa-f]+)>|-?\d*\.?\d+|[A-Za-z]+\*?/g;
  let m;
  while ((m = re.exec(text))) out.push(m[0]);
  return out;
}

for (let i = 0; i < arr.length; i++) {
  const stream = pdf.context.lookup(arr[i]);
  if (!(stream instanceof PDFRawStream)) continue;
  const text = Buffer.from(decodePDFRawStream(stream).decode()).toString('latin1');
  const toks = tokens(text);
  let x = 0, y = 0;
  const hits = [];
  for (let t = 0; t < toks.length; t++) {
    const tok = toks[t];
    if (tok === 'Tm' && t >= 6) {
      x = parseFloat(toks[t - 2]);
      y = parseFloat(toks[t - 1]);
    } else if (tok === 'Td' && t >= 2) {
      x += parseFloat(toks[t - 2]);
      y += parseFloat(toks[t - 1]);
    } else if (tok === 'TD' && t >= 2) {
      x += parseFloat(toks[t - 2]);
      y += parseFloat(toks[t - 1]);
    } else if (tok === 'Tj' && t >= 1 && toks[t - 1].startsWith('(')) {
      const str = toks[t - 1].slice(1, -1);
      if (/Line|udge|APPR|Name|Country|Signature|st|nd|corer|Assistant|Captains|eferees|REMARK|SANCT|1|2|3|4/.test(str)) {
        hits.push({ str, x: +(x * 25.4 / 72).toFixed(2), yTop: +(297 - y * 25.4 / 72).toFixed(2), xpt: +x.toFixed(1), ypt: +y.toFixed(1) });
      }
    }
  }
  if (hits.length) {
    console.log('--- stream', i, 'hits', hits.length);
    for (const h of hits) console.log(JSON.stringify(h));
  }
}
