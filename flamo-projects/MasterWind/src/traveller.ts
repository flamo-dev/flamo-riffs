import { clamp, smooth, wind, edge, ground, type Run } from './wind';
import { mantle, mix, between, type V } from './cloth';

const pi=Math.PI,circle=2*pi,cos=Math.cos,sin=Math.sin;
const add=(a:V,b:V):V=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
type MapPoint=(x:number,y:number,z:number)=>V;
type Row=[number,number,number,number]; // painting Y, left and right silhouette, half depth
type Ink=[number,number,number];
const umber:Ink=[.20,.125,.10],black:Ink=[.102,.074,.071],cord:Ink=[.60,.16,.08];
const ochre:Ink=[.82,.54,.27],gold:Ink=[.94,.69,.33];

export const modelScale=.666;
// Only the drawing follows this short take-off arc. Input, gusts and
// collision tests keep the uninterrupted flight clock, even on a double tap.
export const toeOff=.175;
export function launchView(s:Run):Run{
  const age=s.time-s.jumpAt;
  if(s.jumpAt<0||age>=.365||(s.mode!=='jump'&&s.mode!=='glide'))return s;
  const x=edge-14,travel=smooth(toeOff,.365,age);
  return {...s,x:mix(x,s.x,travel),y:mix(ground(x),s.y,smooth(.123,.365,age))};
}

