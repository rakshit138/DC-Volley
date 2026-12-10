import { useEffect, useRef } from 'react';
import './TimeoutModal.css';
import { useTimeoutRemaining } from '../hooks/useTimeoutRemaining';

export default function TimeoutModal({
  open,
  teamName,
  startedAt = null,
  scoreA,
  scoreB,
  teamAName,
  teamBName,
  onClose
}) {
  const onCloseRef = useRef(onClose);
  const remaining = useTimeoutRemaining(open ? startedAt : null);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open || remaining !== 0) return;
    onCloseRef.current?.();
  }, [open, remaining]);

  if (!open) return null;

  const seconds = remaining == null ? '–' : remaining;
  const urgent = typeof remaining === 'number' && remaining <= 5;

  return (
    <div className="timeout-modal-overlay">
      <div className="timeout-modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="timeout-modal-team">{teamName} – TIMEOUT</div>
        <div className={`timeout-modal-timer${urgent ? ' urgent' : ''}`}>{seconds}</div>
        <div className="timeout-modal-score-label">Score at timeout</div>
        <div className="timeout-modal-scores">
          <div className="timeout-modal-team-score">
            <div className="timeout-modal-team-name">{teamAName}</div>
            <div className="timeout-modal-points team-a">{scoreA}</div>
          </div>
          <div className="timeout-modal-team-score">
            <div className="timeout-modal-team-name">{teamBName}</div>
            <div className="timeout-modal-points team-b">{scoreB}</div>
          </div>
        </div>
        <button type="button" className="timeout-modal-close" onClick={onClose}>
          End timeout
        </button>
      </div>
    </div>
  );
}
