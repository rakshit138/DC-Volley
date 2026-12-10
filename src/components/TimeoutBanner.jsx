import './TimeoutBanner.css';
import { useActiveTimeout } from '../hooks/useTimeoutRemaining';

export default function TimeoutBanner({ gameData }) {
  const active = useActiveTimeout(gameData);
  if (!active) return null;

  return (
    <div className="to-banner" role="status" aria-live="polite">
      <div className="to-banner-copy">
        <div className="to-banner-kicker">TIME OUT</div>
        <div className="to-banner-team">{active.teamName}</div>
      </div>
      <div className={`to-banner-sec${active.remaining <= 5 ? ' urgent' : ''}`}>
        {active.remaining}
      </div>
    </div>
  );
}
