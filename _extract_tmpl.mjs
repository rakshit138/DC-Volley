import { readFileSync, writeFileSync } from 'fs';
import { PDFDocument, PDFName } from 'pdf-lib';

const src = readFileSync('src/assets/fivbTemplateB64.js', 'utf8');
const start = src.indexOf('"');
const end = src.lastIndexOf('"');
const buf = Buffer.from(src.slice(start + 1, end).replace(/\s+/g, ''), 'base64');
const pdf = await PDFDocument.load(buf);
const page = pdf.getPages()[0];
const resources = page.node.Resources();
console.log('keys', resources.keys().map((k) => k.toString()));
const xobj = resources.lookup(PDFName.of('XObject'));
if (!xobj) {
  console.log('no xobject');
  process.exit(0);
}
const keys = xobj.keys();
console.log('xobjects', keys.map((k) => k.toString()));
let i = 0;
for (const k of keys) {
  const obj = xobj.lookup(k);
  const dict = obj.dict || obj;
  const get = (name) => (dict.get ? dict.get(PDFName.of(name)) : null);
  const subtype = get('Subtype');
  const filter = get('Filter');
  const w = get('Width');
  const h = get('Height');
  console.log(k.toString(), 'subtype', subtype && subtype.toString(), 'filter', filter && filter.toString(), 'w', w && w.toString(), 'h', h && h.toString());
  try {
    const contents = obj.contents || (obj.getContents && obj.getContents());
    if (contents && w) {
      const ext = String(filter).includes('DCT') ? 'jpg' : 'bin';
      writeFileSync(`_tmpl_${i}.${ext}`, Buffer.from(contents));
      console.log('wrote', `_tmpl_${i}.${ext}`, contents.length);
      i += 1;
    }
  } catch (e) {
    console.log('extract fail', e.message);
  }
}
