import { add, mul, unit, lookAt, type V } from './world-mesh';
import { groundHeight, walkHeight, inMeadow, inPier, insideStation, dockX } from './flight-scene';

export type GroundPoint = [number, number];

export function canWalk(x:number,z:number) {
  if(insideStation(x,z,.24)) return false;
  if(inPier(x,z,.17)) return true;
  if(z < -6.6 && Math.abs(x-dockX)<1.32) return false;
  return inMeadow(x,z,.35);
}

// Screen coordinates are normalized within the Flamo stage, including its camera transform.
export function pickGround(u:number,v:number,eye:V,target:V,aspect:number,fov:number):GroundPoint|null {
  if(u<0 || u>1 || v<0 || v>1) return null;
  const view=lookAt(eye,target), angle=Math.tan(fov/2);
  const ray=unit(add(view.forward,add(mul(view.right,(2*u-1)*angle*aspect),mul(view.up,(1-2*v)*angle))));
  for(let t=.14;t<112;t+=.12){
    const x=eye[0]+t*ray[0], y=eye[1]+t*ray[1], z=eye[2]+t*ray[2];
    if(insideStation(x,z) && y>=groundHeight(x,z) && y<groundHeight(4.55,-3.66)+3.28) return null;
    if(!inMeadow(x,z,0) && !inPier(x,z,-.05)) continue;
    if(y>walkHeight(x,z)) continue;
    let lo=t-.12,hi=t;
    for(let i=0;i<6;i++){
      const m=(lo+hi)/2;
      if(eye[1]+m*ray[1]>walkHeight(eye[0]+m*ray[0],eye[2]+m*ray[2])) lo=m; else hi=m;
    }
    const gx=eye[0]+hi*ray[0],gz=eye[2]+hi*ray[2];
    return canWalk(gx,gz)?[gx,gz]:null;
  }
  return null;
}

function clearLine(a:GroundPoint,b:GroundPoint){
  const dx=b[0]-a[0],dz=b[1]-a[1],n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.12));
  for(let j=1;j<=n;j++) if(!canWalk(a[0]+dx*j/n,a[1]+dz*j/n)) return false;
  return true;
}

export function findRoute(from:GroundPoint,to:GroundPoint):GroundPoint[] {
  if(!canWalk(...to)) return [];
  if(clearLine(from,to)) return [to];
  const cell=.42, cols=76,rows=66;
  const point=(id:number):GroundPoint=>[-16+(id%cols)*cell,-16+Math.floor(id/cols)*cell];
  const nearest=(p:GroundPoint)=>{
    const i=Math.round((p[0]+16)/cell),j=Math.round((p[1]+16)/cell);
    let best=-1,min=Infinity;
    for(let y=Math.max(0,j-2);y<=Math.min(rows-1,j+2);y++) for(let x=Math.max(0,i-2);x<=Math.min(cols-1,i+2);x++){
      const k=y*cols+x,q=point(k),d=Math.hypot(q[0]-p[0],q[1]-p[1]);
      if(d<min && clearLine(p,q)){best=k;min=d;}
    }
    return best;
  };
  const start=nearest(from),goal=nearest(to);if(start<0||goal<0)return [];
  const costs=new Float32Array(cols*rows).fill(Infinity),parent=new Int32Array(cols*rows).fill(-1);
  const closed=new Uint8Array(cols*rows),frontier=new Map<number,number>([[start,0]]);
  costs[start]=0;
  while(frontier.size){
    let id=-1,low=Infinity;for(const [k,priority] of frontier)if(priority<low){low=priority;id=k;}
    frontier.delete(id);
    if(id===goal){
      const raw:GroundPoint[]=[to];
      for(let k=goal;k!==-1;k=parent[k])raw.push(point(k));
      raw.reverse();const path:GroundPoint[]=[];let anchor=from;
      for(let i=0;i<raw.length;){let end=raw.length-1;while(end>i&&!clearLine(anchor,raw[end]))end--;
        anchor=raw[end];path.push(anchor);i=end+1;}
      return path;
    }
    closed[id]=1;const p=point(id),ix=id%cols,iy=Math.floor(id/cols);
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
      const x=ix+dx,y=iy+dy;if((!dx&&!dy)||x<0||y<0||x>=cols||y>=rows)continue;
      const k=y*cols+x;if(closed[k])continue;
      const q=point(k),cost=costs[id]+cell*Math.hypot(dx,dy);
      if(cost>=costs[k]||!clearLine(p,q))continue;
      costs[k]=cost;parent[k]=id;frontier.set(k,cost+Math.hypot(q[0]-to[0],q[1]-to[1]));
    }
  }
  return [];
}
