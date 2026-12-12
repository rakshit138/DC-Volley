import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useGame } from '../context/GameContext';
import TimeoutBanner from '../components/TimeoutBanner';
import './Broadcast.css';

function abbr(name) {
  const words = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '???';
  return words.length === 1
    ? words[0].slice(0, 3).toUpperCase()
    : words.map((w) => w[0]).join('').slice(0, 3).toUpperCase();
}

function activeTimeoutTeam(set) {
  const now = Date.now();
  const windowMs = 30000;
  const latest = (team) => {
    const list = set?.timeouts?.[team] || [];
    const last = list[list.length - 1];
    const t = last?.time;
    if (!t) return 0;
    const ms = typeof t.toMillis === 'function' ? t.toMillis() : Number(t);
    return Number.isFinite(ms) ? ms : 0;
  };
  const a = latest('A');
  const b = latest('B');
  if (a && now - a < windowMs && a >= b) return 'A';
  if (b && now - b < windowMs && b > a) return 'B';
  return null;
}

export default function Broadcast() {
  const { gameCode, setGameCode, gameData, loading, error } = useGame();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const codeFromUrl = searchParams.get('code');
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const normalized = codeFromUrl?.trim();
    if (normalized && normalized !== gameCode) setGameCode(normalized);
  }, [codeFromUrl, gameCode, setGameCode]);

  useEffect(() => {
    if (!gameCode && !codeFromUrl) navigate('/');
  }, [gameCode, codeFromUrl, navigate]);

  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), 250);
    return () => clearInterval(id);
  }, []);

  if (loading || error || !gameData) {
    return (
      <div className="bc-page">
        <div className="bc-wait">
          {error || (loading ? 'Loading broadcast overlay…' : 'Open display select and choose Broadcast')}
        </div>
      </div>
    );
  }

  const mi = gameData.matchInfo || {};
  const sets = gameData.sets || [];
  const set = sets[(Number(gameData.currentSet) || 1) - 1] || { score: { A: 0, B: 0 }, serving: 'A' };
  const teamName = (team) =>
    mi[`team${team}Name`] || gameData[`team${team}Name`] || (team === 'A' ? 'Team A' : 'Team B');
  const setsA = sets.filter((row) => row?.winner === 'A').length;
  const setsB = sets.filter((row) => row?.winner === 'B').length;
  const timeoutTeam = activeTimeoutTeam(set);
  void tick;

  return (
    <div className="bc-page">
      <div className="bc-bar">
        <div className={`bc-timeout${timeoutTeam === 'A' ? ' on' : ''}`}>TIME OUT</div>
        <div className="bc-side a">
          <span className="bc-serve">{set?.serving === 'A' ? '🏐' : ''}</span>
          <span className="bc-code">{abbr(teamName('A'))}</span>
          <span className="bc-score">{set?.score?.A || 0}</span>
        </div>
        <div className="bc-sets">
          <span className="bc-sets-num">{setsA} - {setsB}</span>
          <span className="bc-sets-lbl">SETS</span>
        </div>
        <div className="bc-side b">
          <span className="bc-score">{set?.score?.B || 0}</span>
          <span className="bc-code">{abbr(teamName('B'))}</span>
          <span className="bc-serve">{set?.serving === 'B' ? '🏐' : ''}</span>
        </div>
        <div className={`bc-timeout${timeoutTeam === 'B' ? ' on' : ''}`}>TIME OUT</div>
      </div>
      <TimeoutBanner gameData={gameData} />
    </div>
  );
}
