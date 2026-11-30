import { useMemo } from 'react';
import { WebView } from 'react-native-webview';

import { buildMapHtml, parseMapMessage, type MapStart } from '@/components/map/map-html';

type LocationPickerMapProps = {
  start: MapStart;
  onPick: (position: { latitude: number; longitude: number }) => void;
};

export function LocationPickerMap({ start, onPick }: LocationPickerMapProps) {
  const html = useMemo(() => buildMapHtml(start), [start]);

  return (
    <WebView
      originWhitelist={['*']}
      source={{ html, baseUrl: 'https://localhost' }}
      userAgent="open-species-app/0.1"
      javaScriptEnabled
      onMessage={(event) => {
        const position = parseMapMessage(event.nativeEvent.data);
        if (position !== null) {
          onPick(position);
        }
      }}
      style={{ flex: 1 }}
    />
  );
}
