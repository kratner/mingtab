import { useState } from 'react';
import { connectGoogleDrive } from './drive/auth';
import { requestSync, useSyncState } from './state';

/**
 * On the board, not only in Settings: Drive sync has lost access and the quiet
 * retries haven't got it back. Until then, edits here stay on this device.
 */
export function SyncBanner() {
  const state = useSyncState();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!state || state.backend !== 'drive' || !state.email || !state.needsReconnect) return null;

  const reconnect = async () => {
    setBusy(true);
    setError('');
    try {
      await connectGoogleDrive();
      await requestSync('now');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="update-banner sync-banner" role="alert" aria-label="Sync paused">
      <span>
        <b>Sync is paused.</b> MingTab lost access to Google Drive, so changes here aren't reaching your other devices.
        It keeps trying; Reconnect fixes it now.
        {error && <> {error}</>}
      </span>
      <button type="button" className="primary small" disabled={busy} onClick={reconnect}>
        {busy ? 'Reconnecting…' : 'Reconnect'}
      </button>
    </div>
  );
}
