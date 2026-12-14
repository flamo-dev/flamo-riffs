// Geometry calibrated to the painted 1920 x 1080 view. Positive Z is
// towards the eye. UVs are fixed at construction, never projected per frame.
export function gorgeMesh(){
  const vertices:number[]=[],indices:number[]=[];
  function vertex(x:number,y:number,z:number,layer:number,u=x,v=y){
    const w=1-z/3400;
    vertices.push((x-960)*w,(y-540)*w,z,u/1920,v/1080,layer);
  }
  function sheet(cols:number,rows:number,place:(u:number,v:number,i:number,j:number)=>void){
    const offset=vertices.length/6;
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      place(i/cols,j/rows,i,j);
      if(!i||!j)continue;
      const d=offset+j*(cols+1)+i,c=d-1,b=d-cols-1,a=b-1;
      indices.push(a,c,b,b,c,d);
    }
  }
  // Two distant basins. Each crag rises above its own trailing foothills.
  const spurs=[
    [5,197,184,360],[194,335,165,286],[453,319,157,312],[654,275,146,478],
    [790,423,83,240],[1008,473,125,169],[914,798,129,294],[1190,756,129,410],
    [1322,605,84,522],[1503,814,163,199]
  ];
  sheet(102,60,(u,v)=>{
    const x=2240*u-160,y=1280*v-100;
    const peak=Math.exp(-(((x-257)/280)**2+((y-188)/215)**2));
    vertex(x,y,-4200+890*peak+115*Math.cos(x/161)*Math.sin(y/91),0);
  });
  sheet(202,119,(u,v)=>{
    const x=2072*u-76,y=1190*v-55;
    let height=0;
    for(const [cx,cy,r,h] of spurs){
      const q=(y-cy)/340;
      const dx=(x-cx-q*72)/(r*(.58+Math.max(0,q)));
      height+=h*Math.exp(-dx*dx)*Math.exp(-((q-.32)**2)*2.6);
    }
    const facet=13*Math.cos(x*.075-y*.019)+32*Math.sin(x*.039+y*.014)+9*Math.sin(x*.143+y*.017);
    vertex(x,y,-1840+height+facet,1);
  });
  // Each ledge has a walkable lip and a steep, fluted front wall. Pleats in
  // the rock converge at the two jump marks so the painted feet stay planted.
  for(const right of [false,true]){
    sheet(123,104,(u,v)=>{
      const x=(right?1080:-46)+u*900;
      const y=(right?368:628)+v*(right?764:504);
      const height=right?551-(x-1292)*.15:751-x*.037;
      const distance=right?x-1292:672-x;
      const lip=height+11+Math.max(0,distance)*.19;
      const t=y-lip;
      const flutes=32*Math.sin(x*.029+y*.013)+13*Math.sin(x*.095-y*.031)+8*Math.cos(x*.134+y*.032);
      const depth=t<0?(y-height)*2.2:(lip-height)*2.2+t*.24+flutes*Math.min(1,t/62);
      vertex(x,y,depth,2);
    });
  }
  // The watchtower has a flared stone foot, an octagonal lantern room,
  // upturned roof eaves and a separate finial. The hidden half is closed.
  const rows=[
    [491,71],[472,67],[462,61],[434,57],[390,50],[356,45],[337,43],[331,50],[327,54],
    [321,54],[320,44],[311,42],[281,41],[273,43],[270,54],[265,67],[258,74],
    [255,71],[251,52],[245,40],[240,31],[230,15],[224,8],[217,4],[212,7],[206,3],[201,.2]
  ];
  sheet(48,rows.length-1,(u,v,i,j)=>{
    const a=u*Math.PI*2,[y,r]=rows[j];
    const eave=j>=15&&j<=20;
    const flare=eave?Math.pow(Math.abs(Math.cos(a)),6)*4:0;
    const x=1762+r*Math.cos(a);
    vertex(x,y-flare,22+Math.sin(a)*r,3,1762+(x-1762)*.972,y-flare);
  });
  return {vertices:new Float32Array(vertices),indices:new Uint32Array(indices)};
}
