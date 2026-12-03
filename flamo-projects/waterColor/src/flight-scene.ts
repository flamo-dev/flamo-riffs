import { buildEscarpment } from './flight-cliffs';
import { buildFox } from './flight-fox';
import { Mesh, add, sub, mul, unit, cross, rgb, seedRandom, turn, mix, clamp, smooth, type V } from './world-mesh';

export const dockX=-2.3, dockEnd=-14.8, dockStart=-6.1, dockWidth=2.05;
export function groundHeight(x:number,z:number){const rise=.40*smooth((x+.32*z+7.1)/2.2)+.55*smooth((x-.13*z-1.8)/2.6);
  return .16-.070*z+rise+.34*Math.sin(.26*x+.4)*Math.cos(.28*z)-.18*Math.cos(z*.37+x*.16);}
export const deckY=groundHeight(dockX,dockStart)+.10;
function shore(angle:number){return 1+.055*Math.sin(angle*3+.6)+.045*Math.cos(angle*5-.2)+.024*Math.sin(angle*8+1.1);}
export function inMeadow(x:number,z:number,margin=.30){
  const a=Math.atan2(z/9.65,x/13.6);return Math.hypot(x/13.6,z/9.65)<shore(a)-margin/10;
}
export function inPier(x:number,z:number,margin=.12){return Math.abs(x-dockX)<dockWidth*.5-margin&&z>dockEnd+margin&&z<dockStart+.70;}
export function walkHeight(x:number,z:number){return inPier(x,z,-.05)?(z<dockStart-.52?deckY:Math.max(deckY,groundHeight(x,z))):groundHeight(x,z);}
export function insideStation(x:number,z:number,r=.0){return Math.hypot((x-4.55)/(2.62+r),(z+3.66)/(1.81+r))<1;}
export const basketHome:V=[dockX,deckY+.20,dockEnd-1.20];

