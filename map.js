/**
 * map.js — Carte Leaflet interactive
 * Carte du Patrimoine Algérien v2.0
 */

let map;
let mapMarkers  = {};
let circuitLayer  = null;
let circuitMarkers = [];

/** Initialise la carte Leaflet */
function initMap() {
  map = L.map('map', {
    center: [36.752, 3.060],
    zoom: 11,
    zoomControl: true,
    preferCanvas: true
  });

  L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org">OpenStreetMap</a> &copy; <a href="https://carto.com">CARTO</a>',
    maxZoom: 19,
    subdomains: 'abcd'
  }).addTo(map);

  renderMarkers(SITES);
}

/** Crée une icône Leaflet personnalisée */
function makeMarkerIcon(site, forceColor) {
  const cfg   = TYPE_CFG[site.type] || TYPE_CFG['Monument historique'];
  const color = forceColor || (site.statut === 'Classé' ? cfg.c : '#40916c');
  const isVis = visited.includes(site.id);

  return L.divIcon({
    className: '',
    html: `<div style="
      width:28px;height:28px;border-radius:50% 50% 50% 3px;
      background:${color};
      border:2px solid rgba(255,255,255,${isVis ? '.9' : '.3'});
      display:flex;align-items:center;justify-content:center;
      font-size:12px;cursor:pointer;
      box-shadow:0 3px 10px rgba(0,0,0,.55);
      transform:rotate(-45deg);">
      <span style="transform:rotate(45deg)">${cfg.i}</span>
    </div>`,
    iconSize:   [28, 28],
    iconAnchor: [14, 26]
  });
}

/** Crée un marqueur numéroté pour les circuits */
function makeCircuitIcon(num, color) {
  return L.divIcon({
    className: '',
    html: `<div style="
      width:29px;height:29px;border-radius:50%;
      background:${color};border:2.5px solid white;
      display:flex;align-items:center;justify-content:center;
      font-size:12px;font-weight:700;color:white;
      box-shadow:0 4px 14px rgba(0,0,0,.6);
      font-family:'DM Sans',sans-serif;">${num}</div>`,
    iconSize:   [29, 29],
    iconAnchor: [14, 14]
  });
}

/** Affiche tous les marqueurs d'une liste de sites */
function renderMarkers(sites) {
  Object.values(mapMarkers).forEach(m => map.removeLayer(m));
  mapMarkers = {};

  sites.forEach(site => {
    const m = L.marker([site.lat, site.lng], { icon: makeMarkerIcon(site) })
      .addTo(map)
      .bindPopup(`
        <div class="mpop">
          <div class="mpop-name">${site.nom}</div>
          <div class="mpop-type">${TYPE_CFG[site.type]?.i || '📍'} ${site.type} · ${site.statut}</div>
          <button class="mpop-btn" onclick="openSite('${site.id}')">Voir la fiche →</button>
        </div>
      `, { maxWidth: 230, minWidth: 180 });

    mapMarkers[site.id] = m;
  });
}

/** Affiche un circuit sur la carte avec tracé et marqueurs numérotés */
function showCircuit(circuitId) {
  const c = CIRCUITS.find(x => x.id === circuitId);
  if (!c) return;

  clearCircuit();

  document.querySelectorAll('.cc').forEach(e => e.classList.remove('active-c'));
  const card = document.getElementById('cc-' + circuitId);
  if (card) card.classList.add('active-c');

  const pts = [];

  c.stops.forEach((s, i) => {
    const site = SITES.find(x => x.id === s.id);
    if (!site) return;

    pts.push([site.lat, site.lng]);

    const m = L.marker([site.lat, site.lng], { icon: makeCircuitIcon(i + 1, c.c) })
      .addTo(map)
      .bindPopup(`
        <div class="mpop">
          <div class="mpop-circ" style="color:${c.c}">Circuit ${c.n} — Étape ${i + 1}</div>
          <div class="mpop-name">${site.nom}</div>
          <div class="mpop-type">${s.note}</div>
          <button class="mpop-btn" onclick="openSite('${site.id}')">Voir la fiche →</button>
        </div>
      `, { maxWidth: 230 });

    circuitMarkers.push(m);
  });

  if (pts.length > 1) {
    circuitLayer = L.polyline(pts, {
      color: c.c,
      weight: 3,
      opacity: 0.8,
      dashArray: '7,5'
    }).addTo(map);

    map.fitBounds(circuitLayer.getBounds(), { padding: [55, 55], maxZoom: 14 });
  }

  document.getElementById('btn-clr-circ').style.display = 'flex';
  toast(`${c.e} Circuit ${c.n} — ${pts.length} étapes affichées`);
}

/** Efface le circuit actif */
function clearCircuit() {
  if (circuitLayer) {
    map.removeLayer(circuitLayer);
    circuitLayer = null;
  }
  circuitMarkers.forEach(m => map.removeLayer(m));
  circuitMarkers = [];

  document.querySelectorAll('.cc').forEach(e => e.classList.remove('active-c'));
  document.getElementById('btn-clr-circ').style.display = 'none';
}

/** Recentre la carte sur Alger */
function resetView() {
  map.flyTo([36.752, 3.060], 11, { duration: 1.2 });
  clearCircuit();
}
