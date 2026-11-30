import { readFileSync, writeFileSync } from 'fs';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';

const src = readFileSync('src/assets/fivbTemplateB64.js', 'utf8');
const start = src.indexOf('"');
const end = src.lastIndexOf('"');
const buf = Buffer.from(src.slice(start + 1, end).replace(/\s+/g, ''), 'base64');
const pdf = await PDFDocument.load(buf);
if (pdf.getPageCount() > 1) pdf.removePage(1);
const page = pdf.getPages()[0];
const { width, height } = page.getSize();
const K = 72 / 25.4;
const PH = 297;
const font = await pdf.embedFont(StandardFonts.Helvetica);

function mmToPt(xmm, ymm) {
  return { x: xmm * K, y: (PH - ymm) * K };
}

// Draw a 5mm grid over the APPROVAL region (x 70-240, y 245-292)
for (let x = 70; x <= 240; x += 5) {
  const a = mmToPt(x, 245);
  const b = mmToPt(x, 292);
  page.drawLine({ start: a, end: b, thickness: x % 10 === 0 ? 0.6 : 0.2, color: rgb(1, 0, 0) });
  if (x % 10 === 0) page.drawText(String(x), { x: a.x + 1, y: mmToPt(x, 246).y, size: 5, font, color: rgb(0.8, 0, 0) });
}
for (let y = 245; y <= 292; y += 5) {
  const a = mmToPt(70, y);
  const b = mmToPt(240, y);
  page.drawLine({ start: a, end: b, thickness: y % 10 === 0 ? 0.6 : 0.2, color: rgb(0, 0, 1) });
  if (y % 10 === 0) page.drawText(String(y), { x: a.x + 1, y: a.y - 6, size: 5, font, color: rgb(0, 0, 0.8) });
}

// Mark current referee name positions
for (const [label, x, y] of [
  ['R1', 100, 254.4],
  ['R2', 100, 260.3],
  ['SC', 100, 265.4],
  ['AS', 100, 271.3],
  ['CA', 96, 282.6],
  ['CB', 176, 282.6],
  ['SIG1', 210, 250.4],
]) {
  const p = mmToPt(x, y);
  page.drawCircle({ x: p.x, y: p.y, size: 2, color: rgb(0, 0.6, 0) });
  page.drawText(label, { x: p.x + 3, y: p.y, size: 6, font, color: rgb(0, 0.4, 0) });
}

const out = await pdf.save();
writeFileSync('_fivb_grid.pdf', out);
console.log('wrote _fivb_grid.pdf', out.length);
