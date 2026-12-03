import { lookAt, seedRandom } from './world-mesh';

// The same sun direction is used by the geometry shadow map and the overhead cloud projection.
export const sunView = lookAt([23,35,17],[0,-1,-3]);

// Generate once. Both the visible cloud layer and its shadow sample this repeating density field.
export function createCloudDensity(size:number){
  const random=seedRandom(71847);
  const octave=(cells:number)=>{
    const grid=Float32Array.from({length:cells*cells},()=>random());
    const at=(x:number,y:number)=>grid[((y%cells+cells)%cells)*cells+(x%cells+cells)%cells];
    return (u:number,v:number)=>{
      const x=u*cells,y=v*cells,ix=Math.floor(x),iy=Math.floor(y);
      const fx=x-ix,fy=y-iy,wx=fx*fx*(3-2*fx),wy=fy*fy*(3-2*fy);
      const a=at(ix,iy)*(1-wx)+at(ix+1,iy)*wx,b=at(ix,iy+1)*(1-wx)+at(ix+1,iy+1)*wx;
      return a*(1-wy)+b*wy;
    };
  };
  const mass=octave(6),fold=octave(12),wisps=octave(26),fringe=octave(48);
  const pixels=new Uint8Array(size*size);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/size,v=(y+.5)/size;
    const bend=(fold(u+.38,v-.21)-.5)*.060;
    const density=.53*mass(u+bend,v-bend)+.29*fold(u,v)+.13*wisps(u+bend,v)+.05*fringe(u,v);
    pixels[y*size+x]=Math.round(255*density);
  }
  return pixels;
}

export const windWGSL=`const cloudWind=vec2f(.91,.36);`;

export const cloudLightingWGSL=windWGSL+`
const sunDirection=normalize(vec3f(23.,36.,20.));
const cloudAltitude=24.;
const weatherSpan=64.;
@group(0) @binding(1) var cloudDensity:texture_2d<f32>;
@group(0) @binding(2) var weatherSampler:sampler;
fn cloudAmount(worldXZ:vec2f,time:f32)->f32 {
  let uv=(worldXZ-cloudWind*time)/weatherSpan+vec2f(.34,.19);
  return smoothstep(.345,.625,textureSampleLevel(cloudDensity,weatherSampler,uv,0.).r);
}
fn sunThroughCloud(p:vec3f,time:f32)->f32 {
  let height=cloudAltitude-p.y;
  let intersection=p.xz+sunDirection.xz*max(0.,height)/sunDirection.y;
  return 1.-cloudAmount(intersection,time)*smoothstep(-1.,1.,height);
}`;

// Diffuse light from the sky, vegetation and timber is evaluated at each receiving point.
export const environmentWGSL=`
fn environmentIrradiance(p:vec3f,n:vec3f,canopy:vec3f,hearth:vec3f,time:f32,cloudSun:f32)->vec3f{
  let radial=length(p.xz/vec2f(13.6,9.65));
  let vegetation=(1.-smoothstep(.77,1.16,radial))*(1.-smoothstep(2.,7.,p.y));
  let shelterRadius=length((p.xz-canopy.xz)/vec2f(3.20,2.24));
  let shelter=(1.-smoothstep(.63,1.83,shelterRadius))*(1.-smoothstep(-.35,.75,p.y-canopy.y));
  let upward=clamp(n.y*.5+.5,0.,1.);
  let sky=mix(vec3f(.46,.53,.63),vec3f(.63,.70,.80),upward);
  let bounce=vegetation*mix(vec3f(.160,.148,.075),vec3f(.045,.044,.015),upward);
  let ambient=(sky+bounce)*(1.-.34*shelter)*mix(.91,1.,cloudSun);
  let toFire=hearth-p;let d2=dot(toFire,toFire);
  let facing=.30+.70*max(0.,dot(n,toFire*inverseSqrt(max(.01,d2))));
  let glow=facing*exp(-d2*.12)*(.97+.03*sin(time*5.));
  return ambient+glow*vec3f(.27,.123,.031);
}`;
