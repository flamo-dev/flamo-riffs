import type { EntityHandle, NodeScriptContext } from '/vendor/flamo-runtime/index.es.js';
import { clamp, type Run } from './wind';
import { traveller, modelScale } from './traveller';
type ArtPool={getBitmap(id:string):Promise<ImageBitmap|OffscreenCanvas|null>};

const characterShader=`
struct Out {
  @builtin(position) p:vec4f, @location(0) uv:vec2f,
  @location(1) tint:vec3f, @location(2) world:vec3f
}
@group(0) @binding(0) var paint:texture_2d<f32>;
@group(0) @binding(1) var silk:sampler;
@group(0) @binding(2) var<uniform> camera:vec4f;
@vertex fn vs(@location(0) position:vec3f,@location(1) uv:vec2f,@location(2) tint:vec3f)->Out{
  let p=vec3f(position.x*camera.x+position.z*camera.y,position.y,position.z*camera.x-position.x*camera.y);
  let w=1.-p.z/1650.;
  var out:Out;
  out.p=vec4f(p.x/350.+.10*w,-p.y/310.+.27*w,.44-p.z/870.,w);
  out.uv=uv;out.tint=tint;out.world=p;
  return out;
}
@fragment fn fs(f:Out)->@location(0) vec4f{
  let sampleInk=textureSampleLevel(paint,silk,f.uv/vec2f(1024.,512.),0.);
  let n=normalize(cross(dpdy(f.world),dpdx(f.world)));
  let normal=select(-n,n,n.z>0.);
  let sun=dot(normal,normalize(vec3f(.48,-.74,.58)));
  let rim=1.-smoothstep(.02,.37,normal.z);
  let cloth=f.uv.x>380. && f.uv.y<350.;
  if(cloth && sampleInk.a<.42){discard;}
  var dye=select(vec3f(1.),mix(vec3f(.205,.144,.121),sampleInk.rgb,smoothstep(.04,.8,sampleInk.a)),f.uv.x>0.);
  let light=mix(.78,1.12,smoothstep(-.46,.85,sun));
  let fibre=fract(sin(dot(floor(f.uv),vec2f(23.26,83.45)))*1543.)-.5;
  dye*=f.tint*(light-rim*.27+fibre*.032);
  dye+=vec3f(.109,.074,.032)*rim*max(0.,sun);
  return vec4f(dye,camera.z);
}`;
export function hero(ctx:NodeScriptContext,actors:EntityHandle[],id:string){
  const scale=modelScale,W=700*scale,H=620*scale;
  const surface=ctx.createGpuSurface({imageId:id+'-silk',width:1050,height:930,sampling:'linear'});
  let node:ReturnType<typeof ctx.scene.create>|undefined,disposed=false;
  const rig=traveller();
  async function mount(){
    await surface.ready;if(disposed)return;
    const device=surface.device,pool=ctx.instance.app.getResourcePool().imageRegistry as unknown as ArtPool;
    const images=await Promise.all(actors.map(a=>pool.getBitmap(a.design().media!.assetId)));
    if(disposed)return;
    const atlas=new OffscreenCanvas(1024,512),brush=atlas.getContext('2d')!;
    images.forEach((img,i)=>{
      if(!img)throw Error('缺少人物原画 '+i);
      if(i===2)brush.drawImage(img,0,200,570,145,384,360,570,145);
      else brush.drawImage(img,i===0?0:384,0);
    });
    const texture=surface.own(device.createTexture({size:[1024,512],format:'rgba8unorm',
      usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT}));
    device.queue.copyExternalImageToTexture({source:atlas},{texture},[1024,512]);
    const depth=surface.own(device.createTexture({size:[1050,930],format:'depth24plus',
      usage:GPUTextureUsage.RENDER_ATTACHMENT})).createView();
    const module=device.createShaderModule({code:characterShader});
    const pipeline=await device.createRenderPipelineAsync({
      layout:'auto',vertex:{module,entryPoint:'vs',buffers:[{arrayStride:32,attributes:[
        {shaderLocation:0,offset:0,format:'float32x3'},{shaderLocation:1,offset:12,format:'float32x2'},
        {shaderLocation:2,offset:20,format:'float32x3'}]}]},
      fragment:{module,entryPoint:'fs',targets:[{format:'rgba8unorm'}]},
      depthStencil:{format:'depth24plus',depthWriteEnabled:true,depthCompare:'less'},
      primitive:{topology:'triangle-list',cullMode:'none'}
    });
    if(disposed)return;
    const buffer=(size:number,usage:number)=>surface.own(device.createBuffer({size,usage:usage|GPUBufferUsage.COPY_DST}));
    const vb=buffer(rig.vertices.byteLength,GPUBufferUsage.VERTEX);
    const ib=buffer(rig.indices.byteLength,GPUBufferUsage.INDEX);
    const eye=buffer(16,GPUBufferUsage.UNIFORM);
    const group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[
      {binding:0,resource:texture.createView()},{binding:1,resource:device.createSampler({magFilter:'linear',minFilter:'linear'})},
      {binding:2,resource:{buffer:eye}}]});
    node=ctx.scene.create('image',{id:id+'-actor',name:'风大侠 · 三维骨架与披风',assetId:surface.imageId,
      position:{x:0,y:0},size:{width:W,height:H},fit:'FILL',interactive:false});
    ctx.scene.get(ctx.nodeId)!.append(node);
    let count=0,lastZoom=1;
    return (s:Run,dt:number,orbit=0,zoom=1,ox=0,oy=0)=>{
      const mesh=rig.update(s,dt);
      const fade=s.mode==='lost'?clamp(1-s.age):1;
      const fall=s.mode==='lost'?Math.min(250,s.age*s.age*240):0;
      if(lastZoom!==zoom){node!.setSize(W*zoom,H*zoom);lastZoom=zoom;}
      node!.setPosition((s.x-W*.55-5)*zoom+ox,(s.y-251*scale-H*.365+fall)*zoom+oy);
      const a=orbit+.052*Math.sin(s.time*.77);
      device.queue.writeBuffer(eye,0,new Float32Array([Math.cos(a),Math.sin(a),fade,0]));
      device.queue.writeBuffer(vb,0,mesh.vertices);
      if(!count){count=mesh.indices.length;device.queue.writeBuffer(ib,0,mesh.indices);}
      surface.render(({encoder,color})=>{
        const pass=encoder.beginRenderPass({
          colorAttachments:[{view:color,loadOp:'clear',storeOp:'store',clearValue:[0,0,0,0]}],
          depthStencilAttachment:{view:depth,depthClearValue:1,depthLoadOp:'clear',depthStoreOp:'discard'}});
        pass.setPipeline(pipeline);pass.setBindGroup(0,group);pass.setVertexBuffer(0,vb);
        pass.setIndexBuffer(ib,'uint16');pass.drawIndexed(count);pass.end();
      });
    };
  }
  return {mount,dispose(){disposed=true;node?.remove();surface.dispose();}};
}
