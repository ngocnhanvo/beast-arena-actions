import * as THREE from "three";
// Authoring-only two-bone IK. Evaluate trial FK with immutable channel
// references; commit only the winning continuous solution.
export const IK_PROFILE="beast-arena/hand-target-ik-v2";
const applyTrial=(joint,c)=>joint.rotation.set(...["x","y","z"].map(a=>THREE.MathUtils.degToRad(c[a])),"XYZ");
export function solveHandIKTarget(side,target,joints,channels,mirroredElbows=true,maxStep=Infinity){
 const shoulderName=side+"Shoulder",elbowName=side+"Elbow";
 const shoulder=joints[shoulderName],elbow=joints[elbowName],wrist=joints[side+"Wrist"];
 shoulder.parent.updateWorldMatrix(true,false);
 const origin=shoulder.getWorldPosition(new THREE.Vector3());
 const elbowWorld=elbow.getWorldPosition(new THREE.Vector3());
 const L1=origin.distanceTo(elbowWorld);
 const L2=elbowWorld.distanceTo(wrist.getWorldPosition(new THREE.Vector3()));
 const sign=side==="right"?-1:1,delta=target.clone().sub(origin),distance=delta.length();
 if(!Number.isFinite(distance)||distance<.001||L1<.001||L2<.001)return {error:Infinity,limited:true};
 const ray=delta.divideScalar(distance),max=L1+L2-.002;
 const min=Math.sqrt(L1*L1+L2*L2+2*L1*L2*Math.cos(THREE.MathUtils.degToRad(155)))+.003;
 const reach=THREE.MathUtils.clamp(distance,min,max),aim=origin.clone().addScaledVector(ray,reach);
 const cosine=THREE.MathUtils.clamp((reach*reach-L1*L1-L2*L2)/(2*L1*L2),-1,1);
 const elbowFlex=Math.acos(cosine);
 const along=(L1*L1-L2*L2+reach*reach)/(2*reach),height=Math.sqrt(Math.max(0,L1*L1-along*along));
 const parentQ=shoulder.parent.getWorldQuaternion(new THREE.Quaternion());
 const pole=elbowWorld.clone().sub(origin);
 pole.addScaledVector(ray,-pole.dot(ray));
 if(pole.lengthSq()<.0001){
  pole.set(sign*.9,.12,.58).applyQuaternion(parentQ);pole.addScaledVector(ray,-pole.dot(ray));
 }
 if(pole.lengthSq()<.0001){
  pole.set(0,1,0);if(Math.abs(ray.y)>.9)pole.set(0,0,1);
  pole.addScaledVector(ray,-pole.dot(ray));
 }
 pole.normalize();
 const inverseParent=parentQ.clone().invert();
 const originalShoulder=shoulder.quaternion.clone(),originalElbow=elbow.quaternion.clone();
 const originalS=channels.read(shoulderName),originalE=channels.read(elbowName);
 let best={score:wrist.getWorldPosition(new THREE.Vector3()).distanceToSquared(aim),s:originalS,e:originalE};
 try{
  for(const roll of [0,-.35,.35,-.7,.7,-1.05,1.05,-1.4,1.4]){
   const towards=pole.clone().applyAxisAngle(ray,roll);
   const upper=ray.clone().multiplyScalar(along).addScaledVector(towards,height).normalize();
   const fore=aim.clone().sub(origin).addScaledVector(upper,-L1).normalize();
   const sideways=fore.addScaledVector(upper,-cosine).divideScalar(Math.max(.00001,Math.sin(elbowFlex))).normalize();
   const axisX=upper.multiplyScalar(sign);
   const axisY=(side==="right"&&!mirroredElbows)?sideways.multiplyScalar(sign):sideways;
   const axisZ=new THREE.Vector3().crossVectors(axisX,axisY).normalize();
   if(axisZ.lengthSq()<.9)continue;
   const q=inverseParent.clone().multiply(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(axisX,axisY,axisZ)));
   const s=channels.project(shoulderName,q,originalS,maxStep);
   const e=channels.bound(elbowName,{x:0,y:0,z:THREE.MathUtils.radToDeg(elbowFlex)},originalE,maxStep);
   applyTrial(shoulder,s);applyTrial(elbow,e);
   const miss=wrist.getWorldPosition(new THREE.Vector3()).distanceToSquared(aim);
   const move=shoulder.quaternion.angleTo(originalShoulder),bend=elbow.quaternion.angleTo(originalElbow);
   const score=miss+.0006*roll*roll+.001*(move*move+bend*bend);
   if(Number.isFinite(score)&&score<best.score)best={score,s,e};
  }
 }finally{
  shoulder.quaternion.copy(originalShoulder);elbow.quaternion.copy(originalElbow);
 }
 channels.write(shoulderName,best.s);channels.write(elbowName,best.e);
 shoulder.updateWorldMatrix(true,true);
 const error=wrist.getWorldPosition(new THREE.Vector3()).distanceTo(target);
 return {error,limited:Math.abs(distance-reach)>.005||error>.11};
}
