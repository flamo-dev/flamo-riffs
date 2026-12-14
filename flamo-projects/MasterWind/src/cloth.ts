import { clamp, smooth, wind, ground, type Run } from './wind';

type XY=[number,number];
type Air=ReturnType<typeof wind>;
export const pennant={x:384,y:ground(384)-85};

export function ribbonLoad(air:Air){
  return {across:air.across,strength:clamp(Math.hypot(air.across,air.up*.38)/302),
    reach:Math.tanh(air.across/90),lift:clamp(air.up/365,-.5,1),curl:air.curl};
}
// Both the pennant and the loose painted hems carry the crest away from their tie.
export function ripple(u:number,time:number,curl:number,phase=0){
  return Math.sin(u*8-time*5+curl+phase);
}

export type V=[number,number,number];
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export function between(a:V,b:V,t:number):V{
  return [mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
}
export type Pose3={neck:V;seam:V[];hips:V;hands:V[];open:number;air:number};
const width=22,length=28,stride=width+1;
const stations=(length+1)*stride;
const idx=(i:number,j:number)=>i*stride+j;

// Cloth coordinates run down the back, then across the two hands. The
// collar stays on the posterior arc of the shoulders in every wind direction.
export function mantle(){
  const make=()=>Array.from({length:stations},():V=>[0,0,0]);
  const pos=make(),old=make(),guide=make();
  let lastSeed=-1,lastTime=-1,clock=0;
  const links:{a:number,b:number,stiffness:number,rest:number}[]=[];
  for(let i=0;i<=length;i++)for(let j=0;j<=width;j++){
    const a=idx(i,j);
    const join=(r:number,c:number,stiffness:number)=>{
      if(r<=length&&c>=0&&c<=width)links.push({a,b:idx(r,c),stiffness,rest:0});
    };
    join(i+1,j,.94);join(i,j+1,.78);
    join(i+1,j+1,.29);join(i+1,j-1,.29);
    join(i+2,j,.21);join(i,j+2,.14);
  }
  function update(s:Run,pose:Pose3,dt:number){
    const reset=s.seed!==lastSeed||s.time-lastTime>.4||s.time<lastTime;
    const {neck,seam,hips,hands,open,air}=pose;
    lastTime=s.time;lastSeed=s.seed;
    const base=seam[1];
    const wx=s.vx*air,wy=s.vy*air;
    for(let i=0;i<=length;i++){
      const u=i/length;
      const local=wind(s.x-64*u,s.y-135+90*u,s.time-u*.18,s.seed);
      const side=Math.tanh((local.across-wx)/157),rise=Math.tanh((local.up+wy)/270);
      const load=clamp(Math.hypot(side,rise*.66));
      const phase=7*u-s.time*5.6+local.curl;
      // Even in a tailwind the first drop hangs behind the shoulder.
      const slope=clamp(.93+.55*side-.36*rise-.47*air,.04,1.52);
      const hang=218*u,turn=smooth(0,.4,u);
      const trailX=base[0]-hang*Math.cos(slope)-13*Math.sin(Math.PI*u)+25*Math.max(0,side)*u*u*u;
      const trailY=base[1]+hang*Math.sin(slope)+11*Math.sin(u*3);
      for(let j=0;j<=width;j++){
        const v=j/width,q=v*2-1,id=idx(i,j);
        const anchor=between(seam[q<0?0:2],base,1-Math.abs(q));
        const grip=between(base,hands[q<0?0:1],Math.abs(q));
        const tie=between(anchor,grip,q<0?air:open);
        const fan=q*(61+12*u);
        const fold=Math.sin(15*q+u*2.4)*8+Math.sin(8*q-u*3.1)*6;
        const roll=(13+17*load)*Math.sin(phase+q*.86)+6*Math.sin(1.9*phase-q*2.5);
        const eddy=roll*u*u+u*6*Math.sin(9*u-4.9*s.time+q);
        const x=trailX+fan*.86*Math.sin(slope)+eddy*Math.sin(slope);
        const y=trailY+fan*.91*Math.cos(slope)+eddy*Math.cos(slope);
        const z=base[2]+q*49+36*u+fold+4*Math.sin(phase+v);
        // Open cloth is a curved sail. The trailing strips stream away
        // from the hand line and cup towards the viewer as pressure builds.
        const billow=Math.sin(u*Math.PI)*(18+30*s.pressure)*(1-q*q);
        const sailX=tie[0]*(1-.39*u)+base[0]*.39*u-u*(198-22*side)+fold*u*.36;
        const sailY=tie[1]+u*(154-31*rise-11*s.pressure)+q*27*u+26*Math.sin(Math.PI*u)*Math.abs(q)+eddy-billow*.54;
        const sailZ=tie[2]+u*164+billow+fold*turn*1.55+11*u*Math.sin(phase+q*4);
        const out=guide[id];
        out[0]=mix(mix(tie[0]+(trailX-base[0]),x,turn),sailX,open);
        out[1]=mix(mix(tie[1]+(trailY-base[1]),y,turn),sailY,open);
        out[2]=mix(mix(tie[2],z,turn),sailZ,open);
        if(reset)for(let k=0;k<3;k++)old[id][k]=pos[id][k]=out[k];
      }
    }
    // Distances change with the amount of folded material held in the
    // hands. Limit extension along the warp independently of gathering.
    for(const l of links){
      const a=guide[l.a],b=guide[l.b];
      const d=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
      const rows=Math.abs(Math.floor(l.b/stride)-Math.floor(l.a/stride));
      l.rest=rows?clamp(d,5*rows,12*rows):clamp(d,2.6,14);
    }
    clock+=Math.min(.08,dt);
    const nx=neck[0],ny=neck[1],nz=neck[2];
    const dx=hips[0]-nx,dy=hips[1]-ny,dz=hips[2]-nz,dd=dx*dx+dy*dy+dz*dz||1;
    while(clock>=1/90){
      clock-=1/90;
      for(let id=0;id<stations;id++){
        const p=pos[id],prev=old[id],target=guide[id],u=Math.floor(id/stride)/length;
        for(let k=0;k<3;k++){
          const speed=clamp((p[k]-prev[k])*.918,-6,6);
          prev[k]=p[k];
          p[k]=id<stride?target[k]:p[k]+speed+(target[k]-p[k])*(.076-.055*u)+(k===1?.093:0);
        }
      }
      for(let pass=0;pass<4;pass++){
        for(const l of links){
          const a=pos[l.a],b=pos[l.b];
          if(l.b<stride)continue;
          const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
          const pull=(1-l.rest/(Math.sqrt(x*x+y*y+z*z)||1))*l.stiffness*(l.a<stride?1:.5);
          if(l.a>=stride){a[0]+=x*pull;a[1]+=y*pull;a[2]+=z*pull;}
          b[0]-=x*pull;b[1]-=y*pull;b[2]-=z*pull;
        }
        // Capsule along the spine and pelvis. Reject inward motion on
        // both sides of a fold instead of sorting the cape in front.
        for(let k=stride;k<stations;k++){
          const p=pos[k],t=clamp(((p[0]-nx)*dx+(p[1]-ny)*dy+(p[2]-nz)*dz)/dd);
          const x=p[0]-nx-t*dx,y=p[1]-ny-t*dy,z=p[2]-nz-t*dz;
          const r=47*smooth(0,.28,t),d=Math.sqrt(x*x+y*y+z*z);
          if(d<r&&d>.01){const w=r/d-1;p[0]+=w*x;p[1]+=w*y;p[2]+=w*z;}
          p[1]=Math.min(p[1],247+air*150);
        }
      }
    }
  }
  return {update,pos,width,length};
}
