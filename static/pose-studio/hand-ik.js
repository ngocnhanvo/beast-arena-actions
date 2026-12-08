import * as THREE from "three";
// Authoring-only 2-bone IK. Both editor channels stay +Z; the anatomical
// right elbow is physically mirrored through paired fixed rest frames.
export const IK_PROFILE="beast-arena/hand-target-ik-v1";
export function solveHandIKTarget(side,target,joints,clampBone,mirroredElbows=true){
 const shoulder=joints[side+"Shoulder"],elbow=joints[side+"Elbow"],wrist=joints[side+"Wrist"];
 // The elbow is now nested beneath a fixed rest frame (elbow.position.x = 0).
 // Determine actual bone lengths from world joint transforms, not child offsets.
 shoulder.parent.updateWorldMatrix(true,false);
 const origin=shoulder.getWorldPosition(new THREE.Vector3());
 const L1=origin.distanceTo(elbow.getWorldPosition(new THREE.Vector3()));
 const L2=elbow.getWorldPosition(new THREE.Vector3()).distanceTo(wrist.getWorldPosition(new THREE.Vector3()));
 const sign=side==="right"?-1:1,delta=target.clone().sub(origin),distance=delta.length();
 if(!Number.isFinite(distance)||distance<.001)return {error:Infinity,limited:true};
 const ray=delta.divideScalar(distance),max=L1+L2-.002;
 const min=Math.sqrt(L1*L1+L2*L2+2*L1*L2*Math.cos(THREE.MathUtils.degToRad(155)))+.003;
 const reach=THREE.MathUtils.clamp(distance,min,max),aim=origin.clone().addScaledVector(ray,reach);
 const cosine=THREE.MathUtils.clamp((reach*reach-L1*L1-L2*L2)/(2*L1*L2),-1,1);
 const elbowFlex=Math.acos(cosine);
 const along=(L1*L1-L2*L2+reach*reach)/(2*reach),height=Math.sqrt(Math.max(0,L1*L1-along*along));
 const pole=new THREE.Vector3(sign*.9,.12,.58);pole.addScaledVector(ray,-pole.dot(ray));
 if(pole.lengthSq()<.0001)pole.set(0,1,0).addScaledVector(ray,-ray.y);
 pole.normalize();
 const inverseParent=shoulder.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
 const originalShoulder=shoulder.quaternion.clone(),originalElbow=elbow.rotation.clone();
 let best=null;
 for(const roll of [-1.4,-.95,-.5,0,.5,.95,1.4]){
  const towards=pole.clone().applyAxisAngle(ray,roll);
  const upper=aim.clone().copy(origin).addScaledVector(ray,along).addScaledVector(towards,height).sub(origin).normalize();
  const fore=aim.clone().sub(origin).addScaledVector(upper,-L1).normalize();
  const sideways=fore.addScaledVector(upper,-cosine).divideScalar(Math.max(.00001,Math.sin(elbowFlex))).normalize();
  // In v3 the RIGHT elbow physically bends -Z; in legacy it bends +Z.
  // LEFT always bends +Z. This basis aligns shoulder FK with that convention.
  const axisX=upper.multiplyScalar(sign);
  const axisY=(side==="right"&&!mirroredElbows)?sideways.multiplyScalar(sign):sideways;
  const axisZ=new THREE.Vector3().crossVectors(axisX,axisY).normalize();
  if(axisZ.lengthSq()<.9)continue;
  const matrix=new THREE.Matrix4().makeBasis(axisX,axisY,axisZ);
  shoulder.rotation.setFromQuaternion(inverseParent.clone().multiply(new THREE.Quaternion().setFromRotationMatrix(matrix)),"XYZ");
  clampBone(side+"Shoulder");
  elbow.rotation.set(0,0,elbowFlex);clampBone(side+"Elbow");
  const miss=wrist.getWorldPosition(new THREE.Vector3()).distanceToSquared(aim);
  const move=shoulder.quaternion.angleTo(originalShoulder);
  const score=miss+Math.abs(roll)*.0005+move*move*.0001;
  if(!best||score<best.score)best={score,shoulder:shoulder.quaternion.clone(),elbow:elbow.rotation.z};
 }
 if(!best){shoulder.quaternion.copy(originalShoulder);elbow.rotation.copy(originalElbow);clampBone(side+"Shoulder");clampBone(side+"Elbow");return {error:Infinity,limited:true};}
 shoulder.quaternion.copy(best.shoulder);clampBone(side+"Shoulder");
 elbow.rotation.set(0,0,best.elbow);clampBone(side+"Elbow");
 shoulder.updateWorldMatrix(true,true);
 const error=wrist.getWorldPosition(new THREE.Vector3()).distanceTo(target);
 return {error,limited:Math.abs(distance-reach)>.005||error>.11};
}
