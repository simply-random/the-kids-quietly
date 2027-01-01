import { useRef, useState, type ChangeEvent } from 'react';
import { joinList, langTag, t } from '../shared/i18n';
import { childName } from '../shared/profiles';
import { parseBackup, restoreBackup, saveBackup, type Backup } from '../shared/backup';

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
    setMessage(backup ? '' : t('That file is not a The Kids, Quietly backup.'));
  };

  const confirmRestore = () => {
    if (!pending) return;
    const ok = restoreBackup(pending);
    if (ok) onRestored(pending);
    setPending(null);
    setMessage(ok ? t('Backup restored.') : t('The backup could not be saved here. Nothing was changed.'));
  };

  const madeOn = pending ? new Date(pending.exportedAt) : null;
  const date = madeOn && !Number.isNaN(madeOn.getTime()) ? madeOn.toLocaleDateString(langTag()) : null;
  const names = pending ? joinList(pending.profiles.profiles.map(childName)) : '';

  return (
    <div className="parent-section">
      <span className="parent-label">{t('Backup')}</span>
      <p className="parent-note">
        {t('Profiles, stickers and levels are kept only on this device. Save a copy, or use one to move to another device. Kept drawings are not in the copy.')}
      </p>
      <div className="parent-pill-row">
        <button
          type="button"
          className="parent-chip"
          onClick={() => {
            void saveBackup();
            setMessage('');
          }}
        >
          {t('Save backup')}
        </button>
        <button type="button" className="parent-chip" onClick={() => fileRef.current?.click()}>
          {t('Restore backup')}
        </button>
        <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={readFile} aria-label={t('Backup file')} />
      </div>
      {pending && (
        <div className="backup-confirm" role="alert">
          <p className="parent-note">
            {date
              ? t('Replace everything on this device with the backup from {date}? It has {names}.', { date, names })
              : t('Replace everything on this device with the backup? It has {names}.', { names })}
          </p>
          <div className="parent-pill-row">
            <button type="button" className="tkq-btn tkq-btn--danger" onClick={confirmRestore}>
              {t('Replace')}
            </button>
            <button type="button" className="tkq-btn" onClick={() => setPending(null)}>
              {t('Cancel')}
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
