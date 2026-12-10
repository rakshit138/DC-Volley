import { useEffect, useRef, useState } from 'react';
import './ScorerPasscodeModal.css';

export function isScorerPasscode(value) {
  return typeof value === 'string' && /^\d{6}$/.test(value);
}

export default function ScorerPasscodeModal({
  mode,
  passcode = '',
  onConfirm,
  onCancel
}) {
  const [entry, setEntry] = useState('');
  const [error, setError] = useState('');
  const inputRef = useRef(null);
  const isReveal = mode === 'reveal';

  useEffect(() => {
    if (!isReveal) inputRef.current?.focus();
  }, [isReveal]);

  const submitEntry = () => {
    if (!/^\d{6}$/.test(entry)) {
      setError('Incorrect passcode. Please try again.');
      return;
    }
    const accepted = onConfirm?.(entry);
    if (accepted === false) {
      setError('Incorrect passcode. Please try again.');
      setEntry('');
      inputRef.current?.focus();
    }
  };

  return (
    <div className="passcode-modal-overlay" role="presentation">
      <div
        className="passcode-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="passcode-modal-title"
      >
        <h2 id="passcode-modal-title" className="passcode-modal-title">
          {isReveal ? 'Scorer Panel Passcode' : 'Enter Scorer Passcode'}
        </h2>
        {isReveal ? (
          <>
            <p className="passcode-modal-message">
              This passcode is required to access the scorer panel. Write it down now.
              It will not be shown again for this match.
            </p>
            <div className="passcode-modal-code" aria-label="Six digit passcode">
              {passcode}
            </div>
            <button type="button" className="passcode-modal-ok" onClick={onConfirm} autoFocus>
              OK
            </button>
          </>
        ) : (
          <>
            <p className="passcode-modal-message">
              Enter the six-digit passcode created with this match to open the scorer panel.
            </p>
            <input
              ref={inputRef}
              className="passcode-modal-input"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              maxLength={6}
              value={entry}
              aria-label="Six digit passcode"
              aria-invalid={error ? 'true' : 'false'}
              onChange={(event) => {
                setEntry(event.target.value.replace(/\D/g, '').slice(0, 6));
                setError('');
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') submitEntry();
              }}
            />
            {error ? <p className="passcode-modal-error">{error}</p> : null}
            <div className="passcode-modal-actions">
              <button type="button" className="passcode-modal-cancel" onClick={onCancel}>
                Cancel
              </button>
              <button type="button" className="passcode-modal-ok" onClick={submitEntry}>
                Unlock
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
