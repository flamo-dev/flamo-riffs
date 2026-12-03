import { createCloudDensity, cloudLightingWGSL, environmentWGSL } from './flight-light';
import { terrainPigmentsURL } from './terrain-pigments';
import { cloudAtlas, cloudWGSL } from './flight-clouds';
import { cloudsURL } from './flight-art';
import { createWatercolorPass, cliffLandingPreset } from './watercolor';
import { buildWorld } from './flight-scene';

const frameStruct=`
struct Frame { view:mat4x4f, light:mat4x4f, eye:vec4f, forward:vec4f, right:vec4f, up:vec4f, joints:array<mat4x4f,16> };
@group(0) @binding(0) var<uniform> scene:Frame;
`;
const triangle=`
struct Screen { @builtin(position) pos:vec4f, @location(0) uv:vec2f };
@vertex fn screen(@builtin(vertex_index) i:u32)->Screen {
  let p=array<vec2f,3>(vec2f(-1,-1),vec2f(3,-1),vec2f(-1,3))[i];
  return Screen(vec4f(p,0,1),vec2f(p.x*.5+.5,.5-p.y*.5));
}`;
const sceneWGSL=frameStruct+cloudLightingWGSL+environmentWGSL+`
struct In { @location(0) pos:vec3f,@location(1) normal:vec3f,@location(2) color:vec3f,@location(3) pigment:f32,@location(4) joint:f32 };
struct Out { @builtin(position) clip:vec4f,@location(0) pos:vec3f,@location(1) normal:vec3f,@location(2) color:vec3f,@location(3) mat:f32,@location(4) light:vec4f,@location(5) joint:f32 };
struct ColorAndMaterial { @location(0) color:vec4f,@location(1) material:vec4f };
@group(1) @binding(0) var shadowMap:texture_depth_2d;
@group(1) @binding(1) var sampleShadow:sampler_comparison;
@group(1) @binding(2) var pigments:texture_2d<f32>;
@group(1) @binding(3) var pigmentSampler:sampler;
fn paintedTile(p:vec2f,quadrant:vec2f,dx:vec2f,dy:vec2f)->vec3f {
  let phase=fract(p*.5)*2.;
  let mirrorSign=select(vec2f(-1.),vec2f(1.),phase<vec2f(1.));
  let tileSize=vec2f(textureDimensions(pigments))*.5;
  let extent=max(length(dx*tileSize),length(dy*tileSize));
  let highest=f32(textureNumLevels(pigments)-1u);
  let padding=exp2(clamp(ceil(log2(max(1.,extent))),0.,highest)) / tileSize;
  let uv=(quadrant+mix(padding,1.-padding,1.-abs(phase-1.)))*.5;
  return textureSampleGrad(pigments,pigmentSampler,uv,dx*mirrorSign*.5,dy*mirrorSign*.5).rgb;
}
fn slateUV(p:vec3f)->vec2f {return vec2f(p.x*.18,-(p.y+.10*p.x+.07*p.z)*.24);}
fn sideSlateUV(p:vec3f)->vec2f {return vec2f(p.z*.19,slateUV(p).y);}
fn timberUV(p:vec3f,nx:f32)->vec2f {return vec2f(p.x*.21+(1.-abs(nx))*.06*p.y,p.z*.31+p.y*.34);}
fn position(v:In)->vec4f {
  var wp=scene.joints[u32(v.joint+.1)]*vec4f(v.pos,1);
  if(v.joint>11.5&&v.joint<12.5){let t=scene.eye.w;wp.x+=1.65*sin(t*.19+v.pos.z*.14);wp.y+=.47*sin(t*.67+v.pos.x*.18);wp.z+=.60*cos(t*.34+v.pos.x*.13);}
  return wp;
}
@vertex fn shadow(v:In)->@builtin(position) vec4f {return scene.light*position(v);}
@vertex fn mesh(v:In)->Out {
 let wp=position(v);let n=normalize((scene.joints[u32(v.joint+.1)]*vec4f(v.normal,0)).xyz);
 return Out(scene.view*wp,wp.xyz,n,v.color,v.pigment,scene.light*wp,v.joint);
}
fn grainCell(p:vec3f)->f32 {
  var q=fract(p*vec3f(.1031,.11369,.13787));q+=dot(q,q.yxz+19.19);return fract((q.x+q.y)*q.z);
}
fn patchNoise(p:vec2f)->f32 {
 let q=floor(p);let f=fract(p);let w=f*f*(3.-2.*f);
 return mix(mix(grainCell(vec3f(q,1)),grainCell(vec3f(q+vec2f(1,0),1)),w.x),mix(grainCell(vec3f(q+vec2f(0,1),1)),grainCell(vec3f(q+vec2f(1),1)),w.x),w.y);
}
@fragment fn solid(v:Out)->ColorAndMaterial {
 let n=normalize(v.normal);let sun=sunDirection;
 let lightUv=vec2f(v.light.x*.5+.5,.5-v.light.y*.5);
 let bias=.0019+.0019*(1.-max(dot(n,sun),0.));let depth=v.light.z-bias;
 let delta=1./vec2f(textureDimensions(shadowMap));
 var sunVisible=0.;
 for(var y=-1;y<=1;y++){for(var x=-1;x<=1;x++){sunVisible+=textureSampleCompareLevel(shadowMap,sampleShadow,lightUv+vec2f(f32(x),f32(y))*delta,depth);}}
 sunVisible/=9.;
 if(any(lightUv<vec2f(0))||any(lightUv>vec2f(1))){sunVisible=1.;}
 let raw=clamp(dot(n,sun),0.,1.);
 let cloudSun=sunThroughCloud(v.pos,scene.eye.w);
 let hearth=scene.joints[10][3].xyz+vec3f(0.,.2,0.);
 let roof=hearth+vec3f(-1.01,1.95,.49);
 let ambient=environmentIrradiance(v.pos,n,roof,hearth,scene.eye.w,cloudSun);
 let facing=.08+.28*smoothstep(.01,.19,raw)+.36*smoothstep(.35,.54,raw)+.28*smoothstep(.70,.90,raw);
 let direct=facing*sunVisible*(.17+.83*cloudSun);
 let irradiance=ambient+direct*vec3f(.49,.393,.278);
 var col=v.color*irradiance+(1.-raw)*vec3f(.003,.008,.012);
 let salt=grainCell(floor(v.pos*vec3f(5.3,4.8,4.1)))-.5;
 col+=vec3f(salt*.009);
 let dx=dpdx(v.pos);let dy=dpdy(v.pos);
 if(v.mat>1.5&&v.mat<2.5){
   let p=v.pos.xz;let coarse=patchNoise(p*.31+vec2f(3.41,-1.9));
   let wash=patchNoise(p*.53+vec2f(.8*coarse,-.6*coarse));
   let ribbon=patchNoise(vec2f(p.x*.71+p.y*.22,p.y*1.7-p.x*.29));
   let bristle=patchNoise(vec2f(p.x*3.5+p.y*1.3,p.y*9.9-p.x*1.2));
   let wet=wash*.67+coarse*.27+ribbon*.12+bristle*.034;
   let lightWash=smoothstep(.38,.50,wet)*.57+smoothstep(.52,.64,wet)*.43;
   let grass=mix(vec3f(.471,.497,.380),vec3f(.746,.744,.568),lightWash);
   let fibers=paintedTile(p*.232+vec2f(.21,.09)+.11*coarse,vec2f(0),dx.xz*.232,dy.xz*.232);
   let detail=paintedTile(vec2f(p.y,-p.x)*.49,vec2f(0),vec2f(dx.z,-dx.x)*.49,vec2f(dy.z,-dy.x)*.49);
   let glaze=fibers*.80+detail*.20;
   col=(grass+(glaze-vec3f(.537,.531,.406))*.78)*irradiance+vec3f((ribbon-.5)*.042+(bristle-.5)*.019);
 }else if(v.mat>2.5){
   let p=v.pos;let axis=vec2f(dot(p.xz,vec2f(.74,.67)),p.y+.095*p.x-.14*p.z);
   let stone=patchNoise(axis*vec2f(.77,2.8));let grit=patchNoise(axis*vec2f(3.2,6.3));
   let split=abs(fract(axis.y*2.2+stone*.31+grit*.12)-.52);
   let seam=(1.-smoothstep(.011,.068,split))*smoothstep(.32,.65,stone);
   let sediment=(stone-.5)*.073+(grit-.5)*.024-seam*.065;
   let a=paintedTile(slateUV(p),vec2f(1,0),slateUV(dx),slateUV(dy));
   let b=paintedTile(sideSlateUV(p),vec2f(1,0),sideSlateUV(dx),sideSlateUV(dy));
   let bedding=mix(a,b,smoothstep(.16,.80,abs(n.x)));
   let moss=paintedTile(p.xz*.31,vec2f(1),dx.xz*.31,dy.xz*.31);
   let onTop=smoothstep(.37,.83,abs(n.y))*select(.22,.84,v.mat>3.5);
   let mineral=mix((bedding-vec3f(.51,.52,.474))*.87,(moss-vec3f(.45,.46,.355))*.74,onTop);
   col+=mineral*irradiance+vec3f(sediment)*vec3f(.89,.96,1.);
 }else if(v.mat>.72&&v.mat<.74){
   let uv=timberUV(v.pos,n.x);
   let wood=paintedTile(uv,vec2f(0,1),timberUV(dx,n.x),timberUV(dy,n.x));
   col+=(wood-vec3f(.49,.405,.304))*.76*irradiance;
 }else if(v.mat>.10&&v.mat<.12){
   let foliage=paintedTile(v.pos.xz*.81+v.pos.y*.19,vec2f(1),dx.xz*.81+dx.y*.19,dy.xz*.81+dy.y*.19);
   col+=(foliage-vec3f(.45,.46,.355))*.53*irradiance;
 }
 if(v.joint>9.5&&v.joint<10.5){col=v.color*(1.05+.07*sin(scene.eye.w*7.+v.pos.y*13.));}
 let haze=smoothstep(27.,108.,distance(v.pos,scene.eye.xyz))*.76;
 col=mix(col,vec3f(.58,.65,.69),haze);
 return ColorAndMaterial(vec4f(clamp(col,vec3f(0),vec3f(1)),1),vec4f(n*.5+.5,min(1.,v.mat)));
}
@fragment fn fiber(v:Out)->ColorAndMaterial {
 let dist=distance(v.pos,scene.eye.xyz);
 var alpha=v.mat*mix(.79,.53,smoothstep(10.,40.,dist));var color=v.color;
 if(v.joint>7.5&&v.joint<8.5){
   let core=(scene.joints[8]*vec4f(.12,6.68,0,1)).xyz;
   let offset=v.pos-core;let facing=dot(normalize(offset),normalize(scene.eye.xyz-core));
   let rim=1.-abs(facing);alpha*=clamp(22./max(dist,1.),.44,1.)*(.34+.53*rim+.20*max(facing,0.));
   color=mix(vec3f(.40,.36,.30),color,smoothstep(.15,1.62,length(offset)));
 }
 if(v.joint!=13.){
   let light=sunThroughCloud(v.pos,scene.eye.w);
   color*=mix(vec3f(.77,.82,.89),vec3f(1.05,1.035,1.),light);
 }
 return ColorAndMaterial(vec4f(color,alpha),vec4f(0));
}`;

