import { readFileSync, writeFileSync } from 'fs';
import { PDFDocument } from 'pdf-lib';

const src = readFileSync('src/assets/fivbTemplateB64.js', 'utf8');
const eq = src.indexOf('=');
const start = src.indexOf('`', eq) >= 0 && src.indexOf('`', eq) < src.indexOf("'", eq) + 50
  ? src.indexOf('`', eq)
  : Math.max(src.indexOf("'", eq), src.indexOf('"', eq));
const quote = src[start];
const end = src.lastIndexOf(quote);
const b64 = src.slice(start + 1, end).replace(/\s+/g, '');
const buf = Buffer.from(b64, 'base64');
writeFileSync('_fivb_template.pdf', buf);
console.log('bytes', buf.length, 'quote', quote);

const pdf = await PDFDocument.load(buf);
console.log('pages', pdf.getPageCount());
const page = pdf.getPages()[0];
const { width, height } = page.getSize();
console.log('size pt', width, height, 'mm', width * 25.4 / 72, height * 25.4 / 72);

const latin = buf.toString('latin1');
const terms = ['LINE', 'JUDGE', 'Lines', 'LINESMAN', '1st', '2nd', 'Scorer', 'APPROVAL', 'Referee', 'REMARKS'];
for (const term of terms) {
  let i = 0;
  let n = 0;
  while ((i = latin.indexOf(term, i)) !== -1 && n < 8) {
    const snippet = latin.slice(Math.max(0, i - 40), i + 60).replace(/[^\x20-\x7e]/g, '.');
    console.log(term, i, snippet);
    i += term.length;
    n++;
  }
}
