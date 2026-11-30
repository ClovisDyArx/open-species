import { useLocales } from 'expo-localization';
import { useEffect } from 'react';

import i18n, { resolveLanguage } from './index';

export function useDeviceLanguage() {
  const locales = useLocales();
  const deviceLanguage = resolveLanguage(locales[0].languageCode);

  useEffect(() => {
    if (i18n.language !== deviceLanguage) {
      i18n.changeLanguage(deviceLanguage);
    }
  }, [deviceLanguage]);
}
