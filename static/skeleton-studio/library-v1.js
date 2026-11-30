/* Beast Arena Skeleton Studio — local project/character/clip library.
   PUBLIC static JavaScript. No accounts, remote API, private art, or GitHub writes.
   Project/character folders are virtual in browser storage; portable ZIP has real paths. */
(() => {
  'use strict';
  const SCHEMA='beast-arena/skeleton-library-v1';
  const BACKUP_SCHEMA='beast-arena/skeleton-library-backup-v1';
  const META_KEY='beastArenaSkeletonLibraryV1';
  const DOC_PREFIX='beastArenaSkeletonClipV1:';
  const V2_KEY='beastArenaSkeletonStudioV2';
  const V1_KEY='beastArenaSkeletonStudioV1';
  const $=id=>document.getElementById(id);
  const clone=v=>JSON.parse(JSON.stringify(v));
  const now=()=>new Date().toISOString();
  const uid=p=>p+'_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,11);
  const key=id=>DOC_PREFIX+id;
  const name=(v,fallback)=>String(v||'').trim().slice(0,90)||fallback;
  const docStore=window.localStorage;
  let meta=null,options=null,ready=false;

  function unique(values) { return new Set(values).size===values.length; }
  function validMeta(m) {
    if(!m || m.schema!==SCHEMA || m.version!==1 ||
       !Array.isArray(m.projects) || !m.projects.length ||
       !Array.isArray(m.characters) || !m.characters.length ||
       !Array.isArray(m.clips) || !m.clips.length || !m.active) return false;
    const idCheck=x=>x && typeof x.id==='string' && /^[a-z0-9_]{2,90}$/.test(x.id) &&
        typeof x.name==='string' && x.name.length>0 && x.name.length<=90;
    if(!m.projects.every(idCheck)||!m.characters.every(idCheck)||!m.clips.every(idCheck))return false;
    const ps=new Set(m.projects.map(x=>x.id)),cs=new Set(m.characters.map(x=>x.id)),
      ls=new Set(m.clips.map(x=>x.id));
    if(!unique([...ps,...cs,...ls]) ||
       !m.characters.every(x=>ps.has(x.projectId)) ||
       !m.clips.every(x=>cs.has(x.characterId)) ||
       !ps.has(m.active.projectId)||!cs.has(m.active.characterId)||!ls.has(m.active.clipId))return false;
    const character=m.characters.find(x=>x.id===m.active.characterId);
    const clip=m.clips.find(x=>x.id===m.active.clipId);
    if(character.projectId!==m.active.projectId || clip.characterId!==character.id)return false;
    return m.projects.every(p=>m.characters.some(c=>c.projectId===p.id)) &&
      m.characters.every(c=>m.clips.some(a=>a.characterId===c.id));
  }
  function ensureDocument(doc) {
    if(!options.validate(doc))throw Error('Thiết kế hoạt ảnh không hợp lệ');
  }
  function getDocument(clipId) {
    const raw=docStore.getItem(key(clipId));
    if(!raw)throw Error('Không tìm thấy dữ liệu của hoạt ảnh. Hãy nhập bản sao lưu trước.');
    const doc=JSON.parse(raw);ensureDocument(doc);return doc;
  }
  function saveDocument(clipId,doc) {
    ensureDocument(doc);
    docStore.setItem(key(clipId),JSON.stringify(doc));
  }
  function saveMeta(next) {
    if(!validMeta(next))throw Error('Cấu trúc thư viện không hợp lệ');
    docStore.setItem(META_KEY,JSON.stringify(next));
    meta=next;render();
  }
  function info(msg) {
    const el=$('libraryStatus'); if(el)el.textContent=msg;
  }
  function current() {
    const a=meta.active;
    return {
      project:meta.projects.find(x=>x.id===a.projectId),
      character:meta.characters.find(x=>x.id===a.characterId),
      clip:meta.clips.find(x=>x.id===a.clipId)
    };
  }
  function activeFor(m,clipId) {
    const clip=m.clips.find(x=>x.id===clipId);
    const character=m.characters.find(x=>x.id===clip?.characterId);
    return {projectId:character.projectId,characterId:character.id,clipId:clip.id};
  }
  function setActive(clipId,sourceDoc=null) {
    if(!meta.clips.some(x=>x.id===clipId))return;
    if(meta.active.clipId===clipId)return render();
    try {
      save(options.getCurrent()); // fail closed on quota / invalid current document
      const incoming=sourceDoc||getDocument(clipId);
      const next=clone(meta);next.active=activeFor(next,clipId);
      saveMeta(next);options.onOpen(incoming);info('Đã mở hoạt ảnh · tự lưu trên máy này');
    } catch(err) {
      alert('Không chuyển thư mục được: '+err.message);
      render();
    }
  }
  function save(doc) {
    if(!ready)return false;
    try {
      ensureDocument(doc);
      const at=meta.active.clipId;
      saveDocument(at,doc);
      const next=clone(meta),entry=next.clips.find(x=>x.id===at);
      entry.updatedAt=now();
      saveMeta(next);
      return true;
    } catch(err) {
      info('KHÔNG LƯU ĐƯỢC: '+err.message+' · Hãy xuất JSON');
      return false;
    }
  }
  function newMeta(firstDoc) {
    const project={id:uid('p'),name:'Beast Arena',createdAt:now()};
    const character={id:uid('c'),name:'Base Character',projectId:project.id,createdAt:now()};
    const clip={id:uid('a'),name:'Hoạt ảnh 01',characterId:character.id,createdAt:now(),updatedAt:now()};
    const m={schema:SCHEMA,version:1,projects:[project],characters:[character],
      clips:[clip],active:{projectId:project.id,characterId:character.id,clipId:clip.id}};
    saveDocument(clip.id,firstDoc);
    saveMeta(m);
    return firstDoc;
  }
  function init(adapter) {
    options=adapter;
    try {
      const raw=docStore.getItem(META_KEY);
      if(raw){
        const parsed=JSON.parse(raw);
        if(!validMeta(parsed))throw Error('Thư viện hiện có bị lỗi; chưa ghi đè để tránh mất dữ liệu');
        meta=parsed;
        const doc=getDocument(meta.active.clipId);
        ready=true;bind();render();return doc;
      }
      let seed=options.fresh();
      const oldV2=docStore.getItem(V2_KEY);
      const oldV1=docStore.getItem(V1_KEY);
      if(oldV2){
        const doc=JSON.parse(oldV2);
        if(options.validate(doc))seed=doc;
      }else if(oldV1){
        const doc=options.migrate(JSON.parse(oldV1));
        if(options.validate(doc))seed=doc;
      }
      const doc=newMeta(seed);
      ready=true;bind();render();
      info(oldV2||oldV1?'Đã giữ thiết kế cũ trong Dự án / Nhân vật mặc định':'Đã tạo thư viện trên máy này');
      return doc;
    }catch(err){
      ready=false;
      info('LỖI THƯ VIỆN: '+err.message+'. Đừng xóa dữ liệu trình duyệt.');
      throw err;
    }
  }
  function itemsFor(type,parentId) {
    if(type==='project')return meta.projects;
    if(type==='character')return meta.characters.filter(x=>x.projectId===parentId);
    return meta.clips.filter(x=>x.characterId===parentId);
  }
  function setOptions(id,arr,active){
    const select=$(id);if(!select)return;
    select.replaceChildren();
    for(const entry of arr){
      const opt=document.createElement('option');opt.value=entry.id;opt.textContent=entry.name;select.append(opt);
    }
    select.value=active;
  }
  function render(){
    if(!meta)return;
    const {project,character,clip}=current();
    setOptions('libraryProject',meta.projects,project.id);
    setOptions('libraryCharacter',itemsFor('character',project.id),character.id);
    setOptions('libraryClip',itemsFor('clip',character.id),clip.id);
    $('libraryBreadcrumb').textContent=project.name+' / '+character.name+' / '+clip.name;
    $('libraryCounts').textContent=meta.projects.length+' dự án · '+meta.characters.length+
      ' nhân vật · '+meta.clips.length+' hoạt ảnh';
    $('libraryDeleteProject').disabled=meta.projects.length<=1;
    $('libraryDeleteCharacter').disabled=itemsFor('character',project.id).length<=1;
    $('libraryDeleteClip').disabled=itemsFor('clip',character.id).length<=1;
    $('libraryFolderTree').replaceChildren();
    const p=document.createElement('div');p.textContent='📁 '+project.name;p.className='library-folder';
    const c=document.createElement('div');c.textContent='└ 📁 '+character.name;c.className='library-folder library-child';
    const a=document.createElement('div');a.textContent='└ 📄 '+clip.name+'.json';a.className='library-folder library-grandchild';
    $('libraryFolderTree').append(p,c,a);
  }
  function ask(label,defaultName){
    const raw=prompt(label,defaultName);
    if(raw===null)return null;
    const result=name(raw,'');
    if(!result){alert('Tên không được để trống.');return null;}
    return result;
  }
  function create(type,copy=false){
    const {project,character,clip}=current();
    const label=type==='project'?'dự án':type==='character'?'nhân vật':'hoạt ảnh';
    const suggested=type==='project'?'Dự án mới':type==='character'?'Nhân vật mới':
      (copy?clip.name+' (bản sao)':'Hoạt ảnh mới');
    const title=ask('Tên '+label+':',suggested);
    if(!title)return;
    if(!save(options.getCurrent()))return alert('Không thể tạo khi thiết kế hiện tại chưa được lưu.');
    const next=clone(meta);
    let newDoc=copy?clone(options.getCurrent()):options.fresh();
    const entries=[],nowValue=now();
    if(type==='project'){
      const p={id:uid('p'),name:title,createdAt:nowValue};
      const c={id:uid('c'),name:'Nhân vật 01',projectId:p.id,createdAt:nowValue};
      const a={id:uid('a'),name:'Hoạt ảnh 01',characterId:c.id,
        createdAt:nowValue,updatedAt:nowValue};
      next.projects.push(p);next.characters.push(c);next.clips.push(a);
      next.active={projectId:p.id,characterId:c.id,clipId:a.id};
      entries.push([a.id,newDoc]);
    }else if(type==='character'){
      const c={id:uid('c'),name:title,projectId:project.id,createdAt:nowValue};
      const a={id:uid('a'),name:'Hoạt ảnh 01',characterId:c.id,
        createdAt:nowValue,updatedAt:nowValue};
      next.characters.push(c);next.clips.push(a);
      next.active={projectId:project.id,characterId:c.id,clipId:a.id};
      entries.push([a.id,newDoc]);
    }else{
      const a={id:uid('a'),name:title,characterId:character.id,
        createdAt:nowValue,updatedAt:nowValue};
      next.clips.push(a);next.active={projectId:project.id,characterId:character.id,clipId:a.id};
      entries.push([a.id,newDoc]);
    }
    try{
      for(const [id,doc] of entries)saveDocument(id,doc);
      saveMeta(next);options.onOpen(newDoc);info('Đã tạo '+label+' mới và lưu tự động');
    }catch(err){
      for(const [id] of entries)docStore.removeItem(key(id));
      alert('Không tạo được: '+err.message);
    }
  }
  function rename(type){
    const {project,character,clip}=current();
    const entry=type==='project'?project:type==='character'?character:clip;
    const title=ask('Đổi tên:',entry.name);
    if(!title || entry.name===title)return;
    const next=clone(meta);
    next[(type==='project'?'projects':type==='character'?'characters':'clips')]
      .find(x=>x.id===entry.id).name=title;
    try{saveMeta(next);info('Đã đổi tên thư mục');}
    catch(err){alert('Không đổi tên được: '+err.message);}
  }
  function remove(type){
    const {project,character,clip}=current();
    const list=type==='project'?meta.projects:type==='character'?
      itemsFor('character',project.id):itemsFor('clip',character.id);
    if(list.length<=1)return alert('Cần ít nhất một '+(type==='clip'?'hoạt ảnh':'thư mục')+' trong nhánh hiện tại.');
    const entry=type==='project'?project:type==='character'?character:clip;
    const affectedCharacters=type==='project'?
      meta.characters.filter(x=>x.projectId===entry.id):type==='character'?[character]:[];
    const charIds=new Set(affectedCharacters.map(x=>x.id));
    const affectedClips=type==='clip'?[clip]:type==='project'||type==='character'?
      meta.clips.filter(x=>charIds.has(x.characterId)):[];
    if(!confirm('XÓA "'+entry.name+'"?\n'+affectedClips.length+
      ' hoạt ảnh trong thư mục này sẽ bị xóa trên máy này.\nHãy Xuất ZIP dự phòng trước khi xóa.'))return;
    if(!save(options.getCurrent()))return alert('Thiết kế hiện tại chưa được lưu, đã hủy xóa.');
    const next=clone(meta);
    const removes=new Set(affectedClips.map(x=>x.id));
    next.clips=next.clips.filter(x=>!removes.has(x.id));
    if(type==='project'){
      next.projects=next.projects.filter(x=>x.id!==entry.id);
      next.characters=next.characters.filter(x=>!charIds.has(x.id));
    }else if(type==='character'){
      next.characters=next.characters.filter(x=>x.id!==entry.id);
    }
    const fallbackClip=type==='clip'?
      next.clips.find(x=>x.characterId===character.id):
      type==='character'?
      next.clips.find(x=>x.characterId===next.characters.find(c=>c.projectId===project.id).id):
      next.clips.find(x=>x.characterId===next.characters.find(c=>c.projectId===next.projects[0].id).id);
    const nextDoc=getDocument(fallbackClip.id);
    next.active=activeFor(next,fallbackClip.id);
    try{
      saveMeta(next);
      // Delete only after the new manifest is committed.
      for(const id of removes)docStore.removeItem(key(id));
      options.onOpen(nextDoc);info('Đã xóa và mở thư mục kế tiếp');
    }catch(err){alert('Không xóa được: '+err.message);}
  }
  function duplicateCharacter(){
    const {project,character}=current();
    const title=ask('Nhân bản nhân vật thành:',character.name+' (bản sao)');
    if(!title)return;
    if(!save(options.getCurrent()))return alert('Không thể nhân bản khi chưa lưu.');
    const next=clone(meta),id=uid('c');
    next.characters.push({id,name:title,projectId:project.id,createdAt:now()});
    const created=[];
    try{
      const oldClips=meta.clips.filter(c=>c.characterId===character.id);
      for(const old of oldClips){
        const newId=uid('a'),newClip={id:newId,name:old.name,characterId:id,
          createdAt:now(),updatedAt:now()};
        const document=getDocument(old.id);
        saveDocument(newId,document);
        next.clips.push(newClip);created.push(newId);
      }
      next.active=activeFor(next,created[0]);
      saveMeta(next);options.onOpen(getDocument(created[0]));
      info('Đã nhân bản toàn bộ '+created.length+' hoạt ảnh của nhân vật');
    }catch(err){
      for(const id of created)docStore.removeItem(key(id));
      alert('Không nhân bản được: '+err.message);
    }
  }
  // Shared agent workspaces are published as public, versioned GitHub JSON.
  // The browser never sends credentials: importing is an explicit owner action.
  function activeNames() {
    if(!ready)return null;
    const {project,character,clip}=current();
    return {project:project.name,character:character.name,clip:clip.name};
  }
  function importAgentEntry(entry,doc) {
    if(!ready)throw Error('Thư viện chưa sẵn sàng');
    ensureDocument(doc);
    if(!entry || !['project','character','clip'].every(k=>
      typeof entry[k]==='string' && entry[k].trim() && entry[k].length<=90)) {
      throw Error('Tên dự án / nhân vật / hoạt ảnh không hợp lệ');
    }
    if(!save(options.getCurrent()))throw Error('Không thể lưu hoạt ảnh đang mở');
    const next=clone(meta),timestamp=now();
    const same=(a,b)=>a.trim().toLocaleLowerCase()===b.trim().toLocaleLowerCase();
    let project=next.projects.find(x=>same(x.name,entry.project));
    if(!project){
      project={id:uid('p'),name:entry.project.trim(),createdAt:timestamp};
      next.projects.push(project);
    }
    let character=next.characters.find(x=>x.projectId===project.id && same(x.name,entry.character));
    if(!character){
      character={id:uid('c'),name:entry.character.trim(),projectId:project.id,createdAt:timestamp};
      next.characters.push(character);
    }
    let clip=next.clips.find(x=>x.characterId===character.id && same(x.name,entry.clip));
    const existing=!!clip;
    if(!clip){
      clip={id:uid('a'),name:entry.clip.trim(),characterId:character.id,
        createdAt:timestamp,updatedAt:timestamp};
      next.clips.push(clip);
    }else {
      clip.updatedAt=timestamp;
    }
    const previous=existing?getDocument(clip.id):null;
    try {
      saveDocument(clip.id,doc);
      next.active={projectId:project.id,characterId:character.id,clipId:clip.id};
      saveMeta(next);
      options.onOpen(clone(doc));
      info('Đã mở bản AI · '+entry.project+' / '+entry.character+' / '+entry.clip);
      return true;
    }catch(err) {
      try{
        if(previous)saveDocument(clip.id,previous);
        else docStore.removeItem(key(clip.id));
      }catch(restoreError){console.warn('Agent import rollback failed',restoreError);}
      throw err;
    }
  }
  function snapshotAll(){
    if(!save(options.getCurrent()))throw Error('Không lưu được hoạt ảnh đang mở. Hãy xuất riêng JSON trước.');
    const projects=meta.projects.map(p=>({
      name:p.name,
      characters:meta.characters.filter(c=>c.projectId===p.id).map(c=>({
        name:c.name,
        clips:meta.clips.filter(a=>a.characterId===c.id).map(a=>({
          name:a.name,document:getDocument(a.id)
        }))
      }))
    }));
    return {schema:BACKUP_SCHEMA,version:1,exportedAt:now(),projects};
  }
  function file(blob,name){
    const href=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=href;a.download=name;document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(href),2000);
  }
  const encoder=new TextEncoder(),decoder=new TextDecoder();
  function crc32(bytes){
    let crc=0xffffffff;
    for(const byte of bytes){
      crc^=byte;
      for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
    }
    return (crc^0xffffffff)>>>0;
  }
  function zip(entries){
    let offset=0,locals=[],centers=[];
    for(const [filename,content] of entries){
      const nameBytes=encoder.encode(filename),data=encoder.encode(content);
      const crc=crc32(data);
      if(nameBytes.length>65535 || data.length>0xffffffff)throw Error('Tệp quá lớn');
      const head=new Uint8Array(30+nameBytes.length),hv=new DataView(head.buffer);
      hv.setUint32(0,0x04034b50,true);hv.setUint16(4,20,true);
      hv.setUint16(6,0x0800,true);hv.setUint16(8,0,true);
      hv.setUint32(14,crc,true);
      hv.setUint32(18,data.length,true);hv.setUint32(22,data.length,true);
      hv.setUint16(26,nameBytes.length,true);head.set(nameBytes,30);
      locals.push(head,data);
      const center=new Uint8Array(46+nameBytes.length),cv=new DataView(center.buffer);
      cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);
      cv.setUint16(8,0x0800,true);cv.setUint16(10,0,true);
      cv.setUint32(16,crc,true);cv.setUint32(20,data.length,true);
      cv.setUint32(24,data.length,true);cv.setUint16(28,nameBytes.length,true);
      cv.setUint32(42,offset,true);center.set(nameBytes,46);
      centers.push(center);offset+=head.length+data.length;
    }
    if(entries.length>65535)throw Error('ZIP có quá nhiều tệp; dùng JSON.');
    const centralSize=centers.reduce((n,b)=>n+b.length,0);
    const end=new Uint8Array(22),dv=new DataView(end.buffer);
    dv.setUint32(0,0x06054b50,true);dv.setUint16(8,centers.length,true);
    dv.setUint16(10,centers.length,true);dv.setUint32(12,centralSize,true);
    dv.setUint32(16,offset,true);
    return new Blob([...locals,...centers,end],{type:'application/zip'});
  }
  function pathName(value,id){
    const safe=name(value,'unnamed').normalize('NFKD').replace(/[\u0300-\u036f]/g,'')
      .replace(/đ/g,'d').replace(/Đ/g,'D')
      .replace(/[^a-zA-Z0-9._-]+/g,'-').replace(/^[.-]+|[.-]+$/g,'').slice(0,60)||'unnamed';
    return safe+'-'+id;
  }
  function exportAll(fmt){
    try{
      const bundle=snapshotAll(),json=JSON.stringify(bundle,null,2)+'\n';
      if(fmt==='json')return file(new Blob([json],{type:'application/json'}),'beast_skeleton_library.json');
      const entries=[['skeleton-library-backup.json',json]];
      bundle.projects.forEach((p,pi)=>p.characters.forEach((c,ci)=>c.clips.forEach((a,ai)=>{
        const path=pathName(p.name,String(pi+1))+'/'+pathName(c.name,String(ci+1))+
          '/'+pathName(a.name,String(ai+1))+'.json';
        entries.push([path,JSON.stringify(a.document,null,2)+'\n']);
      })));
      file(zip(entries),'beast_skeleton_library.zip');
      info('Đã xuất '+entries.length+' tệp · giải nén ZIP sẽ có thư mục theo dự án/nhân vật');
    }catch(err){alert('Không xuất được: '+err.message);}
  }
  function backupFromZip(buffer){
    const view=new DataView(buffer),bytes=new Uint8Array(buffer);
    let at=0;
    while(at+30<=bytes.length && view.getUint32(at,true)===0x04034b50){
      const flags=view.getUint16(at+6,true),method=view.getUint16(at+8,true),
        size=view.getUint32(at+18,true),namelen=view.getUint16(at+26,true),
        extra=view.getUint16(at+28,true),begin=at+30,
        dataStart=begin+namelen+extra;
      if(flags&0x0008 || method!==0)throw Error('Chỉ nhận ZIP do Studio xuất (không nén)');
      if(dataStart+size>bytes.length)throw Error('ZIP không hoàn chỉnh');
      const filename=decoder.decode(bytes.slice(begin,begin+namelen));
      if(filename==='skeleton-library-backup.json'){
        const fileBytes=bytes.slice(dataStart,dataStart+size);
        if(crc32(fileBytes)!==view.getUint32(at+14,true))throw Error('ZIP bị hỏng (CRC)');
        return JSON.parse(decoder.decode(fileBytes));
      }
      at=dataStart+size;
    }
    throw Error('ZIP không có skeleton-library-backup.json. Hãy dùng ZIP xuất từ Studio.');
  }
  function validateBackup(b){
    if(!b || b.schema!==BACKUP_SCHEMA || !Array.isArray(b.projects) || !b.projects.length)return false;
    if(b.projects.length>20000)return false;
    let count=0;
    for(const p of b.projects){
      if(typeof p.name!=='string'||!p.name.trim()||!Array.isArray(p.characters)||!p.characters.length)return false;
      for(const c of p.characters){
        if(typeof c.name!=='string'||!c.name.trim()||!Array.isArray(c.clips)||!c.clips.length)return false;
        for(const clip of c.clips){
          if(typeof clip.name!=='string'||!clip.name.trim()||!options.validate(clip.document))return false;
          if(++count>100000)return false;
        }
      }
    }
    return true;
  }
  async function importAll(input){
    if(!input)return;
    if(input.size>35*1024*1024)return alert('Tệp vượt 35MB; hãy chia thư viện thành nhiều phần.');
    try{
      const buffer=await input.arrayBuffer();
      const data=input.name.toLowerCase().endsWith('.zip')?
        backupFromZip(buffer):JSON.parse(decoder.decode(buffer));
      if(!validateBackup(data))throw Error('Không đúng định dạng thư viện hoặc dữ liệu hoạt ảnh không hợp lệ');
      const count=data.projects.reduce((n,p)=>n+p.characters.reduce((k,c)=>k+c.clips.length,0),0);
      if(!confirm('Nhập '+data.projects.length+' dự án / '+count+
        ' hoạt ảnh?\nDữ liệu được THÊM vào thư viện hiện tại, không ghi đè bản cũ.'))return;
      if(!save(options.getCurrent()))throw Error('Không lưu được hoạt ảnh hiện tại');
      const next=clone(meta),created=[];
      let firstDoc=null,firstId=null;
      try{
        for(const p of data.projects){
          const pid=uid('p');next.projects.push({id:pid,name:name(p.name,'Dự án nhập'),createdAt:now()});
          for(const c of p.characters){
            const cid=uid('c');next.characters.push({id:cid,name:name(c.name,'Nhân vật nhập'),
              projectId:pid,createdAt:now()});
            for(const clip of c.clips){
              const id=uid('a'),doc=clone(clip.document);
              saveDocument(id,doc);
              created.push(id);
              next.clips.push({id,name:name(clip.name,'Hoạt ảnh nhập'),characterId:cid,
                createdAt:now(),updatedAt:now()});
              if(!firstId){firstId=id;firstDoc=doc;}
            }
          }
        }
        next.active=activeFor(next,firstId);
        saveMeta(next);
        options.onOpen(firstDoc);info('Đã nhập '+count+' hoạt ảnh mà không ghi đè bản cũ');
      }catch(err){
        for(const id of created)docStore.removeItem(key(id));
        throw err;
      }
    }catch(err){alert('Không nhập được thư viện: '+err.message);}
  }
  function bind(){
    $('libraryProject').onchange=e=>{
      const c=meta.characters.find(x=>x.projectId===e.target.value);
      if(c){const a=meta.clips.find(x=>x.characterId===c.id);setActive(a.id);}
    };
    $('libraryCharacter').onchange=e=>{
      const a=meta.clips.find(x=>x.characterId===e.target.value);if(a)setActive(a.id);
    };
    $('libraryClip').onchange=e=>setActive(e.target.value);
    for(const type of ['Project','Character','Clip']){
      const t=type.toLowerCase();
      $('libraryNew'+type).onclick=()=>create(t);
      $('libraryRename'+type).onclick=()=>rename(t);
      $('libraryDelete'+type).onclick=()=>remove(t);
    }
    $('libraryDuplicateCharacter').onclick=duplicateCharacter;
    $('libraryDuplicateClip').onclick=()=>create('clip',true);
    $('libraryExportZip').onclick=()=>exportAll('zip');
    $('libraryExportJSON').onclick=()=>exportAll('json');
    $('libraryImport').addEventListener('change',async e=>{
      const input=e.target.files?.[0];if(input)await importAll(input);e.target.value='';
    });
  }
  window.SkeletonLibrary={init,save,activeNames,importAgentEntry,get ready(){return ready;}};
})();
