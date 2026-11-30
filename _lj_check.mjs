import { readFileSync, writeFileSync } from 'fs';
import * as PDFLib from 'pdf-lib';
import { fillFIVBScoresheet } from './src/utils/fillFivbScoresheet.js';

const src = readFileSync('src/assets/fivbTemplateB64.js', 'utf8');
const start = src.indexOf('"');
const end = src.lastIndexOf('"');
const bytes = Buffer.from(src.slice(start + 1, end).replace(/\s+/g, ''), 'base64');

const gameData = {
  matchInfo: { teamAName: 'Alpha', teamBName: 'Bravo' },
  officials: {
    ref1: 'First Ref',
    ref2: 'Second Ref',
    scorer: 'Main Scorer',
    assistScorer: 'Asst Scorer',
    linesman1: 'LJ One',
    linesman2: 'LJ Two',
    linesman3: 'LJ Three',
    linesman4: 'LJ Four'
  },
  sets: [],
  teams: { A: { players: [] }, B: { players: [] } }
};

const out = await fillFIVBScoresheet(bytes, gameData, PDFLib);
writeFileSync('_lj_check.pdf', out);
console.log('wrote _lj_check.pdf', out.length);
