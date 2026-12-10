export const TIMEOUT_SECONDS = 30;

const listeners = new Set();
let timerId = null;

function emit(now) {
  [...listeners].forEach((listener) => listener(now));
}

function ensureClock() {
  if (timerId != null) return;
  timerId = setInterval(() => emit(Date.now()), 250);
}

/**
 * One interval per page. Every subscriber recalculates from the stored
 * timeout start time instead of decrementing its own counter.
 */
export function subscribeTimeoutClock(listener) {
  listeners.add(listener);
  ensureClock();
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && timerId != null) {
      clearInterval(timerId);
      timerId = null;
    }
  };
}

export function timeoutTimeToMillis(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (value && typeof value.toMillis === 'function') {
    const millis = value.toMillis();
    return Number.isFinite(millis) ? millis : null;
  }
  if (value && typeof value.seconds === 'number') {
    const nanos = typeof value.nanoseconds === 'number' ? value.nanoseconds : 0;
    return value.seconds * 1000 + Math.floor(nanos / 1e6);
  }
  if (typeof value === 'string' && value.trim()) {
    const numeric = Number(value);
    if (Number.isFinite(numeric)) return numeric;
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

/** Remaining whole seconds, or 0 when the timeout is missing or finished. */
export function getTimeoutRemaining(startedAt, now = Date.now()) {
  const start = timeoutTimeToMillis(startedAt);
  if (start == null) return 0;
  const remaining = Math.ceil((start + TIMEOUT_SECONDS * 1000 - now) / 1000);
  if (remaining > 0 && remaining <= TIMEOUT_SECONDS) return remaining;
  return 0;
}

export function readTimeoutStartedAt(game) {
  const team = game?.currentTimeoutTeam;
  if (team !== 'A' && team !== 'B') return null;
  const setIndex = (Number(game.currentSet) || 1) - 1;
  const timeouts = game?.sets?.[setIndex]?.timeouts?.[team];
  if (!Array.isArray(timeouts) || timeouts.length === 0) return null;
  return timeoutTimeToMillis(timeouts[timeouts.length - 1]?.time);
}

export function timeoutTeamName(game, team) {
  const matchInfo = game?.matchInfo || {};
  const legacyKey = team === 'A' ? 'team1Name' : 'team2Name';
  return (
    matchInfo[`team${team}Name`] ||
    game?.[`team${team}Name`] ||
    matchInfo[legacyKey] ||
    ''
  );
}

export function readActiveTimeout(game, now = Date.now()) {
  try {
    const team = game?.currentTimeoutTeam;
    const startedAt = readTimeoutStartedAt(game);
    if ((team !== 'A' && team !== 'B') || startedAt == null) return null;
    const remaining = getTimeoutRemaining(startedAt, now);
    if (remaining <= 0) return null;
    return {
      team,
      teamName: timeoutTeamName(game, team),
      remaining,
      startedAt
    };
  } catch (error) {
    console.error('Unable to read timeout data:', error);
    return null;
  }
}