const skyWGSL=frameStruct+triangle+cloudLightingWGSL+`
@group(1) @binding(0) var air:texture_2d<f32>;
@group(1) @binding(1) var airSampler:sampler;
struct AirOutput { @location(0) color:vec4f,@location(1) material:vec4f };
@fragment fn sky(f:Screen)->AirOutput{
 let ndc=vec2f(f.uv.x*2.-1.,1.-f.uv.y*2.);
 let dir=normalize(scene.forward.xyz+scene.right.xyz*ndc.x*scene.right.w*scene.forward.w+scene.up.xyz*ndc.y*scene.forward.w);
 let t=scene.eye.w;
 let uv=vec2f(atan2(dir.x,-dir.z)/6.2831853+.50+t*.00028,.5-asin(clamp(dir.y,-1.,1.))/3.14159265);
 let wrapped=fract(uv.x);let seam=.5*(1.-smoothstep(0.,.035,min(wrapped,1.-wrapped)));
 let backdrop=mix(textureSampleLevel(air,airSampler,uv,0.).rgb,textureSampleLevel(air,airSampler,vec2f(1.-wrapped,uv.y),0.).rgb,seam);
 let lum=dot(backdrop,vec3f(.22,.69,.09));
 let value=clamp((lum-.57)*1.43+.49,.14,.93);
 var skyColor=clamp(vec3f(value)+.61*(backdrop-vec3f(lum))+vec3f(-.025,.001,.022)*(1.-value),vec3f(0),vec3f(1));
 // A downward view sees light on the cloud sea. Upward rays see the casting layer itself.
 if(dir.y<-.035&&scene.eye.y> -18.){
   let reach=(-18.-scene.eye.y)/dir.y;
   let point=scene.eye.xyz+dir*min(190.,reach);
   let sunlit=sunThroughCloud(point,t);
   let local=(1.-smoothstep(55.,155.,reach))*.52;
   skyColor*=mix(vec3f(1.),mix(vec3f(.85,.88,.94),vec3f(1.06,1.045,1.01),sunlit),local);
 }
 if(abs(dir.y)>.035){
   let reach=(cloudAltitude-scene.eye.y)/dir.y;
   if(reach>0.&&reach<180.){
     let at=scene.eye.xz+reach*dir.xz;
     let cover=cloudAmount(at,t);
     let visibility=(1.-smoothstep(75.,180.,reach))*cover*.53;
     let mist=mix(vec3f(.84,.85,.83),vec3f(.62,.66,.71),cover);
     skyColor=mix(skyColor,mist,visibility);
   }
 }
 return AirOutput(vec4f(skyColor,1),vec4f(.5,.5,.5,0));
}`;

