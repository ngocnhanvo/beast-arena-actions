/* Beast Arena Skeleton Studio v2 — PUBLIC static editor, no game source or private images.
   Frame count, contact anchors, and joint graph are data-driven. Browser-local only. */
(() => {
  'use strict';
  const SCHEMA = 'beast-arena/skeleton-studio-v2';
  const KEY = 'beastArenaSkeletonStudioV2';
  const OLD_KEY = 'beastArenaSkeletonStudioV1';
  const NS = 'http://www.w3.org/2000/svg';
  const $ = id => document.getElementById(id);
  const clone = value => JSON.parse(JSON.stringify(value));
  const clamp = (n, a = 0, b = 80) => Math.min(b, Math.max(a, n));
  const round = n => Math.round(n * 10) / 10;
  const loc = (p, d) => [round(clamp(p[0] + d[0])), round(clamp(p[1] + d[1]))];
  const cleanName = (value, fallback) => String(value || '').trim().slice(0, 90) || fallback;
  const colors = {right: '#ef743e', left: '#287dd7', center: '#53657b'};
  let serial = 0;
  function uid(prefix) { return prefix + '-' + Date.now().toString(36) + '-' + (++serial).toString(36); }

  // Anatomical identity stays stable when a frame is duplicated or reordered.
  const CORE = [
    ['hip','Hông',null,'center'],
    ['neck','Cổ','hip','center'],
    ['head','Đầu','neck','center'],
    ['rightShoulder','Vai phải','neck','right'],
    ['rightElbow','Khuỷu phải','rightShoulder','right'],
    ['rightHand','Bàn tay phải','rightElbow','right'],
    ['leftShoulder','Vai trái','neck','left'],
    ['leftElbow','Khuỷu trái','leftShoulder','left'],
    ['leftHand','Bàn tay trái','leftElbow','left'],
    ['rightKnee','Gối phải','hip','right'],
    ['rightAnkle','Cổ chân phải','rightKnee','right'],
    ['rightToe','Mũi chân phải','rightAnkle','right'],
    ['leftKnee','Gối trái','hip','left'],
    ['leftAnkle','Cổ chân trái','leftKnee','left'],
    ['leftToe','Mũi chân trái','leftAnkle','left']
  ].map(([id,name,parent,side]) => ({id,name,parent,side}));

  const REST = {
    hip:[40,47],neck:[40,30],head:[40,17],
    rightShoulder:[36,31],rightElbow:[30,37],rightHand:[27,45],
    leftShoulder:[44,31],leftElbow:[50,37],leftHand:[53,45],
    rightKnee:[34,58],rightAnkle:[33,71],rightToe:[37,75],
    leftKnee:[46,58],leftAnkle:[47,71],leftToe:[52,75]
  };
  function defaultState() {
    return {
      schema:SCHEMA,version:2,canvas:[80,80],groundY:75,facing:'right',nearSide:'right',
      joints:clone(CORE),
      frames:[{id:uid('f'),name:'Frame 01',durationMs:120,rootWorldX:0,
        contacts:[],locked:false,positions:clone(REST),boneLayers:{}}],
      review:'POSES_NOT_YET_OWNER_APPROVED'
    };
  }
  function valid(d) {
    if (!d || d.schema !== SCHEMA || !Array.isArray(d.joints) || !d.joints.length ||
        !Array.isArray(d.frames) || !d.frames.length || d.canvas?.[0] !== 80 ||
        d.canvas?.[1] !== 80 || !Number.isFinite(d.groundY) ||
        d.groundY < 0 || d.groundY > 80) return false;
    if (d.nearSide !== undefined && !['right','left'].includes(d.nearSide)) return false;
    const ids = new Set();
    for (const j of d.joints) {
      if (!j || typeof j.id !== 'string' || !/^[A-Za-z0-9_-]{1,100}$/.test(j.id) ||
          ids.has(j.id) || typeof j.name !== 'string' || j.name.length > 100 ||
          !['center','left','right'].includes(j.side)) return false;
      ids.add(j.id);
    }
    for (const j of d.joints) {
      if (j.parent !== null && (typeof j.parent !== 'string' || !ids.has(j.parent) ||
          j.parent === j.id)) return false;
      let seen = new Set([j.id]), at = j;
      while (at.parent) {
        if (seen.has(at.parent)) return false;
        seen.add(at.parent);
        at = d.joints.find(node => node.id === at.parent);
        if (!at) return false;
      }
    }
    const boneIds = new Set(d.joints.filter(j => j.parent).map(j => j.id));
    const frameIds = new Set();
    for (const f of d.frames) {
      if (!f || typeof f.id !== 'string' || frameIds.has(f.id) ||
          typeof f.name !== 'string' || f.name.length > 100 ||
          !Number.isFinite(f.durationMs) || f.durationMs <= 0 ||
          !Number.isFinite(f.rootWorldX) || !f.positions ||
          typeof f.positions !== 'object' || !Array.isArray(f.contacts) ||
          f.contacts.some(id => !ids.has(id))) return false;
      if (f.boneLayers !== undefined) {
        if (!f.boneLayers || typeof f.boneLayers !== 'object' || Array.isArray(f.boneLayers) ||
            Object.entries(f.boneLayers).some(([id,depth]) =>
              !boneIds.has(id) || !Number.isInteger(depth) || depth < -2 || depth > 2)) return false;
      }
      frameIds.add(f.id);
      for (const id of ids) {
        const p = f.positions[id];
        if (!Array.isArray(p) || p.length !== 2 ||
            p.some(n => !Number.isFinite(n) || n < 0 || n > 80)) return false;
      }
    }
    return true;
  }
  function migrateV1(old) {
    if (!old || old.schema !== 'beast-arena/skeleton-studio-v1' ||
        !Array.isArray(old.frames) || !old.frames.length) throw Error('JSON v1 không hợp lệ');
    const result = defaultState();
    result.frames = old.frames.map((f, i) => {
      const positions = {};
      for (const j of CORE) {
        const p = f.joints?.[j.id];
        positions[j.id] = Array.isArray(p) && p.length === 2 &&
          p.every(n => Number.isFinite(n)) ?
          p.map(n => round(clamp(n))) : clone(REST[j.id]);
      }
      const side = f.stance === 'RIGHT' ? 'rightToe' :
        f.stance === 'LEFT' ? 'leftToe' : null;
      return {id:uid('f'),name:'Frame ' + String(i + 1).padStart(2,'0'),
        durationMs:120,rootWorldX:Number.isFinite(f.root_world_x) ? f.root_world_x : 0,
        contacts:side ? [side] : [],locked:!!f.locked,positions,boneLayers:{}};
    });
    return result;
  }
  let data = defaultState(), index = 0, selected = 'hip';
  const undo = [], redo = [];
  let showGuide = true, pinContacts = true, moveBranch = true;
  let refImage = '', refOpacity = 30, showReference = false;
  let dragging = null;
  function load() {
    if (!window.SkeletonLibrary) throw Error('Thiếu thư viện lưu trữ. Tải lại trang hoặc kiểm tra library-v1.js');
    data = window.SkeletonLibrary.init({
      fresh: defaultState,
      validate: valid,
      migrate: migrateV1,
      getCurrent: () => data,
      onOpen: incoming => {
        if (!valid(incoming)) throw Error('Dữ liệu hoạt ảnh không hợp lệ');
        data = clone(incoming);
        index = 0;
        selected = joint('hip') ? 'hip' : data.joints[0].id;
        undo.length = 0; redo.length = 0;
        render();
      }
    });
  }
  function persist() {
    if (!window.SkeletonLibrary?.save(data)) {
      $('saveStatus').textContent = 'KHÔNG LƯU ĐƯỢC — hãy Xuất JSON';
      return false;
    }
    $('saveStatus').textContent = 'Đã lưu hoạt ảnh vào thư viện';
    return true;
  }
  function snapshot() {
    undo.push(JSON.stringify({data,index,selected}));
    if (undo.length > 100) undo.shift();
    redo.length = 0;
  }
  function restore(target, opposite) {
    if (!target.length) return;
    opposite.push(JSON.stringify({data,index,selected}));
    const s = JSON.parse(target.pop());
    data = s.data; index = Math.min(s.index,data.frames.length-1);
    selected = data.joints.some(j => j.id === s.selected) ? s.selected : data.joints[0].id;
    persist(); render();
  }
  function change(fn) { snapshot(); fn(); persist(); render(); }
  function frame() { return data.frames[index]; }
  function joint(id) { return data.joints.find(j => j.id === id); }
  function activeJoint() {
    if (!joint(selected)) selected = data.joints[0].id;
    return joint(selected);
  }
  // Anatomical right/left never changes. Rendering depth is a separate dimension.
  // A segment uses its child joint ID; per-frame overrides support self-occlusion.
  // The anatomy (R/L) is fixed, but each arm/leg has its own depth tier.
  // Right near-camera: LEFT ARM -2 < LEFT LEG -1 < TORSO 0 <
  // RIGHT LEG +1 < RIGHT ARM +2. Mirrored when camera is left-near.
  // Resolve a custom joint through its ancestor so add-on bones follow the limb.
  const DEPTH_GROUPS = {
    rightShoulder:'rightArm',leftShoulder:'leftArm',
    rightKnee:'rightLeg',leftKnee:'leftLeg'
  };
  function boneGroup(j) {
    let at=j,remaining=data.joints.length;
    while(at && remaining-->0) {
      if (DEPTH_GROUPS[at.id]) return DEPTH_GROUPS[at.id];
      at=at.parent ? joint(at.parent) : null;
    }
    return 'other';
  }
  function defaultBoneLayer(j) {
    if (j.side === 'center' && boneGroup(j) === 'other') return 0;
    const near = data.nearSide === 'left' ? 'left' : 'right';
    const far = near === 'right' ? 'left' : 'right';
    const map = {[far+'Arm']:-2,[far+'Leg']:-1,
      [near+'Leg']:1,[near+'Arm']:2};
    const group=boneGroup(j);
    if (Object.prototype.hasOwnProperty.call(map,group)) return map[group];
    return j.side === near ? 1 : j.side === far ? -1 : 0;
  }
  function effectiveBoneLayer(j, f = frame()) {
    const own = f.boneLayers || {};
    return Object.prototype.hasOwnProperty.call(own, j.id)
      ? own[j.id] : defaultBoneLayer(j);
  }
  const DEPTH_LABEL = {'-2':'Rất xa','-1':'Sau thân','0':'Ngang thân','1':'Trước thân','2':'Rất gần'};
  function groupBoneIds(group) {
    return data.joints.filter(j=>j.parent && boneGroup(j)===group).map(j=>j.id);
  }
  function writeGroupLayers(f,ids,choice) {
    if (!f.boneLayers) f.boneLayers={};
    for(const id of ids) {
      if (choice==='auto') delete f.boneLayers[id];
      else f.boneLayers[id]=Number(choice);
    }
    f.locked=false;
    data.review='POSES_NOT_YET_OWNER_APPROVED';
  }
  function quickDepthSelection() {
    const group=$('quickDepthPart').value;
    const ids=groupBoneIds(group);
    return {group,ids,choice:$('quickDepthLayer').value};
  }
  function renderQuickDepth() {
    const {group,ids}=quickDepthSelection();
    const el=$('quickDepthLayer');
    const autoOption=[...el.options].find(o=>o.value==='auto');
    if(autoOption) autoOption.textContent=ids.length
      ? 'Tự động ('+(defaultBoneLayer(joint(ids[0]))>0?'+':'')+defaultBoneLayer(joint(ids[0]))+')'
      : 'Tự động';
    const values=new Set(ids.map(id=>{
      const f=frame();
      return Object.prototype.hasOwnProperty.call(f.boneLayers||{},id)
        ? String(f.boneLayers[id]):'auto';
    }));
    el.disabled=!ids.length;
    el.value=!ids.length?'auto':values.size===1?[...values][0]:'mixed';
    $('quickDepthApplyAll').disabled=!ids.length || values.size>1;
    const near=data.nearSide==='left'?'trái (xanh)':'phải (cam)';
    $('quickDepthHint').textContent=ids.length
      ? 'Đang chỉnh '+ids.length+' đoạn · '+(index+1)+'/'+data.frames.length+
        ' frame · bên gần camera: '+near
      : 'Nhánh này chưa có đoạn xương';
  }
  function setBoneDepth(id, choice) {
    const j = joint(id);
    if (!j || !j.parent || !['auto','-2','-1','0','1','2'].includes(choice)) return;
    change(() => {
      const f = frame();
      if (!f.boneLayers) f.boneLayers = {};
      if (choice === 'auto') delete f.boneLayers[id];
      else f.boneLayers[id] = Number(choice);
      f.locked = false;
      data.review = 'POSES_NOT_YET_OWNER_APPROVED';
    });
  }
  function descendants(id) {
    const all = [];
    function walk(parent) {
      for (const child of data.joints.filter(j => j.parent === parent)) {
        all.push(child.id); walk(child.id);
      }
    }
    walk(id); return all;
  }
  function childrenSorted() {
    const result = [];
    function walk(parent, depth) {
      for (const j of data.joints.filter(x => x.parent === parent)) {
        result.push({j,depth}); walk(j.id,depth+1);
      }
    }
    walk(null,0);
    return result;
  }
  function moveJoint(id, point, branch = moveBranch) {
    const f = frame(), prev = f.positions[id];
    if (!prev) return;
    const next = [round(clamp(point[0])),round(clamp(point[1]))];
    if (pinContacts && f.contacts.includes(id)) next[1] = data.groundY;
    const diff = [next[0]-prev[0],next[1]-prev[1]];
    f.positions[id] = next;
    if (branch) for (const child of descendants(id)) {
      if (pinContacts && f.contacts.includes(child)) continue;
      f.positions[child] = loc(f.positions[child], diff);
    }
    f.locked = false;
    data.review = 'POSES_NOT_YET_OWNER_APPROVED';
  }
  function setFrame(i) {
    index = (i + data.frames.length) % data.frames.length;
    render();
  }
  function makeFrame(copyCurrent) {
    const source = frame();
    const positions = copyCurrent ? clone(source.positions) : clone(REST);
    for (const j of data.joints) {
      if (positions[j.id]) continue;
      const parent = j.parent;
      const now = source.positions[j.id] || [40,40];
      if (!parent) { positions[j.id] = clone(now); continue; }
      const oldParent = source.positions[parent] || [40,40];
      const newParent = positions[parent] || oldParent;
      positions[j.id] = loc(newParent,[now[0]-oldParent[0],now[1]-oldParent[1]]);
    }
    return {id:uid('f'),name:'Frame ' + String(data.frames.length+1).padStart(2,'0'),
      durationMs:source.durationMs,rootWorldX:source.rootWorldX,
      contacts:copyCurrent ? clone(source.contacts) : [],
      boneLayers:copyCurrent ? clone(source.boneLayers || {}) : {},
      locked:false,positions};
  }
  function addFrame(copyCurrent) {
    change(() => { data.frames.splice(index+1,0,makeFrame(copyCurrent)); index++; });
  }
  function deleteFrame() {
    if (data.frames.length === 1) { alert('Phải giữ ít nhất một frame.'); return; }
    if (!confirm('Xóa ' + frame().name + '? Dữ liệu khớp của frame này sẽ bị xóa.')) return;
    change(() => { data.frames.splice(index,1); index = Math.min(index,data.frames.length-1); });
  }
  function moveFrame(dir) {
    const at = index + dir;
    if (at < 0 || at >= data.frames.length) return;
    change(() => {
      const tmp = data.frames[index]; data.frames[index]=data.frames[at]; data.frames[at]=tmp;
      index = at;
    });
  }
  function toggleContact(id, desired) {
    if (!joint(id)) return;
    change(() => {
      const f = frame(), has = f.contacts.includes(id);
      const checked = desired === undefined ? !has : desired;
      f.contacts = f.contacts.filter(x => x !== id);
      if (checked) {
        f.contacts.push(id);
        if (pinContacts) f.positions[id][1] = data.groundY;
      }
      f.locked = false;
    });
  }
  function addJoint() {
    const parent = $('newJointParent').value || null;
    const name = cleanName($('newJointName').value,'Khớp mới');
    const side = $('newJointSide').value;
    if (parent && !joint(parent)) return;
    if (!['left','right','center'].includes(side)) return;
    change(() => {
      const id = uid('joint');
      data.joints.push({id,name,parent,side});
      for (const f of data.frames) {
        f.positions[id] = parent ? loc(f.positions[parent],[7,-5]) : [40,40];
        f.locked = false;
      }
      selected = id;
      $('newJointName').value = '';
    });
  }
  function deleteJoint() {
    if (data.joints.length === 1) { alert('Phải giữ ít nhất một khớp.'); return; }
    const j = activeJoint();
    if (!confirm('Xóa khớp "' + j.name + '" khỏi TẤT CẢ frame? Các khớp con sẽ nối về khớp cha.')) return;
    change(() => {
      for (const child of data.joints) if (child.parent === j.id) child.parent = j.parent;
      data.joints = data.joints.filter(x => x.id !== j.id);
      for (const f of data.frames) {
        delete f.positions[j.id];
        if (f.boneLayers) delete f.boneLayers[j.id];
        f.contacts = f.contacts.filter(x => x !== j.id);
        f.locked = false;
      }
      selected = j.parent || data.joints[0].id;
    });
  }
  function validParent(id, newParent) {
    return !newParent || (newParent !== id && !!joint(newParent) &&
      !descendants(id).includes(newParent));
  }
  function saveInspectField(id, key, value) {
    if (key === 'name') value = cleanName(value,'Khớp');
    if (key === 'side' && !['right','left','center'].includes(value)) return;
    if (key === 'parent') {
      value = value || null;
      if (!validParent(id,value)) { alert('Không thể nối khớp vào chính nó hoặc khớp con.'); render(); return; }
    }
    if (joint(id)[key] === value) return;
    change(() => {
      joint(id)[key] = value;
      if (key === 'parent' && value === null)
        for (const f of data.frames) if (f.boneLayers) delete f.boneLayers[id];
    });
  }
  function options(select, includeRoot, exclude) {
    const chosen = select.value;
    select.replaceChildren();
    if (includeRoot) {
      const o = document.createElement('option');
      o.value='';o.textContent='— Không có (khớp gốc) —';select.append(o);
    }
    for (const j of data.joints) {
      if (exclude?.includes(j.id)) continue;
      const o = document.createElement('option');
      o.value = j.id;
      o.textContent = j.name + ' · ' + j.id;
      select.append(o);
    }
    if ([...select.options].some(o => o.value === chosen)) select.value = chosen;
  }
  function renderFrames() {
    const wrap = $('frames'); wrap.replaceChildren();
    data.frames.forEach((f,i) => {
      const b = document.createElement('button');
      b.type = 'button';b.className='frame'+(i===index?' active':'');
      b.dataset.frame = String(i);
      const strong = document.createElement('strong');
      strong.textContent=String(i+1).padStart(2,'0') + (f.locked?' ✓':'');
      const small = document.createElement('small');
      small.textContent=f.name + (f.contacts.length?' · '+f.contacts.length+' trụ':'');
      small.title=f.name;b.append(strong,small);wrap.append(b);
    });
    $('frameTotal').textContent = data.frames.length + ' frame';
    $('framePosition').textContent = (index+1) + ' / ' + data.frames.length;
  }
  function renderJoints() {
    const wrap = $('jointList');wrap.replaceChildren();
    for (const {j,depth} of childrenSorted()) {
      const b = document.createElement('button');
      b.type='button';b.className='joint-button'+(selected===j.id?' selected-joint':'');
      b.dataset.selectJoint=j.id;
      b.style.paddingLeft=(10+Math.min(depth,8)*12)+'px';
      const dot=document.createElement('span');dot.className='joint-dot';
      dot.style.background=colors[j.side];
      const label=document.createElement('span');label.textContent=j.name;
      b.append(dot,label);
      if (frame().contacts.includes(j.id)) {
        const pin=document.createElement('span');pin.textContent=' ●';pin.className='contact-dot';b.append(pin);
      }
      wrap.append(b);
    }
    $('jointCount').textContent=data.joints.length+' khớp';
  }
  function renderInspector() {
    const j=activeJoint(),p=frame().positions[j.id];
    $('jointName').value=j.name;
    $('jointX').value=p[0];$('jointY').value=p[1];
    $('jointId').textContent=j.id;
    $('jointSide').value=j.side;
    const parent=$('jointParent');
    options(parent,true,[j.id,...descendants(j.id)]);
    parent.value=j.parent || '';
    $('contactSelected').checked=frame().contacts.includes(j.id);
    $('contactLabel').textContent='Khớp "' + j.name + '" là điểm trụ của frame này';
    $('stanceCount').textContent=frame().contacts.length + ' điểm trụ';
    $('rightStance').checked=frame().contacts.includes('rightToe');
    $('leftStance').checked=frame().contacts.includes('leftToe');
    $('rightStance').disabled=!joint('rightToe');
    $('leftStance').disabled=!joint('leftToe');
    $('cameraNearSide').value = data.nearSide === 'left' ? 'left' : 'right';
    const override = frame().boneLayers || {};
    $('boneLayer').disabled = !j.parent;
    $('boneLayer').value = j.parent && Object.prototype.hasOwnProperty.call(override,j.id)
      ? String(override[j.id]) : 'auto';
    const depth = effectiveBoneLayer(j);
    const from = j.parent ? joint(j.parent)?.name : null;
    $('boneLayerInfo').textContent = !j.parent
      ? 'Khớp gốc không có đoạn xương nối từ khớp cha.'
      : 'Đoạn ' + from + ' → ' + j.name + ': lớp ' + depth + ' (' +
        DEPTH_LABEL[String(depth)] + '), ' +
        (Object.prototype.hasOwnProperty.call(override,j.id) ? 'đã chỉnh riêng cho frame này.' :
          'tự động theo góc nhìn. Bấm đoạn xương trên canvas để chọn.');
    $('resetFrameLayers').disabled = !Object.keys(override).length;
  }
  function renderFrameDetails() {
    const f=frame();
    $('frameName').value=f.name;
    $('frameMs').value=f.durationMs;
    $('frameRootX').value=f.rootWorldX;
    $('frameApproved').checked=!!f.locked;
    $('groundY').value=data.groundY;
    $('poseTitle').textContent=f.name;
    $('poseHint').textContent='Frame '+(index+1)+' / '+data.frames.length+
      ' · '+f.contacts.length+' điểm trụ · '+data.joints.length+' khớp';
    $('moveLeft').disabled=index===0;
    $('moveRight').disabled=index===data.frames.length-1;
    $('deleteFrame').disabled=data.frames.length===1;
    $('deleteJoint').disabled=data.joints.length===1;
  }
  function warn() {
    const f=frame(),issues=[];
    for (const id of f.contacts) {
      if (Math.abs(f.positions[id][1]-data.groundY)>1.5) {
        issues.push((joint(id)?.name||id)+' đang lệch mặt đất '+Math.abs(f.positions[id][1]-data.groundY).toFixed(1)+' px');
      }
    }
    for (const j of data.joints) {
      if (!j.parent) continue;
      const a=f.positions[j.id],b=f.positions[j.parent],len=Math.hypot(a[0]-b[0],a[1]-b[1]);
      if (len<0.5) issues.push('Khớp '+j.name+' quá gần khớp cha');
    }
    const el=$('warnings');
    el.textContent=issues.length?issues.slice(0,8).join(' • '):
      'Có thể thêm bao nhiêu frame/khớp tùy ý. Điểm trụ là dữ liệu theo từng frame, không đổi danh tính tay/chân.';
    el.className=issues.length?'warning':'hint';
  }
  function svg(name, attrs) {
    const el=document.createElementNS(NS,name);
    for (const [k,v] of Object.entries(attrs||{})) el.setAttribute(k,String(v));
    return el;
  }
  function scene(includeGuide=true, includeReference=true) {
    const f=frame(), root=svg('svg',{xmlns:NS,viewBox:'0 0 80 80'});
    if (includeGuide && showGuide) {
      for (let v=10;v<80;v+=10) {
        root.append(svg('line',{x1:v,y1:0,x2:v,y2:80,stroke:'#bdc9d4','stroke-width':'.12'}));
        root.append(svg('line',{x1:0,y1:v,x2:80,y2:v,stroke:'#bdc9d4','stroke-width':'.12'}));
      }
      root.append(svg('line',{x1:0,y1:data.groundY,x2:80,y2:data.groundY,stroke:'#20a26b','stroke-width':'.5','stroke-dasharray':'2 1'}));
    }
    if (includeReference && showReference && refImage) {
      root.append(svg('image',{href:refImage,x:0,y:0,width:80,height:80,opacity:refOpacity/100,
        'pointer-events':'none'}));
    }
    if (f.positions.head) {
      const p=f.positions.head;
      root.append(svg('circle',{cx:p[0],cy:p[1],r:12.5,fill:'#e1ebfa','fill-opacity':'.17',
        stroke:'#5e7088','stroke-width':'.45','pointer-events':'none'}));
    }
    // SVG draws later elements above earlier ones. Paint every segment AND its
    // endpoint in ascending depth. Colors track anatomy, never camera position.
    const drawingOrder=data.joints.map((j,i)=>({j,i,depth:effectiveBoneLayer(j,f)}))
      .sort((a,b)=>a.depth-b.depth || a.i-b.i);
    for (const {j} of drawingOrder) {
      const p=f.positions[j.id],contact=f.contacts.includes(j.id);
      if (j.parent) {
        const from=f.positions[j.parent];
        root.append(svg('line',{x1:from[0],y1:from[1],x2:p[0],y2:p[1],
          stroke:'#17263e','stroke-width':'3.3','stroke-linecap':'round',
          'pointer-events':'none'}));
        root.append(svg('line',{x1:from[0],y1:from[1],x2:p[0],y2:p[1],
          stroke:colors[j.side],'stroke-width':'2.1','stroke-linecap':'round',
          'pointer-events':'none'}));
      }
      if (contact) root.append(svg('circle',{cx:p[0],cy:p[1],r:2.8,
        fill:'none',stroke:'#20a26b','stroke-width':'.8','pointer-events':'none'}));
      root.append(svg('circle',{cx:p[0],cy:p[1],r:selected===j.id?2.2:1.75,
        fill:selected===j.id?'#fff':(contact?'#20a26b':colors[j.side]),
        stroke:'#152437','stroke-width':'.7','pointer-events':'none'}));
    }
    // Keep editable hit areas above all visual layers without changing what is seen.
    // Tap a bone to select its child joint, then change its depth in the inspector.
    for (const {j} of drawingOrder) {
      if (!j.parent) continue;
      const a=f.positions[j.parent],b=f.positions[j.id];
      const hit=svg('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],
        stroke:'transparent','stroke-width':'3.7','pointer-events':'stroke','data-bone':j.id});
      const title=svg('title');title.textContent=joint(j.parent).name+' → '+j.name+
        ' · lớp '+effectiveBoneLayer(j,f);
      hit.append(title);root.append(hit);
    }
    for (const {j} of drawingOrder) {
      const p=f.positions[j.id];
      const grip=svg('circle',{cx:p[0],cy:p[1],r:2.5,fill:'transparent',
        'pointer-events':'all','data-joint':j.id});
      const title=svg('title');title.textContent=j.name+' ('+p[0]+', '+p[1]+')'+
        (f.contacts.includes(j.id)?' · điểm trụ':'');
      grip.append(title);root.append(grip);
    }
    if (f.positions[selected]) {
      const p=f.positions[selected];
      root.append(svg('circle',{cx:p[0],cy:p[1],r:3.1,fill:'none',
        stroke:'#ffffff','stroke-width':'.45','stroke-dasharray':'1 .7',
        'pointer-events':'none'}));
    }
    return root;
  }
  function renderCanvas() {
    const el=$('editor'), view=scene();
    el.replaceChildren(...[...view.childNodes]);
  }
  function render() {
    renderFrames(); renderJoints(); renderFrameDetails(); renderInspector(); renderQuickDepth();
    options($('newJointParent'),true);
    if (joint(selected)) $('newJointParent').value=selected;
    $('pinContacts').checked=pinContacts;
    $('moveBranch').checked=moveBranch;
    $('showGuide').checked=showGuide;
    $('refOpacity').value=refOpacity;
    $('refOpacityVal').textContent=refOpacity+'%';
    $('referenceShown').checked=showReference;
    if (refImage) $('idleThumb').src=refImage;
    renderCanvas(); warn();
    window.dispatchEvent(new CustomEvent('beast:studio-render'));
  }
  function pointerPoint(e) {
    const area=$('editor'),rect=area.getBoundingClientRect();
    const px=80*(e.clientX-rect.left)/rect.width;
    const py=80*(e.clientY-rect.top)/rect.height;
    return [round(clamp(px)),round(clamp(py))];
  }

  // Keep pointer capture on stable outer SVG while its children are redrawn.
  $('editor').addEventListener('pointerdown',e => {
    const target=e.target.closest('[data-joint]');
    if (!target) {
      const bone=e.target.closest('[data-bone]');
      if (bone && joint(bone.getAttribute('data-bone'))) {
        selected=bone.getAttribute('data-bone');
        render();
      }
      return;
    }
    e.preventDefault();
    const id=target.getAttribute('data-joint');
    if (!joint(id)) return;
    selected=id;snapshot();
    dragging={pointerId:e.pointerId,id,moved:false};
    $('editor').setPointerCapture(e.pointerId);
    renderCanvas();renderInspector();renderJoints();
  });
  $('editor').addEventListener('pointermove',e => {
    if (!dragging || dragging.pointerId!==e.pointerId) return;
    e.preventDefault();dragging.moved=true;
    moveJoint(dragging.id,pointerPoint(e));
    renderCanvas();renderInspector();warn();
  });
  function endDrag(e) {
    if (!dragging || dragging.pointerId!==e.pointerId) return;
    if (!dragging.moved) undo.pop(); // pure selection is not an edit
    dragging=null;
    persist();render();
  }
  $('editor').addEventListener('pointerup',endDrag);
  $('editor').addEventListener('pointercancel',endDrag);

  // The GitHub Pages server cannot mutate this user's browser-local RUN clip.
  // The user must explicitly load the authored six-frame rig into their selected RUN clip.
  function installRun6() {
    const chosen=$('libraryClip')?.selectedOptions?.[0]?.textContent?.trim();
    if(!chosen || chosen.toLocaleLowerCase()!=='run') {
      alert('Hãy chọn hoạt ảnh "run" trong Thư viện dự án trước khi nạp mẫu.');
      return false;
    }
    if(!window.BeastRun6Template) {
      alert('Chưa tải được bộ khung xương RUN 6 frame. Hãy làm mới trang (Ctrl + F5).');
      return false;
    }
    let next;
    try {
      next=window.BeastRun6Template.create(data);
      if(!valid(next) || next.frames.length!==6)
        throw Error('Bộ khung chạy không hợp lệ');
    } catch(err) {
      alert('Không tạo được khung chạy: '+err.message);
      return false;
    }
    if(!confirm('Nạp 6 frame chạy vào "'+chosen+'"?\n' +
      'Toàn bộ frame hiện tại trong hoạt ảnh RUN sẽ được thay thế.\n' +
      'Dự án, nhân vật và các hoạt ảnh khác vẫn giữ nguyên.\n' +
      'Nếu có tư thế cần giữ, hãy bấm Hủy và Sao lưu ZIP trước.')) return false;
    const previous={data,index,selected};
    snapshot();
    data=next; index=0; selected='hip';
    if(!persist()) {
      data=previous.data;index=previous.index;selected=previous.selected;
      undo.pop();render();
      alert('Không lưu được bộ RUN vào thư viện hiện tại; không thay đổi dữ liệu cũ.');
      return false;
    }
    render();
    $('saveStatus').textContent='Đã lưu 6 frame chạy vào hoạt ảnh RUN (chỉnh sửa được)';
    return true;
  }
  $('loadRun6').onclick=installRun6;

  $('frames').addEventListener('click',e => {
    const b=e.target.closest('[data-frame]');
    if (b) setFrame(Number(b.dataset.frame));
  });
  $('jointList').addEventListener('click',e => {
    const b=e.target.closest('[data-select-joint]');
    if (!b) return;
    selected=b.dataset.selectJoint;render();
  });
  $('prev').onclick=()=>setFrame(index-1);
  $('next').onclick=()=>setFrame(index+1);
  $('addFrame').onclick=()=>addFrame(true);
  $('newRestFrame').onclick=()=>addFrame(false);
  $('duplicateFrame').onclick=()=>addFrame(true);
  $('deleteFrame').onclick=deleteFrame;
  $('moveLeft').onclick=()=>moveFrame(-1);
  $('moveRight').onclick=()=>moveFrame(1);
  $('frameName').addEventListener('change',e => {
    const next=cleanName(e.target.value,'Frame '+(index+1));
    if (next!==frame().name) change(()=>{frame().name=next;});
  });
  $('frameMs').addEventListener('change',e => {
    const n=Number(e.target.value);
    if (Number.isFinite(n)&&n>0&&n!==frame().durationMs) change(()=>{frame().durationMs=round(n);});
    else render();
  });
  $('frameRootX').addEventListener('change',e => {
    const n=Number(e.target.value);
    if (Number.isFinite(n)&&n!==frame().rootWorldX) change(()=>{frame().rootWorldX=round(n);});
    else render();
  });
  $('frameApproved').onchange=e=>change(()=>{frame().locked=e.target.checked;});
  $('groundY').addEventListener('change',e => {
    const n=Number(e.target.value);
    if (Number.isFinite(n)&&n>=0&&n<=80&&n!==data.groundY) change(()=>{data.groundY=round(n);});
    else render();
  });
  $('addJoint').onclick=addJoint;
  $('deleteJoint').onclick=deleteJoint;
  $('jointName').addEventListener('change',e=>saveInspectField(selected,'name',e.target.value));
  $('jointSide').addEventListener('change',e=>saveInspectField(selected,'side',e.target.value));
  $('jointParent').addEventListener('change',e=>saveInspectField(selected,'parent',e.target.value));
  $('cameraNearSide').addEventListener('change',e=>{
    if (!['right','left'].includes(e.target.value)) return;
    change(()=>{data.nearSide=e.target.value;data.review='POSES_NOT_YET_OWNER_APPROVED';});
  });
  $('boneLayer').addEventListener('change',e=>setBoneDepth(selected,e.target.value));
  $('quickDepthPart').addEventListener('change',renderQuickDepth);
  $('quickDepthLayer').addEventListener('change',e=>{
    const choice=e.target.value;
    const {ids}=quickDepthSelection();
    if(!ids.length || !['auto','-2','-1','0','1','2'].includes(choice))return;
    change(()=>writeGroupLayers(frame(),ids,choice));
  });
  $('quickDepthApplyAll').onclick=()=>{
    const {group,ids,choice}=quickDepthSelection();
    if(!ids.length || !['auto','-2','-1','0','1','2'].includes(choice))return;
    if(!confirm('Áp lớp '+(choice==='auto'?'tự động':choice)+
      ' cho '+group+' trên CẢ '+data.frames.length+' frame?'))return;
    change(()=>{for(const f of data.frames)writeGroupLayers(f,ids,choice);});
  };
  $('resetFrameLayers').onclick=()=>change(()=>{
    frame().boneLayers={};frame().locked=false;
    data.review='POSES_NOT_YET_OWNER_APPROVED';
  });
  for (const key of ['X','Y']) {
    $('joint'+key).addEventListener('change',() => {
      const point=[Number($('jointX').value),Number($('jointY').value)];
      if (point.some(x=>!Number.isFinite(x))) return render();
      change(()=>moveJoint(selected,point));
    });
  }
  $('contactSelected').onchange=e=>toggleContact(selected,e.target.checked);
  $('rightStance').onchange=e=>toggleContact('rightToe',e.target.checked);
  $('leftStance').onchange=e=>toggleContact('leftToe',e.target.checked);
  $('pinContacts').onchange=e=>{pinContacts=e.target.checked;render();};
  $('moveBranch').onchange=e=>{moveBranch=e.target.checked;render();};
  $('showGuide').onchange=e=>{showGuide=e.target.checked;renderCanvas();};
  $('referenceShown').onchange=e=>{showReference=e.target.checked;renderCanvas();};
  $('refOpacity').oninput=e=>{refOpacity=Number(e.target.value);
    $('refOpacityVal').textContent=refOpacity+'%';renderCanvas();};
  $('undo').onclick=()=>restore(undo,redo);
  $('redo').onclick=()=>restore(redo,undo);
  $('resetFrame').onclick=()=>{
    if (!confirm('Đặt lại vị trí các khớp mặc định trong frame này?')) return;
    change(()=>{
      const f=frame();
      for (const j of data.joints) {
        f.positions[j.id] = REST[j.id] ? clone(REST[j.id]) : clone(f.positions[j.id]);
      }
      f.contacts=[];f.locked=false;
    });
  };
  function download(blob,name) {
    const url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1500);
  }
  function frameFile() { return 'beast_skeleton_frame_'+String(index+1).padStart(2,'0'); }
  const json = () => JSON.stringify(data,null,2)+'\n';
  $('downloadJSON').onclick=()=>download(new Blob([json()],{type:'application/json'}),
    'beast_arena_skeleton_'+data.frames.length+'frames.json');
  $('copyJSON').onclick=async()=>{
    try {
      await navigator.clipboard.writeText(json());
      $('saveStatus').textContent='Đã sao chép JSON';
    } catch(err) {
      const t=document.createElement('textarea');
      t.value=json();document.body.append(t);t.select();
      document.execCommand('copy');t.remove();
      $('saveStatus').textContent='Đã sao chép JSON';
    }
  };
  function exportedSVG() {
    const node=scene(false,false);
    // Editor grip IDs are not necessary in an exported static document.
    node.querySelectorAll('[data-joint], [data-bone]').forEach(el=>el.remove());
    return new XMLSerializer().serializeToString(node);
  }
  $('downloadSVG').onclick=()=>download(new Blob([exportedSVG()],{type:'image/svg+xml'}),
    frameFile()+'.svg');
  $('downloadPNG').onclick=()=>{
    const blob=new Blob([exportedSVG()],{type:'image/svg+xml'});
    const url=URL.createObjectURL(blob),img=new Image();
    img.onload=()=>{
      const canvas=document.createElement('canvas');canvas.width=80;canvas.height=80;
      const context=canvas.getContext('2d');context.clearRect(0,0,80,80);
      context.drawImage(img,0,0,80,80);
      canvas.toBlob(png=>{if(png)download(png,frameFile()+'_80.png');},'image/png');
      URL.revokeObjectURL(url);
    };
    img.onerror=()=>{URL.revokeObjectURL(url);alert('Không xuất được PNG, hãy dùng SVG/JSON.');};
    img.src=url;
  };
  $('importJSON').addEventListener('change',async e=>{
    const file=e.target.files[0];if (!file) return;
    try {
      const imported=JSON.parse(await file.text());
      const next=imported.schema==='beast-arena/skeleton-studio-v1' ?
        migrateV1(imported) : imported;
      if (!valid(next)) throw Error('JSON không hợp lệ (chỉ nhận schema v1 hoặc v2, tọa độ 0–80).');
      snapshot();data=next;index=0;selected=data.joints[0].id;
      persist();render();alert('Đã nhập '+data.frames.length+' frame / '+data.joints.length+' khớp.');
    } catch(err) {alert('Không thể nhập: '+err.message);}
    e.target.value='';
  });
  $('referenceFile').addEventListener('change',e=>{
    const file=e.target.files[0];if (!file) return;
    if (!file.type.startsWith('image/')) {alert('Chọn PNG/JPG/WebP.');return;}
    const url=URL.createObjectURL(file), img=new Image();
    img.onload=()=>{
      const canvas=document.createElement('canvas');canvas.width=80;canvas.height=80;
      const context=canvas.getContext('2d');
      context.drawImage(img,0,0,img.width>=160&&img.height===80?80:img.width,
        img.height,0,0,80,80);
      refImage=canvas.toDataURL('image/png');showReference=true;
      URL.revokeObjectURL(url);render();
    };
    img.onerror=()=>{URL.revokeObjectURL(url);alert('Không đọc được ảnh.');};
    img.src=url;
  });
  window.addEventListener('keydown',e=>{
    const input=['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName);
    if (input) return;
    if ((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z') {
      e.preventDefault();restore(e.shiftKey?redo:undo,e.shiftKey?undo:redo);
    } else if (e.key==='ArrowLeft'||e.key==='ArrowRight') {
      e.preventDefault();setFrame(index+(e.key==='ArrowRight'?1:-1));
    }
  });
  // Explicit bridge for GitHub-backed agents. Local edits remain separate until
  // an owner-authorized import or a conflict-safe remote update is applied.
  window.SkeletonStudioAgentBridge = {
    validate: valid,
    getCurrent: () => clone(data),
    getFrameIndex: () => index,
    getLocation: () => window.SkeletonLibrary?.activeNames() || null,
    applyRemote: incoming => {
      if (!valid(incoming)) throw Error('Tài liệu agent không hợp lệ');
      const old={data,index,selected};
      snapshot();
      data=clone(incoming);
      index=Math.min(index,data.frames.length-1);
      selected=joint(selected)?selected:(joint('hip')?'hip':data.joints[0].id);
      if(!persist()){
        data=old.data;index=old.index;selected=old.selected;
        undo.pop();render();
        throw Error('Không lưu được bản agent; trạng thái cũ đã được giữ');
      }
      render();
      return true;
    }
  };
  load();render();
})();