import { useState } from 'react';

import { getSetting, setSetting } from '@/repositories/settings-repository';

const SHOW_NAME_KEY = 'show_name';
const DISPLAY_NAME_KEY = 'display_name';
const ALLOW_AI_KEY = 'allow_ai';
const ALLOW_EXPORT_KEY = 'allow_export';
const SERVER_URL_KEY = 'server_url';

export type Settings = {
  showName: boolean;
  displayName: string;
  allowAi: boolean;
  allowExport: boolean;
  serverUrl: string;
  setShowName: (value: boolean) => void;
  setDisplayName: (value: string) => void;
  setAllowAi: (value: boolean) => void;
  setAllowExport: (value: boolean) => void;
  setServerUrl: (value: string) => void;
};

export function readRecordedBy(): string | null {
  if (getSetting(SHOW_NAME_KEY) !== '1') return null;
  return getSetting(DISPLAY_NAME_KEY)?.trim() || null;
}

function useBooleanSetting(key: string): [boolean, (value: boolean) => void] {
  const [value, setValueState] = useState(() => getSetting(key) === '1');

  function setValue(next: boolean) {
    setSetting(key, next ? '1' : '0');
    setValueState(next);
  }

  return [value, setValue];
}

export function useSettings(): Settings {
  const [showName, setShowName] = useBooleanSetting(SHOW_NAME_KEY);
  const [allowAi, setAllowAi] = useBooleanSetting(ALLOW_AI_KEY);
  const [allowExport, setAllowExport] = useBooleanSetting(ALLOW_EXPORT_KEY);
  const [displayName, setDisplayNameState] = useState(() => getSetting(DISPLAY_NAME_KEY) ?? '');

  const [serverUrl, setServerUrlState] = useState(() => getSetting(SERVER_URL_KEY) ?? '');

  function setServerUrl(value: string) {
    setSetting(SERVER_URL_KEY, value);
    setServerUrlState(value);
  }

  function setDisplayName(value: string) {
    setSetting(DISPLAY_NAME_KEY, value);
    setDisplayNameState(value);
  }

  return {
    showName,
    displayName,
    allowAi,
    allowExport,
    serverUrl,
    setShowName,
    setDisplayName,
    setAllowAi,
    setAllowExport,
    setServerUrl,
  };
}
