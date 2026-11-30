/* Beast Arena Agent Workspace — versioned GitHub-backed skeleton documents.
   AI can safely edit canonical public JSON with scoped GitHub tools.
   GitHub Pages only reads public JSON; explicit user confirmation is required
   for first import. Subsequent remote changes follow automatically ONLY when
   the local document is unchanged from the last imported revision.
   No credentials stored, logged, or embedded in source. */
(() => {
  'use strict';
  const SCHEMA='beast-arena/skeleton-agent-workspaces-v1';
  const ROOT='static/skeleton-studio/';
  const REPO='ngocnhanvo/beast-arena-actions';
  const CONFIG_KEY='beastArenaAgentWorkspaceV1';
  const $=id=>document.getElementById(id);
  const bridge=window.SkeletonStudioAgentBridge;
  const library=window.SkeletonLibrary;
  if(!bridge || !library) {
    console.error('Agent sync requires editor and local library first');
    return;
  }
  const config=(() => {
    try {
      const x=JSON.parse(localStorage.getItem(CONFIG_KEY)||'{}');
      if(x && typeof x==='object' && !Array.isArray(x))return {
        selectedId:typeof x.selectedId==='string'?x.selectedId:'',
        followedId:typeof x.followedId==='string'?x.followedId:'',
        baseline:typeof x.baseline==='string'?x.baseline:'',
        pending:typeof x.pending==='string'?x.pending:'',
        pendingPrevious:typeof x.pendingPrevious==='string'?x.pendingPrevious:'',
        follow:!!x.follow
      };
    }catch(err){console.warn('Agent sync metadata needs reconnect',err);}
    return {selectedId:'',followedId:'',baseline:'',pending:'',pendingPrevious:'',follow:false};
  })();
  let catalog=[],busy=false,remoteRead='',lastError='';
  const currentEntry=()=>catalog.find(e=>e.id===$('agentEntry').value);
  const canonical=doc=>JSON.stringify(doc);
  const status=(message,error=false)=>{
    const node=$('agentStatus');
    node.textContent=message;
    node.className=error?'warning':'hint';
    lastError=error?message:'';
  };
  function saveConfig() {
    try { localStorage.setItem(CONFIG_KEY,JSON.stringify(config)); }
    catch(err){status('Không lưu được tùy chọn theo dõi AI; hãy xuất ZIP dự phòng.',true);}
  }
  function properName(x) {
    return typeof x==='string' && x.length>0 && x.length<=90 && x.trim()===x;
  }
  function validEntry(e) {
    return !!e && typeof e.id==='string' && /^[a-z0-9_./-]{3,180}$/.test(e.id)
      && ['project','character','clip'].every(k=>properName(e[k]))
      && typeof e.path==='string' && /^agent-workspaces\/[a-z0-9._/-]+\.json$/.test(e.path)
      && !e.path.includes('..') && !e.path.includes('//');
  }
  function validIndex(i) {
    return i?.schema===SCHEMA && i.version===1 && i.repository===REPO
      && i.visibility==='public-skeleton-only'
      && Array.isArray(i.entries) && i.entries.length<=500
      && i.entries.every(validEntry)
      && new Set(i.entries.map(e=>e.id)).size===i.entries.length
      && new Set(i.entries.map(e=>e.path)).size===i.entries.length;
  }
  async function readJSON(url) {
    // Version cache busters avoid old Pages artifacts; all reads are same-origin.
    const u=new URL(url,document.baseURI);
    if(u.origin!==location.origin)throw Error('Không đọc URL ngoài domain Studio');
    u.searchParams.set('rev',String(Date.now()));
    const res=await fetch(u.href,{cache:'no-store',credentials:'omit'});
    if(!res.ok)throw Error('GitHub Pages HTTP '+res.status);
    const text=await res.text();
    if(text.length>1250000)throw Error('JSON vượt giới hạn 1.25 MB');
    return JSON.parse(text);
  }
  function samePlace(e){
    const x=bridge.getLocation();
    return !!x && x.project.trim().toLocaleLowerCase()===e.project.toLocaleLowerCase()
      && x.character.trim().toLocaleLowerCase()===e.character.toLocaleLowerCase()
      && x.clip.trim().toLocaleLowerCase()===e.clip.toLocaleLowerCase();
  }
  async function loadCatalog(showStatus=true) {
    try{
      const next=await readJSON('./agent-workspaces/index.json');
      if(!validIndex(next))throw Error('Danh mục workspace AI có cấu trúc không hợp lệ');
      catalog=next.entries;
      const select=$('agentEntry'),before=select.value;
      select.replaceChildren();
      for(const e of catalog){
        const opt=document.createElement('option');
        opt.value=e.id;opt.textContent=e.project+' / '+e.character+' / '+e.clip;
        select.append(opt);
      }
      const preferred=[before,config.selectedId,config.followedId].find(id=>catalog.some(e=>e.id===id));
      if(preferred)select.value=preferred;
      if(!preferred && catalog[0])select.value=catalog[0].id;
      if(!catalog.length){
        config.follow=false;$('agentFollow').checked=false;
      }
      config.selectedId=select.value;
      saveConfig();
      if(showStatus)status('Đã tải '+catalog.length+' workspace AI từ GitHub. Chọn một mục và Mở bản AI.');
      return true;
    }catch(err){
      if(showStatus)status('Không tải được danh mục AI: '+err.message,true);
      return false;
    }
  }
  async function remoteDocument(e) {
    if(!validEntry(e))throw Error('Đường dẫn workspace không hợp lệ');
    const doc=await readJSON('./'+e.path);
    if(!bridge.validate(doc))throw Error('JSON khung xương không hợp lệ');
    return doc;
  }
  async function openRemote() {
    const e=currentEntry();
    if(!e)return status('Chưa có workspace AI để mở.',true);
    if(busy)return;
    busy=true;
    try{
      const doc=await remoteDocument(e);
      const count=doc.frames.length;
      if(!confirm('Mở '+e.project+' / '+e.character+' / '+e.clip+' từ GitHub?\n'
        +'Dữ liệu frame của hoạt ảnh trùng tên trên máy sẽ được thay bằng bản AI ('
        +count+' frame).\nCác hoạt ảnh khác giữ nguyên. Hãy Xuất ZIP trước nếu cần.'))return;
      library.importAgentEntry(e,doc);
      config.selectedId=e.id;
      config.followedId=e.id;config.baseline=canonical(doc);
      config.follow=true;config.pending='';config.pendingPrevious='';
      $('agentFollow').checked=true;
      saveConfig();
      status('Đã mở '+count+' frame vào Thư viện và bật theo dõi bản AI. Có thể kéo sửa ngay.');
    }catch(err){status('Không mở được workspace AI: '+err.message,true);}
    finally{busy=false;}
  }
  async function pollRemote(manual=false) {
    const e=currentEntry();
    if(!e)return;
    if(!manual && (!config.follow || config.followedId!==e.id || document.hidden))return;
    if(busy)return;
    busy=true;
    try {
      const doc=await remoteDocument(e),remote=canonical(doc);
      remoteRead=remote;
      if(!config.follow || config.followedId!==e.id){
        if(manual)status('Đã đọc bản GitHub: '+doc.frames.length+' frame. Bấm Mở bản AI để tải vào thư viện.');
        return;
      }
      if(!samePlace(e)){
        if(manual)status('Đang mở hoạt ảnh khác. Chọn Mở bản AI để chuyển, không tự ghi đè.',true);
        return;
      }
      const local=canonical(bridge.getCurrent());
      if(config.pending){
        if(remote===config.pending){
          config.pending='';config.pendingPrevious='';
          config.baseline=remote;saveConfig();
          status('GitHub Pages đã nhận đúng phiên bản vừa lưu.');
        } else if(remote===config.pendingPrevious) {
          if(manual)status('Commit đã gửi lên GitHub, bản Pages vẫn đang công bố.');
        } else {
          status('Có phiên bản khác trên Pages khi đang đồng bộ. Giữ nguyên bản trên máy.',true);
        }
        return;
      }
      if(remote===config.baseline){
        if(manual)status(local===config.baseline?
          'Bản AI và bản trên máy đang giống nhau.':'Máy có chỉnh sửa riêng; bản GitHub chưa đổi.');
        return;
      }
      if(local!==config.baseline && local!==remote){
        status('XUNG ĐỘT: ông đã chỉnh trên máy và AI cũng đã cập nhật. Không ghi đè. Xuất ZIP trước khi chọn Mở bản AI.',true);
        return;
      }
      if(local===remote){
        config.baseline=remote;saveConfig();
        if(manual)status('Đã đồng bộ; không có thay đổi cần áp dụng.');
        return;
      }
      bridge.applyRemote(doc);
      config.baseline=remote;saveConfig();
      status('Đã nhận bản AI mới: '+doc.frames.length+' frame, có thể chỉnh sửa. Không có xung đột.');
    }catch(err){if(manual)status('Đồng bộ AI thất bại: '+err.message,true);}
    finally{busy=false;}
  }
  function toBase64UTF8(s) {
    const bytes=new TextEncoder().encode(s);
    let result='';
    for(let i=0;i<bytes.length;i+=8192){
      result+=String.fromCharCode(...bytes.subarray(i,i+8192));
    }
    return btoa(result);
  }
  function fromBase64UTF8(s) {
    const bin=atob(s.replace(/\s/g,''));
    const bytes=new Uint8Array(bin.length);
    for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  async function publishToGitHub() {
    const e=currentEntry(),tokenInput=$('agentGithubToken');
    const token=tokenInput.value.trim();
    tokenInput.value=''; // never persist sensitive data or leave it in DOM
    if(!e)return status('Chưa chọn workspace AI.',true);
    if(!samePlace(e))return status('Hãy mở đúng dự án / nhân vật / hoạt ảnh trước khi lưu.',true);
    if(!config.baseline || config.followedId!==e.id)
      return status('Hãy Mở bản AI trước, để có mốc phiên bản chống ghi đè.',true);
    if(!token)return status('Chưa nhập GitHub fine-grained token của riêng ông cho thao tác ghi.',true);
    if(busy)return;
    const doc=bridge.getCurrent();
    if(!bridge.validate(doc))return status('Khung xương chưa hợp lệ, không được lưu.',true);
    const local=canonical(doc);
    if(local===config.baseline)return status('Bản trên máy chưa có thay đổi để gửi.');
    if(!confirm('Lưu hoạt ảnh '+e.clip+' lên GitHub PUBLIC? Bất kỳ ai cũng có thể đọc JSON khung xương.\n'
      +'Token chỉ dùng để ghi 1 lần, không lưu trên web.'))return;
    busy=true;
    try {
      const api='https://api.github.com/repos/'+REPO+'/contents/'+ROOT+e.path;
      const headers={'Accept':'application/vnd.github+json',
        'Authorization':'Bearer '+token,'X-GitHub-Api-Version':'2022-11-28'};
      const get=await fetch(api,{method:'GET',headers,cache:'no-store'});
      if(!get.ok)throw Error('GitHub API đọc phiên bản: HTTP '+get.status);
      const original=await get.json();
      if(typeof original.sha!=='string' || typeof original.content!=='string')
        throw Error('GitHub API thiếu blob SHA');
      const server=canonical(JSON.parse(fromBase64UTF8(original.content)));
      if(server!==config.baseline)throw Error('GitHub đã có thay đổi từ AI khác. Bản máy chưa được ghi; hãy xem xung đột trước.');
      const payload={
        message:'art(skeleton): update '+e.id+' from interactive Studio (review pending)',
        content:toBase64UTF8(JSON.stringify(doc,null,2)+'\n'),
        sha:original.sha,branch:'main'
      };
      const put=await fetch(api,{method:'PUT',headers:{...headers,'Content-Type':'application/json'},
        body:JSON.stringify(payload)});
      if(!put.ok)throw Error('GitHub API ghi bị từ chối: HTTP '+put.status);
      const response=await put.json();
      if(!response.commit?.sha)throw Error('Không nhận được commit SHA từ GitHub');
      config.pending=local;config.pendingPrevious=config.baseline;
      config.baseline=local;saveConfig();
      status('Đã tạo commit '+response.commit.sha.slice(0,12)+
        '. Đang đợi Pages công bố đúng bản JSON; token không được lưu.');
    }catch(err){status('Không ghi lên GitHub: '+err.message,true);}
    finally{busy=false;}
  }
  $('agentEntry').addEventListener('change',()=>{
    config.selectedId=$('agentEntry').value;
    config.follow=false;config.followedId='';config.baseline='';
    config.pending='';config.pendingPrevious='';
    $('agentFollow').checked=false;
    saveConfig();
    status('Đã đổi workspace. Chọn Mở bản AI để liên kết và theo dõi.');
  });
  $('agentOpen').onclick=openRemote;
  $('agentRefresh').onclick=async()=>{
    if(await loadCatalog(false))await pollRemote(true);
    else status('Không truy cập được danh mục GitHub',true);
  };
  $('agentFollow').addEventListener('change',e=>{
    if(e.target.checked && (config.followedId!==$('agentEntry').value || !config.baseline)){
      e.target.checked=false;
      return status('Hãy bấm Mở bản AI một lần trước khi bật theo dõi.',true);
    }
    config.follow=e.target.checked;saveConfig();
    status(config.follow?'Đang theo dõi bản AI trên Pages. Chỉ tự áp dụng khi bản máy chưa được sửa.':
      'Đã tắt theo dõi tự động; bản máy giữ nguyên.');
  });
  $('agentPublish').onclick=publishToGitHub;
  loadCatalog().then(ok=>{if(!ok)return;
    $('agentFollow').checked=!!config.follow && config.selectedId===config.followedId;
    if(config.follow)pollRemote(true);
  });
  window.addEventListener('focus',()=>{if(config.follow)pollRemote(false);});
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden&&config.follow)pollRemote(false);
  });
  setInterval(()=>{if(!document.hidden)pollRemote(false);},30000);
  setInterval(()=>{if(!document.hidden)loadCatalog(false);},120000);
})();