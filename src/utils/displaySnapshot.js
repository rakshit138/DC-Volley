import { timeoutTimeToMillis } from './timeoutCountdown';

const DISPLAY_STORAGE_KEY = 'volleyballGameData';
const OMITTED_KEYS = new Set([
  'scorerPasscode',
  'logoData',
  'logoA',
  'logoB'
]);

function toPlain(value) {
  if (value == null) return value;
  if (typeof value?.toDate === 'function') {
    try {
      return value.toDate().toISOString();
    } catch {
      return null;
    }
  }
  if (Array.isArray(value)) return value.map((item) => toPlain(item));
  if (typeof value === 'object') {
    const out = {};
    for (const [key, child] of Object.entries(value)) {
      if (OMITTED_KEYS.has(key)) continue;
      if (typeof child === 'string' && child.startsWith('data:') && child.length > 200) continue;
      out[key] = toPlain(child);
    }
    return out;
  }
  return value;
}

/**
 * Publish the live match for the standalone scoreboard and lineup pages.
 * The scorer passcode is never included.
 */
export function publishVolleyballGameData(game) {
  if (!game || typeof localStorage === 'undefined') return;
  try {
    const plain = toPlain(game) || {};
    const matchInfo = { ...(plain.matchInfo || {}) };
    matchInfo.teamAName = matchInfo.teamAName || plain.teamAName || 'Team A';
    matchInfo.teamBName = matchInfo.teamBName || plain.teamBName || 'Team B';
    matchInfo.team1Name = matchInfo.team1Name || matchInfo.teamAName;
    matchInfo.team2Name = matchInfo.team2Name || matchInfo.teamBName;
    if (!matchInfo.matchDate) matchInfo.matchDate = matchInfo.date || plain.matchDate || '';
    if (!matchInfo.format) matchInfo.format = plain.format || '3';

    const sets = (plain.sets || []).map((set) => {
      const timeouts = { A: [], B: [] };
      ['A', 'B'].forEach((team) => {
        timeouts[team] = (set?.timeouts?.[team] || []).map((entry) => ({
          ...entry,
          time: timeoutTimeToMillis(entry?.time)
        }));
      });
      return {
        ...set,
        score: set?.score || { A: 0, B: 0 },
        timeouts,
        substitutions: set?.substitutions || { A: [], B: [] }
      };
    });

    const snapshot = {
      ...plain,
      matchInfo,
      sets,
      teams: plain.teams || { A: { players: [], lineup: [] }, B: { players: [], lineup: [] } },
      currentSet: plain.currentSet || 1,
      currentTimeoutTeam: plain.currentTimeoutTeam || null,
      swapped: !!plain.swapped,
      matchEnded: plain.status === 'FINISHED' || !!plain.matchEnded
    };
    delete snapshot.scorerPasscode;
    localStorage.setItem(DISPLAY_STORAGE_KEY, JSON.stringify(snapshot));
  } catch (error) {
    console.error('Unable to publish volleyball display data:', error);
  }
}
