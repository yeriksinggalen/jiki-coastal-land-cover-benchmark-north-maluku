'use strict';
(function(){
 const geo=window.NORTH_MALUKU_CONTEXT, card=document.getElementById('district-atlas');
 if(!card||!geo||!window.L)return;
 const byId=id=>document.getElementById(id), mapHost=byId('districtMap'), sel=byId('districtSelect'), search=byId('districtSearch'), list=byId('districtList'), note=byId('mapStatus'), google=byId('satelliteLink'), zoomBtn=byId('zoomDistrict'), reset=byId('resetDistrict'), baseBtn=byId('osmToggle');
 const features=geo.features, records=new Map(features.map(f=>[f.properties.name,f]));
 let map,polygons,marker,active=null,tiles,baseOn=true;
 const coords=p=>[p.latitude,p.longitude];
 const text=n=>Number(n).toFixed(5);
 const satellite=p=>'https://www.google.com/maps/@?api=1&map_action=map&center='+encodeURIComponent(text(p.latitude)+','+text(p.longitude))+'&zoom=11&basemap=satellite';
 const updatePanel=(p)=>{
   byId('districtName').textContent=p.name;
   byId('districtLat').textContent=text(p.latitude)+'°';
   byId('districtLon').textContent=text(p.longitude)+'°';
   google.href=satellite(p);google.removeAttribute('aria-disabled');
   zoomBtn.disabled=false;list.querySelectorAll('button').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.name===p.name))});
   if(map){if(marker)marker.remove();marker=L.circleMarker(coords(p),{radius:6,color:'#fff',weight:2,fillColor:'#9D4F2F',fillOpacity:1,interactive:false}).addTo(map);}
 };
 function select(name,zoom=false){
   if(!records.has(name))return;
   if(active){const prev=active;polygons?.eachLayer(l=>{if(l.feature.properties.name===prev)polygons.resetStyle(l);});}
   active=name;sel.value=name; const p=records.get(name).properties;updatePanel(p);
   if(map){polygons.eachLayer(l=>{if(l.feature.properties.name===name){l.setStyle({weight:3.2,color:'#A65231',fillOpacity:.37});l.bringToFront();if(zoom)map.fitBounds(l.getBounds(),{padding:[25,25],maxZoom:10,animate:false});}});}
 }
 function renderList(){
   const q=search.value.trim().toLowerCase();const shown=features.filter(f=>f.properties.name.toLowerCase().includes(q));
   list.replaceChildren();shown.forEach(f=>{const p=f.properties,b=document.createElement('button');b.type='button';b.className='district-row';b.dataset.name=p.name;b.setAttribute('aria-pressed',String(active===p.name));
   const dot=document.createElement('i');dot.style.background=p.color;const name=document.createElement('span');name.textContent=p.name;const coord=document.createElement('small');coord.textContent=text(p.latitude)+', '+text(p.longitude);
   b.append(dot,name,coord);b.addEventListener('click',()=>select(p.name,true));list.append(b);});
   byId('districtCount').textContent=shown.length+' / '+features.length+' districts';
 }
 features.forEach(f=>{const o=document.createElement('option');o.value=f.properties.name;o.textContent=f.properties.name;sel.append(o)});
 search.addEventListener('input',renderList);sel.addEventListener('change',()=>select(sel.value,true));zoomBtn.addEventListener('click',()=>select(active,true));
 reset.addEventListener('click',()=>{if(map)map.fitBounds(polygons.getBounds(),{padding:[12,12],animate:false});search.value='';renderList();});
 function init(){
   if(map)return;
   map=L.map(mapHost,{scrollWheelZoom:false,attributionControl:true,zoomSnap:.25,minZoom:5,maxZoom:15,zoomControl:true});
   tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxNativeZoom:19,maxZoom:15,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>',referrerPolicy:'strict-origin-when-cross-origin',keepBuffer:1});
   let tileLoaded=false;tiles.on('tileload',()=>{if(!tileLoaded){tileLoaded=true;note.textContent='OpenStreetMap · live standard basemap';}});tiles.on('tileerror',()=>{if(!tileLoaded)note.textContent='Basemap unavailable; district geometry remains available.';});
   tiles.addTo(map);
   polygons=L.geoJSON(geo,{style:f=>({weight:1.4,color:'#355560',fillColor:f.properties.color,fillOpacity:.30,opacity:.9}),onEachFeature:(f,l)=>{
     const p=f.properties;const tip=document.createElement('span');tip.textContent=p.name;l.bindTooltip(tip,{sticky:true,direction:'top'});
     l.on('click',()=>select(p.name,true));
     l.on('mouseover',()=>{if(active!==p.name)l.setStyle({weight:2.2,fillOpacity:.46})});l.on('mouseout',()=>{if(active!==p.name)polygons.resetStyle(l)});
   }}).addTo(map);
   map.fitBounds(polygons.getBounds(),{padding:[12,12],animate:false});L.control.scale({metric:true,imperial:false}).addTo(map);
   map.on('mousemove',e=>{byId('cursorCoords').textContent=text(e.latlng.lat)+'°, '+text(e.latlng.lng)+'°';});
   baseBtn.addEventListener('click',()=>{baseOn=!baseOn;if(baseOn){tiles.addTo(map);note.textContent='OpenStreetMap · live standard basemap';}else{tiles.remove();note.textContent='District boundaries only';}baseBtn.setAttribute('aria-pressed',String(baseOn));baseBtn.textContent=baseOn?'OSM basemap: on':'OSM basemap: off';});
   // Mobile layout may resize; preserve selection rather than forcing zoom every scroll.
   if(window.ResizeObserver)new ResizeObserver(()=>map.invalidateSize({pan:false})).observe(mapHost);
   if(active)select(active,false);
 }
 renderList();select(features.find(f=>f.properties.name==='Kota Ternate').properties.name,false);
 if('IntersectionObserver' in window){const observer=new IntersectionObserver(e=>{if(e.some(x=>x.isIntersecting)){init();observer.disconnect();}},{rootMargin:'0px'});observer.observe(mapHost);}else init();
})();
