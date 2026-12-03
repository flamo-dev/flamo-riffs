import { sunView } from './flight-light';
import { canWalk, findRoute, pickGround, type GroundPoint } from './flight-navigation';
import { add, sub, mul, mix, clamp, smooth, pose, product, lookAt, perspective, ortho, type V } from './world-mesh';
import { dockX,dockEnd,deckY,basketHome,groundHeight,walkHeight,inMeadow,inPier,insideStation } from './flight-scene';

const travelTime=22, fov=.84;
const sunMatrix=product(ortho(27,.5,100),sunView.matrix);
type Mode='walk'|'ride'|'return';
export class Visit {
  x=-8.70; z=2.70; y=walkHeight(this.x,this.z); heading=1.01;
  yaw=-.36; pitch=.49; distance=24.0; time=0; gait=0; speed=0;
  jump=0; jumpSpeed=0; mode:Mode='walk'; trip=0; homeTime=0;
  homeStart:V=[...basketHome]; basket:V=[...basketHome]; boardStart:V=[0,0,0];
  target:V=[this.x,this.y+3.25,this.z]; eye:V=[0,0,0]; keys=new Set<string>();
  touch: [number,number]=[0,0]; filtered=true; action=''; onAction:(s:string)=>void=()=>{};
  private followReady=false;
  private route:GroundPoint[]=[];
  private destination:GroundPoint|null=null;
  goTo(u:number,v:number,aspect:number){
    if(this.mode!=='walk')return;
    const goal=pickGround(u,v,this.eye,this.target,aspect,fov);
    if(!goal)return;
    const path=findRoute([this.x,this.z],goal);
    if(!path.length)return;
    this.route=path;this.destination=goal;this.onAction('nav-start');
  }
  private stopRoute(action:string){
    if(!this.destination)return;
    this.route=[];this.destination=null;this.onAction(action);
  }
  get nearBasket(){return this.mode==='walk'&&Math.hypot(this.x-dockX,this.z-(dockEnd+.55))<1.95;}
  get dockDistance(){return Math.hypot(this.x-dockX,this.z-(dockEnd+.55));}
  snapshot(){return {mode:this.mode,x:+this.x.toFixed(2),y:+this.y.toFixed(2),z:+this.z.toFixed(2),yaw:+this.yaw.toFixed(3),pitch:+this.pitch.toFixed(3),distance:+this.distance.toFixed(2),eye:this.eye.map(v=>+v.toFixed(2)),nearBasket:this.nearBasket,filtered:this.filtered,destination:this.destination?.map(v=>+v.toFixed(2)),waypoints:this.route.length};}
  reset(){const old=this.onAction,worldTime=this.time;Object.assign(this,new Visit());this.onAction=old;this.time=worldTime;this.onAction('reset');}
  interact(){
    if(this.nearBasket){
      this.stopRoute('nav-cancel');this.mode='ride';this.trip=0;this.jump=0;this.jumpSpeed=0;this.boardStart=[this.x,this.y,this.z];
      this.onAction('board');
    }else if(this.mode==='ride'){
      this.mode='return';this.homeTime=0;this.homeStart=[...this.basket];this.onAction('return');
    }
  }
  orbit(dx:number,dy:number){this.yaw-=dx*.006;this.pitch=clamp(this.pitch+dy*.005,.105,1.19);}
  zoom(delta:number){this.distance=clamp(this.distance*Math.exp(clamp(delta,-280,280)*.00155),4.4,24);}
  hop(){if(this.mode==='walk'&&this.jump<.001&&this.jumpSpeed===0)this.jumpSpeed=4.1;}
  canStep(x:number,z:number){return canWalk(x,z);}
  private finish(){this.mode='walk';this.x=dockX;this.z=dockEnd+.67;this.y=deckY;
    this.heading=0;this.basket=[...basketHome];this.onAction('land');}
  update(raw:number,aspect:number){
    const dt=clamp(raw,0,.085);this.time+=dt;const t=this.time;
    if(this.mode==='walk'){
      let forward=Number(this.keys.has('KeyW')||this.keys.has('ArrowUp'))-Number(this.keys.has('KeyS')||this.keys.has('ArrowDown'))-this.touch[1];
      let side=Number(this.keys.has('KeyD')||this.keys.has('ArrowRight'))-Number(this.keys.has('KeyA')||this.keys.has('ArrowLeft'))+this.touch[0];
      const len=Math.hypot(forward,side);if(len>1){forward/=len;side/=len;}
      let vx=side*Math.cos(this.yaw)-forward*Math.sin(this.yaw), vz=-side*Math.sin(this.yaw)-forward*Math.cos(this.yaw);
      const pace=this.keys.has('ShiftLeft')||this.keys.has('ShiftRight')?5.60:3.45;
      if(len>.015)this.stopRoute('nav-cancel');
      else if(this.route.length){
        const [gx,gz]=this.route[0],dx=gx-this.x,dz=gz-this.z;
        const remaining=Math.hypot(dx,dz),divisor=Math.max(.00001,remaining,pace*dt);
        vx=dx/divisor;vz=dz/divisor;
      }
      const ox=this.x,oz=this.z,xx=ox+vx*pace*dt,zz=oz+vz*pace*dt;
      if(this.canStep(xx,zz)){this.x=xx;this.z=zz;}else{
        if(this.canStep(xx,oz))this.x=xx;
        if(this.canStep(this.x,zz))this.z=zz;
      }
      this.speed=dt>0?Math.hypot(this.x-ox,this.z-oz)/dt:0;
      if(this.route.length){
        const [gx,gz]=this.route[0];
        if(Math.hypot(gx-this.x,gz-this.z)<.023){this.route.shift();if(!this.route.length)this.stopRoute('nav-arrive');}
        else if(dt>.001&&this.speed<.001)this.stopRoute('nav-cancel');
      }
      if(Math.hypot(vx,vz)>.015){const wanted=Math.atan2(vx,vz);
        this.heading+=Math.atan2(Math.sin(wanted-this.heading),Math.cos(wanted-this.heading))*(1-Math.exp(-dt*14));}
      this.gait+=this.speed*dt*5.5;
      if(this.jump>0||this.jumpSpeed>0){this.jumpSpeed-=11.0*dt;this.jump=Math.max(0,this.jump+this.jumpSpeed*dt);if(this.jump===0)this.jumpSpeed=0;}
      this.y=walkHeight(this.x,this.z)+this.jump;
      this.basket=add(basketHome,[.10*Math.sin(t*.79),.09*Math.sin(t*1.1),.035*Math.sin(t*.5)]);
    }else{
      this.speed=0;
      if(this.mode==='ride'){
        const previous=this.trip;this.trip+=dt;
        if(previous<1.70&&this.trip>=1.70)this.onAction('lift-off');
        const u=clamp((this.trip-.8)/travelTime,0,1),a=u*Math.PI,w=Math.sin(a)**2;
        this.basket=add(basketHome,[-14*w+6*Math.sin(2*a)*w,7*w+.35*Math.sin(2*a)*w,-24*w]);
        if(this.trip>=travelTime+.85)this.finish();
      }else{
        this.homeTime+=dt;const u=smooth(this.homeTime/4);
        this.basket=add(mul(this.homeStart,1-u),mul(basketHome,u));this.basket[1]+=.7*Math.sin(u*Math.PI);
        if(u>=1)this.finish();
      }
      if(this.mode!=='walk'){
        const b=smooth(this.trip/.78),p=add(mul(this.boardStart,1-b),mul(add(this.basket,[0,.20,0]),b));
        this.x=p[0];this.y=p[1]+Math.sin(b*Math.PI)*.63;this.z=p[2];}
    }
    const rider=this.mode!=='walk',lead=rider?.35:1.05;
    const headroom=(rider?1.35:.82)+(rider?2.00:3.20)*smooth((this.distance-4.4)/12.4);
    const target:V=[this.x-Math.sin(this.yaw)*lead,this.y+headroom,this.z-Math.cos(this.yaw)*lead];
    const gain=this.followReady?1-Math.exp(-dt*9):1;
    this.target=this.target.map((p,i)=>mix(p,target[i],gain)) as V;this.followReady=true;
    const dist=this.distance+(rider?1.9:0),offset:V=[Math.sin(this.yaw)*Math.cos(this.pitch)*dist,Math.sin(this.pitch)*dist,Math.cos(this.yaw)*Math.cos(this.pitch)*dist];
    // Shorten the boom when a ridge or the station walls pass between eye and traveller.
    let limit=1;
    for(let j=2;j<=24;j++){const u=j/24,p=add(this.target,mul(offset,u));const overGround=inMeadow(p[0],p[2],0);
      if((overGround&&p[1]<groundHeight(p[0],p[2])+.31)||(insideStation(p[0],p[2],.11)&&p[1]<groundHeight(4.55,-3.66)+3.15)){
        limit=clamp(u-.055,.10,1);break;}}
    this.eye=add(this.target,mul(offset,limit));
    const view=lookAt(this.eye,this.target),mat=product(perspective(fov,aspect),view.matrix);
    const values=new Float32Array(48+16*16);values.set(mat);values.set(sunMatrix,16);values.set([...this.eye,t],32);
    values.set([...view.forward,Math.tan(fov/2)],36);values.set([...view.right,aspect],40);values.set([...view.up,this.filtered?1:0],44);
    const bind=(n:number,m:Float32Array)=>values.set(m,48+n*16);bind(0,pose());
    const weight=Math.min(this.speed/2.4,1),bob=Math.abs(Math.sin(this.gait))*.035*weight;
    const body=pose([this.x,this.y+bob,this.z],this.heading,0,0,[1.47,1.47,1.47]);bind(1,body);
    for(let i=0;i<4;i++){const phase=i===0||i===3?0:Math.PI;bind(2+i,product(body,pose([i%2?.145:-.145,.355,i<2?.225:-.397],0,Math.sin(this.gait+phase)*.48*weight)));}
    bind(6,product(body,pose([0,.43,-.45],Math.sin(t*2.1+this.gait*.18)*.24,-.08)));
    bind(7,pose(this.basket,Math.sin(t*.53)*.045,0,Math.sin(t*.92)*.024));
    bind(8,pose(this.basket,Math.sin(t*.29)*.19,Math.sin(t*.47)*.029,Math.sin(t*.62)*.043));
    bind(9,pose([-6.1,groundHeight(-6.1,-1.6)+2.47,-1.6],Math.sin(t*.86)*.31,0,Math.sin(t*2.23)*.071));
    bind(10,pose([5.56,groundHeight(4.55,-3.66)+.85,-4.15],0,0,0,[1,.83+.19*Math.sin(t*5)+.09*Math.sin(t*8.4),1]));
    bind(12,pose());
    const goal=this.destination;
    bind(13,pose(goal?[goal[0],walkHeight(...goal)+.044,goal[1]]:[0,-1000,0]));return values;
  }
}
