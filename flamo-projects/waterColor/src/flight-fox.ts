import { Mesh, rgb, turn, sub, cross, unit, type V } from './world-mesh';

// Sections run from the tail toward the nose. One continuous coat keeps the silhouette clean.
type Section=[z:number,y:number,width:number,height:number,x?:number];
function coat(mesh:Mesh,sections:Section[],color:(band:number,angle:number)=>V){
  const count=16;
  const ring=([z,y,w,h,x=0]:Section)=>Array.from({length:count},(_,i):V=>{
    const a=turn*i/count;return [x+Math.cos(a)*w,y+Math.sin(a)*h,z];});
  const rings=sections.map(ring);
  const normals=rings.map((ring,j)=>ring.map((_,i)=>{
    const around=sub(ring[(i+1)%count],ring[(i+count-1)%count]);
    const along=sub(rings[Math.min(j+1,rings.length-1)][i],rings[Math.max(0,j-1)][i]);
    return unit(cross(around,along));
  }));
  for(let j=0;j+1<rings.length;j++){
    for(let i=0;i<count;i++){
      const k=(i+1)%count,c=color(j,turn*(i+.5)/count);
      mVertex(j,i,c);mVertex(j,k,c);mVertex(j+1,k,c);
      mVertex(j,i,c);mVertex(j+1,k,c);mVertex(j+1,i,c);
    }
  }
  function mVertex(j:number,i:number,c:V){mesh.point(rings[j][i],normals[j][i],c);}
}

export function buildFox(m:Mesh){
  const ginger=rgb(0xd47a35),sun=rgb(0xe58a3e),rust=rgb(0xc16024);
  const cream=rgb(0xffefd6),ivory=rgb(0xfff6e4),ear=rgb(0x542e26),foot=rgb(0x432920),black=rgb(0x231b1b);
  m.joint=1;m.pigment=0;
  coat(m,[[-.66,.53,.015,.018],[-.54,.54,.19,.23],[-.36,.54,.246,.27],[-.12,.54,.21,.205],
    [.11,.56,.175,.19],[.28,.62,.195,.26],[.37,.69,.15,.23],[.41,.73,.028,.06]],
    (j,a)=>Math.sin(a)<-.60&&j>=4?cream:j<2?ginger:Math.sin(a)>.25?sun:ginger);
  // Broad white bib with a tapered bottom, visible from both front and side.
  m.blob([0,.68,.315],[.188,.242,.158],cream,13,8);
  m.tube([0,.59,.327],[0,.39,.334],.137,.018,ivory,6);
  coat(m,[[.15,.89,.03,.04],[.24,.90,.213,.204],[.36,.91,.246,.203],[.45,.9,.21,.151],
    [.53,.87,.143,.096],[.64,.857,.065,.049],[.69,.866,.018,.019]],
    (j,a)=>Math.sin(a)<(j>=3?.01:-.30)?ivory:j>=4?sun:ginger);
  for(const side of [-1,1]){
    // Pointed cheek ruff, with the widest section behind the eyes.
    const fringe:V=[side*.30,.88,.245],jaw:V=[side*.144,.759,.38],front:V=[side*.171,.873,.48];
    m.tri(fringe,jaw,front,cream,[side,.10,.20]);
    m.tri(fringe,[side*.23,.91,.336],front,ivory,[side,.18,.30]);
    const inner:V=[side*.048,1.009,.342],outer:V=[side*.244,1.022,.306];
    const back:V=[side*.153,1.005,.164],tip:V=[side*.189,1.277,.215];
    m.tri(inner,outer,tip,ginger,[side*.11,.29,.95]);
    m.tri(back,inner,tip,rust,[-side*.68,.22,-.68]);m.tri(outer,back,tip,rust,[side*.77,.25,-.49]);
    m.tri([side*.085,1.046,.334],[side*.212,1.054,.307],[side*.183,1.229,.244],cream,[side*.11,.29,.95]);
    m.tri([side*.173,1.234,.241],[side*.199,1.236,.237],tip,ear,[side*.08,.29,.95]);
    m.blob([side*.185,.942,.453],[.030,.034,.029],black,10,6);
    m.blob([side*.204,.956,.474],[.008,.008,.008],ivory,7,4);
  }
  m.blob([0,.869,.665],[.066,.043,.049],black,10,6);
  for(let i=0;i<4;i++){
    m.joint=2+i;const hind=i>=2;
    const knee:V=[0,-.144,hind?.092:-.012],hock:V=[0,-.244,hind?-.045:.011],toe:V=[0,-.344,hind?-.03:.025];
    m.tube([0,.063,0],knee,hind?.132:.069,hind?.082:.052,hind?rust:ginger,9);
    m.tube(knee,hock,hind?.081:.054,.043,foot,8);m.tube(hock,toe,.044,.035,foot,8);
    m.blob([0,-.34,toe[2]+.033],[.052,.037,.084],foot,10,5);
  }
  m.joint=6;
  coat(m,[[-1.19,.348,.009,.01,.158],[-1.112,.366,.066,.061,.15],[-1.01,.409,.122,.112,.132],
    [-.882,.43,.164,.166,.108],[-.704,.404,.198,.185,.076],[-.52,.319,.168,.157,.045],
    [-.35,.179,.122,.122,.024],[-.18,.069,.089,.102,.008],[0,0,.072,.081]],
    (j,a)=>j<3||j===3&&Math.sin(a)<-.52?ivory:j===3&&Math.sin(a)>.55?sun:ginger);
}
