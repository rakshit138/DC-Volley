import { readFileSync } from 'fs';
import { PDFDocument, PDFRawStream, decodePDFRawStream } from 'pdf-lib';

const buf = readFileSync('_lj_check.pdf');
const pdf = await PDFDocument.load(buf);
const page = pdf.getPages()[0];
const arr = page.node.Contents().asArray();
console.log('streams', arr.length);
for (let si = arr.length - 3; si < arr.length; si++) {
  const stream = pdf.context.lookup(arr[si]);
  const text = Buffer.from(decodePDFRawStream(stream).decode()).toString('latin1');
  console.log('=== stream', si, 'len', text.length);
  console.log(text.slice(0, 400).replace(/[^\x20-\x7e\n]/g, '.'));
  console.log('--- tail');
  console.log(text.slice(-400).replace(/[^\x20-\x7e\n]/g, '.'));
}
