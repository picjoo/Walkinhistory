const $=id=>document.getElementById(id);
function el(tag,props={},...kids){const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e;}
const safeUrl=u=>!!u&&/^(https?:\/\/|photos\/|data:image\/)/i.test(u);
const CATS={statue:['🗿','Statue','#6d597a'],garden:['🌳','Garden','#2a9d4b'],palace:['🏰','Palace','#b5838d'],museum:['🏛️','Museum','#bc6c25'],
  university:['🎓','University','#1d4ed8'],theatre:['🎭','Theatre','#c8102e'],square:['⛲','Square','#0891b2'],books:['📚','Bookshop','#a16207'],
  mosque:['🕌','Mosque','#0f766e'],other:['⭐','Other','#475569']};
async function loadData(){
  const r=await fetch('data.json?t='+Date.now(),{cache:'no-store'});
  if(!r.ok)throw new Error('data.json not found');
  return r.json();
}
function createMap(data){
  const map=L.map('map',{zoomControl:false}).setView([data.center[1],data.center[0]],Math.round(data.zoom));
  L.control.zoom({position:'bottomright'}).addTo(map);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap contributors'}).addTo(map);
  return map;
}
function pin(s,options={}){
  const [emoji,,color]=CATS[s.category]||CATS.other;
  return L.marker([s.lat,s.lng],{...options,title:s.name,icon:L.divIcon({className:'',html:`<span class="pin" style="--c:${color}"><b>${emoji}</b></span>`,iconSize:[38,38],iconAnchor:[19,44]})});
}
function intro(s){
  const c=CATS[s.category]||CATS.other;
  return [...(safeUrl(s.photo)?[el('img',{src:s.photo,alt:s.name})]:[]),el('h2',{textContent:s.name}),el('p',{dir:'auto',textContent:s.nameFa||''}),
    el('small',{textContent:c[0]+' '+c[1]}),el('p',{dir:'auto',textContent:s.desc||''})];
}
let overlayLayers=[];
function drawOverlays(map,list){
  overlayLayers.forEach(l=>l.remove());
  overlayLayers=list.map(o=>{const [w,s,e,n]=o.bounds;return safeUrl(o.url)?L.imageOverlay(o.url,[[s,w],[n,e]],{opacity:o.opacity}).addTo(map):null;}).filter(Boolean);
}
function liveLocation(map,button,status){
  let on=false,first,dot,ring;
  const stop=()=>{on=false;map.stopLocate();dot?.remove();ring?.remove();dot=ring=null;button.textContent='Show my location';};
  button.onclick=()=>{
    if(on)return stop();
    on=first=true;status.textContent='';button.textContent='Hide my location';
    map.locate({watch:true,enableHighAccuracy:true});
  };
  map.on('locationfound',e=>{
    if(!on)return;
    if(!dot){ring=L.circle(e.latlng,{radius:e.accuracy,weight:1}).addTo(map);dot=L.circleMarker(e.latlng,{radius:8,color:'#fff',fillColor:'#1a73e8',fillOpacity:1}).addTo(map);}
    dot.setLatLng(e.latlng);ring.setLatLng(e.latlng).setRadius(e.accuracy);
    if(first){map.panTo(e.latlng);first=false;}
  });
  map.on('locationerror',()=>{stop();status.textContent='Location is unavailable. Allow location access and try again.';});
}
