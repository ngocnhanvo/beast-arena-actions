/* Beast Arena Skeleton Studio — editable six-pose RUN seed.
   PUBLIC original geometry: fixed-bone 2D FK arms, IK knees, world-space foot lock.
   Only used upon explicit user confirmation; never alters game assets or remote storage.
   Anatomical RIGHT=orange, LEFT=blue. NOT production art or owner-approved motion.
   Blueprint: beast-arena/run6-skeleton-template-v1 */
(() => {
  'use strict';
  const PI=Math.PI, GROUND=72, STEP=10, THIGH=15, SHIN=15;
  const ARM_UP=10, ARM_FORE=9;
  const ARM_KEYS=[
    [155,108],[130,60],[85,-30],[43,-12],[85,25],[130,78]
  ];
  // Normalized phase, relative ankle x, sole clearance (pixels).
  const SWING=[
    [.20,0,0],[1/3,-14,12],[.50,-17,9],
    [2/3,-5,15],[5/6,12,15],[1,12,0]
  ];
  const TITLES=[
    '01 · Phải chạm đất',
    '02 · Phải giữ trụ',
    '03 · Phải nhấc / trái tiến',
    '04 · Trái chạm đất',
    '05 · Trái giữ trụ',
    '06 · Trái nhấc / phải tiến'
  ];
  const REQUIRED=[
    'hip','neck','head','rightShoulder','rightElbow','rightHand',
    'leftShoulder','leftElbow','leftHand','rightKnee','rightAnkle',
    'rightToe','leftKnee','leftAnkle','leftToe'
  ];
  const fix=n=>Math.round(n*1000)/1000;
  const point=p=>[fix(p[0]),fix(p[1])];
  const clamp=n=>Math.max(0,Math.min(80,n));
  const ease=u=>u*u*(3-2*u);
  const lerp=(a,b,u)=>a+(b-a)*u;
  const dist=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
  const clone=v=>JSON.parse(JSON.stringify(v));

  function anklePath(phase) {
    if(phase<=.2)return {x:12-60*phase,lift:0,stance:true};
    for(let i=0;i<SWING.length-1;i++){
      const a=SWING[i],b=SWING[i+1];
      if(phase>=a[0] && phase<=b[0]){
        const u=ease((phase-a[0])/(b[0]-a[0]));
        return {x:lerp(a[1],b[1],u),lift:lerp(a[2],b[2],u),stance:false};
      }
    }
    throw Error('Không tính được quỹ đạo chân ở phase '+phase);
  }
  function kneeIK(hip,ankle) {
    const dx=ankle[0]-hip[0],dy=ankle[1]-hip[1],d=Math.hypot(dx,dy);
    if(d>THIGH+SHIN-1e-6 || d<Math.abs(THIGH-SHIN)+1e-6)
      throw Error('Mục tiêu cổ chân ngoài tầm với, d='+d.toFixed(3));
    const a=(THIGH*THIGH-SHIN*SHIN+d*d)/(2*d);
    const h=Math.sqrt(Math.max(0,THIGH*THIGH-a*a));
    const bx=hip[0]+a*dx/d,by=hip[1]+a*dy/d;
    const u=[bx-h*dy/d,by+h*dx/d],v=[bx+h*dy/d,by-h*dx/d];
    return point(u[0]>v[0]?u:v); // facing right, knee-forward branch
  }
  function armFK(shoulder,key) {
    const a=key[0]*PI/180,b=key[1]*PI/180;
    const elbow=[shoulder[0]+ARM_UP*Math.cos(a),shoulder[1]+ARM_UP*Math.sin(a)];
    const hand=[elbow[0]+ARM_FORE*Math.cos(b),elbow[1]+ARM_FORE*Math.sin(b)];
    return {elbow:point(elbow),hand:point(hand)};
  }
  function pose(i) {
    const t=i/6,hipY=43+2*Math.cos(4*PI*t);
    const points={
      hip:point([40,hipY]),
      neck:point([45,hipY-16]),
      head:point([46,hipY-24])
    };
    for(const side of ['right','left']) {
      const offset=side==='right'?0:3;
      const phase=((i+offset)%6)/6;
      const foot=anklePath(phase);
      const ankle=[40+foot.x,GROUND-4-foot.lift];
      const shoulder=side==='right'?[43,hipY-14]:[45,hipY-12.5];
      const fk=armFK(shoulder,ARM_KEYS[(i+offset)%6]);
      points[side+'Shoulder']=point(shoulder);
      points[side+'Elbow']=fk.elbow;
      points[side+'Hand']=fk.hand;
      points[side+'Knee']=kneeIK(points.hip,ankle);
      points[side+'Ankle']=point(ankle);
      points[side+'Toe']=point([ankle[0]+3,ankle[1]+4]);
    }
    return points;
  }
  function includeCustomJoints(doc,positions){
    // Keep user-added joints in a clip: preserve each custom joint's rest offset
    // from its original parent, relative to the new run-pose parent position.
    const original=doc.frames[0]?.positions||{};
    const pending=doc.joints.filter(j=>!Object.prototype.hasOwnProperty.call(positions,j.id));
    while(pending.length) {
      let progress=false;
      for(let i=pending.length-1;i>=0;i--){
        const j=pending[i];
        if(j.parent && !positions[j.parent])continue;
        const was=original[j.id]||[40,40];
        const parentOld=original[j.parent]||[40,40];
        const parentNew=j.parent?positions[j.parent]:[40,40];
        positions[j.id]=point([clamp(parentNew[0]+was[0]-parentOld[0]),
          clamp(parentNew[1]+was[1]-parentOld[1])]);
        pending.splice(i,1);progress=true;
      }
      if(!progress)throw Error('Cấu trúc khớp có chu trình; không dựng được frame');
    }
  }
  function create(existing) {
    if(!existing || existing.schema!=='beast-arena/skeleton-studio-v2' ||
       !Array.isArray(existing.joints) || !Array.isArray(existing.frames) ||
       !existing.frames.length)throw Error('Hoạt ảnh hiện tại không đúng định dạng V2');
    const ids=new Set(existing.joints.map(j=>j.id));
    const missing=REQUIRED.filter(id=>!ids.has(id));
    if(missing.length)throw Error('Thiếu khớp chuẩn: '+missing.join(', '));
    const result=clone(existing),nonce=Date.now().toString(36);
    result.groundY=GROUND;result.facing='right';result.nearSide='right';
    result.review='POSES_NOT_YET_OWNER_APPROVED';
    result.frames=Array.from({length:6},(_,i)=>{
      const positions=pose(i);
      includeCustomJoints(existing,positions);
      return {
        id:'run6-'+nonce+'-'+i,
        name:TITLES[i],
        durationMs:90,
        rootWorldX:i*STEP,
        contacts:(i===0||i===1)?['rightToe']:
                 (i===3||i===4)?['leftToe']:[],
        locked:false,
        positions,
        boneLayers:{}
      };
    });
    result.template='beast-arena/run6-skeleton-template-v1';
    return result;
  }
  window.BeastRun6Template={create,version:'beast-arena/run6-skeleton-template-v1'};
})();