function terrain(m:Mesh,l:Mesh,rand:()=>number){
  const sectors=82, rings=22; const rim:V[]=[];let prior:V[]=[];
  m.pigment=2;
  const turf=rgb(0xa2a581);
  function face(a:V,b:V,c:V){m.tri(a,b,c,turf);}
  for(let j=1;j<=rings;j++){
    const row:V[]=[];
    for(let i=0;i<sectors;i++){
      const a=(i+(j===rings?0:(rand()-.5)*.43))*turn/sectors;
      const rad=(j+(j===rings?0:(rand()-.5)*.49))/rings*shore(a);
      const x=13.6*rad*Math.cos(a),z=9.65*rad*Math.sin(a);row.push([x,groundHeight(x,z),z]);
    }
    for(let i=0;i<sectors;i++){const k=(i+1)%sectors;
      if(j===1)face([0,groundHeight(0,0),0],row[k],row[i]);else{
        face(prior[i],row[k],row[i]);face(prior[i],prior[k],row[k]);}}
    prior=row;if(j===rings)rim.push(...row);
  }
  buildEscarpment(m,l,rim,rand);
  // A worn route leads past small stones to the landing.
  m.pigment=.53;
  const path=(t:number):V=>{const z=7.4-t*14.9,x=dockX+1.65*Math.sin(t*Math.PI*1.75)*(1-t);return [x,groundHeight(x,z)+.068,z];};
  for(let i=0;i<46;i++){
    const p=path(i/46),x=p[0]+(rand()-.5)*.52,z=p[2]+(rand()-.5)*.16;
    if(i%8===4||rand()<.13)continue;
    const r=.11+rand()*.15;
    m.blob([x,groundHeight(x,z)+.037,z],[r*1.42,.035+r*.09,r*.65],rgb(i%4===0?0x998c70:i%3===0?0x8b866b:0xaba183),7,3,.16,i);
    if(i%3===0)m.blob([x+.31,groundHeight(x+.31,z)+.03,z],[.081,.03,.066],rgb(0x8f8973),6,3,.2,i);
  }
  m.pigment=.55;
  for(const [rx,rz,r] of [[-10.6,1.85,.60],[-10.05,2.3,.29],[6.8,4.4,.56],[8.2,3.4,.38],[-5.9,-5.9,.31]]){
    const h=groundHeight(rx,rz);m.blob([rx,h+.03,rz],[r*1.35,r*.35,r*.87],rgb(0x767d71),7,4,.17,rx);
    m.blob([rx+r*.77,h+.026,rz+.19],[r*.63,r*.16,r*.38],rgb(0x858772),6,3,.16,rz);}
  m.pigment=.34;
  for(let i=0;i<2400;i++){
    const x=rand()*28-14,z=rand()*20-10;if(!inMeadow(x,z,.12)||insideStation(x,z,.36)||Math.abs(x-dockX)<1.18&&z<-4)continue;
    const h=groundHeight(x,z), density=Math.sin(x*1.4+z*.42)+Math.cos(z*1.2);
    if(density<.50||Math.abs(x-path(clamp((7.4-z)/14.9,0,1))[0])<.6)continue;
    for(let k=0;k<3;k++){
      const px=x+rand()*.15,pz=z+rand()*.12,s=.06+rand()*.13;
      m.tri([px-.023,h,pz],[px+.034,h,pz+.025],[px+s*.36,h+s,pz-.018],rgb(k?0x66724d:0x46573f),[0,1,0]);
    }
  }
  m.pigment=.11;
  const bushes=[0x354e45,0x496348,0x61764e,0x788153,0x344940].map(rgb);
  for(let i=0;i<125;i++){
    const angle=rand()*turn,r=(.81+rand()*.20)*shore(angle);
    const x=13.5*r*Math.cos(angle),z=9.65*r*Math.sin(angle);
    if(Math.cos(angle*3.0+.35)+.75*Math.sin(angle*5.0)<-.18)continue;
    if(Math.abs(x-dockX)<2.1&&z<-4||insideStation(x,z,.45))continue;
    const y=groundHeight(x,z)-.14,sz=.22+rand()*.54;
    m.blob([x,y,z],[sz,sz*.78,sz*.75],bushes[i%5],7,4,.11,i);
    for(let k=0;k<4;k++){const a=rand()*turn,d=sz*(.25+.46*rand());m.blob([x+Math.cos(a)*d,y+sz*(.26+.34*rand()),z+Math.sin(a)*d],[sz*.48,sz*(.32+.23*rand()),sz*.41],bushes[(i+k+1)%5],7,4,.15,i+k);}
    for(let j=0;j<5;j++){
      const a=rand()*turn,d=sz*(.28+.54*rand());
      const p:V=[x+Math.cos(a)*d,y+sz*(.48+.22*rand()),z+Math.sin(a)*d];
      m.blob(p,[sz*.19,sz*.13,sz*.16],bushes[(i+j+2)%5],6,3,.24,i+j);
    }
    if(i%5===0){for(let j=0;j<4;j++)m.blob([x+(rand()-.5)*sz,y+sz*.65,z+(rand()-.5)*sz],[.045,.035,.045],rgb(0xbaba68),5,3);}
  }
}
function meadowDetails(m:Mesh,rand:()=>number){
  const stems=[0x666e48,0x405441,0x555f40,0x747853].map(rgb);
  m.pigment=.25;
  for(let i=0;i<165;i++){
    const x=rand()*27-13.5,z=rand()*18-9;
    if(!inMeadow(x,z,.2)||insideStation(x,z,.5)||inPier(x,z,-.3))continue;
    const patch=Math.sin(x*.91+z*.38)+Math.cos(z*.88-x*.24);
    if(patch<.26)continue;
    const rock=i%8===0;
    for(let j=0;j<3+Math.floor(rand()*4);j++){
      const xx=x+(rand()-.5)*.59,zz=z+(rand()-.5)*.44,y=groundHeight(xx,zz)+.015;
      if(rock){const r=.057+rand()*.12;m.blob([xx,y,zz],[1.4*r,.52*r,r],rgb(j%2?0x79806b:0x98977e),6,3,.23,i+j);continue;}
      const h=.12+rand()*.23,tip:V=[xx+.08,y+h,zz+.035],col=stems[(i+j)%4];
      m.tri([xx-.018,y,zz],[xx+.024,y,zz-.015],tip,col,[0,1,0]);
      for(let k=0;k<3;k++){const side=k%2?1:-1,yy=y+h*(.23+.18*k);
        m.tri([xx+.018,yy,zz],[xx+side*(.055+.02*rand()),yy+.07,zz-.014],[xx+.040,yy+.045,zz+.006],col,[0,1,0]);}
      if(i%9===2)m.blob(tip,[.027,.039,.026],rgb(0xcabe83),5,3);
    }
  }
}
function harbor(m:Mesh,l:Mesh,rand:()=>number) {
  m.pigment=.73;
  const dark=rgb(0x493d32), wood=rgb(0x977553),iron=rgb(0x464540), rope=rgb(0x785636);
  const x=dockX,y=deckY;
  for(const side of [-1,1]){
    m.box([x+side*.75,y-.20,(dockStart+dockEnd)/2],[.21,.34,dockStart-dockEnd+.42],dark);
    for(let z=dockStart-.1;z>dockEnd-1;z-=2.07){
      m.tube([x+side*.98,y-1.63,z],[x+side*.98,y+.57,z],.085,.078,wood,7);
      if(z-2.07>=dockEnd-.55){
        const a:V=[x+side*.98,y+.45,z],b:V=[x+side*.98,y+.45,z-2.07],mid:V=[a[0],y+.20,z-1.035];
        m.tube(a,mid,.025,.024,rope,5);m.tube(mid,b,.024,.025,rope,5);}
      if(z>-12.8)m.tube([x+side*.89,y-.24,z-1.52],[x+side*.89,y-2.2,z],.09,.13,dark,6);
    }
  }
  for(let z=dockEnd;z<=dockStart+.45;z+=.30){
    const shade=.83+.24*rand();m.box([x,y-.075,z],[dockWidth+.10*rand(),.15,.279],mul(wood,shade));
    if(rand()>.42){l.segment([x-.85,y+.004,z+.055],[x-.22+rand(),y+.004,z+.074],dark,.50);}
  }
  const cx=4.55,cz=-3.66,base=groundHeight(cx,cz);
  // The open shell roof sits above a deck and a small brick hearth.
  // Curved timber hull enclosing the hearth, with an opening towards the walking path.
  const hull=(angle:number,level:number):V=>{
    const r=.79+.21*Math.sin(level*1.50);
    return [cx+2.56*r*Math.cos(angle),base+.12+level*(.84+.28*Math.cos(angle)),cz+1.58*r*Math.sin(angle)];};
  for(let i=0;i<36;i++){
    const a=turn*i/36,b=turn*(i+1)/36;
    if(a>1.64&&a<2.58)continue;
    for(let j=0;j<4;j++){const t=j/4;m.quad(hull(a,t),hull(a,t+.24),hull(b,t+.24),hull(b,t),rgb(j%2?0x866246:0x6d513d));}
    m.tube(hull(a,1),hull(b,1),.079,.079,dark,6);
    if(i%3===0)m.tube(hull(a,.04),hull(a,.98),.039,.045,iron,6);
  }
  for(let i=0;i<3;i++)m.box([cx-1.15,base-.03+i*.125,cz+2.03-i*.23],[1.06,.14,.35],mul(wood,.84+i*.06));
  m.box([cx,base+.12,cz],[4.45,.24,2.53],dark);
  for(let j=0;j<19;j++)m.box([cx-2.34+j*.26,base+.31,cz],[.244,.12,3.15],mul(wood,.89+.17*rand()));
  m.box([cx+1.00,base+.52,cz-.42],[1.72,.36,1.16],rgb(0x685444));
  for(let row=0;row<3;row++)for(let j=0;j<6;j++){const a=j*Math.PI/5;
    m.box([cx+1.01+.66*Math.cos(a),base+.79+row*.22,cz-.49-.42*Math.sin(a)],[.31,.195,.32],rgb((row+j)%2?0x8e674d:0x71584a));}
  for(const sx of [-1,1])for(const sz of [-1,1]){
    m.tube([cx+sx*1.99,base+.30,cz+sz*1.22],[cx+sx*1.98,base+2.61,cz+sz*1.17],.086,.068,iron,7);
  }
  function shell(ox:number,oz:number,length:number,breadth:number,height:number,tilt:number) {
    const P=(u:number,v:number):V=>{
      const s=Math.sin(Math.PI*(u+.001)/1.002), xx=(u-.5)*length,zz=v*breadth*Math.pow(Math.max(0,s),.56);
      return [ox+xx,base+height+s*.81-zz*zz*.31+tilt*xx,oz+zz];};
    const ribs=[0x947d59,0x9b825b,0x84704e,0xa08a66,0x8f7756].map(rgb);
    for(let j=0;j<14;j++)for(let k=0;k<8;k++){const u=j/14,v=-1+k/4;
      m.quad(P(u,v),P(u,v+.25),P((j+1)/14,v+.25),P((j+1)/14,v),ribs[(Math.floor(k/2)+Math.floor(j/6))%5]);}
    // Fine seams follow the curvature; a few broken strokes suggest weathered grain.
    for(let j=0;j<55;j++){
      const u=.06+.67*rand(),length=.05+.20*rand(),v=(rand()-.5)*1.8;
      let last=add(P(u,v),[0,.018,0]);
      for(let k=1;k<=4;k++){const q=add(P(u+length*k/4,v+.013*Math.sin(j+k)),[0,.018,0]);
        l.segment(last,q,rgb(j%4===1?0xb29c76:0x69583e),j%4===1?.40:.34);last=q;}
    }
    for(const v of [-1,-.52,0,.52,1])for(let j=0;j<14;j++){
      const a=P(j/14,v),b=P((j+1)/14,v);m.tube(a,b,v===0?.05:.033,.033,Math.abs(v)===1?iron:dark,5);}
  }
  shell(cx,cz-.06,6.16,1.95,2.68,.095);
  shell(cx-1.55,cz+.58,3.24,1.38,1.69,-.33);
  m.tube([cx+1.64,base+.8,cz-.76],[cx+1.64,base+3.67,cz-.76],.10,.092,iron,9);
  m.tube([cx+2.13,base+.64,cz+.26],[cx+2.72,base+.12,cz+.30],.103,.123,iron,8);
  m.tube([cx+2.72,base+.12,cz+.30],[cx+2.96,base-.03,cz+.79],.123,.14,iron,8);
  m.tube([cx+1.64,base+3.61,cz-.76],[cx+1.64,base+3.75,cz-.76],.146,.132,dark,9);
  m.pigment=0;m.joint=10;
  m.blob([0,0,0],[.41,.29,.24],rgb(0xf2a058),10,5);
  m.tube([-.13,.05,0],[-.19,.54,.025],.175,.002,rgb(0xeb713e),9);
  m.tube([.08,.04,0],[.15,.41,.02],.15,0,rgb(0xffc375),9);
  m.joint=0;m.pigment=1;
  const pole:V=[-6.1,groundHeight(-6.1,-1.6),-1.6];
  m.tube(pole,add(pole,[0,2.47,0]),.067,.046,dark);
  m.joint=9;m.pigment=0;
  for(let k=0;k<5;k++){
    m.tube([k*.24,-.065*k,0],[(k+1)*.24,-.065*(k+1),.018*k],.214-k*.027,.214-(k+1)*.027,rgb(k%2?0xddd1ab:0xd55636),10);}
  m.joint=0;
}
function balloon(m:Mesh,l:Mesh,rand:()=>number) {
  const woven=rgb(0xc1935c),wood=rgb(0x775338),rim=rgb(0x554031);m.joint=7;m.pigment=0;
  const ring=(y:number,r:number,thick:number,col:V)=>{for(let i=0;i<28;i++){const a=i*turn/28,b=(i+1)*turn/28;
    m.tube([r*Math.cos(a),y,r*Math.sin(a)],[r*Math.cos(b),y,r*Math.sin(b)],thick,thick,col,5);}};
  m.tube([0,-.02,0],[0,.09,0],.57,.62,wood,28);
  for(let i=0;i<28;i++){const a=i*turn/28;m.tube([.55*Math.cos(a),.04,.55*Math.sin(a)],[.86*Math.cos(a),.83,.86*Math.sin(a)],.034,.043,i%4?wood:woven,5);}
  for(let j=0;j<8;j++)ring(.10+.09*j,.61+.031*j,.053,j%2?wood:woven);
  ring(.82,.872,.069,rim);ring(.85,.868,.041,woven);
  for(const a of [0,2.09,4.19]){
    m.tube([.78*Math.cos(a),.78,.78*Math.sin(a)],[0,2.23,0],.027,.016,wood,5);
  }
  m.joint=8;l.joint=8;
  m.tube([0,1.99,0],[.12,6.62,0],.043,.035,rgb(0x8f7957),8);
  const center:V=[.12,6.68,0];m.blob(center,[.252,.263,.251],rgb(0x715036),12,7,.08);
  for(let i=0;i<740;i++){
    const y=1-2*(i+rand())/740,phi=i*2.39996323+(rand()-.5)*.16,a=Math.sqrt(1-y*y);
    const dir:V=[a*Math.cos(phi),y,a*Math.sin(phi)],r=2.70+.21*rand()+.078*Math.sin(phi*4);
    const end=add(center,mul(dir,r)),right=unit(cross(dir,Math.abs(y)>.92?[1,0,0]:[0,1,0])),up=cross(dir,right);
    l.segment(add(center,mul(dir,.14)),end,rgb(i%3?0xe2dece:0xf7eedb),.38+rand()*.22);
    for(let j=0;j<13;j++){
      const ang=turn*(j+rand()*.52)/13,spread=.09+.12*rand();
      const tip=add(end,add(mul(dir,.09+rand()*.11),add(mul(right,Math.cos(ang)*spread),mul(up,Math.sin(ang)*spread))));
      l.segment(end,tip,rgb(i%4?0xfeF9e7:0xf0ecdf),.4+.36*rand());
    }
  }
  l.joint=12;for(let i=0;i<65;i++){
    const p:V=[rand()*42-21,1+rand()*13,rand()*36-23];l.segment(p,add(p,[.016,-.15,.005]),rgb(0xdfd7b9),.84);
    for(let j=0;j<11;j++){const a=j*turn/11;l.segment(p,add(p,[Math.cos(a)*.102,.044+.05*rand(),Math.sin(a)*.102]),rgb(0xffffe4),.80);}
  }
}
export function buildWorld(){
  const solid=new Mesh(),lines=new Mesh(),rand=seedRandom(38621);
  terrain(solid,lines,rand);meadowDetails(solid,rand);harbor(solid,lines,rand);balloon(solid,lines,rand);buildFox(solid);
  lines.joint=13;
  for(let i=0;i<32;i++){
    const a=turn*i/32,b=turn*(i+1)/32;
    lines.segment([.27*Math.cos(a),0,.27*Math.sin(a)],[.27*Math.cos(b),0,.27*Math.sin(b)],rgb(0xfff2bf),1);
  }
  return {solid:new Float32Array(solid.data),lines:new Float32Array(lines.data)};
}
