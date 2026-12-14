import { toeOff } from './traveller';
import { pennant, ribbonLoad, ripple } from './cloth';
import { wind, ground, edge, shore, clamp, smooth, type Run } from './wind';


const tau = 2 * Math.PI;
function random(seed: number) {
  const n = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return n - Math.floor(n);
}

// Advect every airborne mark through the same velocity field sampled by the hero.
export function atmosphere(canvas: HTMLCanvasElement, seed:number, startTime=0) {
  const g = canvas.getContext('2d')!;
  const stalks = Array.from({length: 96}, (_, i) => {
    const x = i < 66 ? 240 + random(i) * 425 : 1300 + random(i) * 350;
    return { x, y: ground(x) + random(i + 101) * 10, h: 10 + random(i + 12) ** 2 * 41, seed: random(i + 30) };
  });
  function spawn(i:number,t:number,flyer?:Run) {
    const u=random(i+t+seed*.0001),v=random(i+t+73);
    const nearby=flyer && (flyer.mode==='glide'||flyer.mode==='jump') && i%3===1;
    const x=nearby?flyer.x+(u-.5)*500:617+u*295;
    const y=nearby?flyer.y-100+(v-.5)*210:759+v*130;
    return {x,y,age:0,ttl:2.2 + random(i + t + 5) * 2.4,scale:2 + random(i + 32) * 4,phase:random(i) * tau,trail:[] as {x:number,y:number}[]};
  }
  const leaves = Array.from({length:29}, (_,i) => spawn(i, 0));
  function drift(dt:number, t:number, flyer?:Run) {
    leaves.forEach((p,i) => {
      p.age += dt;
      if (p.age >= p.ttl || p.y < 50 || p.x > 1830 || p.x < 230 || p.y > 1090) { Object.assign(p,spawn(i,t,flyer)); return; }
      const air = wind(p.x,p.y,t,seed);
      p.x += (air.across * 1.42 + Math.sin(p.phase + p.age * 3) * 9) * dt;
      p.y += (24 - air.up * .72 + Math.cos(p.phase + p.age * 2) * 12) * dt;
      p.trail.push({x:p.x,y:p.y});
      if (p.trail.length > 25) p.trail.shift();
    });
  }
  for (let i = 0; i < 105; i++) drift(1/35, startTime+i/35-3);
  let accumulated = 0;
  function ribbon(x:number,y:number,t:number) {
    // The tip follows the knot with a delay. Integrating the tangent keeps
    // the silk hanging from the pole when the wind crosses through zero.
    const history=Array.from({length:22},(_,i)=>ribbonLoad(wind(x,y,t-i*.012,seed)));
    g.strokeStyle='#4b3225'; g.lineWidth=7; g.beginPath(); g.moveTo(x-14,y+90);g.lineTo(x+1,y-13);g.stroke();
    g.strokeStyle='#c59b60';g.lineWidth=3;g.stroke();
    for(const y0 of [-4,2,35,63]){
      g.strokeStyle=y0<10?'#862b18':'#684631';g.lineWidth=y0<10?5:2;
      g.beginPath();g.moveTo(x-6-y0*.15,y+y0);g.lineTo(x+5-y0*.15,y+y0+1.5);g.stroke();
    }
    for (let part=0;part<2;part++) {
      const points: {x:number,y:number,w:number}[]=[];
      let px=x,py=y;
      for(let i=0;i<=21;i++){
        const u=i/21,{strength,reach,lift,curl}=history[i];
        const sag=.75*(1-strength)+.12-lift*.55;
        const side=reach+.06*Math.sin(t*2.5+curl+u*3)+.08*(part-.5);
        const angle=Math.PI*.5-Math.atan2(side,Math.max(.09,sag))
          +reach*Math.min(0,sag)+(.08+.46*strength)*ripple(u,t,curl,part*.8)*(.25+u);
        if(i){
          const length=(77+32*Math.abs(reach)-part*17)/21;
          px+=length*Math.cos(angle);py+=length*Math.sin(angle);
        }
        points.push({x:px,y:py,w:(1-u*.68+.36*Math.sin(u*9)*u)*(1-smooth(.81,1,u)*.76)*(part?4.8:8.7)});
      }
      // Offset across the cloth, even when its centreline hangs straight down.
      const edges=points.map((p,i)=>{
        const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];
        const scale=p.w/(Math.hypot(b.x-a.x,b.y-a.y)||1);
        return {x:(a.y-b.y)*scale,y:(b.x-a.x)*scale};
      });
      g.beginPath();points.forEach((p,i)=>{const e=edges[i];if(i)g.lineTo(p.x+e.x,p.y+e.y);else g.moveTo(p.x+e.x,p.y+e.y);});
      for(let i=points.length-1;i>=0;i--){const p=points[i],e=edges[i];g.lineTo(p.x-e.x,p.y-e.y);}
      g.closePath();const dye=g.createLinearGradient(x,y,px,py);
      dye.addColorStop(0,'#852714');dye.addColorStop(.35,part?'#a53a22':'#ce4425');
      dye.addColorStop(.7,'#9f2b19');dye.addColorStop(1,'#df6034');
      g.fillStyle=dye;g.fill();
    }
  }
  // Short washes, narrower at both ends. A still pocket leaves no white dots.
  function wisp(path:{x:number,y:number}[],fade:number,width:number){
    if(path.length<4)return;
    const head=path[path.length-1],tail=path[0];
    const strength=fade*smooth(10,95,Math.hypot(head.x-tail.x,head.y-tail.y));
    if(!strength)return;
    g.beginPath();
    for(const side of [1,-1]){
      for(let j=0;j<path.length;j++){
        const i=side>0?j:path.length-1-j;
        const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)];
        const k=side*width*Math.sin(Math.PI*i/(path.length-1))/(Math.hypot(b.x-a.x,b.y-a.y)||1);
        g.lineTo(path[i].x+(a.y-b.y)*k,path[i].y+(b.x-a.x)*k);
      }
    }
    g.closePath();g.fillStyle='rgba(255,251,227,'+strength*.68+')';g.fill();
    g.beginPath();for(const p of path)g.lineTo(p.x,p.y+width);
    g.strokeStyle='rgba(133,111,82,'+strength*.21+')';g.lineWidth=.85;g.stroke();
  }
  function footprints(s:Run){
    // The shadow stays on the ledge. Loose grass leaves the point of
    // contact, not the moving actor, and is then carried away by the gust.
    const near=s.x<edge+40,far=s.x>shore-40;
    if((near||far)&&s.mode!=='lost'){
      const x=near?Math.min(s.x,edge-10):Math.max(s.x,shore+10);
      const alpha=(1-smooth(0,135,ground(x)-s.y))*(1-smooth(14,50,Math.abs(x-s.x)));
      g.save();g.translate(x,ground(x)+2);g.rotate(near?-.037:-.15);
      g.scale(1,.16);
      const shade=g.createRadialGradient(-5,0,2,-5,0,43);
      shade.addColorStop(0,'rgba(43,31,23,'+alpha*.54+')');shade.addColorStop(1,'rgba(43,31,23,0)');
      g.fillStyle=shade;g.fillRect(-50,-44,90,88);g.restore();
    }
    const landing=s.mode==='land'||s.mode==='returned';
    const age=landing?s.age:s.time-s.jumpAt-toeOff;
    if(s.jumpAt<0||age<0||age>.82)return;
    const x=landing?s.impactX:edge-14,y=ground(x);
    const flow=wind(x,y,s.time-age,seed);
    const impulse=landing ? .6+.65*clamp(s.landSpeed/320) : 1;
    for(let i=0;i<17;i++){
      const u=random(i+30),v=random(i+65),p=clamp(age/(.38+.44*v));
      const dx=(u-.5)*32+((u-.5)*110*impulse+(landing?0:-34))*p+flow.across*age*age*.43;
      const dy=(14+34*v)*impulse*4*p*(1-p)+Math.max(0,flow.up)*age*age*.16;
      g.fillStyle=(i%3?'rgba(134,92,44,':'rgba(255,218,144,')+(1-p*p)*.84+')';
      g.beginPath();g.ellipse(x+dx,y-dy,1.7+u*3,.8+.85*v,u*5+p*7,0,tau);g.fill();
    }
  }
  // The flock crosses the gap high behind the playable path, banking
  // between a few beats and longer glides. Fade into the mountain wash.
  function flock(s:Run){
    const t=s.time,lead=510+((t*32+502)%1350);
    if(lead>1680)return;
    g.save();g.fillStyle='#302f2a';
    for(let i=0;i<4;i++){
      const x=lead-i*49+9*Math.sin(t*.63+i)-.026*(s.x-edge);
      const y=231+i*13+(i%2)*15-38*Math.sin(.23*t-i*.22)+6*Math.sin(.74*t+i);
      const depth=smooth(560,853,x)*(1-smooth(1340,1510,x));
      const clear=smooth(115,245,Math.hypot(s.x-x,s.y-120-y));
      g.globalAlpha=depth*(.91-.092*i)*clear;
      const beat=Math.sin(t*5.4+i*2)*smooth(-.55,.55,Math.sin(t*1.04+i));
      const span=1-.11*i;
      g.save();g.translate(x,y);g.rotate(-.13+.19*Math.sin(t*.94+i));
      g.scale(span,span);
      g.beginPath();g.moveTo(-18,beat*9-5);
      g.quadraticCurveTo(-8,beat*5-8,0,-1);
      g.quadraticCurveTo(7,-8+beat*4,15,-6+beat*7);
      g.quadraticCurveTo(7,-5+beat*3,2,1);
      g.lineTo(6,2);g.lineTo(-4,2);g.quadraticCurveTo(-9,beat*4-5,-18,beat*9-5);
      g.fill();g.restore();
    }
    g.restore();
  }
  return function draw(s: Run, dt:number,zoom=1,ox=0,oy=0) {
    accumulated += dt;
    while (accumulated>=1/35) {drift(1/35,s.time-accumulated,s);accumulated-=1/35;}
    g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,1920,1080);g.setTransform(zoom,0,0,zoom,ox,oy);
    const t=s.time;
    for (const [i,p] of leaves.entries()) {
      const fade=clamp(Math.min(p.age*2,(p.ttl-p.age)*1.6));
      if (i%3===0) {
        wisp(p.trail,fade,1.6+(i%5)*.49);
      } else {
        g.save();g.translate(p.x,p.y);const flow=wind(p.x,p.y,t,seed);
        g.rotate(Math.atan2(-flow.up*.7,flow.across*1.42)+Math.sin(p.age*3+p.phase)*.6);
        g.scale(1,.28+Math.abs(Math.sin(p.phase+p.age*3.7))*.72);g.globalAlpha=fade;
        g.beginPath();g.moveTo(-p.scale,0);g.quadraticCurveTo(0,-p.scale*.95,p.scale*1.7,0);g.quadraticCurveTo(0,p.scale*.63,-p.scale,0);
        g.fillStyle=i%2?'#b48743':'#96804d';g.fill();g.restore();
      }
    }
    // Clear the entire trail behind the silhouette, even when the head
    // of a long gust has already travelled beyond the player.
    g.save();
    const flying=s.mode==='jump'||s.mode==='glide';
    g.translate(s.x-(flying?38:0),s.y-125);
    g.scale(flying?1.69:1.04,1.29);
    const veil=g.createRadialGradient(0,0,87,0,0,150);
    veil.addColorStop(0,'#000');veil.addColorStop(1,'rgba(0,0,0,0)');
    g.globalCompositeOperation='destination-out';g.fillStyle=veil;g.fillRect(-150,-150,300,300);
    g.restore();
    flock(s);footprints(s);
    for(const p of stalks) {
      const a=wind(p.x,p.y,t-p.h*.004,seed);
      const gust=Math.tanh(a.across/178),angle=.1+gust*1.12+.12*Math.sin(t*2.4+p.seed*6+a.curl);
      const bend=p.h*Math.sin(angle),tipY=p.y-p.h*Math.cos(angle);
      g.strokeStyle=p.seed>.6?'#846e45aa':'#aa8b58b5';g.lineWidth=p.h/25;
      g.beginPath();g.moveTo(p.x,p.y);g.quadraticCurveTo(p.x+bend*.20,p.y-p.h*(.58-.24*Math.abs(gust)),p.x+bend,tipY);g.stroke();
      if(p.h>30){g.fillStyle='#c2a26ebd';g.beginPath();g.ellipse(p.x+bend+3*Math.sin(angle),tipY-3*Math.cos(angle),6.5,1.35,angle*1.16-1.4,0,tau);g.fill();}
    }
    ribbon(pennant.x,pennant.y,t);
  };
}
