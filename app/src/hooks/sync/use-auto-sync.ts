import { useEffect } from 'react';
import { AppState } from 'react-native';

import { requestSync } from '@/services/sync-runner';

const SYNC_INTERVAL_MS = 60_000;

export function useAutoSync(): void {
  useEffect(() => {
    requestSync();
    const interval = setInterval(requestSync, SYNC_INTERVAL_MS);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') requestSync();
    });
    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, []);
}
