import { buildMapHtml, parseMapMessage } from '@/components/map/map-html';

describe('parseMapMessage', () => {
  it('accepts a valid position', () => {
    expect(parseMapMessage('{"latitude":59.3,"longitude":18}')).toEqual({
      latitude: 59.3,
      longitude: 18,
    });
  });

  it('rejects invalid json, wrong types and out-of-range values', () => {
    expect(parseMapMessage('not json')).toBeNull();
    expect(parseMapMessage('{"latitude":"59","longitude":18}')).toBeNull();
    expect(parseMapMessage('{"latitude":91,"longitude":18}')).toBeNull();
    expect(parseMapMessage('{"latitude":10,"longitude":181}')).toBeNull();
  });
});

describe('buildMapHtml', () => {
  it('embeds the start configuration as json', () => {
    const html = buildMapHtml({ latitude: 59.3, longitude: 18, zoom: 15, hasMarker: true });
    expect(html).toContain('"latitude":59.3');
    expect(html).toContain('"hasMarker":true');
    expect(html).toContain('ReactNativeWebView.postMessage');
  });
});
