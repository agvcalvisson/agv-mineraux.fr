/* Carte géologique interactive — Association Géologique de la Vaunage
   Fond : OpenStreetMap. Cartes : BRGM (service WMS).
   Identification et légende : BD Charm-50 (© BRGM, Licence Ouverte),
   dossier assets/data/geol/ (préparé par build/geodata.py : formations.json, cases.json, contour.json, une case par 0,25°) */
{
  const el = document.getElementById('geomap');
  const infoterre = '<a href="https://infoterre.brgm.fr/" target="_blank" rel="noopener">InfoTerre</a>';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  if (!window.L) {
    el.innerHTML = '<p style="padding:24px">La carte n\'a pas pu se charger. Rechargez la page ou consultez directement ' + infoterre + '.</p>';
  } else {
    const VAUNAGE = [43.7858, 4.1927];
    const map = L.map(el, { scrollWheelZoom: false, minZoom: 5, maxZoom: 16, preferCanvas: true }).setView(VAUNAGE, 12);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; contributeurs OpenStreetMap' }).addTo(map);

    // Cartes du BRGM (images)
    const wms = 'https://geoservices.brgm.fr/geologie';
    const opts = { format: 'image/png', transparent: true, version: '1.3.0', attribution: 'Cartes géologiques &copy; BRGM', opacity: .75 };
    const geol1M = L.tileLayer.wms(wms, Object.assign({ layers: 'SCAN_F_GEOL1M', maxZoom: 10 }, opts)).addTo(map);
    const geol50 = L.tileLayer.wms(wms, Object.assign({ layers: 'SCAN_H_GEOL50', minZoom: 11 }, opts)).addTo(map);

    const label = document.getElementById('geo-echelle');
    const upd = () => { label.textContent = map.getZoom() >= 11 ? 'Carte affichée : 1/50 000 (BRGM)' : 'Carte affichée : France au 1/1 000 000 (BRGM). Zoomez pour plus de détail.'; };
    map.on('zoomend', upd); upd();
    map.on('click', () => map.scrollWheelZoom.enable());
    map.on('mouseout', () => map.scrollWheelZoom.disable());
    document.getElementById('geo-opacite').addEventListener('input', e => { const v = e.target.value / 100; geol1M.setOpacity(v); geol50.setOpacity(v); });
    document.getElementById('geo-vaunage').addEventListener('click', () => map.setView(VAUNAGE, 12));
    document.getElementById('geo-france').addEventListener('click', () => map.setView([46.6, 2.4], 6));

    // Données vectorielles (BD Charm-50, © BRGM) : identification au clic + légende
    // Découpées en cases de 0,25° chargées seulement quand on les regarde.
    const DATA = 'assets/data/geol/', CELL = 0.25, ZMIN = 10;
    const box = document.getElementById('geo-legende-contenu');
    const det = document.getElementById('geo-legende');
    const hidden = { stroke: false, fill: true, fillOpacity: 0 };
    let table = null, selected = null;
    const loaded = new Set(), pending = new Set(), ids = new Set();
    const info = f => { const t = table[f.properties.f] || ['', '', '#ccc']; return { n: t[0], d: t[1], c: t[2] }; };
    const pop = p => '<div class="geo-fiche"><span class="geo-pastille" style="background:' + esc(p.c) + '"></span>' +
      '<strong>' + esc(p.n) + '</strong><p>' + esc(p.d) + '</p></div><p class="geo-src">Carte géologique harmonisée 1/50 000 © BRGM</p>';

    const layer = L.geoJSON(null, {
      style: () => hidden,
      onEachFeature: (f, l) => l.on('click', ev => {
        L.DomEvent.stopPropagation(ev);
        map.scrollWheelZoom.enable();
        L.popup({ maxWidth: 300, className: 'geo-pop' }).setLatLng(ev.latlng).setContent(pop(info(f))).openOn(map);
        if (selected) selected.setStyle(hidden);
        selected = l;
        l.setStyle({ stroke: true, color: '#1f2a30', weight: 2.5, fillOpacity: 0 });
      })
    }).addTo(map);

    const legend = () => {
      if (!table) { box.innerHTML = '<p class="muted">Chargement de la légende…</p>'; return; }
      if (map.getZoom() < ZMIN) { box.innerHTML = '<p class="muted">Zoomez sur la carte (échelle d\'une commune) pour afficher la légende des formations.</p>'; return; }
      const view = map.getBounds(), seen = new Map();
      layer.eachLayer(l => {
        if (!view.intersects(l.getBounds())) return;
        const p = info(l.feature), k = p.n + '|' + p.d;
        if (!seen.has(k)) seen.set(k, p);
      });
      if (!seen.size) {
        box.innerHTML = pending.size ? '<p class="muted">Chargement des formations…</p>' :
          '<p class="muted">La légende détaillée est disponible dans la zone couverte (contour en pointillés). Ailleurs, consultez la légende de la feuille sur ' + infoterre + '.</p>';
        return;
      }
      const rows = [...seen.values()].sort((a, b) => a.n.localeCompare(b.n, 'fr', { numeric: true }));
      box.innerHTML = '<p class="muted" style="font-size:14px">' + rows.length + ' formations dans la zone affichée (carte au 1/50 000). Déplacez ou zoomez la carte pour mettre la liste à jour.</p>' +
        '<ul class="geo-liste">' + rows.map(p => '<li><span class="geo-pastille" style="background:' + esc(p.c) + '"></span><strong>' + esc(p.n) + '</strong><span>' + esc(p.d) + '</span></li>').join('') + '</ul>';
    };

    const loadVisible = () => {
      if (!table || map.getZoom() < ZMIN) return;
      const b = map.getBounds();
      for (let x = Math.floor(b.getWest() / CELL); x <= Math.floor(b.getEast() / CELL); x++) {
        for (let y = Math.floor(b.getSouth() / CELL); y <= Math.floor(b.getNorth() / CELL); y++) {
          const k = x + '_' + y;
          if (loaded.has(k) || pending.has(k) || !CELLS.has(k)) continue;
          pending.add(k);
          fetch(DATA + k + '.json').then(r => r.ok ? r.json() : null).then(fc => {
            if (fc) layer.addData({ type: 'FeatureCollection', features: fc.f.filter(r => !ids.has(r[1]) && ids.add(r[1])).map(decode) });
            loaded.add(k);
          }).catch(() => {}).finally(() => { pending.delete(k); if (det.open) legend(); });
        }
      }
    };
    let CELLS = new Set();
    // Format compact : coordonnées entières (1e-5 degré) codées en écarts successifs
    const ring = a => { const out = []; let x = 0, y = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; out.push([x / 1e5, y / 1e5]); } return out; };
    const decode = r => ({ type: 'Feature', id: r[1], properties: { f: r[0] }, geometry: { type: 'MultiPolygon', coordinates: r[2].map(p => p.map(ring)) } });

    Promise.all([fetch(DATA + 'formations.json').then(r => r.json()), fetch(DATA + 'cases.json').then(r => r.json()), fetch(DATA + 'contour.json').then(r => r.json())])
      .then(([t, cases, contour]) => {
        table = t; CELLS = new Set(cases);
        L.geoJSON(contour, { interactive: false, style: { color: '#c8742a', weight: 1.5, dashArray: '6 6', fill: false } }).addTo(map);
        loadVisible(); if (det.open) legend();
      })
      .catch(() => { box.innerHTML = '<p class="muted">La légende n\'a pas pu être chargée. Consultez ' + infoterre + '.</p>'; });

    map.on('moveend', () => { loadVisible(); if (det.open) legend(); });
    det.addEventListener('toggle', () => { if (det.open) legend(); });
    map.on('popupclose', () => { if (selected) { selected.setStyle(hidden); selected = null; } });
    map.on('click', ev => {
      const msg = map.getZoom() < ZMIN
        ? 'Zoomez sur la carte (échelle d\'une commune) pour identifier les formations.'
        : 'L\'identification des formations est disponible dans la zone couverte (contour en pointillés). Ailleurs, consultez ' + infoterre + '.';
      L.popup({ maxWidth: 300, className: 'geo-pop' }).setLatLng(ev.latlng).setContent('<p style="margin:0">' + msg + '</p>').openOn(map);
    });
  }
}