const inkWGSL=triangle+`
@group(0) @binding(0) var colors:texture_2d<f32>;
@group(0) @binding(1) var normals:texture_2d<f32>;
@group(0) @binding(2) var depths:texture_depth_2d;
fn meters(z:f32)->f32 {return .14*240./(240.-z*(240.-.14));}
@fragment fn ink(f:Screen)->@location(0) vec4f {
 let dims=vec2i(textureDimensions(colors));let p=clamp(vec2i(f.pos.xy),vec2i(0),dims-1);
 let color=textureLoad(colors,p,0);let z=textureLoad(depths,p,0);
 if(z>=.99999){return color;}
 let d=meters(z);let n=textureLoad(normals,p,0).xyz*2.-1.;var edge=0.;
 let offsets=array<vec2i,4>(vec2i(-1,0),vec2i(1,0),vec2i(0,-1),vec2i(0,1));
 for(var i=0;i<4;i++){
   let q=clamp(p+offsets[i],vec2i(0),dims-1);let nz=textureLoad(depths,q,0);
   let step=meters(nz)-d;
   let contour=smoothstep(.06+d*.006,.18+d*.022,step);
   let nk=textureLoad(normals,q,0).xyz*2.-1.;
   let crease=smoothstep(.44,.88,1.-dot(n,nk))*.37*select(0.,1.,nz<.9999&&step>=-.04);
   let distant=textureLoad(depths,clamp(p+offsets[i]*2,vec2i(0),dims-1),0);
   let outer=smoothstep(.16+d*.022,.38+d*.039,meters(distant)-d)*.23;
   edge=max(edge,max(outer,max(contour,crease)));
 }
 let inkColor=vec3f(.105,.115,.12)+color.rgb*.17;
 return vec4f(mix(color.rgb,min(color.rgb,inkColor),edge*.82),color.a);
}`;