export function traveller(){
  const silk=mantle();
  const vertices=new Float32Array(24000*8),indices=new Uint16Array(130000);
  let n=0,m=0;
  function vertex(p:V,u:number,v:number,r=1,g=r,b=r){
    const k=8*n++;vertices[k]=p[0];vertices[k+1]=p[1];vertices[k+2]=p[2];
    vertices[k+3]=u;vertices[k+4]=v;vertices[k+5]=r;vertices[k+6]=g;vertices[k+7]=b;
  }
  function grid(cols:number,rows:number,emit:(u:number,v:number,i:number,j:number)=>void){
    const start=n;
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      emit(i/cols,j/rows,i,j);
      if(i&&j){
        const d=start+j*(cols+1)+i,c=d-1,b=d-cols-1,a=b-1;
        indices[m++]=a;indices[m++]=c;indices[m++]=b;
        indices[m++]=b;indices[m++]=c;indices[m++]=d;
      }
    }
  }
  // Revolve elliptical sections with the artist's ink registered to the rest
  // pose. The opposite flank shares the painted palette without a flat card.
  let headMap:MapPoint,coatMap:MapPoint,sashMap:MapPoint,wrapMap:MapPoint;
  function loft(map:MapPoint,profile:Row[],z:number,tone=1,wrinkle=0,sides=18){
    grid(sides,profile.length-1,(u,v,i,j)=>{
      const [y,left,right,rz]=profile[j],a=u*circle;
      const x=mix(left,right,.5+.5*cos(a)),pleat=wrinkle*sin(a*7+v*3)*sin(pi*v);
      const p=map(x+pleat*cos(a),y,z+(rz+pleat)*sin(a));
      if(map===coatMap){
        vertex(p,384+323+(x-158)*.45,417+(y-86)*.33,1.01);
      }else if(map===wrapMap){
        vertex(p,Math.max(186-(y-82)*.78,x*.88+24),Math.max(89,y*.91+8),.98);
      }else if(map===sashMap){
        vertex(p,238+(x-208)*.21,157+(y-150)*.66,.94);
      }else vertex(p,x,map===headMap?Math.max(67,y):y,tone*(.97+.045*cos(7*a+v*3)));
    });
  }
  function ball(p:V,rx:number,ry:number,rz:number,ink:Ink){
    grid(10,7,(u,v)=>{
      const a=circle*u,b=pi*v;vertex([p[0]+rx*cos(a)*sin(b),p[1]+ry*cos(b),p[2]+rz*sin(a)*sin(b)],-1,0,...ink);
    });
  }
  function tube(a:V,b:V,r:number,end:number,ink:Ink,sides=7){
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],d=Math.hypot(x,y,z)||1;
    const h=Math.hypot(x,y),ax=h?-y/h:1,ay=h?x/h:0;
    grid(sides,1,(u,v)=>{
      const p=v?b:a,w=v?end:r,ca=cos(circle*u)*w,sa=sin(circle*u)*w;
      vertex([p[0]+ca*ax-sa*ay*z/d,p[1]+ca*ay+sa*ax*z/d,p[2]+sa*h/d],-1,0,...ink);
    });
  }
  let lean=0,flutter=0;
  function update(s:Run,dt:number){
    n=0;m=0;
    const t=s.time,local=wind(s.x,s.y-96,t,s.seed);
    const landing=s.mode==='land'||s.mode==='returned';
    const flight=['jump','glide','lost'].includes(s.mode);
    const age=t-s.jumpAt;
    const air=flight?smooth(.12,.32,age):landing?1-smooth(0,.25,s.age):0;
    const open=air*s.grip;
    // Compress, drive off the back toe, then let the leading knee float.
    // Start the arms before the feet and delay the shoulder turn until lift.
    const release=landing?1-smooth(0,.214,s.age):flight?1:0;
    const leap=release*smooth(0,.092,age)*(1-smooth(.025,.97,s.grip));
    const drive=smooth(.09,.19,age);
    const coil=leap*(1-drive);
    const spring=leap*drive*(1-smooth(.19,.36,age));
    const lift=smooth(.089,.255,age);
    const reach=smooth(.067,.243,age);
    const crest=smooth(.244,.72,age);
    const descend=smooth(-16,238,landing?s.landSpeed:s.vy);
    const impact=landing?Math.sin(pi*smooth(0,.47,s.age)):0;
    const gust=Math.tanh((local.across-(flight?s.vx:0))/166);
    lean+=(gust-lean)*(1-Math.exp(-dt*5.1));
    flutter+=dt*(5.2+3*Math.abs(gust));
    const breath=sin(t*2.25);
    const roll=.012*breath-.055*lean+.11*impact;
    const pitch=mix(roll,.24+.54*open+s.pitch*.009,air)+.34*coil+.12*spring-(.125-.137*crest)*leap*air;
    const yaw=.015+air*.43+open*.69+.045*sin(.98*t)-(.22-.14*crest)*leap;
    const shift=-7*lean+impact*11+13*coil+8*spring;
    const sink=2.4*breath+impact*29+air*(10+25*open)+34*coil-14*spring;
    // Shoulder is the pivot. The skeleton faces +X in its rest frame, +Z
    // points towards the viewer. Yaw reveals the back during the crossing.
    const transform=(x:number,y:number,z:number,angle=pitch,bearing=yaw):V=>{
      x-=206;y-=106;
      const u=x*cos(angle)-y*sin(angle);
      return [u*cos(bearing)+z*sin(bearing)+shift,x*sin(angle)+y*cos(angle)+sink,z*cos(bearing)-u*sin(bearing)];
    };
    const body:MapPoint=(x,y,z)=>transform(x,y,z);
    const head:MapPoint=(x,y,z)=>transform(x,y,z,.16*pitch-.085*air+.13*coil-.055*spring,yaw*.54);
    headMap=head;
    const hips=body(206,222,0);
    // Rock the heel at push-off, bend at each knee, then trail the boots.
    for(const side of [-1,1]){
      const near=side===1;
      const tuck=air*(1-open)*(1-.51*smooth(-44,202,s.vy));
      const thigh=.02+air*(near?-.30:-.11)-tuck*(near?1.13:.4)+.1*sin(t*4+side)*open;
      const calf=air*(near?.43:.25)+tuck*(near?1.07:1.49)-.14*s.load;
      const x0=near?211:182,z0=side*19;
      let thighMap:MapPoint=(x,y,z)=>{
        const f=smooth(230,288,y);
        const p=body(206+(x-208)*cos(thigh)+(x0-206)*f-(y-229)*sin(thigh),
          229+(x-208)*sin(thigh)+(y-229)*cos(thigh),z+z0);
        p[0]+=impact*f*13;
        return p;
      };
      const knee=thighMap(208,289,0);
      let lower:MapPoint=(x,y,z)=>{
        const a=pitch+calf,v=(x-208)*cos(a)-(y-289)*sin(a);
        const p:V=[knee[0]+v*cos(yaw)+z*sin(yaw),knee[1]+(x-208)*sin(a)+(y-289)*cos(a),knee[2]-v*sin(yaw)+z*cos(yaw)];
        const planted=(1-air)*smooth(288,337,y);
        p[0]=mix(p[0],x-207+(near?0:-34),planted);
        p[1]=mix(p[1],y-106-(near?0:2),planted);
        return p;
      };
      // Solve hip–knee–ankle in the facing plane. Rotation about the
      // toe keeps the sole on the ledge while the heel peels away.
      let boot=lower;
      if(leap>0){
        const hip=body(206,229,z0);
        const roll=(near?.24:.7)*smooth(near?.064:.11,toeOff,age);
        const dx=((near?37:3)-hip[0]-36*cos(roll)+19*sin(roll))/cos(yaw);
        // Account for the rising drawing origin until the toe releases.
        const rise=clamp((ground(edge-14)-s.y)/modelScale,0,10);
        const dy=(near?249:253)+rise-hip[1]-36*sin(roll)-19*cos(roll);
        const d=clamp(Math.hypot(dx,dy),12.01,107.99);
        const down=Math.atan2(-dx,dy);
        const bend=down-Math.acos((d*d+60*60-48*48)/(120*d));
        const shin=down+Math.acos((d*d+48*48-60*60)/(96*d));
        const free=near?lift:smooth(toeOff,.31,age);
        const upperAngle=mix(bend,near?-1.96+.34*crest+.95*descend:.81-.32*crest-.31*descend,free);
        const lowerAngle=mix(shin,near?.27+.26*crest+.16*descend:1.1+.22*crest-.74*descend,free);
        const footAngle=mix(roll,near?.58+.28*crest-.63*descend:1.24+.27*crest-.97*descend,free);
        function segment(origin:V,axis:number,angle:number):MapPoint{
          return (x,y,z)=>{
            const u=(x-208)*cos(angle)-(y-axis)*sin(angle);
            return [origin[0]+u*cos(yaw)+z*sin(yaw),origin[1]+(x-208)*sin(angle)+(y-axis)*cos(angle),
              origin[2]-u*sin(yaw)+z*cos(yaw)];
          };
        }
        const rising=segment(hip,229,upperAngle);
        const trailing=segment(rising(208,289,0),289,lowerAngle);
        const pointed=segment(trailing(208,337,0),337,footAngle);
        const blend=(rest:MapPoint,pose:MapPoint):MapPoint=>(x,y,z)=>between(rest(x,y,z),pose(x,y,z),leap);
        thighMap=blend(thighMap,rising);
        boot=blend(lower,pointed);
        lower=blend(lower,trailing);
      }
      loft(thighMap,[[229,194,223,10],[241,184,240,22],[254,174,247,26],[275,175,243,25],[290,185,231,20],[302,192,217,13]],0,near?1:.76,2.4);
      loft(lower,[[284,190,223,14],[294,188,220,16],[307,192,220,14],[322,195,219,12],[335,194,220,12],[343,194,220,11]],0,near?1:.79,.65);
      loft(boot,[[328,206,210,.2],[332,200,218,10],[337,193,224,14],[342,191,242,16],[347,191,252,17],[353,192,253,17],[356,195,247,15],[356.5,205,243,7],[357,221,221,0]],0,near?1:.75,0);
    }
    // Jacket, belt and the rolled, indigo collar.
    coatMap=(x,y,z)=>body(x,y,z);
    loft(coatMap,[[86,192,223,15],[109,166,235,40],[138,172,251,42],[151,171,248,43],[174,177,246,38],[200,169,248,39],[224,164,255,45],[231,161,256,46],[242,168,246,44],[247,190,231,30]],0,.92,2.6,26);
    sashMap=(x,y,z)=>body(x,y,z);
    loft(sashMap,[[153,182,243,36],[158,171,252,43],[166,174,251,45],[177,172,250,42],[184,175,247,39]],0,.95,1.4);
    loft(head,[[45,192,221,13],[57,179,233,28],[67,179,237,29],[71,181,240,27],[74,183,234,25],[81,187,237,23],[86,192,235,22],[90,192,225,21],[103,186,224,22]],0,1.01,0,25);
    // A tied knot on the chest, with the weight of the mantle behind it.
    wrapMap=(x,y,z)=>body(x,y,z);
    loft(wrapMap,[[82,191,205,19],[87,175,220,33],[97,163,239,46],[102,170,244,48],[110,157,242,55],[116,152,247,54],[125,149,242,50],[131,150,220,43],[138,154,196,30]],0,1.04,2.4,30);
    ball(body(242,113,14),4.1,5,5,umber);
    // Braided conical hat with a separate underside, bamboo rim and crown.
    const brim=(u:number,v:number,bottom=false):V=>{
      const a=circle*u,r=91*v;
      return head(187+10*v+r*cos(a),16+48*v-18*v*cos(a)+(4+17*open)*v*sin(a)+(bottom?3:0),r*sin(a));
    };
    for(const underside of [true,false]){
      grid(64,11,(u,v)=>{
        const a=circle*u;
        const tx=187+10*v+83*v*cos(a),ty=23+41*v-16*v*cos(a)+2*v*sin(a);
        vertex(brim(u,v,underside),tx,ty,underside?.48:1.04);
      });
    }
    for(let i=0;i<56;i++){
      const a=brim(i/56,1),b=brim((i+1)/56,1);
      tube(a,b,1.25,1.25,i%4?[.32,.18,.094]:[.72,.45,.22],5);
      if(i%2===0)tube(brim(i/56,.09),a,.32,.64,[.43,.25,.11],4);
    }
    ball(head(187,16,0),10,5,10,black);
    // Strands and the two loose red ties share the airflow of the cape.
    function strands(root:V,count:number,len:number,drop:number,ink:Ink){
      for(let i=0;i<count;i++){
        let a=root;
        for(let j=1;j<=9;j++){
          const u=j/9,flex=u*u,w=sin(7.2*u-flutter+i*.7);
          const b=add(root,[len*u*(-.97+.27*(lean+.1)*u)*(drop?0:1)+len*flex*lean*(drop?.76:.18)+i*u*1.9,
            (drop?len*u:-13*sin(pi*u)+12*flex)+w*u*(drop?4:9)+(i-count*.45)*u*2.4+sin(i*4+4*u)*u*4,
            5*sin(pi*u+i)*u]);
          tube(a,b,(1-u)*2.6+.32,(1-u)*2.3+.15,i===0&&!drop?cord:ink,4);a=b;
        }
      }
    }
    strands(head(187,15,0),6,74,0,black);
    strands(head(187,82,0),4,48,0,black);
    // A waist loop and two lobes turn independently of the loose hem.
    const jar:MapPoint=(x,y,z)=>{
      const p=body(x-5+lean*(y-175)*.11,y-2,z+53);
      p[1]+=open*(36+(y-175)*.35);p[0]-=open*12;
      return p;
    };
    loft(jar,[[174,182,186,2],[181,180,188,5],[187,177,193,8],[195,174,196,12],[203,177,194,9],[206,179,190,7],[210,167,193,15],[220,160,195,19],[232,161,191,16],[239,171,185,6],[240,175,179,2]],0,1.08);
    tube(jar(188,203,10),jar(198,186,8),1.9,1.6,cord);
    strands(jar(189,230,10),3,22,1,cord);
    const grip=body(289,143,57);
    const guard=body(259,178,55),base=body(157,241,46);
    tube(base,guard,5.4,5.1,[.24,.14,.09]);
    for(const r of [.04,.08,.46,.945,.98]){
      tube(between(base,guard,r),between(base,guard,r+.025),5.65,5.65,ochre);
    }
    tube(guard,grip,4.4,3.8,umber);
    for(let i=0;i<5;i++)tube(between(guard,grip,.18+i*.15),between(guard,grip,.21+i*.15),4.55,4.55,ochre);
    tube(body(250,169,55),body(269,186,55),3.2,3.2,ochre);
    ball(grip,5.5,5.2,5,gold);
    const tassel=add(grip,[lean*7,19,1]);
    tube(grip,tassel,1.25,1.1,cord);
    ball(tassel,3.1,3.7,3,ochre);
    strands(tassel,6,56,1,cord);

    const hands:V[]=[];
    for(const side of [-1,1]){
      const near=side===1;
      const shoulder=body(201,121,38*side);
      const tilt=side*(air*10*sin(t*2.25)+s.pitch*.59);
      // The leading wrist sweeps up from the ribs. The other arm opens
      // behind the shoulders, keeping the mantle clear of the face.
      const elbowArc=near?between([-19,43,16],[51,18-11*crest,22],reach):between([16,43,-15],[-48,10+9*crest,-22],reach);
      const handArc=near?between([20,38,24],[88+13*crest,-23+13*crest+16*descend,26],reach):between([52,19,-24],[-101,-6+14*crest,-33],reach);
      const elbow=between(between(body(211,161,53*side),
        between(add(shoulder,[side*44,30,side*23]),transform(193,88+tilt,111*side,0,yaw),open),air),
        add(shoulder,elbowArc),leap);
      const hand=between(between(body(244,200,61*side),
        between(add(shoulder,[side*97,-11,side*28]),transform(182,74+tilt,194*side,0,yaw),open),air),
        add(shoulder,handArc),leap);
      const palm=near?leap*smooth(.12,.248,age):0;
      hands.push(hand);ball(hand,10-2*palm,10+palm,10-2*palm,[.72,.43,.24]);
      // Section frames follow the two arm bones. Keeping the cuff normal
      // to the forearm avoids a flat elbow during the pull.
      function sleeve(a:V,b:V,lo:number,hi:number,startX:number,endX:number):MapPoint{
        const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
        const len=Math.hypot(dx,dy,dz)||1;
        const ax=dx/len,ay=dy/len,az=dz/len;
        const cs=cos(yaw),sn=sin(yaw);
        const bx=cs*(1-air),by=-air*side,bz=-sn*(1-air);
        const dot=ax*bx+ay*by+az*bz;
        const div=Math.sqrt(Math.max(.001,bx*bx+by*by+bz*bz-dot*dot));
        const ux=(bx-dot*ax)/div,uy=(by-dot*ay)/div,uz=(bz-dot*az)/div;
        return (x,y,z)=>{
          const t=(y-lo)/(hi-lo),p=between(a,b,t),r=x-mix(startX,endX,t);
          return [p[0]+r*ux+z*(uy*az-uz*ay),p[1]+r*uy+z*(uz*ax-ux*az),p[2]+r*uz+z*(ux*ay-uy*ax)];
        };
      }
      const upper=sleeve(shoulder,elbow,121,161,201,211);
      const lower=sleeve(elbow,between(hand,elbow,.265*palm),162,201,211,244);
      loft(upper,[[111,190,209,12],[119,180,226,21],[137,179,227,24],[145,179,232,25],[151,184,229,22],[157,183,233,25],[164,194,227,19],[167,201,222,12]],0,near?1:.86,1.7);
      loft(lower,[[155,195,220,13],[162,199,224,14],[174,209,232,13],[181,215,239,12],[186,218,241,12],[192,226,243,10],[195,228,247,11],[201,232,253,12],[207,239,256,9],[211,245,253,4]],0,near?1:.88,.6);
      for(let j=0;j<4;j++){
        const p=lower(236+j*4,201+j*.62,7);
        ball(between(p,hand,palm),2.75,3.8,3.6,[.83-j*.034,.54-j*.03,.34-j*.02]);
      }
      if(near){
        // Keep topology fixed: fingers fold into the closed hand at rest.
        for(let j=0;j<4;j++){
          const root=add(hand,[(j-1.5)*2.84*palm,-6*palm,(j-1)*2.58*palm]);
          const tip=add(root,[(-3-j+6*crest)*palm,(-17+1.51*(j-1)**2)*palm,1.8*palm]);
          tube(root,tip,2.7,1.7,[.74,.46,.31]);
          ball(tip,1.8,2,1.9,[.78,.50,.34]);
        }
        tube(hand,add(hand,[-11*palm,-10*palm,6*palm]),4,2.8,[.75,.46,.31]);
      }
    }
    // The middle pin sits at the nape. Side pins run to the two wrists,
    // never to the front fastening or the chin.
    const seam=[body(164,104,-40),body(159,107,0),body(193,119,44)];
    silk.update(s,{neck:body(206,106,0),seam,hips,hands,open,air},dt);
    grid(silk.width,silk.length,(v,u,i,j)=>{
      const p=silk.pos[j*(silk.width+1)+i];
      const tx=300-299*u;
      const top=120-26*smooth(.34,.65,u);
      const bottom=168+119*smooth(.1,.68,u);
      const shade=1+.068*sin(v*31+u*3)+.043*sin(13*u-flutter+v*7);
      vertex(p,384+tx,mix(top,bottom,v),shade);
    });
    if(n*8>vertices.length||m>indices.length)throw Error('角色网格超出缓冲区容量');
    return {vertices:vertices.subarray(0,8*n),indices:indices.subarray(0,m)};
  }
  return {update,vertices,indices};
}
