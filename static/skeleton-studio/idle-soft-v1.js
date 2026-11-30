/* Beast Arena Idle Art-first: original-source smooth authoring PREVIEW only.
 * No embedded artwork, no remote requests, no RUN6 or gameplay output.
 * Images are supplied by a user-selected PRIVATE pack on their own device.
 */
(() => {
  'use strict';
  function create(image,pack) {
    const W=image.naturalWidth,H=image.naturalHeight;
    if(!pack || pack.skinCompatibility!=='ART_FIRST_IDLE_V1' ||
       pack.artSurfaceMode!=='REST_EXACT_SOFT_WARP_V1' ||
       !Array.isArray(pack.canvas) || W!==pack.canvas[0] || H!==pack.canvas[1] ||
       !pack.restJoints || W!==H || W>1024 || W<80)
      throw Error('Nguồn da mềm không hợp lệ với Idle 1 frame');
    const originalCanvas=document.createElement('canvas');
    originalCanvas.width=W;originalCanvas.height=H;
    const sourceCtx=originalCanvas.getContext('2d',{willReadFrequently:true});
    if(!sourceCtx)throw Error('Canvas2D không đọc được nguồn Idle');
    sourceCtx.drawImage(image,0,0);
    const src=sourceCtx.getImageData(0,0,W,H).data;
    const sourceScale=Number(pack.sourcePixelsPerNativeUnit)||1;
    const rest=Object.entries(pack.restJoints);
    if(rest.length!==15 || sourceScale<=0)throw Error('Nguồn Idle phải có 15 khớp');
    const maxSq=2*(W*W+H*H)+1;
    const weights=new Float32Array(maxSq);
    for(let i=0;i<maxSq;i++)weights[i]=Math.pow(Math.max(14,i),-1.45);
    const baseline=Math.pow(250,-2.9);
    const output=document.createElement('canvas');output.width=W;output.height=H;
    const outCtx=output.getContext('2d');
    if(!outCtx)throw Error('Canvas2D không thể biến dạng Idle');
    let lastKey=null;
    function anchors(frame){
      return rest.map(([id,original])=>{
        const target=frame.positions[id] || [original[0]/sourceScale,original[1]/sourceScale];
        const x=target[0]*sourceScale,y=target[1]*sourceScale;
        return {x,y,dx:x-original[0],dy:y-original[1]};
      });
    }
    function inverseAt(x,y,marks){
      let total=baseline,dx=0,dy=0;
      for(const m of marks){
        const dX=x-m.x,dY=y-m.y;
        const d2=Math.min(maxSq-1,Math.floor(dX*dX+dY*dY));
        const weight=weights[Math.max(0,d2)];
        total+=weight;dx+=weight*m.dx;dy+=weight*m.dy;
      }
      return [x-dx/total,y-dy/total];
    }
    function render(frame){
      const marks=anchors(frame);
      const key=JSON.stringify(marks.map(m=>[Math.round(m.x*20),Math.round(m.y*20)]));
      if(lastKey===key)return output;
      outCtx.setTransform(1,0,0,1,0,0);
      outCtx.clearRect(0,0,W,H);
      if(marks.every(m=>Math.abs(m.dx)<.05&&Math.abs(m.dy)<.05)){
        // Rest pose is the EXACT original approved image, not an approximation.
        outCtx.drawImage(image,0,0);lastKey=key;return output;
      }
      const dest=outCtx.createImageData(W,H),pixels=dest.data;
      for(let y=0;y<H;y++)for(let x=0;x<W;x++){
        const p=inverseAt(x,y,marks),sx=p[0],sy=p[1];
        if(sx<0||sy<0||sx>=W-1||sy>=H-1)continue;
        const x0=Math.floor(sx),y0=Math.floor(sy);
        const fx=sx-x0,fy=sy-y0;
        const a=(y0*W+x0)*4,b=a+4,c=a+W*4,d=c+4;
        const wA=(1-fx)*(1-fy),wB=fx*(1-fy),wC=(1-fx)*fy,wD=fx*fy;
        const o=(y*W+x)*4;
        for(let i=0;i<4;i++)pixels[o+i]=src[a+i]*wA+src[b+i]*wB+src[c+i]*wC+src[d+i]*wD;
      }
      outCtx.putImageData(dest,0,0);lastKey=key;return output;
    }
    return {render,inverse(x,y,frame){return inverseAt(x,y,anchors(frame));},
      clear(){lastKey=null;},width:W,height:H};
  }
  window.BeastIdleSoftWarp={create};
})();
