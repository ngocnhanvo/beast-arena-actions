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
console.log('SKIN_PACK_VALIDATOR_REGRESSION_PASS');
