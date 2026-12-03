import { cloudLightingWGSL } from './flight-light';
import { seedRandom } from './world-mesh';

// Four painted density sprites from clusters of ellipsoids. Only the atmosphere uses billboards.
export function cloudAtlas(){
 const tile=160,w=tile*2,h=tile*2,canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const g=canvas.getContext('2d')!,pixels=g.createImageData(w,h),rng=seedRandom(5931);
 for(let variant=0;variant<4;variant++){
   const lobes=Array.from({length:22},(_,i)=>{
     const x=i<8?-.68+1.36*i/7:(rng()-.5)*1.32;
     const y=.20-Math.cos(x*2.6)*(.15+.16*rng())+(rng()-.5)*.24;
     return {x,y,rx:.19+.18*rng(),ry:.20+.18*rng(),z:rng()*.32};
   });
   for(let y=0;y<tile;y++)for(let x=0;x<tile;x++){
     const u=(x+.5)/tile*2-1,v=(y+.5)/tile*2-1;
     const bend=.028*Math.sin(u*23+v*17+variant)+.014*Math.sin(u*57-v*31);
     let nearest=-8,shade=.5,alpha=0;
     for(const l of lobes){
       const dx=(u-l.x)/l.rx,dy=(v-l.y+bend)/l.ry,dd=1-dx*dx-dy*dy;
       if(dd<=0)continue;
       const nz=Math.sqrt(dd),z=nz*.53+l.z;
       alpha=Math.max(alpha,Math.min(1,dd*3.5));
       if(z>nearest){nearest=z;shade=.34-.22*dx-.31*dy+.31*nz-.21*v;}
     }
     if(!alpha)continue;
     const detail=.028*Math.sin(u*31+Math.sin(v*13))+.020*Math.cos(v*58-u*32);
     const t=Math.max(0,Math.min(1,(shade+detail-.14)/.89));
     const i=((y+Math.floor(variant/2)*tile)*w+x+(variant%2)*tile)*4;
     const shadeColor=[103,121,140],warm=[235,233,218];
     for(let c=0;c<3;c++)pixels.data[i+c]=shadeColor[c]+(warm[c]-shadeColor[c])*t;
     pixels.data[i+3]=alpha*220;
   }
 }
 g.putImageData(pixels,0,0);return canvas;
}
export const cloudWGSL=cloudLightingWGSL+`
struct CloudVert { @builtin(position) pos:vec4f,@location(0) uv:vec2f,@location(1) amount:f32,@location(2) sunlight:f32 };
@group(1) @binding(0) var atlas:texture_2d<f32>;
@group(1) @binding(1) var cloudSampler:sampler;
fn random1(i:f32)->f32 { return fract(sin(i*45.17+9.2)*18743.27); }
@vertex fn cloud(@builtin(vertex_index) vi:u32,@builtin(instance_index) iid:u32)->CloudVert{
 let i=f32(iid);let a=i*2.3999632+.31;
 let radius=25.+random1(i+7.)*52.;
 let drift=cloudWind*scene.eye.w*.46;
 let horizontal=fract((vec2f(cos(a),sin(a))*radius+drift+90.)/180.)*180.-90.;
 let center=vec3f(horizontal.x,-10.+random1(i+2.)*8.5,horizontal.y);
 let distanceFade=1.-smoothstep(72.,87.,max(abs(horizontal.x),abs(horizontal.y)));
 let sz=10.+random1(i+11.)*10.;
 let corners=array<vec2f,6>(vec2f(0,0),vec2f(1,0),vec2f(1,1),vec2f(0,0),vec2f(1,1),vec2f(0,1));
 let uv=corners[vi];let p=center+scene.right.xyz*((uv.x-.5)*sz*1.65)+vec3f(0,1,0)*((.5-uv.y)*sz*.88);
 let tile=vec2f(f32(iid%2u),f32((iid/2u)%2u));
 return CloudVert(scene.view*vec4f(p,1),(.002+uv*.996+tile)*.5,(.37+.30*random1(i+8.))*distanceFade,sunThroughCloud(p.xyz,scene.eye.w));
}
struct CloudOut { @location(0) color:vec4f,@location(1) unused:vec4f };
@fragment fn cloudPaint(v:CloudVert)->CloudOut {let c=textureSample(atlas,cloudSampler,v.uv);
 return CloudOut(vec4f(c.rgb*mix(vec3f(.84,.89,.96),vec3f(1.05,1.03,1.),v.sunlight),c.a*v.amount),vec4f(0));}
`;
