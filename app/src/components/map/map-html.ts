export type MapStart = {
  latitude: number;
  longitude: number;
  zoom: number;
  hasMarker: boolean;
};

export function buildMapHtml(start: MapStart): string {
  const config = JSON.stringify(start);
  return `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<style>html, body, #map { height: 100%; margin: 0; padding: 0; }</style>
</head>
<body>
<div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
  var start = ${config};
  var map = L.map('map').setView([start.latitude, start.longitude], start.zoom);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);
  var marker = null;
  function report() {
    var point = marker.getLatLng();
    window.ReactNativeWebView.postMessage(
      JSON.stringify({ latitude: point.lat, longitude: point.lng })
    );
  }
  function place(latlng) {
    if (marker === null) {
      marker = L.marker(latlng, { draggable: true }).addTo(map);
      marker.on('dragend', report);
    } else {
      marker.setLatLng(latlng);
    }
    report();
  }
  if (start.hasMarker) {
    place([start.latitude, start.longitude]);
  }
  map.on('click', function (event) { place(event.latlng); });
</script>
</body>
</html>`;
}

export function parseMapMessage(raw: string): { latitude: number; longitude: number } | null {
  try {
    const data = JSON.parse(raw) as { latitude?: unknown; longitude?: unknown };
    const { latitude, longitude } = data;
    if (
      typeof latitude === 'number' &&
      typeof longitude === 'number' &&
      latitude >= -90 &&
      latitude <= 90 &&
      longitude >= -180 &&
      longitude <= 180
    ) {
      return { latitude, longitude };
    }
    return null;
  } catch {
    return null;
  }
}
