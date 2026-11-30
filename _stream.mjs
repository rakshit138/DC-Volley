import { readFileSync } from 'fs';
import { PDFDocument, PDFName, PDFRawStream, decodePDFRawStream } from 'pdf-lib';

const src = readFileSync('src/assets/fivbTemplateB64.js', 'utf8');
const start = src.indexOf('"');
const end = src.lastIndexOf('"');
const buf = Buffer.from(src.slice(start + 1, end).replace(/\s+/g, ''), 'base64');
const pdf = await PDFDocument.load(buf);
const page = pdf.getPages()[0];
const contents = page.node.Contents();
const arr = contents.asArray();
console.log('array', arr.length);

for (let i = 0; i < arr.length; i++) {
  const ref = arr[i];
  const stream = pdf.context.lookup(ref);
  console.log(i, stream && stream.constructor && stream.constructor.name);
  if (!(stream instanceof PDFRawStream)) continue;
  const decoded = decodePDFRawStream(stream).decode();
  const text = Buffer.from(decoded).toString('latin1');
  const matches = text.match(/\((?:\\.|[^\\)]){1,120}\)/g) || [];
  const hex = text.match(/<([0-9A-Fa-f]{4,80})>/g) || [];
  console.log('  parens', matches.length, 'hex', hex.length, 'textlen', text.length);
  const interesting = matches.filter((m) => /[A-Za-z]{2,}/.test(m));
  for (const m of interesting.slice(0, 80)) console.log(' ', m);
}
