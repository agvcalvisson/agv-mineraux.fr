/* Carte géologique interactive — Association Géologique de la Vaunage
   Fond : OpenStreetMap. Cartes : BRGM (service WMS).
   Identification et légende : BD Charm-50 du Gard (© BRGM, Licence Ouverte),
   extrait autour de la Vaunage, fichier assets/data/geologie-vaunage.geojson */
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

    // Données vectorielles de la Vaunage : identification au clic + légende
    const box = document.getElementById('geo-legende-contenu');
    const det = document.getElementById('geo-legende');
    let zone = null, formations = null, selected = null;
    const hidden = { stroke: false, fill: true, fillOpacity: 0 };
    const pop = p => '<div class="geo-fiche"><span class="geo-pastille" style="background:' + esc(p.col) + '"></span>' +
      '<strong>' + esc(p.NOTATION) + '</strong><p>' + esc(p.DESCR) + '</p></div><p class="geo-src">Carte géologique harmonisée 1/50 000 © BRGM</p>';

    const legend = () => {
      if (!formations) { box.innerHTML = '<p class="muted">Chargement de la légende…</p>'; return; }
      const view = map.getBounds(), seen = new Map();
      formations.eachLayer(l => {
        const p = l.feature.properties;
        if (!view.intersects(l.getBounds())) return;
        const k = p.NOTATION + '|' + p.DESCR;
        if (!seen.has(k)) seen.set(k, p);
      });
      if (!seen.size) {
        box.innerHTML = '<p class="muted">La légende détaillée est disponible autour de la Vaunage (zone encadrée en pointillés). Ailleurs, consultez la légende de la feuille sur ' + infoterre + '.</p>';
        return;
      }
      const rows = [...seen.values()].sort((a, b) => String(a.NOTATION).localeCompare(String(b.NOTATION), 'fr', { numeric: true }));
      box.innerHTML = '<p class="muted" style="font-size:14px">' + rows.length + ' formations dans la zone affichée (carte au 1/50 000). Déplacez ou zoomez la carte pour mettre la liste à jour.</p>' +
        '<ul class="geo-liste">' + rows.map(p => '<li><span class="geo-pastille" style="background:' + esc(p.col) + '"></span><strong>' + esc(p.NOTATION) + '</strong><span>' + esc(p.DESCR) + '</span></li>').join('') + '</ul>';
    };
    det.addEventListener('toggle', () => { if (det.open) legend(); });
    map.on('moveend', () => { if (det.open) legend(); });

    fetch('assets/data/geologie-vaunage.geojson')
      .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(data => {
        formations = L.geoJSON(data, {
          style: () => hidden,
          onEachFeature: (f, l) => l.on('click', ev => {
            L.DomEvent.stopPropagation(ev);
            map.scrollWheelZoom.enable();
            L.popup({ maxWidth: 300, className: 'geo-pop' }).setLatLng(ev.latlng).setContent(pop(f.properties)).openOn(map);
            if (selected) selected.setStyle(hidden);
            selected = l;
            l.setStyle({ stroke: true, color: '#1f2a30', weight: 2.5, fillOpacity: 0 });
          })
        }).addTo(map);
        zone = L.rectangle(formations.getBounds(), { color: '#c8742a', weight: 1.5, dashArray: '6 6', fill: false, interactive: false }).addTo(map);
        if (det.open) legend();
      })
      .catch(() => { box.innerHTML = '<p class="muted">La légende n\'a pas pu être chargée. Consultez ' + infoterre + '.</p>'; });

    map.on('popupclose', () => { if (selected) { selected.setStyle(hidden); selected = null; } });
    map.on('click', ev => {
      L.popup({ maxWidth: 300, className: 'geo-pop' }).setLatLng(ev.latlng)
        .setContent('<p style="margin:0">L\'identification des formations est disponible autour de la Vaunage (zone encadrée en pointillés). Ailleurs, consultez ' + infoterre + '.</p>')
        .openOn(map);
    });
  }
}
