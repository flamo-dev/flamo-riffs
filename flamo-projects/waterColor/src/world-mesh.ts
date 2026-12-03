export type V = [number, number, number];
export const add=(a:V,b:V):V=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
export const sub=(a:V,b:V):V=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export const mul=(a:V,s:number):V=>[a[0]*s,a[1]*s,a[2]*s];
export const dot=(a:V,b:V)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const cross=(a:V,b:V):V=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const unit=(v:V):V=>mul(v,1/(Math.hypot(...v)||1));
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export const clamp=(v:number,l:number,h:number)=>Math.max(l,Math.min(h,v));
export const smooth=(v:number)=>{v=clamp(v,0,1);return v*v*(3-2*v);};
export const turn=Math.PI*2;
export function rgb(hex:number):V{return [(hex>>16&255)/255,(hex>>8&255)/255,(hex&255)/255];}
export function seedRandom(seed:number){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
export function product(a:Float32Array,b:Float32Array){
  const m=new Float32Array(16);
  for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)m[c*4+r]+=a[k*4+r]*b[c*4+k];
  return m;
}
export function pose(p:V=[0,0,0],yaw=0,pitch=0,roll=0,scale:V=[1,1,1]){
  const y=Math.cos(yaw),s=Math.sin(yaw),a=Math.cos(pitch),b=Math.sin(pitch),c=Math.cos(roll),d=Math.sin(roll);
  return new Float32Array([(y*c+s*b*d)*scale[0],a*d*scale[0],(-s*c+y*b*d)*scale[0],0,
    (-y*d+s*b*c)*scale[1],a*c*scale[1],(s*d+y*b*c)*scale[1],0,
    s*a*scale[2],-b*scale[2],y*a*scale[2],0,...p,1]);
}
export function lookAt(eye:V,target:V){
  const back=unit(sub(eye,target)), right=unit(cross([0,1,0],back)), up=cross(back,right);
  const matrix=new Float32Array([right[0],up[0],back[0],0,right[1],up[1],back[1],0,right[2],up[2],back[2],0,-dot(right,eye),-dot(up,eye),-dot(back,eye),1]);
  return {matrix,right,up,forward:mul(back,-1)};
}
export function perspective(fov:number,aspect:number,n=.14,f=240){
  const v=1/Math.tan(fov/2);return new Float32Array([v/aspect,0,0,0,0,v,0,0,0,0,f/(n-f),-1,0,0,n*f/(n-f),0]);
}
export function ortho(radius:number,n:number,f:number){
  return new Float32Array([1/radius,0,0,0,0,1/radius,0,0,0,0,1/(n-f),0,0,0,n/(n-f),1]);
}
export class Mesh {
  data:number[]=[]; joint=0; pigment=1;
  point(p:V,n:V,c:V,material=this.pigment){this.data.push(...p,...n,...c,material,this.joint);}
  tri(a:V,b:V,c:V,color:V,normal?:V){
    const n=normal??unit(cross(sub(b,a),sub(c,a)));this.point(a,n,color);this.point(b,n,color);this.point(c,n,color);
  }
  quad(a:V,b:V,c:V,d:V,color:V){this.tri(a,b,c,color);this.tri(a,c,d,color);}
  segment(a:V,b:V,color:V,opacity:number){this.point(a,[0,1,0],color,opacity);this.point(b,[0,1,0],color,opacity);}
  box(p:V,size:V,color:V){
    const [x,y,z]=p,[w,h,l]=mul(size,.5);
    const a:V=[x-w,y-h,z-l],b:V=[x+w,y-h,z-l],c:V=[x+w,y-h,z+l],d:V=[x-w,y-h,z+l];
    const v:V=[0,2*h,0],A=add(a,v),B=add(b,v),C=add(c,v),D=add(d,v);
    this.quad(A,D,C,B,color);this.quad(a,b,c,d,color);
    this.quad(a,A,B,b,color);this.quad(b,B,C,c,color);this.quad(c,C,D,d,color);this.quad(d,D,A,a,color);
  }
  tube(a:V,b:V,r1:number,r2:number,color:V,n=8){
    const v=unit(sub(b,a)),axis=unit(cross(Math.abs(v[1])>.9?[1,0,0]:[0,1,0],v)),ort=cross(v,axis);
    const point=(p:V,r:number,k:number)=>add(p,add(mul(axis,r*Math.cos(k*turn/n)),mul(ort,r*Math.sin(k*turn/n))));
    for(let i=0;i<n;i++){
      const a0=point(a,r1,i),a1=point(a,r1,i+1),b0=point(b,r2,i),b1=point(b,r2,i+1);
      this.quad(a0,a1,b1,b0,color); if(r1>0)this.tri(a,a1,a0,color);if(r2>0)this.tri(b,b0,b1,color);
    }
  }
  blob(p:V,size:V,col:V,segments=10,rings=6,rough=0,phase=0){
    const pt=(k:number,j:number):V=>{const t=(k%segments)/segments*turn,v=j/rings*Math.PI;
      const r=1+rough*Math.sin(t*3+v*4+phase)*Math.sin(v);
      return [p[0]+size[0]*r*Math.sin(v)*Math.cos(t),p[1]+size[1]*Math.cos(v),p[2]+size[2]*r*Math.sin(v)*Math.sin(t)];};
    for(let j=0;j<rings;j++)for(let i=0;i<segments;i++){
      const a=pt(i,j),b=pt(i+1,j),c=pt(i+1,j+1),d=pt(i,j+1);
      if(j>0)this.tri(a,b,c,col);if(j+1<rings)this.tri(a,c,d,col);
    }
  }
}
