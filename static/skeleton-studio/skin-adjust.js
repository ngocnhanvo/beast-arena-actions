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
  const paint = $('skinPaint');
  const ready = $('skinReady');
  const fileInput = $('skinPackFile');
  const statusNode = $('skinStatus');
  const sourceNode = $('skinPackSource');
  const replaceBtn = $('skinReplacePack');
  const clearBtn = $('skinClearPack');
  const referenceWarning = $('skinReferenceWarning');
  const partSelect = $('skinPartSelect');
  const modeSelect = $('skinEditMode');
  const rotate = $('skinPartRotate');
  const scale = $('skinPartScale');
  const toggle = $('skinModeToggle');
  const showRig = $('skinShowRig');
  const fullPreview = $('skinFullPreview');
  const fullPreviewWrap = $('skinFullPreviewWrap');
  const softToggle=$('skinSoftIdlePreview'),softWrap=$('skinSoftIdlePreviewWrap');
  const size = 80;
  const labelById = {
    head:'Đầu',torso:'Thân',shorts:'Quần',
    leftUpper:'Bắp tay trái · xanh',leftFore:'Cẳng tay trái · xanh',
    leftHand:'Bàn tay trái · xanh',rightUpper:'Bắp tay phải · cam',
    rightFore:'Cẳng tay phải · cam',rightHand:'Bàn tay phải · cam',
    leftThigh:'Đùi trái · xanh',leftShin:'Cẳng chân trái · xanh',
    leftFoot:'Bàn chân trái · xanh',rightThigh:'Đùi phải · cam',
    rightShin:'Cẳng chân phải · cam',rightFoot:'Bàn chân phải · cam'
  };
  let pack = null, cache = {}, enabled = false, selected = 'rightUpper', drag = null;
  let modelQuality = null, warningAcknowledged = false;
  let legacyCached = false, selectedFileName = '';
  let referenceImage = null, referenceVisible = false;
  let softEngine=null;
  const clone = x => JSON.parse(JSON.stringify(x));
  const clamp = (v,lo=0,hi=80) => Math.min(hi,Math.max(lo,v));
  const round = v => Math.round(v*10)/10;
  // PRIVATE hi-res parts are local. This metadata is only a coordinate scale.
  const sourceScale = () => Number(pack?.sourcePixelsPerNativeUnit) || 1;
  const isDraftPack = () => !!pack &&
    (pack.productionRenderAllowed === false ||
      /^DRAFT|VISIBLE_SOURCE_ONLY|NOT_OWNER_APPROVED/.test(pack.status||''));
  // Optional PRIVATE 15-layer-per-frame atlas. Canonical frame positions
  // remain the only motion authority; source pixels never enter PUBLIC.
  function isPoseAwarePack(value) {
    return !!value && value.skinCompatibility==='POSE_AWARE_RIG_PARTS_V2';
  }
  function isNeutralTPosePack(value) {
    return !!value && value.skinCompatibility==='ART_FIRST_NEUTRAL_V1';
  }
  function isArtFirstIdlePack(value) {
    return !!value && (value.skinCompatibility==='ART_FIRST_IDLE_V1' ||
      isNeutralTPosePack(value));
  }
  const isModelScopedPack = value => isPoseAwarePack(value)||isArtFirstIdlePack(value);
  function compatibleDocument(value,doc) {
    if(!value || !doc?.frames)return false;
    if(isArtFirstIdlePack(value))return doc.frames.length===1 &&
      doc.frames[0].id===value.workspaceFrameId;
    if(isPoseAwarePack(value))return doc.frames.length===value.frameIds.length &&
      doc.frames.every((f,i)=>f.id===value.frameIds[i]);
    return true;
  }
  // Source-only raster segments are NOT riggable skins. Their shapes come
  // from one flattened Idle pose, with arbitrary source overlap and seams.
  function isSourceOnlyPack(value) {
    return !!value && (value.skinCompatibility==='SOURCE_REFERENCE_ONLY' ||
      value.status==='DRAFT_COMPLETED_FROM_ORIGINAL_NOT_OWNER_APPROVED' ||
      value.status==='DRAFT_SOURCE_REFERENCE_ONLY_NOT_RUN_SKIN');
  }
  // Recognize only the obsolete 72x88 source-crop pack, not all low-res models.
  function isLegacyCutoutPack(value) {
    return !!value && Array.isArray(value.canvas) &&
      value.canvas[0]===72 && value.canvas[1]===88 &&
      value.status==='DRAFT_ART_FAIL_NOT_PRODUCTION' &&
      !!value.parts && Object.keys(value.parts).length===15;
  }
  function updateModelIdentity() {
    clearBtn.disabled = !pack && !legacyCached;
    if(legacyCached && !pack) {
      sourceNode.textContent='⚠ Đang lưu bộ da CŨ 72×88 (thiếu 4 đoạn). '+
        'Chưa bật nó. Chọn “Nạp bộ da HD mới” rồi chọn file JSON 362×362 từ ZIP mới.';
      sourceNode.style.color='#ffd49c';
      return;
    }
    if(!pack) {
      sourceNode.textContent='Chưa chọn model. Dữ liệu xương và các frame không bị xóa.';
      sourceNode.style.color='#c5ddf5';return;
    }
    const [w,h]=pack.canvas;
    const old=isLegacyCutoutPack(pack);
    sourceNode.textContent=(old?'⚠ BỘ DA CŨ — không phải HD. ':'Đang dùng nguồn da ')+
      w+'×'+h+' · '+Object.keys(pack.parts).length+' mảnh'+
      (selectedFileName?' · File: '+selectedFileName:' · Đã lưu trên trình duyệt')+
      (old?' · Hãy nạp JSON 362×362 mới.':
        isArtFirstIdlePack(pack)?(isNeutralTPosePack(pack)?
          ' · T-pose chính diện · 15 mảnh vẽ mới · 1 frame' :
          ' · Idle art-first · 15 mảnh · 1 frame')+
          (pack.artSurfaceMode==='REST_EXACT_SOFT_WARP_V1'?
            ' · Da mềm preview · NHÁP.':
          pack.artSurfaceMode==='REST_EXACT_JOINT_SAFE_FULL_REVIEW'?
            ' · Da nối khớp V3 · NHÁP.':
            pack.artSurfaceMode==='REST_EXACT_FULL_WHEN_MOVED'?
            ' · Da kín khi kéo · NHÁP.':' · NHÁP.'):
        isPoseAwarePack(pack)?' · 15 lớp x 6 frame RUN6 · NHÁP.':
        isSourceOnlyPack(pack)?' · Chỉ ảnh Idle gốc, CHƯA có da RUN6.':
        isDraftPack()?' · Bản nháp, chưa duyệt.':'');
    sourceNode.style.color=old?'#ffd49c':'#c5ddf5';
  }
  const message = (value,bad=false) => {
    statusNode.textContent = value;
    statusNode.style.color = bad ? '#ffb7a1' :
      modelQuality?.incomplete ? '#ffd49c' : '#bdd7f4';
    ready.textContent = bad ? (pack?'Có lỗi · vẫn giữ model cũ':'Lỗi mở model') :
      modelQuality?.incomplete
        ? Object.keys(pack.parts).length+' mảnh · thiếu '+modelQuality.sparse.length+' đoạn'
        : isSourceOnlyPack(pack) ? 'Idle gốc · chưa skin RUN6'
        : isDraftPack() ? Object.keys(pack.parts).length+' mảnh · da HD nháp'
        : pack ? Object.keys(pack.parts).length+' mảnh · đã sẵn sàng'
          : 'Chưa nạp bộ da';
    ready.style.color = bad ? '#ffb7a1' :
      modelQuality?.incomplete ? '#ffd49c' : pack ? '#a4edc7' : '#f5cda2';
  };
  // The user-local model may contain transparent scraps instead of whole limbs.
  // A valid JSON file is NOT a complete 2D character skin. This gate is
  // diagnostic, not an aesthetic approval or a replacement for owner review.
  function inspectModelCompleteness(decoded, incoming={}) {
    const scale=Number(incoming.sourcePixelsPerNativeUnit) || 1;
    const limbs = /^(?:left|right)(?:Upper|Fore|Thigh|Shin)$/;
    const sparse = [];
    for(const [id,part] of Object.entries(decoded)) {
      if(!limbs.test(id)) continue;
      let painted = 0;
      for(let i=3;i<part.pixels.length;i+=4) {
        if(part.pixels[i]>=128) painted++;
      }
      // Less than ~32 visible source pixels cannot describe a full limb.
      // Threshold is a safety warning only; do not certify larger masks.
      const nativePainted=painted/(scale*scale);
      if(nativePainted < 32) sparse.push({id,painted:Math.round(nativePainted*10)/10});
    }
    return {incomplete:sparse.length>0,sparse};
  }
  function modelWarning() {
    if(!modelQuality?.incomplete)return '';
    const names=modelQuality.sparse.map(x=>
      (labelById[x.id]||x.id)+' ('+x.painted+' px)').join(', ');
    return (isLegacyCutoutPack(pack)?'Đây là bộ da CŨ 72×88, không phải bộ HD. ':'')+
      'Bộ da tách từ Idle THIẾU phần cơ thể: '+names+
      '. Xương vẫn đúng. Kéo thả không thể tái tạo những pixel bị che. '+
      'Cần bộ phận hoàn chỉnh để có hình đẹp.';
  }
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
    // SOURCE_REFERENCE_ONLY always includes the actual unmodified Idle PNG.
    // Older source-only packs without it remain importable but cannot
    // activate the broken per-bone rendering.
    if(value.skinCompatibility==='SOURCE_REFERENCE_ONLY' &&
        !isSafeImage(value.referenceIdleImage))
      throw Error('Thiếu ảnh Idle gốc trong gói đối chiếu');
    const sourceScaleFactor=value.sourcePixelsPerNativeUnit ?? 1;
    if(!Number.isFinite(sourceScaleFactor) || sourceScaleFactor<1 || sourceScaleFactor>16)
      throw Error('Tỷ lệ pixel nguồn HD không hợp lệ');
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
    if(value.skinCompatibility==='ART_FIRST_IDLE_V1' ||
       value.skinCompatibility==='ART_FIRST_NEUTRAL_V1') {
      if(value.artSurfaceMode==='REST_EXACT_SOFT_WARP_V1' &&
         !isSafeImage(value.softSourceImage))
        throw Error('Thiếu ảnh Idle gốc để xem da mềm');
      const ids=['head','torso','shorts','leftUpper','leftFore','leftHand',
        'leftThigh','leftShin','leftFoot','rightUpper','rightFore','rightHand',
        'rightThigh','rightShin','rightFoot'];
      if(keys.length!==15||ids.some(id=>!value.parts[id]))
        throw Error('Idle art-first phải có đủ 15 mảnh đúng danh tính cơ thể');
      if(value.skinCompatibility==='ART_FIRST_NEUTRAL_V1' &&
         value.artSurfaceMode!=='NEUTRAL_COMPLETE_VECTOR_PARTS_V1')
        throw Error('T-pose phải sử dụng 15 mảnh vẽ mới đầy đủ, không cắt từ Idle cũ');
      if(value.artSurfaceMode==='REST_EXACT_FULL_WHEN_MOVED' &&
          keys.some(id=>!isSafeImage(value.parts[id].fullImage)))
        throw Error('Bộ da Idle hoàn chỉnh thiếu ảnh phần cơ thể bị che');
      if(value.artSurfaceMode==='REST_EXACT_JOINT_SAFE_FULL_REVIEW' &&
          keys.some(id=>!isSafeImage(value.parts[id].fullImage) ||
            !isSafeImage(value.parts[id].jointImage)))
        throw Error('Bộ da Idle V3 thiếu lớp nối khớp hoặc ảnh nguồn đầy đủ');
      if(typeof value.workspaceFrameId!=='string' ||
          !/^[A-Za-z0-9_-]{1,100}$/.test(value.workspaceFrameId) ||
          typeof value.modelId!=='string' ||
          !/^[A-Za-z0-9_-]{1,100}$/.test(value.modelId))
        throw Error('Bộ da Idle thiếu ID model/workspace 1 frame');
    }
    if(value.skinCompatibility==='POSE_AWARE_RIG_PARTS_V2') {
      if(value.modelId!==undefined && (typeof value.modelId!=='string' ||
          !/^[A-Za-z0-9_-]{1,100}$/.test(value.modelId)))
        throw Error('ID bộ da không hợp lệ');
      if(!Array.isArray(value.frameRestJoints) || value.frameRestJoints.length!==6 ||
          !Array.isArray(value.frameIds) || value.frameIds.length!==6)
        throw Error('Pack RUN6 thiếu điểm neo riêng cho đủ sáu frame');
      const expected=Object.keys(value.restJoints).sort().join('|');
      for(const joints of value.frameRestJoints) {
        if(!joints || Object.keys(joints).sort().join('|')!==expected ||
            Object.values(joints).some(pos=>!Array.isArray(pos)||pos.length!==2||
              !pos.every(Number.isFinite)))
          throw Error('Khớp RUN6 nguồn không đồng nhất giữa sáu frame');
      }
      for(const [id,part] of Object.entries(value.parts)) {
        if(!Array.isArray(part.frameImages)||part.frameImages.length!==6||
            part.frameImages.some(uri=>!isSafeImage(uri)))
          throw Error('Lớp da RUN6 thiếu ảnh của một frame: '+id);
      }
    }
    for (const restPoint of Object.values(value.restJoints)) {
      if(!Array.isArray(restPoint) || restPoint.length!==2 ||
         !restPoint.every(Number.isFinite))
        throw Error('Sai tọa độ khớp nguồn');
    }
    return true;
  }
  async function decodePack(incoming) {
    validatePack(incoming);
    if(isArtFirstIdlePack(incoming) && !compatibleDocument(incoming,current()))
      throw Error(isNeutralTPosePack(incoming)?
        'Đây là da T-pose 1 frame. Bấm “Mở khung T-pose mới” rồi nạp lại; không áp vào Idle/RUN6.' :
        'Đây là da Idle 1 frame. Hãy bấm “Mở khung Idle 1 frame” trước; không nạp lên RUN6.');
    if(isPoseAwarePack(incoming)){
      const doc=current();
      if(doc.frames.length!==incoming.frameIds.length ||
          doc.frames.some((f,i)=>f.id!==incoming.frameIds[i]))
        throw Error('Pack RUN6 không khớp frame hiện tại. '+
          'Hãy chọn workspace Base Character / run chuẩn trước khi nạp.');
    }
    let decodedReference=null;
    if(isSafeImage(incoming.referenceIdleImage)) {
      decodedReference=new Image();
      decodedReference.src=incoming.referenceIdleImage;
      try { await decodedReference.decode(); }
      catch(err) { throw Error('Ảnh tham chiếu Idle gốc không mở được'); }
      if(decodedReference.naturalWidth!==incoming.canvas[0] ||
         decodedReference.naturalHeight!==incoming.canvas[1])
        throw Error('Ảnh Idle gốc và kích thước canvas không khớp');
    }
    let loadedSoft=null;
    if(isArtFirstIdlePack(incoming) && incoming.artSurfaceMode==='REST_EXACT_SOFT_WARP_V1'){
      if(!window.BeastIdleSoftWarp)throw Error('Chưa tải công cụ da mềm, hãy Ctrl+F5');
      const image=new Image();image.src=incoming.softSourceImage;
      try { await image.decode(); }
      catch(err){throw Error('Không mở được Idle nguồn gốc');}
      loadedSoft=window.BeastIdleSoftWarp.create(image,incoming);
    }
    const entries=Object.entries(incoming.parts);
    message('Đang đọc '+entries.length+' mảnh da. Giữ nguyên trang trong lúc tải...');
    const decoded=await Promise.all(entries.map(async ([id,part])=>{
      const img=new Image();
      img.src=part.image;
      try { await img.decode(); }
      catch(err) { throw Error('Ảnh của mảnh '+(labelById[id]||id)+' không mở được'); }
      const c=document.createElement('canvas');
      c.width=incoming.canvas[0];c.height=incoming.canvas[1];
      const cx=c.getContext('2d',{willReadFrequently:true});
      if(!cx)throw Error('Không lấy được canvas để đọc da');
      cx.drawImage(img,0,0,c.width,c.height);
      const data=cx.getImageData(0,0,c.width,c.height).data;
      let frames=null;
      if(isPoseAwarePack(incoming)){
        frames=await Promise.all(part.frameImages.map(async (uri,i)=>{
          const image=new Image();image.src=uri;
          try { await image.decode(); }
          catch(err){throw Error('Không đọc được da '+id+' frame '+(i+1));}
          if(image.naturalWidth!==incoming.canvas[0] ||
             image.naturalHeight!==incoming.canvas[1])
            throw Error('Da '+id+' frame '+(i+1)+' sai kích thước');
          const layer=document.createElement('canvas');
          layer.width=incoming.canvas[0];layer.height=incoming.canvas[1];
          const cx=layer.getContext('2d',{willReadFrequently:true});
          if(!cx)throw Error('Không mở được canvas da');
          cx.drawImage(image,0,0);
          return {img:image,width:layer.width,height:layer.height,
            pixels:cx.getImageData(0,0,layer.width,layer.height).data};
        }));
      }
      let full=null;
      if(isArtFirstIdlePack(incoming) && part.fullImage) {
        const fullImg=new Image();fullImg.src=part.fullImage;
        try { await fullImg.decode(); }
        catch(err) { throw Error('Không đọc được da đầy đủ của '+id); }
        if(fullImg.naturalWidth!==incoming.canvas[0] ||
           fullImg.naturalHeight!==incoming.canvas[1])
          throw Error('Da đầy đủ '+id+' sai kích thước so với Idle gốc');
        const fc=document.createElement('canvas');
        fc.width=incoming.canvas[0];fc.height=incoming.canvas[1];
        const fx=fc.getContext('2d',{willReadFrequently:true});
        if(!fx)throw Error('Không tạo được canvas giải mã da đầy đủ');
        fx.drawImage(fullImg,0,0);
        full={img:fullImg,pixels:fx.getImageData(0,0,fc.width,fc.height).data,
          width:fc.width,height:fc.height};
      }
      let joint=null;
      if(isArtFirstIdlePack(incoming) && part.jointImage) {
        const jointImg=new Image();jointImg.src=part.jointImage;
        try { await jointImg.decode(); }
        catch(err) { throw Error('Không đọc được da nối khớp của '+id); }
        if(jointImg.naturalWidth!==incoming.canvas[0] ||
           jointImg.naturalHeight!==incoming.canvas[1])
          throw Error('Da nối khớp '+id+' sai kích thước');
        const jc=document.createElement('canvas');jc.width=incoming.canvas[0];jc.height=incoming.canvas[1];
        const jx=jc.getContext('2d',{willReadFrequently:true});
        if(!jx)throw Error('Không đọc được alpha của da nối khớp');
        jx.drawImage(jointImg,0,0);
        joint={img:jointImg,pixels:jx.getImageData(0,0,jc.width,jc.height).data,
          width:jc.width,height:jc.height};
      }
      return [id,{img,pixels:data,width:c.width,height:c.height,frames,full,joint}];
    }));
    // Never expose an empty selection or half-loaded model to the editor.
    const rebuilt=Object.fromEntries(decoded);
    const audit=inspectModelCompleteness(rebuilt,incoming);
    if(isPoseAwarePack(incoming)){
      for(let i=0;i<6;i++){
        const layers=Object.fromEntries(Object.entries(rebuilt).map(
          ([id,p])=>[id,p.frames[i]]));
        const q=inspectModelCompleteness(layers,incoming);
        if(q.incomplete)throw Error('Da frame '+(i+1)+' thiếu hình: '+
          q.sparse.map(x=>x.id).join(', '));
      }
    }
    pack=incoming;cache=rebuilt;modelQuality=audit;warningAcknowledged=false;
    softEngine=loadedSoft;softToggle.checked=!!loadedSoft;softWrap.hidden=!loadedSoft;
    fullPreview.checked=false;
    fullPreviewWrap.hidden=!(isArtFirstIdlePack(pack) &&
      ['REST_EXACT_FULL_WHEN_MOVED','REST_EXACT_JOINT_SAFE_FULL_REVIEW',
       'REST_EXACT_SOFT_WARP_V1'].includes(pack.artSurfaceMode));
    referenceImage=decodedReference;referenceVisible=false;legacyCached=false;
    referenceWarning.hidden=!isSourceOnlyPack(incoming);
    updateModelIdentity();
    partSelect.replaceChildren();
    for(const id of Object.keys(pack.parts)) {
      const o=document.createElement('option');o.value=id;
      o.textContent=labelById[id]||id;
      partSelect.append(o);
    }
    partSelect.disabled=false;
    if(!pack.parts[selected])selected=Object.keys(pack.parts)[0];
    partSelect.value=selected;
    for(const id of ['skinPartRotate','skinPartScale','skinResetPart',
        'skinExportPNG','skinExportAtlas','skinExportJSON'])$(id).disabled=false;
    if(isSourceOnlyPack(incoming)) {
      partSelect.disabled=true;
      for(const id of ['skinPartRotate','skinPartScale','skinResetPart',
          'skinExportPNG','skinExportAtlas'])$(id).disabled=true;
      toggle.textContent=referenceImage?'🖼 Đối chiếu Idle gốc':'⚠ Cần nguồn Idle gốc';
      message(referenceImage ?
        '15 mảnh chỉ là SOURCE Idle. Dùng ảnh Idle nguyên gốc để đối chiếu xương; KHÔNG gắn RUN6/không xuất sprite.' :
        'Gói da này chưa có ảnh Idle nguyên gốc. Chọn lại file JSON “DOI_CHIEU_REFERENCE_ONLY”.',!referenceImage);
      ready.textContent='Idle gốc · chưa skin RUN6';
      ready.style.color='#ffd49c';
    } else if(audit.incomplete) {
      message(modelWarning(),true);
      ready.textContent=decoded.length+' mảnh · thiếu '+audit.sparse.length+' đoạn';
      ready.style.color='#ffd49c';
      toggle.textContent='⚠ Xem da lỗi (nháp)';
    } else if(isDraftPack()) {
      toggle.textContent=isNeutralTPosePack(pack)?'🎨 Xem da T-pose 15 mảnh (nháp)':
        isArtFirstIdlePack(pack)?'🎨 Xem da Idle 15 mảnh (nháp)':
        isPoseAwarePack(pack)?'🎨 Xem da RUN6 (nháp)':'⚠ Xem da HD (nháp)';
      message(isNeutralTPosePack(pack)?
        'Đã nạp 15 phần cơ thể vẽ mới ở T-pose chính diện. Khớp đã đặt theo hình thể; '+
        'chọn tay hoặc chân rồi kéo điểm vàng. Chưa tạo hoạt ảnh, chưa duyệt da.' :
        isArtFirstIdlePack(pack)?
        'Đã nạp 15 mảnh Idle gốc cho 1 frame. Chọn mảnh tay/chân và kéo khớp vàng. '+
        'Không làm RUN6. Phần bị che vẫn chờ duyệt.' :
        isPoseAwarePack(pack)?
        'Đã nạp đủ 15 lớp x 6 frame. Mỗi model giữ hiệu chỉnh da riêng; '+
        'kéo chân/tay không làm phình chiều ngang. Bấm 🎨 Xem da RUN6 (nháp) '+
        'để kiểm tra, art chưa được duyệt.' :
        'Đã nạp '+decoded.length+
        ' mảnh nguồn HD, nhưng hình thể/khớp chưa được chủ dự án duyệt. '+
        'Giữ xương; bấm ⚠ Xem da HD (nháp) nếu muốn tự kiểm tra.');
    } else {
      message('Đã nạp '+decoded.length+' mảnh. Dùng 🎨 chỉnh da, sau đó chọn tay/chân để kéo.');
    }
    draw();
  }
  // A correction from a previous V4/Idle pack must never distort newly
  // imported V5 art. Persist pose-aware corrections under this pack's key;
  // legacy non-pose packs continue using their old skinParts entries.
  const activePackKey = () => String(pack?.modelId || pack?.status || 'run6-v2');
  function partAdjust(frame,id) {
    const a=isModelScopedPack(pack) ?
      frame.skinPartModels?.[activePackKey()]?.[id] || {} : frame.skinParts?.[id] || {};
    return {dx:Number(a.dx)||0,dy:Number(a.dy)||0,
      rotation:Number(a.rotation)||0,scale:Number(a.scale)||1};
  }
  function savePartAdjust(frame,id,a) {
    if(isModelScopedPack(pack)) {
      frame.skinPartModels ||= {};
      frame.skinPartModels[activePackKey()] ||= {};
      frame.skinPartModels[activePackKey()][id]=a;
    } else {
      frame.skinParts ||= {};
      frame.skinParts[id]=a;
    }
  }
  function clearPartAdjust(frame,id) {
    if(isModelScopedPack(pack)) {
      const edits=frame.skinPartModels?.[activePackKey()];
      if(edits)delete edits[id];
    } else if(frame.skinParts)delete frame.skinParts[id];
  }
  function transform(id,frame,doc,index=doc.frames.indexOf(frame)) {
    const def=pack.parts[id], rest=isPoseAwarePack(pack)?
      pack.frameRestJoints[index]:pack.restJoints;
    const first=def.bone[0],second=def.bone[1];
    const from=rest[first]; const to=frame.positions[first];
    if(!to)return null;
    let angle=0,ratio=1/sourceScale(),restAngle=0;
    if(second && rest[second] && frame.positions[second]) {
      const oldVec=[rest[second][0]-from[0],rest[second][1]-from[1]];
      const newVec=[frame.positions[second][0]-to[0],frame.positions[second][1]-to[1]];
      const oldSize=Math.hypot(...oldVec),newSize=Math.hypot(...newVec);
      if(oldSize>0.5 && newSize>0.01){
        restAngle=Math.atan2(oldVec[1],oldVec[0]);
        angle=Math.atan2(newVec[1],newVec[0])-restAngle;
        // Hi-res (e.g. 362px) needs < 0.25 for the exact 80px viewport.
        ratio=clamp(newSize/oldSize,sourceScale()>1?0.035:0.25,3.5);
      }
    } else if(first==='head' && frame.positions.neck && rest.neck) {
      angle=Math.atan2(frame.positions.head[1]-frame.positions.neck[1],
          frame.positions.head[0]-frame.positions.neck[0])-
        Math.atan2(rest.head[1]-rest.neck[1],rest.head[0]-rest.neck[0]);
    }
    const a=partAdjust(frame,id);
    // For pose-aware art, stretch along bone length while preserving
    // its anatomical thickness. No more globally fattening shins/arms.
    const crossRatio=(isModelScopedPack(pack)?1/sourceScale():ratio)*a.scale;
    return {from,to,angle:angle+a.rotation*Math.PI/180,ratio:ratio*a.scale,
      crossRatio,restAngle,dx:a.dx,dy:a.dy,z:def.z};
  }
  function applyPartTransform(ctx,t) {
    ctx.translate(t.to[0]+t.dx,t.to[1]+t.dy);
    ctx.rotate(t.angle);
    ctx.rotate(t.restAngle);
    ctx.scale(t.ratio,t.crossRatio);
    ctx.rotate(-t.restAngle);
    ctx.translate(-t.from[0],-t.from[1]);
  }
  function inversePoint(p,t) {
    const x=p[0]-t.to[0]-t.dx,y=p[1]-t.to[1]-t.dy;
    const c=Math.cos(t.angle),s=Math.sin(t.angle);
    const alongX=c*x+s*y,alongY=-s*x+c*y;
    const cr=Math.cos(t.restAngle),sr=Math.sin(t.restAngle);
    const u=(cr*alongX+sr*alongY)/(t.ratio||1);
    const v=(-sr*alongX+cr*alongY)/(t.crossRatio||1);
    return [t.from[0]+cr*u-sr*v,t.from[1]+sr*u+cr*v];
  }
  function ordered(frame,doc,index=doc.frames.indexOf(frame)) {
    return Object.keys(pack.parts).map((id,i)=>{
      const t=transform(id,frame,doc,index);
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
    if(highlights && selected && cache[selected]) {
      const e=list.find(x=>x.id===selected);
      if(e){
        const pos=[e.t.to[0]+e.t.dx,e.t.to[1]+e.t.dy];
        output.append(q('circle',{cx:pos[0],cy:pos[1],r:2.1,fill:'none',
          stroke:'#ffe95d','stroke-width':'.65','stroke-dasharray':'1.1 .7'}));
        output.append(q('path',{d:'M'+(pos[0]-3)+' '+pos[1]+'h6 M'+pos[0]+' '+(pos[1]-3)+'v6',
          fill:'none',stroke:'#ffe95d','stroke-width':'.3'}));
      }
    }
    return output;
  }
  // Neutral Idle is ALWAYS identical to its approved source at rest.
  // Edited bones use the complete separately painted surface rather than
  // the old source-visible cutouts. This does NOT constitute art approval.
  function useFullIdleGeometry(frame,doc) {
    if(!isArtFirstIdlePack(pack) ||
       !['REST_EXACT_FULL_WHEN_MOVED','REST_EXACT_JOINT_SAFE_FULL_REVIEW',
         'REST_EXACT_SOFT_WARP_V1'].includes(pack.artSurfaceMode))return false;
    if(fullPreview.checked)return true;
    const scale=sourceScale();
    const shifted=Object.entries(pack.restJoints).some(([id,rest])=>{
      const now=frame.positions[id];
      return !now || Math.hypot(now[0]-rest[0]/scale,
        now[1]-rest[1]/scale)>0.15;
    });
    if(shifted)return true;
    const edits=frame.skinPartModels?.[activePackKey()] || {};
    return Object.values(edits).some(a=>Math.abs(Number(a.dx)||0)>0.05 ||
      Math.abs(Number(a.dy)||0)>0.05 ||
      Math.abs(Number(a.rotation)||0)>0.05 ||
      Math.abs((Number(a.scale)||1)-1)>0.005);
  }
  function imageForPart(id,frame,doc,index=doc.frames.indexOf(frame)) {
    const item=isPoseAwarePack(pack)?cache[id]?.frames?.[index]:cache[id];
    if(isArtFirstIdlePack(pack) && item?.full) {
      if(fullPreview.checked)return item.full;
      if(useFullIdleGeometry(frame,doc))return item.joint||item.full;
    }
    return item;
  }
  // Original one-frame Idle image is deformed continuously for owner preview,
  // while the 15 independent source PNGs remain editable when this is off.
  function softActive(frame,doc){
    if(!softEngine || !softToggle.checked || fullPreview.checked ||
      modeSelect.value!=='pose' || !compatibleDocument(pack,doc))return false;
    const edits=frame.skinPartModels?.[activePackKey()]||{};
    return !Object.values(edits).some(a=>
      Math.abs(Number(a.dx)||0)>.01 || Math.abs(Number(a.dy)||0)>.01 ||
      Math.abs(Number(a.rotation)||0)>.01 ||
      Math.abs((Number(a.scale)||1)-1)>.001);
  }
  function paintParts(frame,doc) {
    const ctx=paint.getContext('2d');
    if(!ctx)throw Error('Trình duyệt không hỗ trợ Canvas2D');
    ctx.setTransform(paint.width/80,0,0,paint.height/80,0,0);
    ctx.clearRect(0,0,80,80);
    if(softActive(frame,doc)){
      ctx.drawImage(softEngine.render(frame),0,0,80,80);
      return;
    }
    const index=doc.frames.indexOf(frame);
    for(const {id,t} of ordered(frame,doc,index)){
      const asset=imageForPart(id,frame,doc,index);
      if(!asset)continue;
      ctx.save();
      applyPartTransform(ctx,t);
      ctx.drawImage(asset.img,0,0,pack.canvas[0],pack.canvas[1]);
      ctx.restore();
    }
  }
  function paintReferenceImage() {
    if(!referenceVisible || !referenceImage)return;
    const ctx=paint.getContext('2d');
    if(!ctx)return;
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,paint.width,paint.height);
    // Original source pixels are unchanged; 70% opacity keeps skeleton
    // joints readable. This is NOT a run-pose artwork render.
    ctx.globalAlpha=.70;
    ctx.drawImage(referenceImage,0,0,paint.width,paint.height);
    ctx.globalAlpha=1;
  }
  function toggleIdleReference(show) {
    referenceVisible=!!show && !!referenceImage;
    enabled=false;drag=null;
    canvas.style.display='none';
    paint.style.display=referenceVisible?'block':'none';
    stage.style.opacity='1';
    stage.style.pointerEvents='auto';
    toggle.textContent=referenceVisible?'🦴 Chỉ xem xương':'🖼 Đối chiếu Idle gốc';
    $('skinModePanel').classList.remove('skin-active');
    if(referenceVisible)paintReferenceImage();
    return referenceVisible;
  }
  function draw(doc=current()) {
    if(referenceVisible){paintReferenceImage();return;}
    if(!enabled || !pack)return;
    if(!compatibleDocument(pack,doc)){
      setMode(false);
      message('Đã đổi workspace. Bộ da khác đã được ẩn để không làm méo hình.',true);
      return;
    }
    const frame=info(doc);
    if(!frame) return;
    paintParts(frame,doc);
    // Transparent SVG hit area enables grabbing even when the skin has holes.
    canvas.replaceChildren(q('rect',{x:0,y:0,width:80,height:80,
      fill:'transparent','pointer-events':'all'}),artLayer(frame,doc,true));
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
    const useSoft=softActive(frame,doc);
    const softPoint=useSoft?softEngine.inverse(
      p[0]*sourceScale(),p[1]*sourceScale(),frame):null;
    for(const e of list){
      const src=useSoft?softPoint:inversePoint(p,e.t);
      const im=useSoft?cache[e.id]:imageForPart(e.id,frame,doc);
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
      const old=partAdjust(state.baseFrame,state.id);
      savePartAdjust(f,state.id,
        {...old,dx:round(old.dx+delta[0]),dy:round(old.dy+delta[1])});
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
    // If owner chose a particular limb in dropdown, its yellow pivot wins
    // against an unrelated front-overlapping shorts/arm mask.
    let target=null;
    if(pack.parts[selected]){
      const t=transform(selected,frame,base);
      if(t && Math.hypot(p[0]-t.to[0]-t.dx,p[1]-t.to[1]-t.dy)<3)target=selected;
    }
    if(!target)target=selectAt(p,frame,base);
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
    if(on && pack && !compatibleDocument(pack,current())) {
      message('Model không thuộc workspace hiện tại. Chọn T-pose mới, Idle hoặc RUN6 phù hợp.',true);
      return false;
    }
    if(on && isSourceOnlyPack(pack)) {
      if(!referenceImage) {
        message('Model hiện tại thiếu ảnh nguồn gốc; nạp JSON đối chiếu Idle mới.',true);
        return false;
      }
      const visible=toggleIdleReference(!referenceVisible);
      message(visible?'Đang xem Idle gốc (không biến dạng theo RUN). Kéo khớp xương để căn chỉnh.' :
        'Đã ẩn Idle tham chiếu. Chỉ hiển thị xương RUN6.');
      ready.textContent='Idle gốc · chưa skin RUN6';
      return true;
    }
    if(on && !pack) {
      // Do NOT hide/fade the skeleton until every part image is decoded.
      message('Chưa có hình da để kéo. Nạp JSON 15 mảnh tương ứng với workspace ở trên.',true);
      return false;
    }
    enabled=!!on;
    referenceVisible=false;
    if(!enabled){
      const cx=paint.getContext('2d');
      if(cx){cx.setTransform(1,0,0,1,0,0);cx.clearRect(0,0,paint.width,paint.height);}
      canvas.replaceChildren();
    }
    canvas.style.display=enabled?'block':'none';
    paint.style.display=enabled?'block':'none';
    stage.style.pointerEvents=enabled?'none':'auto';
    stage.style.opacity=enabled?(showRig.checked?'.18':'.05'):'1';
    toggle.textContent=enabled?'🦴 Về xương' :
      modelQuality?.incomplete?'⚠ Xem da lỗi (nháp)':
      isNeutralTPosePack(pack)?'🎨 Xem da T-pose 15 mảnh (nháp)':
      isArtFirstIdlePack(pack)?'🎨 Xem da Idle 15 mảnh (nháp)':
      isPoseAwarePack(pack)?'🎨 Xem da RUN6 (nháp)':
      isDraftPack()?'⚠ Xem da HD (nháp)':'🎨 Bật chỉnh da';
    $('skinModePanel').classList.toggle('skin-active',enabled);
    if(enabled){
      draw();
      // The tool panel owns an independent scrollbar; show the relevant controls.
      $('skinModePanel').scrollIntoView({behavior:'smooth',block:'start'});
    }
    return true;
  }
  function partChange(k,value) {
    if(!pack||!pack.parts[selected])return;
    const doc=current(),frame=info(doc);
    const a=partAdjust(frame,selected);
    if(k==='rotation')a.rotation=Number(value);
    if(k==='scale')a.scale=Number(value);
    savePartAdjust(frame,selected,a);
    doc.review='POSES_NOT_YET_OWNER_APPROVED';
    commit(doc);
  }
  function download(name,blob) {
    const a=document.createElement('a');const url=URL.createObjectURL(blob);
    a.href=url;a.download=name;a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  async function rasterize(doc,index,px=80) {
    // Draw the already-decoded PRIVATE cutouts directly to Canvas2D.
    // SVG-as-image often drops nested <image href=data:...> resources on export.
    const frame=doc.frames[index],c=document.createElement('canvas');
    c.width=px;c.height=px;
    const ctx=c.getContext('2d');ctx.scale(px/80,px/80);
    if(softActive(frame,doc)){
      ctx.drawImage(softEngine.render(frame),0,0,80,80);
      return c;
    }
    for(const item of ordered(frame,doc,index)) {
      const {t,id}=item;
      const asset=imageForPart(id,frame,doc,index);
      if(!asset)throw Error('Chưa có da frame '+(index+1)+': '+id);
      ctx.save();
      applyPartTransform(ctx,t);
      ctx.drawImage(asset.img,0,0,pack.canvas[0],pack.canvas[1]);
      ctx.restore();
    }
    return c;
  }
  function canvasBlob(c) {
    return new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('Không xuất được PNG')),'image/png'));
  }
  async function exportPNG(all=false) {
    if(!pack)return message('Hãy tải model da trước khi xuất ảnh.',true);
    if(isSourceOnlyPack(pack))
      return message('Chưa thể xuất ảnh RUN6: bộ này chỉ có Idle gốc, chưa có lớp da gắn khớp hoàn chỉnh.',true);
    if(!compatibleDocument(pack,current()))
      return message('Sai workspace, không xuất PNG từ bộ da không phù hợp.',true);
    if((modelQuality?.incomplete || isDraftPack()) && !confirm(
      modelQuality?.incomplete ?
      'Bộ da đang thiếu '+modelQuality.sparse.length+
      ' đoạn tay/chân. Chỉ xuất PNG NHÁP lỗi để đối chiếu, không dùng trong game. Tiếp tục?' :
      'Model da HD còn là bản nháp, chưa duyệt hình thể/khớp. Chỉ xuất để xem, KHÔNG dùng trong game. Tiếp tục?')) return;
    try {
      const doc=current();
      if(!all) {
        const c=await rasterize(doc,activeIndex());
        download('beast-skin-frame-'+(activeIndex()+1)+
          (modelQuality?.incomplete?'-DRAFT_INCOMPLETE':isDraftPack()?'-DRAFT_UNAPPROVED':'')+'.png',await canvasBlob(c));
      }else {
        const atlas=document.createElement('canvas');
        atlas.width=doc.frames.length*80;atlas.height=80;
        const ctx=atlas.getContext('2d');
        for(let i=0;i<doc.frames.length;i++)ctx.drawImage(await rasterize(doc,i),i*80,0);
        download('beast-skin-atlas-'+doc.frames.length+'x80'+
          (modelQuality?.incomplete?'-DRAFT_INCOMPLETE':isDraftPack()?'-DRAFT_UNAPPROVED':'')+'.png',await canvasBlob(atlas));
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
      selectedFileName=f.name.slice(0,140);
      updateModelIdentity();
      try{localStorage.setItem(PACK_KEY,JSON.stringify(data));}
      catch(err){message('Da đã mở, nhưng trình duyệt thiếu dung lượng để nhớ file sau khi tải lại.',true);}
      if(isSourceOnlyPack(pack)) {
        setMode(false);
        toggleIdleReference(!!referenceImage);
        message(referenceImage ?
          'Đã mở Idle gốc để đối chiếu. Hình gốc giữ nguyên, ông vẫn kéo các khớp xương được. CHƯA có da RUN6.' :
          'Gói da cũ thiếu ảnh Idle gốc. Nạp bản JSON đối chiếu mới.',!referenceImage);
        ready.textContent='Idle gốc · chưa skin RUN6';
      } else if(modelQuality?.incomplete || isDraftPack()) {
        // Never auto-hide the accurate skeleton for incomplete or unapproved body art.
        setMode(false);
        if(modelQuality?.incomplete) {
          message(modelWarning(),true);
          ready.textContent=Object.keys(pack.parts).length+' mảnh · thiếu '+
            modelQuality.sparse.length+' đoạn';
        } else {
          message(isPoseAwarePack(pack)?
            'Đã nạp 15 lớp x 6 frame. Bấm 🎨 Xem da RUN6 (nháp) để kéo khớp ngay trên nhân vật.' :
            'Nguồn da HD đang ở trạng thái NHÁP. Bấm ⚠ xem da để tự kiểm tra.');
          ready.textContent=Object.keys(pack.parts).length+' mảnh · da HD nháp';
        }
        ready.style.color='#ffd49c';
      } else setMode(true);
    }catch(e){
      message('Không mở được model da: '+e.message+'. Hãy chọn lại file JSON đúng.',true);
      if(!pack)setMode(false);
    }finally {
      // Allows reselecting the SAME file after a parse/decode failure.
      fileInput.value='';
    }
  });
  // Remove only this local skin asset; never change Skeleton Studio motions.
  $('skinOpenIdleWorkspace').addEventListener('click',()=>{
    const sel=$('agentEntry'),id='beast-arena/base-character/idle-art-first';
    if(!sel || !Array.from(sel.options).some(o=>o.value===id))
      return message('Danh mục chưa có Idle art-first. Mở Workspace AI và Làm mới.',true);
    sel.value=id;
    sel.dispatchEvent(new Event('change',{bubbles:true}));
    $('agentOpen').click(); // existing explicit confirmation; keeps all other clips
  });
  $('skinOpenNeutralWorkspace').addEventListener('click',()=>{
    const sel=$('agentEntry'),id='beast-arena/base-character/neutral-tpose';
    if(!sel || !Array.from(sel.options).some(o=>o.value===id))
      return message('Chưa đồng bộ khung T-pose. Mở Workspace AI và bấm Làm mới.',true);
    sel.value=id;
    sel.dispatchEvent(new Event('change',{bubbles:true}));
    $('agentOpen').click(); // existing confirmation and separate library clip
  });
  replaceBtn.addEventListener('click',()=>fileInput.click());
  clearBtn.addEventListener('click',()=>{
    if(!pack && !legacyCached)return;
    if(!confirm('Gỡ bộ da đang lưu trên trình duyệt này? '+
      'Các Project, Character, Animation và khớp xương sẽ được giữ nguyên.'))return;
    try{localStorage.removeItem(PACK_KEY);}
    catch(err){return message('Không thể gỡ model đã lưu: '+err.message,true);}
    pack=null;cache={};modelQuality=null;warningAcknowledged=false;
    softEngine=null;softToggle.checked=false;softWrap.hidden=true;
    fullPreview.checked=false;fullPreviewWrap.hidden=true;
    referenceImage=null;referenceVisible=false;referenceWarning.hidden=true;
    legacyCached=false;selectedFileName='';drag=null;
    setMode(false);
    partSelect.replaceChildren();partSelect.disabled=true;
    for(const id of ['skinPartRotate','skinPartScale','skinResetPart',
        'skinExportPNG','skinExportAtlas','skinExportJSON'])$(id).disabled=true;
    updateModelIdentity();
    message('Đã gỡ bộ da lưu cục bộ. Khung xương và tất cả frame vẫn nguyên. '+
      'Bấm “Nạp bộ da HD mới” để chọn JSON 362×362.');
  });
  toggle.addEventListener('click',()=>{
    if(!pack){
      message('Bước 1: chọn file bộ da JSON. Chỉ khi tải đủ 15 mảnh mới bật chế độ da.');
      fileInput.click();
      return;
    }
    if(isSourceOnlyPack(pack)){
      setMode(true);
      return;
    }
    if(!enabled && (modelQuality?.incomplete || isDraftPack()) && !warningAcknowledged) {
      const ok=confirm(modelQuality?.incomplete ?
        'BỘ DA CHƯA ĐỦ HÌNH\n'+modelWarning()+
        '\n\nChỉ xem bản nháp lỗi để kiểm tra (không phải art dùng trong game)?' :
        'BỘ DA HD CHƯA ĐƯỢC DUYỆT. Đây là model thử ghép phần cơ thể từ Idle gốc.'+
        '\n\nChỉ xem thử và tự chỉnh, KHÔNG sử dụng làm art trong game?');
      if(!ok)return;
      warningAcknowledged=true;
    }
    setMode(!enabled);
  });
  partSelect.addEventListener('change',()=>{selected=partSelect.value;draw();});
  modeSelect.addEventListener('change',()=>{draw();message(modeSelect.value==='pose'?
    'Kéo chân/tay để sửa tọa độ khớp (chân trụ được giữ khóa).':
    'Kéo mảnh da để sửa vị trí art mà không đổi khớp.');});
  rotate.addEventListener('change',()=>partChange('rotation',rotate.value));
  scale.addEventListener('change',()=>partChange('scale',scale.value));
  $('skinResetPart').onclick=()=>{
    const doc=current(),f=info(doc);
    clearPartAdjust(f,selected);
    commit(doc);
  };
  $('skinExportPNG').onclick=()=>exportPNG(false);
  $('skinExportAtlas').onclick=()=>exportPNG(true);
  $('skinExportJSON').onclick=()=>download('beast-skin-adjusted-motion.json',
    new Blob([JSON.stringify(current(),null,2)],{type:'application/json'}));
  softToggle.addEventListener('change',()=>{
    draw();message(softToggle.checked?
      'Da mềm Idle gốc: chỉ là PREVIEW thử kéo khớp, chưa phải sprite đã duyệt.' :
      'Đã chuyển về 15 lớp da để sửa từng bộ phận.');
  });
  fullPreview.addEventListener('change',()=>{
    draw();
    if(isArtFirstIdlePack(pack))message(fullPreview.checked?
      'Đang xem 15 bề mặt thô, có thể tràn ngoài người. Chỉ để kiểm tra SỬA NGUỒN, không dùng làm sprite.' :
      'Đã về da Idle chuẩn. Khi kéo khớp Studio dùng lớp nối an toàn V3; mọi art vẫn là NHÁP.');
  });
  showRig.addEventListener('change',()=>{if(referenceVisible){paintReferenceImage();return;}setMode(enabled);draw();});
  canvas.addEventListener('pointerdown',mouseDown);
  canvas.addEventListener('pointermove',mouseMove);
  canvas.addEventListener('pointerup',mouseUp);
  canvas.addEventListener('pointercancel',mouseUp);
  window.addEventListener('beast:studio-render',()=>{if(!drag)draw();});
  partSelect.disabled=true;
  for(const id of ['skinPartRotate','skinPartScale','skinResetPart',
      'skinExportPNG','skinExportAtlas','skinExportJSON'])$(id).disabled=true;
  setMode(false);
  try {
    const old=localStorage.getItem(PACK_KEY);
    if(old) {
      const remembered=JSON.parse(old);
      if(isLegacyCutoutPack(remembered)) {
        // Keep old pixels in localStorage until owner replaces/clears;
        // refuse auto-activation, leaving all pose data untouched.
        legacyCached=true;updateModelIdentity();setMode(false);
        message('Trình duyệt còn nhớ bộ da cũ 72×88, đã tạm ngưng dùng. '+
          'Bấm “Nạp bộ da HD mới” và chọn JSON 362×362 từ gói mới.');
        ready.textContent='Da cũ 72×88 · cần thay';ready.style.color='#ffd49c';
      } else decodePack(remembered).then(()=>{
      if(isSourceOnlyPack(pack)) {
        setMode(false);
        toggleIdleReference(!!referenceImage);
        message(referenceImage ?
          'Đã mở lại ảnh Idle gốc (không biến dạng). Khớp RUN6 vẫn chỉnh được.' :
          'Đang lưu model thiếu ảnh Idle chuẩn. Hãy chọn JSON đối chiếu mới.',!referenceImage);
        ready.textContent='Idle gốc · chưa skin RUN6';
      } else if(modelQuality?.incomplete || isDraftPack()) {
        setMode(false);
        message(modelQuality?.incomplete ?
          'Đã tìm thấy model cũ trên máy. '+modelWarning() :
          (isArtFirstIdlePack(pack)?
            'Đã khôi phục Idle art-first 15 mảnh. Xem da Idle để kéo khớp.' :
           isPoseAwarePack(pack)?
            'Đã khôi phục 15 lớp da x 6 frame. Bấm 🎨 Xem da RUN6 (nháp) để kéo khớp.' :
            'Đã tìm thấy bộ da HD nháp. Bấm ⚠ Xem da HD (nháp) nếu muốn tự kiểm tra.'));
        ready.textContent=Object.keys(pack.parts).length+
          (modelQuality?.incomplete?' mảnh · thiếu '+modelQuality.sparse.length+' đoạn':' mảnh · da HD nháp');
        ready.style.color='#ffd49c';
      } else message('Đã tìm thấy '+Object.keys(pack.parts).length+
        ' mảnh lưu trên máy. Bấm 🎨 Bật chỉnh da để kéo.');
      }).catch(e=>message('Model lưu trước đó không mở được: '+e.message,true));
    } else updateModelIdentity();
  } catch(e){message('Model da lưu trước đó không đọc được. Chọn JSON HD mới.',true);}
})();
