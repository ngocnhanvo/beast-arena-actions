/* Beast Arena Skin Lab V1 — user-owned, browser-local layered-art adjustments.
   No embedded artwork, no network calls, no token. Skeleton v2 remains authoritative.
   PRIVATE body-part PNGs are loaded only from a user-selected local skin pack. */
(() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const PACK_KEY = 'beastArenaSkinPartsPackV1';
  const $ = id => document.getElementById(id);
  const studio = window.SkeletonStudioAgentBridge;
  if (!studio) return;
  const stage = $('editor');
  const canvas = $('skinOverlay');
  const fileInput = $('skinPackFile');
  const statusNode = $('skinStatus');
  const partSelect = $('skinPartSelect');
  const modeSelect = $('skinEditMode');
  const rotate = $('skinPartRotate');
  const scale = $('skinPartScale');
  const toggle = $('skinModeToggle');
  const showRig = $('skinShowRig');
  const size = 80;
  let pack = null, cache = {}, enabled = false, selected = 'rightUpper', drag = null;
  const clone = x => JSON.parse(JSON.stringify(x));
  const clamp = (v,lo=0,hi=80) => Math.min(hi,Math.max(lo,v));
  const round = v => Math.round(v*10)/10;
  const message = (value,bad=false) => {
    statusNode.textContent = value;
    statusNode.style.color = bad ? '#ffb7a1' : '#bdd7f4';
  };
  const q = (tag,attrs={}) => {
    const el=document.createElementNS(NS,tag);
    for (const [k,v] of Object.entries(attrs)) el.setAttribute(k,String(v));
    return el;
  };
  const activeIndex = () => studio.getFrameIndex();
  const current = () => studio.getCurrent();
  const info = doc => doc.frames[activeIndex()] || doc.frames[0];
  const point = e => {
    const r=canvas.getBoundingClientRect();
    return [(e.clientX-r.left)*size/r.width,(e.clientY-r.top)*size/r.height];
  };
  const isSafeImage = uri => typeof uri === 'string' &&
    uri.startsWith('data:image/') && uri.includes(';base64,') &&
    uri.length < 900000 && uri.indexOf('<')===-1;
  function validatePack(value) {
    if (!value || value.schema !== 'beast-arena/local-skin-parts-pack-v1' ||
        !Array.isArray(value.canvas) || value.canvas.length!==2 ||
        !value.canvas.every(n=>Number.isInteger(n)&&n>0&&n<=1024) ||
        !value.restJoints || !value.parts || typeof value.parts!=='object')
      throw Error('Bộ da không đúng định dạng Skin Parts Pack V1');
    const keys=Object.keys(value.parts);
    if(!keys.length || keys.length>80)throw Error('Số lượng bộ phận không hợp lệ');
    for (const id of keys) {
      const part=value.parts[id];
      if(!/^[A-Za-z0-9_-]{1,64}$/.test(id) || !Array.isArray(part.bone) ||
         part.bone.length!==2 || !value.restJoints[part.bone[0]] ||
         (part.bone[1] && !value.restJoints[part.bone[1]]) ||
         !isSafeImage(part.image) || !Number.isFinite(part.z))
        throw Error('Bộ phận không hợp lệ: '+id);
    }
    for (const value of Object.values(value.restJoints)) {
      if(!Array.isArray(value) || value.length!==2 || !value.every(Number.isFinite))
        throw Error('Sai tọa độ khớp nguồn');
    }
    return true;
  }
  async function decodePack(incoming) {
    validatePack(incoming);
    const rebuilt={};
    for(const [id,part] of Object.entries(incoming.parts)) {
      const img=new Image();
      img.src=part.image;
      await img.decode();
      const c=document.createElement('canvas');
      c.width=incoming.canvas[0]; c.height=incoming.canvas[1];
      const cx=c.getContext('2d',{willReadFrequently:true});
      cx.drawImage(img,0,0,c.width,c.height);
      const data=cx.getImageData(0,0,c.width,c.height).data;
      rebuilt[id]={img,pixels:data,width:c.width,height:c.height};
    }
    pack=incoming;cache=rebuilt;
    partSelect.replaceChildren();
    for(const id of Object.keys(pack.parts)) {
      const o=document.createElement('option');o.value=id;o.textContent=id;
      partSelect.append(o);
    }
    if(!pack.parts[selected])selected=Object.keys(pack.parts)[0];
    partSelect.value=selected;
    message('Đã tải '+Object.keys(pack.parts).length+' mảnh da từ máy. Nhấn Da để kéo.'+
      (incoming.status==='DRAFT_ART_FAIL_NOT_PRODUCTION'?' Bộ da này vẫn là bản nháp.':''));
    draw();
  }
  function partAdjust(frame,id) {
    const a=frame.skinParts?.[id] || {};
    return {dx:Number(a.dx)||0,dy:Number(a.dy)||0,
      rotation:Number(a.rotation)||0,scale:Number(a.scale)||1};
  }
  function transform(id,frame,doc) {
    const def=pack.parts[id], rest=pack.restJoints;
    const first=def.bone[0],second=def.bone[1];
    const from=rest[first]; const to=frame.positions[first];
    if(!to)return null;
    let angle=0,ratio=1;
    if(second && rest[second] && frame.positions[second]) {
      const oldVec=[rest[second][0]-from[0],rest[second][1]-from[1]];
      const newVec=[frame.positions[second][0]-to[0],frame.positions[second][1]-to[1]];
      const oldSize=Math.hypot(...oldVec),newSize=Math.hypot(...newVec);
      if(oldSize>0.5 && newSize>0.01){
        angle=Math.atan2(newVec[1],newVec[0])-Math.atan2(oldVec[1],oldVec[0]);
        ratio=clamp(newSize/oldSize,0.25,3.5);
      }
    } else if(first==='head' && frame.positions.neck && rest.neck) {
      angle=Math.atan2(frame.positions.head[1]-frame.positions.neck[1],
          frame.positions.head[0]-frame.positions.neck[0])-
        Math.atan2(rest.head[1]-rest.neck[1],rest.head[0]-rest.neck[0]);
    }
    const a=partAdjust(frame,id);
    return {from,to,angle:angle+a.rotation*Math.PI/180,ratio:ratio*a.scale,
      dx:a.dx,dy:a.dy,z:def.z};
  }
  function directMatrix(t) {
    return 'translate('+(t.to[0]+t.dx)+' '+(t.to[1]+t.dy)+') rotate('+(
      t.angle*180/Math.PI)+') scale('+t.ratio+') translate('+(-t.from[0])+' '+(-t.from[1])+')';
  }
  function inversePoint(p,t) {
    const x=p[0]-t.to[0]-t.dx,y=p[1]-t.to[1]-t.dy;
    const c=Math.cos(t.angle),s=Math.sin(t.angle),a=t.ratio||1;
    return [t.from[0]+(c*x+s*y)/a,t.from[1]+(-s*x+c*y)/a];
  }
  function ordered(frame,doc) {
    return Object.keys(pack.parts).map((id,i)=>{
      const t=transform(id,frame,doc);
      if(!t)return null;
      // Per-frame bone depth remains authoritative for anatomical side.
      const b=pack.parts[id].bone[1];
      const depth=frame.boneLayers && b && Object.prototype.hasOwnProperty.call(frame.boneLayers,b)
        ? frame.boneLayers[b] : t.z;
      return {id,i,t,depth};
    }).filter(Boolean).sort((a,b)=>a.depth-b.depth||a.i-b.i);
  }
  function artLayer(frame,doc,highlights=false) {
    const output=q('g',{'data-private-local-art':'true'});
    const list=ordered(frame,doc);
    for(const e of list) {
      const g=q('g',{transform:directMatrix(e.t),'data-part-name':e.id,
        'pointer-events':'none'});
      const img=q('image',{x:0,y:0,width:pack.canvas[0],height:pack.canvas[1],
        preserveAspectRatio:'none'});
      img.setAttribute('href',pack.parts[e.id].image);
      g.append(img);output.append(g);
    }
    if(highlights && selected && cache[selected]) {
      const e=list.find(x=>x.id===selected);
      if(e){
        const at=pack.restJoints[pack.parts[selected].bone[0]];
        const pos=[e.t.to[0]+e.t.dx,e.t.to[1]+e.t.dy];
        output.append(q('circle',{cx:pos[0],cy:pos[1],r:2.1,fill:'none',
          stroke:'#ffe95d','stroke-width':'.65','stroke-dasharray':'1.1 .7'}));
        const cross=q('path',{d:'M'+(pos[0]-3)+' '+pos[1]+'h6 M'+pos[0]+' '+(pos[1]-3)+'v6',
          fill:'none',stroke:'#ffe95d','stroke-width':'.3'});
        output.append(cross);
      }
    }
    return output;
  }
  function draw(doc=current()) {
    if(!enabled || !pack)return;
    const frame=info(doc);
    if(!frame) return;
    canvas.replaceChildren(artLayer(frame,doc,true));
    if(showRig.checked){
      const g=q('g',{'pointer-events':'none',opacity:'.72'});
      for(const j of doc.joints) {
        if(j.parent && frame.positions[j.parent] && frame.positions[j.id]){
          const a=frame.positions[j.parent],b=frame.positions[j.id];
          g.append(q('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],
            stroke:j.side==='right'?'#ef743e':j.side==='left'?'#287dd7':'#526780',
            'stroke-width':'.42'}));
        }
        const v=frame.positions[j.id];
        if(v)g.append(q('circle',{cx:v[0],cy:v[1],r:'.65',fill:'#f4fafb',
          stroke:'#1b314e','stroke-width':'.35'}));
      }
      canvas.append(g);
    }
    const a=partAdjust(frame,selected);
    rotate.value=a.rotation;scale.value=a.scale;
    $('skinRotationValue').textContent=a.rotation+'°';
    $('skinScaleValue').textContent=a.scale.toFixed(2)+'×';
  }
  function selectAt(p,frame,doc) {
    const list=ordered(frame,doc).reverse();
    for(const e of list){
      const src=inversePoint(p,e.t),im=cache[e.id];
      if(!im)continue;
      const ix=Math.floor(src[0]),iy=Math.floor(src[1]);
      if(ix<0||iy<0||ix>=im.width||iy>=im.height)continue;
      if(im.pixels[(iy*im.width+ix)*4+3]>40)return e.id;
    }
    return null;
  }
  function descendants(doc,id) {
    const out=new Set([id]);let more=true;
    while(more){
      more=false;
      for(const j of doc.joints)if(j.parent && out.has(j.parent) && !out.has(j.id)){
        out.add(j.id);more=true;
      }
    }
    return [...out];
  }
  function targetFor(id,frame,doc) {
    const part=pack.parts[id];
    if(!part)return null;
    const dest=part.bone[1] || part.bone[0];
    if(!frame.positions[dest])return null;
    const moving=descendants(doc,dest);
    const contacts=new Set(frame.contacts || []);
    // Keep a planted toe fixed; move only intermediary joints, not the floor anchor.
    const set=moving.filter(key=>!contacts.has(key) && !(
      contacts.has('rightToe')&&key==='rightAnkle'&&dest!=='rightAnkle') && !(
      contacts.has('leftToe')&&key==='leftAnkle'&&dest!=='leftAnkle'));
    return {dest,keys:set};
  }
  function previewUpdate(state,p) {
    const d=state.doc, f=info(d);
    const delta=[round(p[0]-state.start[0]),round(p[1]-state.start[1])];
    if(state.mode==='art') {
      f.skinParts ||= {};
      const old=partAdjust(state.baseFrame,state.id);
      f.skinParts[state.id]={...old,dx:round(old.dx+delta[0]),dy:round(old.dy+delta[1])};
    }else {
      const targets=targetFor(state.id,f,d);
      if(!targets || !targets.keys.length)return false;
      for(const key of targets.keys){
        const orig=state.baseFrame.positions[key];
        const next=[round(clamp(orig[0]+delta[0])),round(clamp(orig[1]+delta[1]))];
        f.positions[key]=next;
      }
      // Neither R/L IDs nor stance data changes when dragging body parts.
    }
    d.review='POSES_NOT_YET_OWNER_APPROVED';
    return delta[0]!==0 || delta[1]!==0;
  }
  function commit(doc) {
    try { studio.applyRemote(doc);message('Đã lưu chỉnh sửa của frame '+(activeIndex()+1)+
      ' vào thư viện Studio. Có thể hoàn tác bằng nút ↶.'); }
    catch(e){message('Không lưu được: '+e.message,true);draw();}
  }
  function mouseDown(e) {
    if(!enabled || !pack || e.button!==0 || drag)return;
    const base=current(),frame=info(base),p=point(e);
    let target=selectAt(p,frame,base);
    if(!target && pack.parts[selected]){
      const t=transform(selected,frame,base);
      if(t && Math.hypot(p[0]-t.to[0]-t.dx,p[1]-t.to[1]-t.dy)<3)target=selected;
    }
    if(!target || !pack.parts[target])return;
    selected=target;partSelect.value=target;
    const mode=modeSelect.value;
    if(mode==='pose'){
      const tgt=targetFor(target,frame,base);
      if(!tgt || !tgt.keys.length){
        message('Chân trụ/khớp này bị khóa. Chuyển sang “Dịch mảnh da” hoặc đổi điểm trụ.',true);
        draw();return;
      }
    }
    drag={pointerId:e.pointerId,base,baseFrame:clone(frame),doc:clone(base),
      start:p,id:target,mode,changed:false};
    canvas.setPointerCapture(e.pointerId);
    e.preventDefault();draw();
  }
  function mouseMove(e) {
    if(!drag || e.pointerId!==drag.pointerId)return;
    drag.doc=clone(drag.base);
    drag.changed=previewUpdate(drag,point(e));
    if(drag.changed)draw(drag.doc);
    e.preventDefault();
  }
  function mouseUp(e) {
    if(!drag||e.pointerId!==drag.pointerId)return;
    const old=drag;drag=null;
    if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
    if(old.changed)commit(old.doc);else draw();
    e.preventDefault();
  }
  function setMode(on) {
    enabled=!!on;
    canvas.style.display=enabled?'block':'none';
    stage.style.pointerEvents=enabled?'none':'auto';
    stage.style.opacity=enabled?(showRig.checked?'.28':'.06'):'1';
    toggle.textContent=enabled?'🦴 Về xương':'🎨 Sửa da kéo thả';
    $('skinModePanel').classList.toggle('skin-active',enabled);
    if(enabled){
      if(!pack){message('Chọn file model da ở cột bên phải, sau đó kéo trực tiếp trên nhân vật.');}
      else draw();
    }
  }
  function partChange(k,value) {
    if(!pack||!pack.parts[selected])return;
    const doc=current(),frame=info(doc);
    frame.skinParts ||= {};
    const a=partAdjust(frame,selected);
    if(k==='rotation')a.rotation=Number(value);
    if(k==='scale')a.scale=Number(value);
    frame.skinParts[selected]=a;
    doc.review='POSES_NOT_YET_OWNER_APPROVED';
    commit(doc);
  }
  function download(name,blob) {
    const a=document.createElement('a');const url=URL.createObjectURL(blob);
    a.href=url;a.download=name;a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function rasterize(doc,index,px=80) {
    return new Promise((resolve,reject)=>{
      const frame=doc.frames[index];
      const svg=q('svg',{xmlns:NS,viewBox:'0 0 80 80',width:80,height:80});
      svg.append(artLayer(frame,doc,false));
      const xml=new XMLSerializer().serializeToString(svg);
      const url=URL.createObjectURL(new Blob([xml],{type:'image/svg+xml'}));
      const img=new Image();
      img.onload=()=>{
        const c=document.createElement('canvas');c.width=px;c.height=px;
        c.getContext('2d').drawImage(img,0,0,px,px);
        URL.revokeObjectURL(url);resolve(c);
      };
      img.onerror=()=>{URL.revokeObjectURL(url);reject(Error('Không render được SVG da'));};
      img.src=url;
    });
  }
  function canvasBlob(c) {
    return new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('Không xuất được PNG')),'image/png'));
  }
  async function exportPNG(all=false) {
    if(!pack)return message('Hãy tải model da trước khi xuất ảnh.',true);
    try {
      const doc=current();
      if(!all) {
        const c=await rasterize(doc,activeIndex());
        download('beast-skin-frame-'+(activeIndex()+1)+'.png',await canvasBlob(c));
      }else {
        const atlas=document.createElement('canvas');
        atlas.width=doc.frames.length*80;atlas.height=80;
        const ctx=atlas.getContext('2d');
        for(let i=0;i<doc.frames.length;i++)ctx.drawImage(await rasterize(doc,i),i*80,0);
        download('beast-skin-atlas-'+doc.frames.length+'x80.png',await canvasBlob(atlas));
      }
      message('Đã xuất PNG từ model da đang có (art vẫn chờ ông duyệt).');
    }catch(e){message('Xuất ảnh lỗi: '+e.message,true);}
  }
  fileInput.addEventListener('change',async()=>{
    const f=fileInput.files?.[0];if(!f)return;
    if(f.size>1800000)return message('File model lớn hơn 1.8 MB.',true);
    try {
      const data=JSON.parse(await f.text());
      await decodePack(data);
      try{localStorage.setItem(PACK_KEY,JSON.stringify(data));}
      catch(err){message('Model đã mở, nhưng trình duyệt không đủ dung lượng lưu qua lần tải lại.');}
      setMode(true);
    }catch(e){message('Không mở được model da: '+e.message,true);}
  });
  toggle.addEventListener('click',()=>setMode(!enabled));
  partSelect.addEventListener('change',()=>{selected=partSelect.value;draw();});
  modeSelect.addEventListener('change',()=>{draw();message(modeSelect.value==='pose'?
    'Kéo chân/tay để sửa tọa độ khớp (chân trụ được giữ khóa).':
    'Kéo mảnh da để sửa vị trí art mà không đổi khớp.');});
  rotate.addEventListener('change',()=>partChange('rotation',rotate.value));
  scale.addEventListener('change',()=>partChange('scale',scale.value));
  $('skinResetPart').onclick=()=>{
    const doc=current(),f=info(doc);
    if(f.skinParts)delete f.skinParts[selected];
    commit(doc);
  };
  $('skinExportPNG').onclick=()=>exportPNG(false);
  $('skinExportAtlas').onclick=()=>exportPNG(true);
  $('skinExportJSON').onclick=()=>download('beast-skin-adjusted-motion.json',
    new Blob([JSON.stringify(current(),null,2)],{type:'application/json'}));
  showRig.addEventListener('change',()=>{setMode(enabled);draw();});
  canvas.addEventListener('pointerdown',mouseDown);
  canvas.addEventListener('pointermove',mouseMove);
  canvas.addEventListener('pointerup',mouseUp);
  canvas.addEventListener('pointercancel',mouseUp);
  window.addEventListener('beast:studio-render',()=>{if(!drag)draw();});
  try {
    const old=localStorage.getItem(PACK_KEY);
    if(old)decodePack(JSON.parse(old)).catch(e=>message('Model lưu trước đó bị lỗi: '+e.message,true));
  } catch(e){message('Chưa có model da. Hãy chọn file riêng từ máy.');}
  setMode(false);
})();
