let data,map,markers=[],selected=null,corners=null,dirty=false;
const say=t=>$('status').textContent=t;
const changed=()=>dirty=true;
window.onbeforeunload=e=>{if(dirty)e.preventDefault();};
function draw(){
  markers.forEach(m=>m.remove());
  const stops=sorted(data);
  markers=renderMarkers(map,stops,i=>select(stops[i]),(s,p)=>{s.lng=p.lng;s.lat=p.lat;changed();draw();});
}
function select(s){
  selected=s;$('form').hidden=!s;
  if(s)['name','nameFa','desc','source','photo'].forEach(k=>$(k).value=s[k]||'');
  $('photoFile').value='';
}
function readImage(file){ // shrink to 1600px before storing
  return new Promise((ok,no)=>{
    const img=new Image(),url=URL.createObjectURL(file);
    img.onload=()=>{const k=Math.min(1,1600/Math.max(img.width,img.height)),c=el('canvas',{width:img.width*k,height:img.height*k});
      c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);ok(c.toDataURL('image/webp',0.85));};
    img.onerror=()=>no(new Error('That file is not a readable image'));img.src=url;
  });
}
function overlayList(){
  $('ovList').replaceChildren(...data.overlays.map((o,i)=>{
    const range=el('input',{type:'range',min:0,max:1,step:0.05,value:o.opacity,ariaLabel:'Opacity'});
    range.oninput=()=>{o.opacity=+range.value;map.setPaintProperty('ov-'+o.id,'raster-opacity',o.opacity);changed();};
    const rm=el('button',{textContent:'Remove overlay '+(i+1),onclick:()=>{data.overlays.splice(i,1);changed();renderOverlays(map,data.overlays);overlayList();}});
    return el('div',{},range,rm);
  }));
}
async function github(path,body){
  const [repo,branch,token]=['repo','branch','token'].map(k=>$(k).value.trim());
  const url=`https://api.github.com/repos/${repo}/contents/${path}`,headers={Authorization:'Bearer '+token,Accept:'application/vnd.github+json'};
  const old=await fetch(url+'?ref='+encodeURIComponent(branch),{headers,cache:'no-store'});
  if(!old.ok&&old.status!==404)throw new Error('GitHub said '+old.status+'. Check the token and repository.');
  const sha=old.ok?(await old.json()).sha:undefined;
  const r=await fetch(url,{method:'PUT',headers,body:JSON.stringify({message:'Update '+path,content:body,branch,sha})});
  if(!r.ok)throw new Error('Publish failed ('+r.status+'). The token needs Contents: read and write.');
}
function base64(text){let s='';new TextEncoder().encode(text).forEach(b=>s+=String.fromCharCode(b));return btoa(s);}
async function upload(dataUrl){
  const [head,body]=dataUrl.split(','),ext=head.match(/image\/(\w+)/)[1];
  const path=`photos/${crypto.randomUUID()}.${ext}`;await github(path,body);return path;
}
$('publish').onclick=async()=>{
  $('publish').disabled=true;say('Publishing…');
  try{
    for(const s of data.landmarks)if(s.photo?.startsWith('data:'))s.photo=await upload(s.photo);
    for(const o of data.overlays)if(o.url.startsWith('data:'))o.url=await upload(o.url);
    await github('data.json',base64(JSON.stringify(data,null,2)));
    dirty=false;select(null);say('Published. The live site updates in a minute or two.');
  }catch(e){say(e.message);}
  $('publish').disabled=false;
};
$('download').onclick=()=>el('a',{href:URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),download:'data.json'}).click();
['name','nameFa','desc','source','photo'].forEach(k=>$(k).oninput=()=>{selected[k]=$(k).value;changed();});
$('photoFile').onchange=async e=>{const s=selected;try{s.photo=await readImage(e.target.files[0]);$('photo').value=s.photo;changed();}catch(x){say(x.message);}};
$('del').onclick=()=>{if(!selected)return;data.landmarks=data.landmarks.filter(s=>s!==selected);select(null);changed();draw();};
$('ovAdd').onclick=async()=>{
  try{
    const f=$('ovFile').files[0],url=f?await readImage(f):$('ovUrl').value.trim();
    if(!safeUrl(url))return say('Choose an image file or paste an image URL first.');
    corners={url,points:[]};say('Click the top-left corner of the image area, then the bottom-right.');
  }catch(e){say(e.message);}
};
(async()=>{
  data=await loadData();map=createMap(data);
  if(location.hostname.endsWith('.github.io'))$('repo').value=location.hostname.split('.')[0]+'/'+(location.pathname.split('/')[1]||location.hostname);
  draw();
  map.on('load',()=>{renderOverlays(map,data.overlays);overlayList();});
  map.on('click',e=>{
    const {lng,lat}=e.lngLat;
    if(corners){
      corners.points.push([lng,lat]);if(corners.points.length<2)return;
      const [a,b]=corners.points;
      data.overlays.push({id:Date.now(),url:corners.url,opacity:0.7,bounds:[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])]});
      corners=null;renderOverlays(map,data.overlays);overlayList();say('Overlay placed.');
    }else{
      const s={id:Date.now(),name:'New landmark',nameFa:'',desc:'',source:'',photo:'',lng,lat};
      data.landmarks.push(s);draw();select(s);
    }
    changed();
  });
})().catch(e=>say('Could not load: '+e.message));
