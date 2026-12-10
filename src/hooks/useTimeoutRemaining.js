import { useEffect, useState } from 'react';
import {
  getTimeoutRemaining,
  readTimeoutStartedAt,
  subscribeTimeoutClock,
  timeoutTeamName
} from '../utils/timeoutCountdown';

export function useTimeoutRemaining(startedAt) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (startedAt == null) return undefined;
    const initialNow = Date.now();
    setNow(initialNow);
    if (getTimeoutRemaining(startedAt, initialNow) <= 0) return undefined;

    let unsubscribe = () => {};
    unsubscribe = subscribeTimeoutClock((ts) => {
      setNow(ts);
      if (getTimeoutRemaining(startedAt, ts) <= 0) unsubscribe();
    });
    return () => unsubscribe();
  }, [startedAt]);

  if (startedAt == null) return null;
  return getTimeoutRemaining(startedAt, now);
}

export function useActiveTimeout(game) {
  const startedAt = readTimeoutStartedAt(game);
  const remaining = useTimeoutRemaining(startedAt);
  const team = game?.currentTimeoutTeam;
  if (!remaining || (team !== 'A' && team !== 'B')) return null;
  return {
    team,
    teamName: timeoutTeamName(game, team),
    remaining,
    startedAt
  };
}
