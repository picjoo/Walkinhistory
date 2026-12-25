const $=id=>document.getElementById(id);
function el(tag,props={},...kids){const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e;}
const safeUrl=u=>!!u&&/^(https?:\/\/|photos\/|data:image\/)/i.test(u);
const sorted=d=>[...d.landmarks].sort((a,b)=>b.lng-a.lng); // east to west
async function loadData(){
  const r=await fetch('data.json?t='+Date.now(),{cache:'no-store'});
  if(!r.ok)throw new Error('data.json not found');
  return r.json();
}
maplibregl.setRTLTextPlugin('https://cdn.jsdelivr.net/npm/@mapbox/mapbox-gl-rtl-text@0.2.3/mapbox-gl-rtl-text.min.js',true);
function createMap(data){
  const map=new maplibregl.Map({container:'map',style:'https://tiles.openfreemap.org/styles/positron',center:data.center,zoom:data.zoom,maxBounds:[[51.33,35.66],[51.48,35.74]]});
  map.addControl(new maplibregl.NavigationControl());
  map.on('load',()=>map.addLayer({id:'enghelab',type:'line',source:'openmaptiles','source-layer':'transportation_name',
    filter:['in','انقلاب',['coalesce',['get','name'],'']],paint:{'line-color':'#c8102e','line-width':5,'line-opacity':0.7}}));
  return map;
}
function renderMarkers(map,stops,onClick,onMove){
  return stops.map((s,i)=>{
    const b=el('button',{className:'pin',textContent:i+1,title:s.name});
    b.onclick=e=>{e.stopPropagation();onClick(i);};
    const m=new maplibregl.Marker({element:b,draggable:!!onMove}).setLngLat([s.lng,s.lat]).addTo(map);
    if(onMove)m.on('dragend',()=>onMove(s,m.getLngLat()));
    return m;
  });
}
let overlayIds=[];
function renderOverlays(map,overlays){
  overlayIds.forEach(id=>{map.removeLayer(id);map.removeSource(id);});
  overlayIds=overlays.filter(o=>safeUrl(o.url)).map(o=>{
    const [w,s,e,n]=o.bounds,id='ov-'+o.id;
    map.addSource(id,{type:'image',url:o.url,coordinates:[[w,n],[e,n],[e,s],[w,s]]});
    map.addLayer({id,type:'raster',source:id,paint:{'raster-opacity':o.opacity}},'enghelab');
    return id;
  });
}
