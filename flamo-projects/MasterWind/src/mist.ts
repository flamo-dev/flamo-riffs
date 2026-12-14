import { gorgeMesh } from './karst';
import type { NodeScriptContext, EntityHandle } from '/vendor/flamo-runtime/index.es.js';
import { reedMaterial, reedMotion } from './reeds';
import { beaconMaterial, beaconMotion } from './beacon';
import { edge, ground, type Run } from './wind';

// Two drifting mist volumes are sampled at quarter resolution.
const common = `
struct Frame { camera:vec2f, time:f32, seed:f32, air:vec2f, pad:vec2f, beacon:vec4f, view:vec4f }
@group(0) @binding(0) var<uniform> f:Frame;
struct Out { @builtin(position) p:vec4f, @location(0) uv:vec2f }
@vertex fn vs(@builtin(vertex_index) i:u32)->Out {
 let p=array<vec2f,3>(vec2f(-1,-1),vec2f(3,-1),vec2f(-1,3));var o:Out;
 o.p=vec4f(p[i],0,1);o.uv=p[i]*vec2f(.5,-.5)+.5;return o;
}
`;
const vapour = common+`
fn hash(p:vec2f)->f32{
 var a=fract(vec3f(p.xyx)*vec3f(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);
 return fract((a.x+a.y)*a.z);
}
fn noise(p:vec2f)->f32{
 let i=floor(p);let r=fract(p);let u=r*r*(3.-2.*r);
 return mix(mix(hash(i),hash(i+vec2f(1,0)),u.x),mix(hash(i+vec2f(0,1)),hash(i+1.),u.x),u.y);
}
fn fbm(p:vec2f)->f32{
 let q=mat2x2f(.84,.54,-.54,.84);
 let a=q*p*2.08+15.4;let b=q*a*2.03-5.2;let c=q*b*2.12+37.;
 return noise(p)*.52+noise(a)*.26+noise(b)*.14+noise(c)*.08;
}
fn wash(uv:vec2f,depth:f32)->f32{
 let t=f.time;let seed=f.seed+depth*24.;
 let p=uv*vec2f(4.7+depth,10.+depth*2.)+vec2f(seed,seed*.39);
 let adv=f.air*(.58+depth*.50)+vec2f(0.,.016*t);
 let warp=vec2f(fbm(p*.67+adv*.75+vec2f(0.,t*.037)),fbm(p*.61-vec2f(t*.035,11.7)));
 let q=p+adv+1.48*warp;
 let curls=fbm(q+vec2f(0.,.3*sin(t*.18+uv.x*7.)));
 let stream=uv.y-.35-depth*.22+.068*sin(uv.x*6.+t*.08+seed)+.14*(warp.y-.5);
 let belt=exp(-stream*stream/(.006+depth*.004));
 let wisps=smoothstep(.31,.76,curls)*(.76+.24*noise(q*3.2));
 return belt*wisps*(.45+.22*depth);
}
@fragment fn fs(o:Out)->@location(0) vec4f{
 let uv=o.uv;let distant=wash(uv+f.camera*.15,0.12);let middle=wash(uv+f.camera*.45,.84);
 return vec4f(distant,middle,wash(uv+vec2f(0.,-.29),.89),1);
}`;
const composite=common+`
@group(0) @binding(1) var distant:texture_2d<f32>;
@group(0) @binding(2) var ridges:texture_2d<f32>;
@group(0) @binding(3) var banks:texture_2d<f32>;
@group(0) @binding(4) var unlitPane:texture_2d<f32>;
@group(0) @binding(5) var washes:texture_2d<f32>;
@group(0) @binding(6) var silk:sampler;
${beaconMaterial}
${reedMaterial}
struct Stone {
  @builtin(position) p:vec4f,@location(0) uv:vec2f,@location(1) world:vec3f,
  @location(2) @interpolate(flat) layer:u32
}
@vertex fn ridgeVertex(@location(0) pos:vec3f,@location(1) uv:vec2f,@location(2) layer:f32)->Stone{
  let angle=clamp(f.camera.x*.95+f.view.w*.108+.006*sin(f.time*.39),-.105,.11);
  let tilt=clamp(f.camera.y*1.58+.003*cos(f.time*.4),-.037,.032);
  let x=pos.x*cos(angle)+pos.z*sin(angle);
  let z=pos.z*cos(angle)-pos.x*sin(angle);
  let y=pos.y*cos(tilt)-z*sin(tilt);
  let w=1.-z/3400.;
  var out:Stone;
  let offset=vec2f(f.view.y/960.+f.view.x-1.,1.-f.view.x-f.view.z/540.);
  out.p=vec4f(vec2f(x/960.,-y/540.)*f.view.x+offset*w,.46-z/3050.,w);
  out.uv=uv;out.world=pos;out.layer=u32(layer);return out;
}
fn fleck(xy:vec2f)->f32{
  var v=fract(vec3f(xy.xyx)*vec3f(.1031,.1030,.0973));
  v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z)-.5;
}
// Separate the indigo wash from warm pigments in the rock, leaving
// luminous bare paper between the peaks. The grain is fixed to the world.
fn pigment(c:vec3f)->vec3f{
  let value=dot(c,vec3f(.28,.58,.14));
  let dark=vec3f(.063,.109,.128);
  let blue=mix(dark,vec3f(.238,.32,.35),smoothstep(.16,.51,value));
  let wash=mix(blue,vec3f(.979,.952,.882),smoothstep(.41,.98,value));
  let amber=smoothstep(.018,.265,c.r-c.b);
  let warm=mix(c*vec3f(1.03,.98,.90),vec3f(.78,.46,.19),.10);
  return mix(wash,warm,amber*.92);
}
@fragment fn shadeStone(o:Stone)->@location(0) vec4f{
  let p=o.uv*vec2f(1920,1080);
  let screen=(o.p.xy*1.2-f.view.yz)/(f.view.x*vec2f(1920,1080));
  let grain=fleck(floor(p*.9));
  let normal=normalize(cross(dpdx(o.world),dpdy(o.world)));
  let side=dot(normal,normalize(vec3f(-.6,-.62,.51)));
  let fog=textureSampleLevel(washes,silk,screen,0).rgb;
  let paper=vec3f(.982,.949,.874);
  if(o.layer==0u){
    let c=textureSampleLevel(distant,silk,clamp(o.uv,vec2f(.002),vec2f(.998)),0).rgb;
    let l=dot(c,vec3f(.33,.56,.11));
    let ivory=paper+vec3f((l-.89)*.53+grain*.021);
    let skyline=smoothstep(.015,.167,c.r-c.b);
    var scene=mix(pigment(c),ivory,skyline);
    // A cinnabar sun, printed into the paper, behind the grey wash.
    let sun=(p-vec2f(1214.,236.))/121.;
    let radius=length(sun)+grain*.008+.002*sin(sun.x*104.);
    let edge=1.-smoothstep(.992,1.006,radius);
    let dye=mix(vec3f(.758,.207,.111),vec3f(.956,.563,.266),clamp(.49+sun.y*.48,0.,1.));
    let stain=dye+(l-.89)*1.05+grain*.041;
    scene=mix(scene,stain,.96*edge*skyline);
    let haze=smoothstep(.06,1.,sun.y)*(.21+.19*sin(p.y*.117+sin(p.x*.032+f.air.x)));
    scene=mix(scene,paper,clamp(fog.x*.84+haze*edge+.04,0.,.86));
    let veil=exp(-pow(abs((p.y-305.+14.*sin(.006*p.x+f.air.x))/17.),2.));
    let fringe=exp(-pow(abs((p.y-318.+11.*sin(.009*p.x+f.air.x))/5.),2.));
    let sweep=smoothstep(903.,1160.,p.x)*(1.-smoothstep(1195.,1470.,p.x));
    return vec4f(mix(scene,paper,sweep*(veil*.53+fringe*.30)),1.);
  }
  if(o.layer==1u){
    let c=textureSampleLevel(ridges,silk,o.uv,0);
    if(c.a<.01){discard;}
    let shade=c.rgb*(.975+.027*side);
    let mass=mix(pigment(shade),paper,.073+fog.y*1.06+fog.z*.79);
    return vec4f(mass+grain*.018,c.a*.93);
  }
  if(o.layer==2u){
    if(p.y<457.&&abs(p.x-1762.)<65.){discard;}
    let c=paintReeds(o.uv,textureSampleLevel(banks,silk,o.uv,0));
    if(c.a<.03){discard;}
    let heel=smoothstep(821.,1100.,p.y)*smoothstep(490.,870.,p.x);
    let cliff=mix(pigment(c.rgb),c.rgb,.25)*(.985+.084*side);
    return vec4f(mix(cliff,paper,heel*(.07+.68*fog.z))+grain*.022,c.a);
  }
  let c=textureSampleLevel(banks,silk,o.uv,0);
  let paneUV=(p-vec2f(1720,262))/vec2f(86,60);
  var pane=textureSampleLevel(unlitPane,silk,paneUV,0);
  if(any(paneUV<vec2f(0.))||any(paneUV>vec2f(1.))){pane.a=0.;}
  let base=mix(vec3f(.201,.164,.125),c.rgb,smoothstep(.16,.7,c.a));
  let tower=drawBeacon(p,base,pane)*(.98+.081*side);
  return vec4f(tower,1.);
}`;
type ArtPool={getBitmap(id:string):Promise<ImageBitmap|OffscreenCanvas|null>};
export function landscape(ctx:NodeScriptContext,layers:Pick<EntityHandle,'design'>[],id:string,seed:number){
  const surface=ctx.createGpuSurface({imageId:id+'-valley',width:1600,height:900,sampling:'linear'});
  let alive=true,node:ReturnType<typeof ctx.scene.create>|undefined;
  async function mount(){
    await surface.ready;if(!alive)return;
    const device=surface.device,pool=ctx.instance.app.getResourcePool().imageRegistry as unknown as ArtPool;
    const papers=await Promise.all(layers.map(layer=>pool.getBitmap(layer.design().media!.assetId)));
    if(!alive)return;
    const pipelines=await Promise.all([vapour,composite].map((code,i)=>{
      const module=device.createShaderModule({code});
      if(i)return device.createRenderPipelineAsync({layout:'auto',vertex:{module,entryPoint:'ridgeVertex',
        buffers:[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:'float32x3'},
          {shaderLocation:1,offset:12,format:'float32x2'},{shaderLocation:2,offset:20,format:'float32'}]}]},
        fragment:{module,entryPoint:'shadeStone',targets:[{format:'rgba8unorm',blend:{
          color:{srcFactor:'src-alpha',dstFactor:'one-minus-src-alpha'},alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha'}}}]},
        primitive:{topology:'triangle-list'},depthStencil:{format:'depth24plus',depthWriteEnabled:true,depthCompare:'less'}});
      return device.createRenderPipelineAsync({layout:'auto',vertex:{module,entryPoint:'vs'},fragment:{module,entryPoint:'fs',targets:[{format:'rgba8unorm'}]},primitive:{topology:'triangle-list'}});
    }));
    if(!alive)return;
    const rock=gorgeMesh();
    const terrain=surface.own(device.createBuffer({size:rock.vertices.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}));
    const faces=surface.own(device.createBuffer({size:rock.indices.byteLength,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST}));
    device.queue.writeBuffer(terrain,0,rock.vertices);device.queue.writeBuffer(faces,0,rock.indices);
    const depth=surface.own(device.createTexture({size:[1600,900],format:'depth24plus',usage:GPUTextureUsage.RENDER_ATTACHMENT})).createView();
    const views=papers.map((paper,i)=>{
      if(!paper)throw Error('峡谷图层加载失败 '+i);
      const size:[number,number]=[paper.width,paper.height];
      const texture=surface.own(device.createTexture({size,format:'rgba8unorm',usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT}));
      device.queue.copyExternalImageToTexture({source:paper},{texture},size);
      // Four scenic plates precede the reed atlas. Bindings 5 and 6 are fog and sampler.
      return {binding:i===4?7:i+1,resource:texture.createView()};
    });
    const fog=surface.own(device.createTexture({label:'山岚 · 两层密度场',size:[400,225],format:'rgba8unorm',usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT}));
    const params=surface.own(device.createBuffer({size:64,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}));
    const reeds=reedMotion();
    const reedParams=surface.own(device.createBuffer({label:'近岸芦苇 · 局部风',size:64,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}));
    const base={binding:0,resource:{buffer:params}},fogView=fog.createView();
    const groups=[device.createBindGroup({layout:pipelines[0].getBindGroupLayout(0),entries:[base]}),
      device.createBindGroup({layout:pipelines[1].getBindGroupLayout(0),entries:[base,...views,{binding:8,resource:{buffer:reedParams}},{binding:5,resource:fogView},{binding:6,resource:device.createSampler({minFilter:'linear',magFilter:'linear'})}]})];
    node=ctx.scene.create('image',{id:id+'-mountains',name:'峡谷 · 墨峰与朱日',assetId:surface.imageId,size:{width:1920,height:1080},position:{x:0,y:0},fit:'FILL',interactive:false});
    ctx.scene.get(ctx.nodeId)!.prepend(node);
    const flame=beaconMotion();
    let wasLit=false;
    let cx=0,cy=0,previous=-1,driftX=0,driftY=0,flowX=0,flowY=0;
    return (s:Run,dt:number,across:number,up:number,zoom=1,ox=0,oy=0,orbit=0)=>{
      const ease=1-Math.exp(-5*dt);
      // The broad fog banks keep moving briefly after a passing gust.
      const drag=1-Math.exp(-dt*1.45);
      flowX+=(Math.tanh(across/185)-flowX)*drag;
      flowY+=(Math.tanh(up/320)-flowY)*drag;
      driftX-=dt*.122*flowX;
      driftY+=dt*(.004+.048*flowY);
      cx+=((s.x-edge)*.000045-cx)*ease;cy+=((s.y-ground(edge))*.000049-cy)*ease;
      const sway=reeds(s,dt);
      const fire=flame(s,dt),lit=fire[0]>=0;
      if(zoom===1 && s.time-previous<1/28 && wasLit===lit)return;
      previous=s.time;wasLit=lit;
      device.queue.writeBuffer(reedParams,0,sway);
      device.queue.writeBuffer(params,0,new Float32Array([cx,cy,s.time,seed%2931/31,driftX,driftY,0,0,...fire,zoom,ox,oy,orbit]));
      surface.render(({encoder,color})=>{
        for(let i=0;i<2;i++){
          const pass=encoder.beginRenderPass({
            depthStencilAttachment:i?{view:depth,depthClearValue:1,depthLoadOp:'clear',depthStoreOp:'discard'}:undefined,
            colorAttachments:[{view:i?color:fogView,loadOp:'clear',storeOp:'store',clearValue:[0,0,0,1]}]});
          pass.setPipeline(pipelines[i]);pass.setBindGroup(0,groups[i]);if(i){
            pass.setVertexBuffer(0,terrain);pass.setIndexBuffer(faces,'uint32');pass.drawIndexed(rock.indices.length);
          }else pass.draw(3);
          pass.end();
        }
      });
    };
  }
  return {mount,dispose(){alive=false;node?.remove();surface.dispose();}};
}
