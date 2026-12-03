function loadStyles() {
  const prior = document.querySelector('link[data-leaflet]');
  if (prior?.sheet) return Promise.resolve();
  return new Promise((resolve,reject) => {
    const link = prior || document.createElement('link');
    link.dataset.leaflet = '';
    link.rel = 'stylesheet';
    link.href = new URL('./vendor/leaflet.css',import.meta.url).href;
    link.onload = resolve;
    link.onerror = () => { link.remove(); reject(new Error('Map stylesheet unavailable')); };
    if (!prior) document.head.append(link);
  });
}

export async function createAtlas(el) {
  const [,data] = await Promise.all([
    import('./vendor/leaflet.js'),
    fetch(new URL('./media/district.json',import.meta.url)).then(response => {
      if (!response.ok) throw new Error('Map data unavailable');
      return response.json();
    }),
    loadStyles()
  ]);
  const L = window.L;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const map = L.map(el,{
    center:data.center,zoom:17,zoomSnap:.25,zoomDelta:.5,maxZoom:19.5,
    maxBounds:data.bounds,maxBoundsViscosity:1,zoomControl:false,preferCanvas:true,
    zoomAnimation:!reduced.matches,markerZoomAnimation:!reduced.matches,
    fadeAnimation:false,inertia:!reduced.matches,attributionControl:false
  });
  const control = L.control.zoom({
    position:'topright',zoomInTitle:'Приблизить карту',zoomOutTitle:'Отдалить карту'
  }).addTo(map);
  const scale = L.control.scale({position:'bottomleft',imperial:false,maxWidth:80}).addTo(map);
  L.control.attribution({position:'bottomright',prefix:false}).addTo(map)
    .addAttribution('<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap</a>');
  const colors = {
    green:'#28352b',buildings:'#323a33',target:'#a69572',
    minor:'#41483f',road:'#5b6255',main:'#858976',new:'#bba985'
  };
  const zoom = map.getZoom();
  const roads = [];
  for (const kind of ['green','buildings','minor','road','main','new','target']) {
    const geometry = data.geometry[kind] || [];
    const polygon = ['green','buildings','target'].includes(kind);
    // Each building is a separate polygon with one exterior ring.
    const options = {interactive:false,color:colors[kind],fillColor:colors[kind],fillOpacity:1,weight:1,opacity:1};
    if (polygon) {
      L.polygon(geometry.map(ring=>[ring]),{...options,color:kind==='target'?'#f0d7a8':colors[kind]}).addTo(map);
    } else {
      const weight = {minor:2.4,road:5,main:7,new:6}[kind];
      roads.push({line:L.polyline(geometry,{...options,weight}).addTo(map),weight});
    }
  }

  const pin = L.divIcon({className:'business-marker',html:'<span>СЕВЕР</span><i></i>',iconSize:[78,42],iconAnchor:[39,42]});
  L.marker(data.center,{icon:pin,interactive:false,keyboard:false,zIndexOffset:1000}).addTo(map);
  const labels = L.layerGroup().addTo(map);

  function label(position, text, angle, className) {
    const span = document.createElement('span');
    span.textContent = text;
    span.style.rotate = angle+'deg';
    const icon = L.divIcon({className:'street-label '+className,html:span,iconSize:[0,0],iconAnchor:[0,0]});
    L.marker(position,{icon,interactive:false,keyboard:false}).addTo(labels);
  }

  function drawLabels() {
    labels.clearLayers();
    const center = map.latLngToContainerPoint(data.center);
    const size = map.getSize();
    const used = [{x:center.x-46,y:center.y-52,w:92,h:65}];
    const named = new Set();
    function reserve(x,y,w,h) {
      const r = {x:x-w/2,y:y-h/2,w,h};
      if (r.x<4 || r.y<4 || r.x+w>size.x-4 || r.y+h>size.y-8) return false;
      if (used.some(a=>r.x<a.x+a.w && a.x<r.x+w && r.y<a.y+a.h && a.y<r.y+h)) return false;
      used.push(r);
      return true;
    }
    const candidates = data.streets.map(([name,lat,lon,angle,importance]) => {
      const point = map.latLngToContainerPoint([lat,lon]);
      const distance = Math.hypot(point.x-size.x/2,point.y-size.y/2);
      return {name,lat,lon,angle,point,rank:importance*2000+distance};
    }).sort((a,b)=>a.rank-b.rank);
    for (const {name,lat,lon,angle,point} of candidates) {
      if (named.has(name)) continue;
      const radians = angle*Math.PI/180;
      const length = name.length*6.8+12;
      if (!reserve(point.x,point.y,Math.abs(Math.cos(radians))*length+14,Math.abs(Math.sin(radians))*length+18)) continue;
      named.add(name);
      label([lat,lon],name,angle,'road-label');
    }
    if (map.getZoom()>=17) {
      for (const [number,lat,lon] of data.houses) {
        const point = map.latLngToContainerPoint([lat,lon]);
        if (reserve(point.x, point.y, 26, 19)) label([lat,lon],number,0,'house-label');
      }
    }
    for (const {line,weight} of roads) line.setStyle({weight:weight*Math.pow(1.48,map.getZoom()-zoom)});
    const scaleEl = scale.getContainer().querySelector('.leaflet-control-scale-line');
    if (scaleEl) scaleEl.textContent = scaleEl.textContent.replace(' km',' км').replace(' m',' м');
  }
  map.on('moveend zoomend',drawLabels);
  const home = () => {
    map.invalidateSize({pan:false});
    map.setMinZoom(Math.max(15.75,map.getBoundsZoom(data.bounds,true)));
    map.setView(data.center,Math.max(17,map.getMinZoom()+.25),{animate:false});
    drawLabels();
  };
  document.querySelector('#center-map').addEventListener('click',home);
  reduced.addEventListener('change',()=>{
    map.options.zoomAnimation = !reduced.matches;
    map.options.inertia = !reduced.matches;
    if (reduced.matches) map.stop();
  });
  control.getContainer().setAttribute('aria-label','Масштаб карты');
  home();
  return {home};
}
