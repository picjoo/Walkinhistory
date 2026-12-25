let data,map,markers=[],selected=null,corners=null,dirty=false;
const FIELDS=['name','nameFa','category','desc','details','source','photo'];
const say=t=>$('status').textContent=t, changed=()=>dirty=true;
window.onbeforeunload=e=>{if(dirty)e.preventDefault();};
function remove(s){
  if(!confirm('Remove "'+s.name+'"? Press Publish afterwards to update the live tour.'))return;
  data.landmarks=data.landmarks.filter(x=>x!==s);if(selected===s)select(null);changed();draw();
}
function draw(){
  markers.forEach(m=>m.remove());
  markers=data.landmarks.map(s=>{
    const m=pin(s,{draggable:true}).on('click',()=>select(s)).addTo(map);
    m.on('dragend',()=>{const p=m.getLatLng();s.lat=p.lat;s.lng=p.lng;changed();});
    return m;
  });
  $('places').replaceChildren(...data.landmarks.map(s=>el('div',{className:'item'},
    el('button',{textContent:s.name,onclick:()=>{select(s);map.panTo([s.lat,s.lng]);$('form').scrollIntoView();}}),el('button',{textContent:'Remove',onclick:()=>remove(s)}))));
}
function historyList(){
  $('history').replaceChildren(...(selected.history||[]).map((h,i)=>{
    const cap=el('input',{value:h.caption||'',placeholder:'Year and caption',dir:'auto',oninput:()=>{h.caption=cap.value;changed();}});
    return el('div',{},el('img',{src:h.url,alt:''}),cap,el('button',{textContent:'Remove photo',onclick:()=>{selected.history.splice(i,1);changed();historyList();}}));
  }));
}
function addHistory(s,url){(s.history||=[]).push({url,caption:''});changed();if(s===selected)historyList();}
function select(s){
  selected=s;$('form').hidden=!s;if(!s)return;
  FIELDS.forEach(k=>$(k).value=s[k]||(k==='category'?'other':''));
  $('photoFile').value=$('histFile').value=$('histUrl').value='';historyList();
}
function overlayList(){
  $('ovList').replaceChildren(...data.overlays.map((o,i)=>{
    const range=el('input',{type:'range',min:0,max:1,step:0.05,value:o.opacity,ariaLabel:'Opacity',oninput:()=>{o.opacity=+range.value;changed();drawOverlays(map,data.overlays);}});
    return el('div',{},range,el('button',{textContent:'Remove overlay '+(i+1),onclick:()=>{data.overlays.splice(i,1);changed();drawOverlays(map,data.overlays);overlayList();}}));
  }));
}
function readImage(file){ // shrink to 1600px before storing
  return new Promise((ok,no)=>{
    const img=new Image(),url=URL.createObjectURL(file);
    img.onload=()=>{const k=Math.min(1,1600/Math.max(img.width,img.height)),c=el('canvas',{width:img.width*k,height:img.height*k});
      c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);ok(c.toDataURL('image/webp',0.85));};
    img.onerror=()=>no(new Error('That file is not a readable image'));img.src=url;
  });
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
    const items=data.landmarks.flatMap(s=>[[s,'photo'],...(s.history||[]).map(h=>[h,'url'])]).concat(data.overlays.map(o=>[o,'url']));
    for(const [o,k] of items)if(o[k]?.startsWith('data:'))o[k]=await upload(o[k]);
    await github('data.json',base64(JSON.stringify(data,null,2)));
    dirty=false;select(null);say('Published. The live site updates in a minute or two.');
  }catch(e){say(e.message);}
  $('publish').disabled=false;
};
$('download').onclick=()=>el('a',{href:URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),download:'data.json'}).click();
$('category').append(...Object.entries(CATS).map(([k,c])=>el('option',{value:k,textContent:c[0]+' '+c[1]})));
FIELDS.forEach(k=>$(k).oninput=()=>{selected[k]=$(k).value;changed();if(k==='name'||k==='category')draw();});
$('photoFile').onchange=async e=>{const s=selected;try{s.photo=await readImage(e.target.files[0]);if(s===selected)$('photo').value=s.photo;changed();}catch(x){say(x.message);}};
$('histFile').onchange=async e=>{const s=selected;try{for(const f of [...e.target.files])addHistory(s,await readImage(f));e.target.value='';}catch(x){say(x.message);}};
$('histAdd').onclick=()=>{const u=$('histUrl').value.trim();if(!safeUrl(u))return say('Paste an image URL that starts with https://');addHistory(selected,u);$('histUrl').value='';};
$('ovAdd').onclick=async()=>{
  try{
    const f=$('ovFile').files[0],url=f?await readImage(f):$('ovUrl').value.trim();
    if(!safeUrl(url))return say('Choose an image file or paste an image URL first.');
    corners={url,points:[]};say('Click one corner of the image area, then the opposite corner.');
  }catch(e){say(e.message);}
};
(async()=>{
  data=await loadData();map=createMap(data);
  if(location.hostname.endsWith('.github.io'))$('repo').value=location.hostname.split('.')[0]+'/'+(location.pathname.split('/')[1]||location.hostname);
  draw();drawOverlays(map,data.overlays);overlayList();
  map.on('click',e=>{
    const {lat,lng}=e.latlng;
    if(corners){
      corners.points.push([lng,lat]);if(corners.points.length<2)return;
      const [a,b]=corners.points;
      data.overlays.push({id:Date.now(),url:corners.url,opacity:0.7,bounds:[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])]});
      corners=null;drawOverlays(map,data.overlays);overlayList();say('Overlay placed.');
    }else{
      const s={id:Date.now(),name:'New landmark',category:'other',lat,lng};
      data.landmarks.push(s);draw();select(s);
    }
    changed();
  });
})().catch(e=>say('Could not load: '+e.message));