function decode(url:string):Promise<HTMLImageElement>{return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error('Cloud wash image could not decode'));img.src=url;});}
const layouts:GPUVertexBufferLayout[]=[{arrayStride:44,attributes:[
  {shaderLocation:0,offset:0,format:'float32x3'},{shaderLocation:1,offset:12,format:'float32x3'},
  {shaderLocation:2,offset:24,format:'float32x3'},{shaderLocation:3,offset:36,format:'float32'},{shaderLocation:4,offset:40,format:'float32'}]}];

export async function createWorldRenderer(device:GPUDevice,width:number,height:number,outputFormat:GPUTextureFormat){
 const resources:{destroy():void}[]=[];
 const own=<T extends {destroy():void}>(resource:T)=>{resources.push(resource);return resource;};
 const colorFormat:GPUTextureFormat='rgba8unorm',depthFormat:GPUTextureFormat='depth24plus';
 const tex=(name:string,w:number,h:number,format:GPUTextureFormat,usage:number)=>own(device.createTexture({label:name,size:[w,h],format,usage}));
 const renderSample=GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING;
 let wash:Awaited<ReturnType<typeof createWatercolorPass>>|undefined;
 try{
 const densitySize=256;
 const density=own(device.createTexture({label:'Wind-driven overhead cloud density',size:[densitySize,densitySize],format:'r8unorm',
   usage:GPUTextureUsage.COPY_DST|GPUTextureUsage.TEXTURE_BINDING}));
 device.queue.writeTexture({texture:density},createCloudDensity(densitySize),{bytesPerRow:densitySize},[densitySize,densitySize]);
 const densityView=density.createView(),weatherSampler=device.createSampler({addressModeU:'repeat',addressModeV:'repeat',minFilter:'linear',magFilter:'linear'});
 const building=buildWorld();const vb=(data:Float32Array,label:string)=>{
   const b=own(device.createBuffer({label,size:data.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}));device.queue.writeBuffer(b,0,data);return b;};
 const solids=vb(building.solid,'Island / traveller / gondola'),lines=vb(building.lines,'Dandelion bristles / ink');
 const solidCount=building.solid.length/11,lineCount=building.lines.length/11;
 const buffer=own(device.createBuffer({size:304*4,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}));
 const color=tex('Unpainted 3D color',width,height,colorFormat,renderSample).createView();
 const material=tex('Geometric normals + land coverage',width,height,colorFormat,renderSample).createView();
 const depth=tex('Island camera depth',width,height,depthFormat,renderSample).createView();
 const shadow=tex('Sun shadow',2048,2048,depthFormat,renderSample).createView();
 const painted=tex('Ink contours',width,height,colorFormat,renderSample).createView();
 const [img,atlas]=await Promise.all([decode(cloudsURL),decode(terrainPigmentsURL)]);
 const mipCount=6;
 const paintTex=own(device.createTexture({label:'Watercolor terrain pigments',size:[atlas.width,atlas.height],format:colorFormat,
   mipLevelCount:mipCount,usage:renderSample|GPUTextureUsage.COPY_DST}));
 const stamp=document.createElement('canvas'),brush=stamp.getContext('2d');
 if(!brush)throw new Error('Could not prepare the terrain pigment mipmaps');
 for(let level=0;level<mipCount;level++){
   stamp.width=atlas.width>>level;stamp.height=atlas.height>>level;
   brush.imageSmoothingEnabled=true;brush.imageSmoothingQuality='high';brush.drawImage(atlas,0,0,stamp.width,stamp.height);
   device.queue.copyExternalImageToTexture({source:stamp},{texture:paintTex,mipLevel:level},[stamp.width,stamp.height]);
 }
 const skyTexture=tex('Painted cloud deck',img.naturalWidth,img.naturalHeight,colorFormat,renderSample|GPUTextureUsage.COPY_DST);
 device.queue.copyExternalImageToTexture({source:img},{texture:skyTexture},[img.naturalWidth,img.naturalHeight]);
 const cloudImage=cloudAtlas();const bankTex=tex('Local cumulus banks',cloudImage.width,cloudImage.height,colorFormat,renderSample|GPUTextureUsage.COPY_DST);
 device.queue.copyExternalImageToTexture({source:cloudImage},{texture:bankTex},[cloudImage.width,cloudImage.height]);
 const bankModule=device.createShaderModule({code:frameStruct+cloudWGSL,label:'World-space cloud banks'});
 const sm=device.createShaderModule({label:'Gouache light and mesh shading',code:sceneWGSL}),skyModule=device.createShaderModule({label:'Cloud deck',code:skyWGSL}),inkModule=device.createShaderModule({label:'Perspective depth contour',code:inkWGSL});
 const vertex=(entryPoint:string)=>({module:sm,entryPoint,buffers:layouts});
 const [shadowPipe,opaquePipe,linePipe,skyPipe,inkPipe,bankPipe]=await Promise.all([
 device.createRenderPipelineAsync({layout:'auto',label:'Sun depth',vertex:vertex('shadow'),primitive:{topology:'triangle-list'},depthStencil:{format:depthFormat,depthWriteEnabled:true,depthCompare:'less',depthBias:2,depthBiasSlopeScale:1.4}}),
 device.createRenderPipelineAsync({layout:'auto',label:'Pigment-bearing solids',vertex:vertex('mesh'),fragment:{module:sm,entryPoint:'solid',targets:[{format:colorFormat},{format:colorFormat}]},primitive:{topology:'triangle-list'},depthStencil:{format:depthFormat,depthWriteEnabled:true,depthCompare:'less'}}),
 device.createRenderPipelineAsync({layout:'auto',label:'Physical seed filaments',vertex:vertex('mesh'),fragment:{module:sm,entryPoint:'fiber',targets:[{format:colorFormat,blend:{color:{srcFactor:'src-alpha',dstFactor:'one-minus-src-alpha'},alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha'}}},{format:colorFormat,writeMask:0}]},primitive:{topology:'line-list'},depthStencil:{format:depthFormat,depthWriteEnabled:false,depthCompare:'less-equal'}}),
 device.createRenderPipelineAsync({layout:'auto',vertex:{module:skyModule,entryPoint:'screen'},fragment:{module:skyModule,entryPoint:'sky',targets:[{format:colorFormat},{format:colorFormat}]},depthStencil:{format:depthFormat,depthWriteEnabled:false,depthCompare:'always'}}),
 device.createRenderPipelineAsync({layout:'auto',vertex:{module:inkModule,entryPoint:'screen'},fragment:{module:inkModule,entryPoint:'ink',targets:[{format:colorFormat}]}}),
 device.createRenderPipelineAsync({layout:'auto',vertex:{module:bankModule,entryPoint:'cloud'},fragment:{module:bankModule,entryPoint:'cloudPaint',targets:[{format:colorFormat,blend:{color:{srcFactor:'src-alpha',dstFactor:'one-minus-src-alpha'},alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha'}}},{format:colorFormat,writeMask:0}]},depthStencil:{format:depthFormat,depthWriteEnabled:false,depthCompare:'less'}})]);
 const uniform=(pipeline:GPURenderPipeline,lit=true)=>{
   const entries:GPUBindGroupEntry[]=[{binding:0,resource:{buffer}}];
   if(lit)entries.push({binding:1,resource:densityView},{binding:2,resource:weatherSampler});
   return device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries});
 };
 const shadow0=uniform(shadowPipe,false),world0=uniform(opaquePipe),line0=uniform(linePipe),sky0=uniform(skyPipe);
 const bank0=uniform(bankPipe);
 const bank1=device.createBindGroup({layout:bankPipe.getBindGroupLayout(1),entries:[{binding:0,resource:bankTex.createView()},{binding:1,resource:device.createSampler({minFilter:'linear',magFilter:'linear'})}]});
 const shadow1=device.createBindGroup({layout:opaquePipe.getBindGroupLayout(1),entries:[{binding:0,resource:shadow},{binding:1,resource:device.createSampler({compare:'less-equal',magFilter:'linear',minFilter:'linear'})},
   {binding:2,resource:paintTex.createView()},{binding:3,resource:device.createSampler({magFilter:'linear',minFilter:'linear',mipmapFilter:'linear',maxAnisotropy:4})}]});
 const sky1=device.createBindGroup({layout:skyPipe.getBindGroupLayout(1),entries:[{binding:0,resource:skyTexture.createView()},{binding:1,resource:device.createSampler({addressModeU:'repeat',addressModeV:'clamp-to-edge',minFilter:'linear',magFilter:'linear'})}]});
 const ink0=device.createBindGroup({layout:inkPipe.getBindGroupLayout(0),entries:[{binding:0,resource:color},{binding:1,resource:material},{binding:2,resource:depth}]});
 wash=await createWatercolorPass(device,outputFormat);wash.configure(cliffLandingPreset);
 let filtered=true;
 const attachment=(view:GPUTextureView):GPURenderPassColorAttachment=>({view,loadOp:'clear',storeOp:'store',clearValue:[0,0,0,0]});
 return {solidCount,lineCount,
   draw(frame:Float32Array,encoder:GPUCommandEncoder,output:GPUTextureView,enabled:boolean){
     device.queue.writeBuffer(buffer,0,frame);
     const sun=encoder.beginRenderPass({colorAttachments:[],depthStencilAttachment:{view:shadow,depthClearValue:1,depthLoadOp:'clear',depthStoreOp:'store'}});
     sun.setPipeline(shadowPipe);sun.setBindGroup(0,shadow0);sun.setVertexBuffer(0,solids);sun.draw(solidCount);sun.end();
     const pass=encoder.beginRenderPass({colorAttachments:[attachment(color),attachment(material)],depthStencilAttachment:{view:depth,depthClearValue:1,depthLoadOp:'clear',depthStoreOp:'store'}});
     pass.setPipeline(skyPipe);pass.setBindGroup(0,sky0);pass.setBindGroup(1,sky1);pass.draw(3);
     pass.setPipeline(opaquePipe);pass.setBindGroup(0,world0);pass.setBindGroup(1,shadow1);pass.setVertexBuffer(0,solids);pass.draw(solidCount);
     pass.setPipeline(bankPipe);pass.setBindGroup(0,bank0);pass.setBindGroup(1,bank1);pass.draw(6,38);
     pass.setPipeline(linePipe);pass.setBindGroup(0,line0);pass.setVertexBuffer(0,lines);pass.draw(lineCount);pass.end();
     if(enabled){const ink=encoder.beginRenderPass({colorAttachments:[attachment(painted)]});
       ink.setPipeline(inkPipe);ink.setBindGroup(0,ink0);ink.draw(3);ink.end();}
     if(enabled!==filtered){wash!.configure(enabled?cliffLandingPreset:{strength:0});filtered=enabled;}
     wash!.render(encoder,enabled?painted:color,output,material);
   },dispose(){wash!.dispose();for(const r of resources)r.destroy();}
 };
 }catch(error){wash?.dispose();for(const r of resources)r.destroy();throw error;}
}
