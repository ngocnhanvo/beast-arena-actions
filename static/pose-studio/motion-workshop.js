// Beast Arena Pose Studio - local-only pose and keyframe math. No private art/API.
export const POSE_SCHEMA_V2="beast-arena/pose-studio-3d-v2";
export const MOTIONS=["tpose","idle","walk","run","punch","kick","jump","crouch"];
export const FRAME_SIZES=[6,8,12];
export const HAND_STYLES=Object.freeze(["fist","palm","chop","claw","point","relax"]);
export function normalizeHands(raw){
 const hands={right:"fist",left:"fist"};
 if(raw===undefined||raw===null)return hands;
 if(typeof raw!=="object"||Array.isArray(raw))throw Error("Dữ liệu bàn tay không hợp lệ.");
 for(const side of ["right","left"])if(raw[side]!==undefined){
  if(!HAND_STYLES.includes(raw[side]))throw Error("Kiểu bàn tay "+side+" không hợp lệ.");
  hands[side]=raw[side];
 }
 return hands;
}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const finite=(v,a,b)=>typeof v==="number"&&Number.isFinite(v)&&v>=a&&v<=b;
// Authored bounded joint channels are not circular headings.
export function copyPose(p){
 return {bones:Object.fromEntries(Object.entries(p.bones).map(([key,v])=>[key,v.slice()])),rootY:p.rootY,spineScale:p.spineScale.slice(),hands:normalizeHands(p.hands)};
}
export function cleanPose(value,names){
 if(!value||typeof value!=="object"||!value.bones||typeof value.bones!=="object")throw Error("Thiếu bộ 15 khớp.");
 if(!finite(value.rootY,-1,5))throw Error("Vị trí gốc không hợp lệ.");
 if(!Array.isArray(value.spineScale)||value.spineScale.length!==3||value.spineScale.some(n=>!finite(n,.5,1.5)))throw Error("Tỉ lệ thân không hợp lệ.");
 const bones=Object.create(null);
 for(const id of names){
  const angles=value.bones[id];
  if(!Array.isArray(angles)||angles.length!==3||angles.some(n=>!finite(n,-180,180)))throw Error("Góc của khớp "+id+" không hợp lệ.");
  bones[id]=angles.slice();
 }
 return {bones,rootY:value.rootY,spineScale:value.spineScale.slice(),hands:normalizeHands(value.hands)};
}
export function applyMotionDelta(base,at,reference){
 const pose=copyPose(base);
 for(const id of Object.keys(pose.bones))
  for(let axis=0;axis<3;axis++)pose.bones[id][axis]=base.bones[id][axis]+(at.bones[id][axis]-reference.bones[id][axis]);
 pose.rootY=base.rootY+(at.rootY-reference.rootY);
 pose.spineScale=base.spineScale.map((s,i)=>s+(at.spineScale[i]-reference.spineScale[i]));
 return pose;
}
export function blendPose(a,b,blend){
 const t=clamp(blend,0,1);
 const out=copyPose(a);
 for(const id of Object.keys(out.bones))
  for(let axis=0;axis<3;axis++)out.bones[id][axis]=a.bones[id][axis]+(b.bones[id][axis]-a.bones[id][axis])*t;
 out.rootY=a.rootY+(b.rootY-a.rootY)*t;
 out.spineScale=a.spineScale.map((s,i)=>s+(b.spineScale[i]-s)*t);
 // Mesh shape is a discrete keyframe channel, never geometrically interpolated.
 out.hands=normalizeHands(t>=1?b.hands:a.hands);
 return out;
}
export function frameAt(clip,i){
 if(!clip||!Array.isArray(clip.frames)||!clip.frames.length)return null;
 const index=((i%clip.frames.length)+clip.frames.length)%clip.frames.length;
 return clip.overrides?.[index]||clip.frames[index];
}
export function clipPoseAt(clip,phase){
 if(!clip?.frames?.length)return null;
 const progress=((phase%1)+1)%1*clip.frames.length,first=Math.floor(progress);
 return blendPose(frameAt(clip,first),frameAt(clip,first+1),progress-first);
}
export function readClips(raw,names){
 const out=Object.create(null);
 if(!raw)return out;
 if(typeof raw!=="object"||Array.isArray(raw))throw Error("Dữ liệu clip không hợp lệ.");
 for(const [motion,clip] of Object.entries(raw)){
  if(!MOTIONS.includes(motion))continue;
  if(!clip||!Array.isArray(clip.frames)||!FRAME_SIZES.includes(clip.frames.length))throw Error("Số frame không hợp lệ: "+motion);
  const frames=clip.frames.map(p=>cleanPose(p,names)),overrides=Object.create(null);
  if(clip.overrides){
   if(typeof clip.overrides!=="object"||Array.isArray(clip.overrides))throw Error("Frame override không hợp lệ.");
   for(const [key,p] of Object.entries(clip.overrides)){
    if(!/^(0|[1-9]\d*)$/.test(key)||Number(key)>=frames.length)throw Error("Sai chỉ số frame "+key);
    overrides[key]=cleanPose(p,names);
   }
  }
  out[motion]={frames,overrides};
 }
 return out;
}
