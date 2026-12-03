import { Mesh, add, mul, mix, rgb, turn, type V } from './world-mesh';

// A continuous cap, recessed face and projecting shelf share the same boundary vertices.
export function buildEscarpment(m:Mesh,l:Mesh,rim:V[],rand:()=>number){
  const count=rim.length, bands=[
    [1.002,-.18,0x969972],[.979,-.42,0x777e64],[.957,-.53,0x535c50],
    [.954,-1.50,0x555f56],[.919,-1.88,0x627067],[1.035,-1.97,0x909579],
    [1.044,-2.16,0x778267],[1.018,-2.42,0x4c5956],[.982,-3.60,0x51625f],
    [.941,-3.95,0x62716c],[1.004,-4.10,0x89917c],[.996,-4.39,0x626e66],
    [.946,-4.61,0x465454],[.893,-5.94,0x566967],[.791,-6.82,0x596660],
    [.851,-6.94,0x7c8574],[.826,-7.24,0x475657],[.589,-8.83,0x596965],
    [.354,-9.94,0x425259],[.032,-10.7,0x435356]];
  let upper=rim;const shelves=new Set([5,10,15]);
  const lerp=(a:V,b:V,t:number):V=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
  for(let j=0;j<bands.length;j++){
    const [r,depth,hex]=bands[j],base=rgb(hex),shelf=shelves.has(j);
    const level:V[]=rim.map(([x,y,z],i)=>{
      const a=i*turn/count;
      const split=Math.sin(3*a+depth*.17)*.031+Math.cos(7*a-depth*.11)*.021+.010*Math.sin(13*a+.21*depth);
      const spur=Math.sin(a*5+.75*depth)+.58*Math.sin(a*9+.3*depth)+.42*Math.cos(a*3-.15*depth);
      const ledgeGroup=j<7?0:j<12?1:2;
      const exposure=Math.sin(a*3.0+ledgeGroup*2.1)+.58*Math.cos(a*7.0-.6*ledgeGroup);
      const bench=shelves.has(j)||shelves.has(j-1)?Math.max(-.085,Math.min(.12,exposure*.083)):0;
      const d=r+split*Math.min(1,-depth/2)+.031*spur*Math.min(1,-depth*.75)+bench;
      const fault=Math.sin(a*3-.3)*.34+Math.sin(7*a+.45)*.20+.12*Math.cos(11*a+depth*.14);
      return [x*d+.065*depth+Math.min(1,-depth*.7)*.32*Math.sin(a*4.0+depth*.64),
        y+depth*(1+fault*.31)+fault*Math.min(-depth,1.3)+.12*Math.sin(a*9+depth*.41)*Math.min(-depth,1),
        z*d+.24*Math.sin(a*4+depth*.4)];
    });
    m.pigment=shelf?4:3;
    for(let i=0;i<count;i++){
      const k=(i+1)%count,A=upper[i],B=upper[k],C=level[k],D=level[i];
      const value=1+.056*Math.sin(i*.29+j*.76)+.035*Math.cos(i*.81+j*.41);
      const variant=.035*Math.sin(i*1.71+j*.4);
      m.tri(A,B,C,mul(base,value+variant));m.tri(A,C,D,mul(base,value-variant));
      if([3,8,13].includes(j)&&i%3!==1){
        const faceCenter=lerp(lerp(A,B,.5),lerp(D,C,.54),.53);
        const amount=.012+.036*rand(),nose:V=[faceCenter[0]*(1+amount),faceCenter[1]+(rand()-.6)*.78,faceCenter[2]*(1+amount)];
        const a=lerp(A,B,.03+rand()*.16),b=lerp(A,B,.76+rand()*.20),c=lerp(D,C,.72+rand()*.24),d=lerp(D,C,.05+rand()*.2);
        m.tri(a,b,nose,mul(base,1.06+rand()*.10));m.tri(b,c,nose,mul(base,.86+rand()*.13));m.tri(c,d,nose,mul(base,.88+rand()*.13));m.tri(d,a,nose,mul(base,.98+rand()*.12));
        for(let j=0;j<5;j++){
          const u=.19+j*.12,from=lerp(a,nose,u),to=lerp(d,nose,u+.09);
          l.segment(from,lerp(from,to,.48+.39*rand()),rgb(0x374440),.48);
        }
      }
      if(shelf){
        const rimA=lerp(D,A,.035),rimB=lerp(C,B,.08);
        if(i%5!==2)l.segment(rimA,lerp(rimA,rimB,.62+.3*rand()),rgb(0x4a5146),.62);
        if(Math.sin(i*.52+j)>.02){
          for(let t=0;t<4;t++){
            const u=.08+.82*rand(),p=lerp(lerp(D,C,u),lerp(A,B,u),.19+.46*rand()),sz=.085+rand()*.21;
            m.blob(add(p,[0,.028,0]),[sz*1.45,.061+sz*.23,sz],rgb(t%3===0?0x778156:t===1?0x52644e:0x636e4f),7,4,.21,i+t);
          }
        }
      }else if([3,8,13,17].includes(j)){
        const out:V=[D[0]*.0015,0,D[2]*.0015],shift=(v:V)=>add(v,out);
        if((i+j)%3===0){
          const t=.10+.62*rand(),a=lerp(A,B,t),b=lerp(lerp(A,D,.52),lerp(B,C,.52),Math.min(.95,t+.13)),c=lerp(D,C,Math.max(.02,t-.08));
          l.segment(shift(a),shift(b),rgb(0x323e3c),.67);l.segment(shift(b),shift(c),rgb(0x384442),.60);
        }
        if((i+j)%4!==1){
          const t=.18+rand()*.65,h=.05+rand()*.22;
          const a=lerp(A,D,t),b=lerp(lerp(A,D,t+h),lerp(B,C,t+h),.48+rand()*.41);
          l.segment(shift(a),shift(b),rgb(i%3===0?0x8b9483:0x505c59),.49);
        }
      }
    }
    upper=level;
  }
  // Woody roots branch down from protected pockets in the upper lip.
  m.pigment=.4;
  for(let i=0;i<count;i+=3){
    if(Math.cos(i*.72)<-.18)continue;
    const p=rim[i],out:V=[p[0]*.008,0,p[2]*.008],root=add(p,out);
    let prev=add(root,[0,-.12,0]);
    for(let n=1;n<7;n++){
      const q:V=[root[0]*(1-.005*n)+.072*Math.sin(n+i),root[1]-.16-.20*n,root[2]*(1-.005*n)+.07*Math.cos(i+n*.8)];
      m.tube(prev,q,.033-.003*n,.029-.003*n,rgb(0x484c3a),5);
      if(n===3||n===5){const tip=add(q,[.14*Math.sin(i),-.24,.17*Math.cos(i)]);m.tube(q,tip,.022,.004,rgb(0x50563f),5);}
      prev=q;
    }
  }
}
