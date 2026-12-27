'use strict';
(function(){
 const geo=window.NORTH_MALUKU_CONTEXT, scope=window.NORTH_MALUKU_STUDY_SCOPE, card=document.getElementById('district-atlas');
 if(!card||!geo||!scope||!window.L)return;
 const byId=id=>document.getElementById(id), mapHost=byId('districtMap'), sel=byId('districtSelect'), search=byId('districtSearch'), list=byId('districtList'), note=byId('mapStatus'), google=byId('satelliteLink'), zoomBtn=byId('zoomDistrict'), groupZoom=byId('zoomStudyGroup'), reset=byId('resetDistrict'), baseBtn=byId('osmToggle'), scopeBtn=byId('scopeToggle'), groupCards=byId('studyGroupCards');
 const features=geo.features, records=new Map(features.map(f=>[f.properties.name,f])), districtGroup=new Map();
 scope.groups.forEach(g=>g.districts.forEach(name=>districtGroup.set(name,g)));
 let map,polygons,scopeLayer,marker,active=null,tiles,baseOn=true,scopeOn=true;
 const coords=p=>[p.latitude,p.longitude];
 const text=n=>Number(n).toFixed(5);
 const satellite=p=>'https://www.google.com/maps/@?api=1&map_action=map&center='+encodeURIComponent(text(p.latitude)+','+text(p.longitude))+'&zoom=11&basemap=satellite';
 const districtStyle=f=>{const study=districtGroup.has(f.properties.name);return {weight:study?2:1.2,color:study?'#815333':'#65767a',dashArray:study?null:'4 4',fillColor:study?f.properties.color:'#c8d0d0',fillOpacity:study?.25:.20,opacity:.94};};
 const scopeStyle=f=>{const g=districtGroup.get(active),selected=g&&g.name===f.properties.group;const inland=f.properties.zone==='inland';return {color:inland?'#a75a22':'#0a7284',fillColor:inland?'#e38c38':'#2092a4',weight:inland?.8:1.5,fillOpacity:inland?(selected?.85:.70):(selected?.92:.82),opacity:selected?1:.82,interactive:false};};
 const updatePanel=(p)=>{
   byId('districtName').textContent=p.name;byId('districtLat').textContent=text(p.latitude)+'°';byId('districtLon').textContent=text(p.longitude)+'°';
   google.href=satellite(p);google.removeAttribute('aria-disabled');zoomBtn.disabled=false;
   const g=districtGroup.get(p.name),panel=byId('districtStudy');
   panel.dataset.study=String(Boolean(g));byId('districtScopeTag').textContent=g?'Study district · sampling group':'Regional context only';
   byId('studyGroupName').textContent=g?g.name:'Outside the five study groups';
   byId('studyGroupDistricts').textContent=g?g.districts.join(' + '):'This administrative area was not part of the 120-support candidate frame.';
   byId('studyGroupMetrics').hidden=!g;groupZoom.hidden=!g;
   if(g){byId('groupCandidates').textContent=g.candidates;byId('groupPaired').textContent=g.paired;byId('groupS2').textContent=g.s2Sites;}
   byId('studyGroupExplanation').textContent=g?(g.districts.length>1?'Counts apply to the combined group, not to each district. ':'Counts apply to this single-district group. ')+g.land+' land and '+g.nearshore+' nearshore supports; '+g.jointCells+' of '+(81*g.s2Sites)+' central positions jointly retained in the masked Sentinel-2 windows.':'Select a study district or island group to see actual screening and masking counts.';
   list.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.name===p.name)));
   groupCards.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(Boolean(g)&&b.dataset.group===g.name)));
   if(map){if(marker)marker.remove();marker=L.circleMarker(coords(p),{pane:'studyPoint',radius:6,color:'#fff',weight:2,fillColor:'#9D4F2F',fillOpacity:1,interactive:false}).addTo(map);if(scopeLayer)scopeLayer.setStyle(scopeStyle);}
 };
 function select(name,zoom=false){
   if(!records.has(name))return;
   if(active)polygons?.eachLayer(l=>{if(l.feature.properties.name===active)polygons.resetStyle(l);});
   active=name;sel.value=name;const p=records.get(name).properties;updatePanel(p);
   if(map)polygons.eachLayer(l=>{if(l.feature.properties.name===name){l.setStyle({weight:3,color:'#9d4f2f',fillOpacity:.37,dashArray:districtGroup.has(name)?null:'4 3'});l.bringToFront();if(zoom)map.fitBounds(l.getBounds(),{padding:[25,25],maxZoom:10,animate:false});}});
 }
 function focusGroup(g){
   if(!g)return;
   if(!g.districts.includes(active))select(g.districts[0],false);
   if(map){const bounds=L.latLngBounds([]);polygons.eachLayer(l=>{if(g.districts.includes(l.feature.properties.name))bounds.extend(l.getBounds());});if(bounds.isValid())map.fitBounds(bounds,{padding:[24,24],maxZoom:10,animate:false});}
 }
 function renderList(){
   const q=search.value.trim().toLowerCase(),shown=features.filter(f=>f.properties.name.toLowerCase().includes(q));
   list.replaceChildren();
   shown.forEach(f=>{const p=f.properties,g=districtGroup.get(p.name),b=document.createElement('button');b.type='button';b.className='district-row';b.dataset.name=p.name;b.dataset.study=String(Boolean(g));b.setAttribute('aria-pressed',String(active===p.name));
     const dot=document.createElement('i');dot.style.background=g?p.color:'#a4b4b5';const name=document.createElement('span');name.textContent=p.name;const role=document.createElement('small');role.className='district-role';role.textContent=g?'Study group: '+g.name:'Regional context only';name.append(role);const coord=document.createElement('small');coord.textContent=text(p.latitude)+', '+text(p.longitude);
     b.append(dot,name,coord);b.addEventListener('click',()=>select(p.name,true));list.append(b);
   });byId('districtCount').textContent=shown.length+' / '+features.length+' districts';
 }
 function renderGroups(){
   groupCards.replaceChildren();scope.groups.forEach(g=>{const b=document.createElement('button');b.type='button';b.className='scope-group-card';b.dataset.group=g.name;b.setAttribute('aria-pressed','false');
     const h=document.createElement('b');h.textContent=g.name;const count=document.createElement('span');count.textContent=g.candidates+' supports · '+g.paired+' pairs';const details=document.createElement('small');details.textContent=g.s2Sites+' Sentinel-2 site'+(g.s2Sites===1?'':'s')+' · '+g.districts.length+' distric'+(g.districts.length===1?'t':'ts');b.append(h,count,details);b.addEventListener('click',()=>focusGroup(g));groupCards.append(b);});
 }
 features.forEach(f=>{const o=document.createElement('option');o.value=f.properties.name;o.textContent=f.properties.name;sel.append(o)});
 search.addEventListener('input',renderList);sel.addEventListener('change',()=>select(sel.value,true));zoomBtn.addEventListener('click',()=>select(active,true));groupZoom.addEventListener('click',()=>focusGroup(districtGroup.get(active)));
 reset.addEventListener('click',()=>{if(map)map.fitBounds(polygons.getBounds(),{padding:[12,12],animate:false});search.value='';renderList();});
 scopeBtn.addEventListener('click',()=>{scopeOn=!scopeOn;if(map&&scopeLayer){if(scopeOn)scopeLayer.addTo(map);else scopeLayer.remove();}scopeBtn.setAttribute('aria-pressed',String(scopeOn));scopeBtn.textContent=scopeOn?'Research zones: on':'Research zones: off';});
 function init(){
   if(map)return;
   map=L.map(mapHost,{scrollWheelZoom:false,attributionControl:true,zoomSnap:.25,minZoom:5,maxZoom:15,zoomControl:true});
   map.createPane('studyScope').style.zIndex='450';map.getPane('studyScope').style.pointerEvents='none';map.createPane('studyPoint').style.zIndex='460';map.getPane('studyPoint').style.pointerEvents='none';
   tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxNativeZoom:19,maxZoom:15,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>',referrerPolicy:'strict-origin-when-cross-origin',keepBuffer:1});
   let tileLoaded=false;tiles.on('tileload',()=>{if(!tileLoaded){tileLoaded=true;if(baseOn)note.textContent='OpenStreetMap · live standard basemap';}});tiles.on('tileerror',()=>{if(!tileLoaded&&baseOn)note.textContent='Basemap unavailable; open geometry remains available.';});
   tiles.addTo(map);
   polygons=L.geoJSON(geo,{style:districtStyle,onEachFeature:(f,l)=>{const p=f.properties,g=districtGroup.get(p.name),tip=document.createElement('span');tip.textContent=p.name+' · '+(g?'Study group: '+g.name:'Regional context only');l.bindTooltip(tip,{sticky:true,direction:'top'});l.on('click',()=>select(p.name,true));l.on('mouseover',()=>{if(active!==p.name)l.setStyle({weight:2.5,fillOpacity:.45})});l.on('mouseout',()=>{if(active!==p.name)polygons.resetStyle(l)});}}).addTo(map);
   scopeLayer=L.geoJSON(scope.geometry,{pane:'studyScope',interactive:false,style:scopeStyle});if(scopeOn)scopeLayer.addTo(map);
   map.fitBounds(polygons.getBounds(),{padding:[12,12],animate:false});L.control.scale({metric:true,imperial:false}).addTo(map);
   map.on('mousemove',e=>{byId('cursorCoords').textContent=text(e.latlng.lat)+'°, '+text(e.latlng.lng)+'°';});
   baseBtn.addEventListener('click',()=>{baseOn=!baseOn;if(baseOn){tiles.addTo(map);note.textContent='OpenStreetMap · live standard basemap';}else{tiles.remove();note.textContent='Open vector geography only';}baseBtn.setAttribute('aria-pressed',String(baseOn));baseBtn.textContent=baseOn?'OSM basemap: on':'OSM basemap: off';});
   if(window.ResizeObserver)new ResizeObserver(()=>map.invalidateSize({pan:false})).observe(mapHost);
   if(active)select(active,false);
 }
 renderList();renderGroups();select('Kota Ternate',false);
 if('IntersectionObserver' in window){const observer=new IntersectionObserver(e=>{if(e.some(x=>x.isIntersecting)){init();observer.disconnect();}},{rootMargin:'0px'});observer.observe(mapHost);}else init();
})();
