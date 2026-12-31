import { useRef, useState, type ChangeEvent } from 'react';
import { downloadBackup, parseBackup, restoreBackup, type Backup } from '../shared/backup';

export function BackupSection({ onRestored }: { onRestored: (backup: Backup) => void }) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [pending, setPending] = useState<Backup | null>(null);
  const [message, setMessage] = useState('');

  const readFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // so the same file can be chosen again
    if (!file) return;
    const backup = parseBackup(await file.text().catch(() => ''));
    setPending(backup);
    setMessage(backup ? '' : 'That file is not a The Kids, Quietly backup.');
  };

  const confirmRestore = () => {
    if (!pending) return;
    const ok = restoreBackup(pending);
    if (ok) onRestored(pending);
    setPending(null);
    setMessage(ok ? 'Backup restored.' : 'The backup could not be saved here. Nothing was changed.');
  };

  const madeOn = pending ? new Date(pending.exportedAt) : null;

  return (
    <div className="parent-section">
      <span className="parent-label">Backup</span>
      <p className="parent-note">
        Profiles, stickers and levels are kept only on this device. Save a copy, or use one to move to another device.
      </p>
      <div className="parent-pill-row">
        <button
          type="button"
          className="parent-chip"
          onClick={() => {
            downloadBackup();
            setMessage('');
          }}
        >
          Save backup
        </button>
        <button type="button" className="parent-chip" onClick={() => fileRef.current?.click()}>
          Restore backup
        </button>
        <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={readFile} aria-label="Backup file" />
      </div>
      {pending && (
        <div className="backup-confirm" role="alert">
          <p className="parent-note">
            Replace everything on this device with the backup
            {madeOn && !Number.isNaN(madeOn.getTime()) && ` from ${madeOn.toLocaleDateString()}`}? It has{' '}
            {pending.profiles.profiles.map((p) => p.name).join(', ')}.
          </p>
          <div className="parent-pill-row">
            <button type="button" className="tkq-btn tkq-btn--danger" onClick={confirmRestore}>
              Replace
            </button>
            <button type="button" className="tkq-btn" onClick={() => setPending(null)}>
              Cancel
            </button>
          </div>
        </div>
      )}
      <p className="parent-note" role="status">
        {message}
      </p>
    </div>
  );
}
