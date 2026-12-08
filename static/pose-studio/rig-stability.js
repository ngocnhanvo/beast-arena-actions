// Beast Arena Pose Studio — canonical local joint channels.
// Keep user-authored XYZ degrees independent from Three.js Euler/quaternion branch choices.
export const AXES=Object.freeze(["x","y","z"]);

export function makeJointChannels(names){
 const out=Object.create(null);
 for(const name of names)out[name]={x:0,y:0,z:0};
 return out;
}
export function snapshotChannels(state,name){
 const c=state[name];return {x:c.x,y:c.y,z:c.z};
}
function boundsFor(limit,locked,axis){
 return locked?limit[axis]:[-180,180];
}
export function clampChannelTriplet(raw,limit,locked=true){
 const values={x:raw.x,y:raw.y,z:raw.z},original={...values};
 for(const axis of AXES){
  const bounds=boundsFor(limit,locked,axis);
  const value=Number.isFinite(values[axis])?values[axis]:0;
  // IMPORTANT: clamp the continuous authored value; DO NOT wrap 190 -> -170.
  values[axis]=Math.max(bounds[0],Math.min(bounds[1],value));
 }
 const changed=AXES.some(axis=>Math.abs(values[axis]-original[axis])>1e-6);
 return {values,changed};
}
function near(value,reference){
 return value+360*Math.round((reference-value)/360);
}
export function nearestEulerXYZ(base,previous,limit,locked=true){
 // XYZ has a second equivalent branch. Pick the branch nearest the prior
 // canonical channels before applying bounds, preventing solver-driven flips.
 const altY=base.y>=0?180-base.y:-180-base.y;
 const rawCandidates=[
  {x:base.x,y:base.y,z:base.z},
  {x:base.x+180,y:altY,z:base.z+180}
 ];
 let best=null;
 for(const raw of rawCandidates){
  const candidate={x:near(raw.x,previous.x),y:near(raw.y,previous.y),z:near(raw.z,previous.z)};
  const bounded=clampChannelTriplet(candidate,limit,locked);
  const distance=AXES.reduce((sum,axis)=>sum+(bounded.values[axis]-previous[axis])**2,0);
  const penalty=bounded.changed?1e6:0;
  if(!best||distance+penalty<best.score)best={score:distance+penalty,values:bounded.values,changed:bounded.changed};
 }
 return best;
}
export function unwrapSignedGesture(previous,signed,total){
 if(!Number.isFinite(signed))return {previous,total};
 if(previous===null)return {previous:signed,total:signed};
 let step=signed-previous;
 if(step>180)step-=360;
 if(step< -180)step+=360;
 return {previous:signed,total:total+step};
}
