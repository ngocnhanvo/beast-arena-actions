/* PUBLIC structural regression only: no PRIVATE Idle art or game source.
   Execute the exact validatePack() function shipped in skin-adjust.js. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');

const src = fs.readFileSync('static/skeleton-studio/skin-adjust.js','utf8');
const start = src.indexOf('  function validatePack(value) {');
const end = src.indexOf('  async function decodePack(incoming) {',start);
assert.ok(start>=0 && end>start,'Cannot extract the deployed pack validator');
const validatorSource = src.slice(start,end);
// This pure function only references the supplied isSafeImage helper.
// No document, network, user asset, or localStorage access is needed.
const validatePack = new Function('isSafeImage',validatorSource+'\nreturn validatePack;')(
  uri => typeof uri==='string' && uri.startsWith('data:image/') &&
    uri.includes(';base64,') && uri.length<900000 && !uri.includes('<')
);
const sample = {
  schema:'beast-arena/local-skin-parts-pack-v1',
  canvas:[72,88],
  restJoints:{hip:[40,58],neck:[39,38],rightShoulder:[45,42]},
  parts:{rightUpper:{
    bone:['rightShoulder','neck'],
    z:2,
    image:'data:image/png;base64,AA=='
  }}
};
assert.equal(validatePack(sample),true,'Realistic 1-part model must validate');
assert.throws(()=>validatePack({...sample,restJoints:{...sample.restJoints,hip:[NaN,58]}}),
  /Sai tọa độ khớp nguồn/,
  'Non-finite joint coordinates must fail validation');
assert.throws(()=>validatePack({...sample,parts:{bad:{
  ...sample.parts.rightUpper,bone:['missingJoint','neck']
}}}),/Bộ phận không hợp lệ/);
assert.throws(()=>validatePack({...sample,parts:{rightUpper:{
  ...sample.parts.rightUpper,image:'javascript:alert(1)'
}}}),/Bộ phận không hợp lệ/);
if(process.env.SKIN_PACK_LOCAL_PATH) {
  const userPack=JSON.parse(fs.readFileSync(process.env.SKIN_PACK_LOCAL_PATH,'utf8'));
  assert.equal(validatePack(userPack),true,'User-provided 15-part pack validation must pass');
  console.log('SKIN_PACK_USER_SOURCE_PASS parts='+Object.keys(userPack.parts).length);
}
// This is NOT a visual test: it only prevents an incomplete source mask from
// silently being accepted as a usable finished limb. Synthetic PUBLIC pixels.
const qualityStart=src.indexOf('  function inspectModelCompleteness(decoded, incoming={}) {');
const qualityEnd=src.indexOf('  function modelWarning() {',qualityStart);
assert.ok(qualityStart>=0 && qualityEnd>qualityStart,'Missing model completeness gate');
const inspectModelCompleteness = new Function(
  src.slice(qualityStart,qualityEnd)+'\nreturn inspectModelCompleteness;'
)();
const withOpaquePixels = count => {
  const pixels=new Uint8ClampedArray(80*80*4);
  for(let i=0;i<count;i++)pixels[i*4+3]=255;
  return {pixels};
};
const incomplete=inspectModelCompleteness({
  head:withOpaquePixels(5),leftShin:withOpaquePixels(4),
  rightShin:withOpaquePixels(5),leftUpper:withOpaquePixels(108)
});
assert.equal(incomplete.incomplete,true);
assert.deepEqual(incomplete.sparse.map(x=>x.id),['leftShin','rightShin']);
const complete=inspectModelCompleteness({
  leftShin:withOpaquePixels(75),rightFore:withOpaquePixels(80)
});
assert.equal(complete.incomplete,false);
assert.equal(complete.sparse.length,0);
// A high-resolution source is measured in native 80px units, not raw 362px.
const hdIncomplete=inspectModelCompleteness({
  leftShin:withOpaquePixels(100)
},{sourcePixelsPerNativeUnit:362/80});
assert.equal(hdIncomplete.incomplete,true,'Hi-res sparse masks must not bypass quality warning');
assert.equal(hdIncomplete.sparse[0].id,'leftShin');
assert.equal(validatePack({...sample,sourcePixelsPerNativeUnit:362/80}),true);
const oldStart=src.indexOf('  function isLegacyCutoutPack(value) {');
const oldEnd=src.indexOf('  function updateModelIdentity() {',oldStart);
assert.ok(oldStart>=0&&oldEnd>oldStart,'Missing old-pack cache recognizer');
const isLegacyCutoutPack=new Function(src.slice(oldStart,oldEnd)+'\nreturn isLegacyCutoutPack;')();
const oldModel={canvas:[72,88],status:'DRAFT_ART_FAIL_NOT_PRODUCTION',
  parts:Object.fromEntries(Array.from({length:15},(_,i)=>['p'+i,{}]))};
assert.equal(isLegacyCutoutPack(oldModel),true);
assert.equal(isLegacyCutoutPack({...oldModel,canvas:[362,362]}),false);
assert.equal(isLegacyCutoutPack({...oldModel,status:'DRAFT_SOURCE_HD'}),false);
assert.ok(src.includes("legacyCached=true;updateModelIdentity();setMode(false)"),
  'Old cached model must remain non-active');
assert.ok(src.includes("localStorage.removeItem(PACK_KEY)"),
  'Must expose targeted local skin cache removal');
console.log('SKIN_STALE_PACK_RECOVERY_PASS');
// SOURCE_REFERENCE_ONLY must fail closed when actual original-image data is missing.
const sourceGateStart=src.indexOf('  function isSourceOnlyPack(value) {');
const sourceGateEnd=src.indexOf('  // Recognize only the obsolete 72x88',sourceGateStart);
assert.ok(sourceGateStart>=0&&sourceGateEnd>sourceGateStart);
const isSourceOnlyPack=new Function(src.slice(sourceGateStart,sourceGateEnd)+'\nreturn isSourceOnlyPack;')();
assert.equal(isSourceOnlyPack({status:'DRAFT_COMPLETED_FROM_ORIGINAL_NOT_OWNER_APPROVED'}),true);
assert.equal(isSourceOnlyPack({skinCompatibility:'SOURCE_REFERENCE_ONLY'}),true);
assert.equal(isSourceOnlyPack({...sample}),false);
assert.throws(()=>validatePack({...sample,skinCompatibility:'SOURCE_REFERENCE_ONLY'}),/Thiếu ảnh Idle gốc/);
assert.ok(src.includes('function toggleIdleReference(show)'),'Source-only must have an original Idle review mode');
assert.ok(src.includes('if(isSourceOnlyPack(pack))'),'Source-only can never accidentally export Run sprites');
console.log('SKIN_IDLE_SOURCE_ONLY_GUARD_PASS');
const poseStart=src.indexOf('  function isPoseAwarePack(value) {');
const poseEnd=src.indexOf('  // Source-only raster segments',poseStart);
assert.ok(poseStart>=0&&poseEnd>poseStart,'Missing pose-aware pack signature');
const isPoseAwarePack=new Function(src.slice(poseStart,poseEnd)+
  '\nreturn isPoseAwarePack;')();
assert.equal(isPoseAwarePack({skinCompatibility:'POSE_AWARE_RIG_PARTS_V2'}),true);
assert.equal(isPoseAwarePack({skinCompatibility:'SOURCE_REFERENCE_ONLY'}),false);
assert.throws(()=>validatePack({...sample,skinCompatibility:'POSE_AWARE_RIG_PARTS_V2'}),
  /Pack RUN6 thiếu điểm neo/);
assert.ok(src.includes('pack.frameRestJoints[index]'),'Missing per-frame rest joints');
assert.ok(src.includes('cache[id]?.frames?.[index]'),'Missing per-frame image lookup');
console.log('SKIN_POSE_AWARE_SIX_FRAME_PACK_SUPPORT_PASS');
assert.ok(src.includes('function savePartAdjust(frame,id,a)'),'Missing model-scoped art edit');
assert.ok(src.includes('frame.skinPartModels?.[activePackKey()]?.[id]'),'Old model adjustments must not leak');
assert.ok(src.includes('function applyPartTransform(ctx,t)'),'Missing shared width-locked Canvas matrix');
assert.ok(src.includes('ctx.scale(t.ratio,t.crossRatio)'),'Bone stretch must preserve limb thickness');
assert.ok(src.includes('if(!target)target=selectAt(p,frame,base)'),'Selected joint handle must win');
console.log('SKIN_MODEL_SCOPED_WIDTH_LOCKED_EDIT_PASS');
const artStart=src.indexOf('  function isNeutralTPosePack(value) {');
const artEnd=src.indexOf('  // Source-only raster segments',artStart);
assert.ok(artStart>=0&&artEnd>artStart,'Missing art-first Idle mode');
const isArtFirstIdlePack=new Function(src.slice(artStart,artEnd)+'\nreturn isArtFirstIdlePack;')();
assert.equal(isArtFirstIdlePack({skinCompatibility:'ART_FIRST_IDLE_V1'}),true);
assert.equal(isArtFirstIdlePack({skinCompatibility:'ART_FIRST_NEUTRAL_V1'}),true);
assert.throws(()=>validatePack({...sample,skinCompatibility:'ART_FIRST_IDLE_V1'}),
  /Idle art-first phải có đủ 15 mảnh/);
assert.ok(src.includes('doc.frames.length===1'));
assert.ok(src.includes('skinOpenIdleWorkspace'));
assert.ok(src.includes('isModelScopedPack(pack)?1/sourceScale():ratio'));
console.log('SKIN_ART_FIRST_IDLE_SINGLE_FRAME_GUARD_PASS');
assert.throws(()=>validatePack({...sample,skinCompatibility:'ART_FIRST_IDLE_V1',
  artSurfaceMode:'REST_EXACT_FULL_WHEN_MOVED'}),/Idle art-first phải có đủ 15 mảnh/);
assert.ok(src.includes('function useFullIdleGeometry(frame,doc)'),
  'Missing complete-art layer switch on real Idle changes');
assert.ok(src.includes('const asset=imageForPart(id,frame,doc,index)'),
  'Source preview and PNG exporter must share one layer decision');
assert.ok(src.includes('const im=useSoft?cache[e.id]:imageForPart(e.id,frame,doc)'),
  'Pointer alpha mask must use same art layer as preview');
console.log('SKIN_ART_FIRST_IDLE_FULL_SURFACES_WHEN_MOVED_PASS');
assert.ok(src.includes('REST_EXACT_JOINT_SAFE_FULL_REVIEW'),
  'Missing safe joint envelope mode');
assert.ok(src.includes('const im=useSoft?cache[e.id]:imageForPart(e.id,frame,doc)') &&
  src.includes('return item.joint||item.full'),
  'Dragged Idle art and pointer must use safe joint-specific artwork');
console.log('SKIN_ART_FIRST_IDLE_JOINT_ENVELOPE_PASS');
assert.ok(src.includes('function softActive(frame,doc)') && src.includes('softEngine.render(frame)'));
assert.ok(src.includes('softEngine.inverse(') && src.includes('softSourceImage'));
console.log('SKIN_IDLE_ART_FIRST_SOFT_EDITOR_ENTRY_PASS');
assert.ok(src.includes("value.skinCompatibility==='ART_FIRST_NEUTRAL_V1'"),
  'NEW neutral T-pose mode must not copy Idle geometry');
assert.ok(src.includes("value.artSurfaceMode!=='NEUTRAL_COMPLETE_VECTOR_PARTS_V1'"),
  'Reject old source-cut parts disguised as new neutral skin');
assert.ok(src.includes("doc.frames[0].id===value.workspaceFrameId"),
  'One-frame neutral source must not apply to Idle or RUN6');
assert.ok(src.includes("skinOpenNeutralWorkspace"),
  'Neutral T-pose one-frame handoff missing');
console.log('SKIN_ART_FIRST_NEUTRAL_TPOSE_SAFE_WORKSPACE_PASS');
assert.throws(()=>validatePack({...sample,sourcePixelsPerNativeUnit:0}),/Tỷ lệ pixel nguồn HD không hợp lệ/);
console.log('SKIN_PART_COMPLETENESS_GUARD_PASS');

console.log('SKIN_PACK_VALIDATOR_REGRESSION_PASS');
