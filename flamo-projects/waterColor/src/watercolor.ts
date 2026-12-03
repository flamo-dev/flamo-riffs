/** Reusable watercolor post-process. Independent of the example's assets and camera. */
export const watercolorWGSL = `struct WashSettings {
  strength: f32, paper: f32, pigment: f32, edge: f32,
  bands: f32, bleed: f32, paperScale: f32, landPalette: f32,
  saturation: f32, pad0: f32, pad1: f32, pad2: f32,
};
@group(0) @binding(0) var source: texture_2d<f32>;
@group(0) @binding(1) var sourceSampler: sampler;
@group(0) @binding(2) var<uniform> settings: WashSettings;
@group(0) @binding(3) var landMask: texture_2d<f32>;
struct VertexOutput { @builtin(position) pos: vec4f, @location(0) uv: vec2f };
@vertex fn vertex(@builtin(vertex_index) index: u32) -> VertexOutput {
  let triangle = array<vec2f,3>(vec2f(-1,-1),vec2f(3,-1),vec2f(-1,3));
  let p = triangle[index];
  return VertexOutput(vec4f(p,0,1), vec2f(p.x*.5+.5,.5-p.y*.5));
}
fn hash(p: vec2f) -> f32 {
  var v = fract(vec3f(p.xyx) * .1031);
  v += dot(v, v.yzx + vec3f(33.33));
  return fract((v.x + v.y) * v.z);
}
fn noise(p: vec2f) -> f32 {
  let i = floor(p); let f = fract(p); let w = f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2f(1,0)),w.x),
             mix(hash(i+vec2f(0,1)),hash(i+vec2f(1,1)),w.x),w.y);
}
fn sampleAt(uv: vec2f) -> vec4f {
  return textureSampleLevel(source,sourceSampler,clamp(uv,vec2f(0),vec2f(1)),0.);
}
fn luma(rgb: vec3f) -> f32 { return dot(rgb,vec3f(.2126,.7152,.0722)); }
// Reference pigments: gray olive grass, blue-slate rock and walnut-brown wood.
fn landingPigments(rgb: vec3f) -> vec3f {
  let l = luma(rgb);
  let grassWeight = smoothstep(.018,.092,min(rgb.r,rgb.g)-rgb.b) * (1.-smoothstep(.015,.085,rgb.r-rgb.g));
  let woodWeight = smoothstep(.018,.072,rgb.r-rgb.g);
  let sun = .209*smoothstep(.17,.53,l);
  let grass = vec3f(l+sun)+vec3f(.010,.018,-.167);
  let rock = l*.74+vec3f(-.055,-.008,-.012);
  let wood = l*vec3f(1.19,1.00,.69);
  let fire = smoothstep(.15,.34,rgb.r-rgb.g)*smoothstep(.39,.69,rgb.r);
  let pigmentColor = mix(mix(rock,grass,grassWeight),wood,woodWeight);
  return mix(pigmentColor,rgb,fire);
}
@fragment fn watercolor(f: VertexOutput) -> @location(0) vec4f {
  let input = sampleAt(f.uv);
  if (settings.strength <= 0. || input.a <= .0001) { return input; }
  let texel = 1. / vec2f(textureDimensions(source));
  let p = f.uv / texel / max(settings.paperScale,.2);
  let broad = noise(p*.025);
  let grain = noise(p*.61) * .6 + hash(floor(p*1.12)) * .4;
  let warp = vec2f(noise(p*.12)-.5,noise(p*.13+14.)-.5);
  let uv = f.uv + warp*texel*settings.bleed*2.4;
  let center = sampleAt(uv);
  let rgb = mix(input.rgb,center.rgb,center.a);
  let light = luma(rgb);
  let d = texel*1.65;
  let a = sampleAt(uv-vec2f(d.x,0)); let b = sampleAt(uv+vec2f(d.x,0));
  let c = sampleAt(uv-vec2f(0,d.y)); let e = sampleAt(uv+vec2f(0,d.y));
  // Use the center color outside the silhouette to preserve transparent edges.
  let adjacent = vec4f(mix(light,luma(a.rgb),a.a),mix(light,luma(b.rgb),b.a),
                       mix(light,luma(c.rgb),c.a),mix(light,luma(e.rgb),e.a));
  let pool = max(0.,dot(adjacent,vec4f(.25))-light);
  let edge = smoothstep(.014,.26,pool)*settings.edge;
  let steps = max(settings.bands,2.);
  let tone = (floor(light*steps) + smoothstep(.33,.73,fract(light*steps)))/steps;
  let stain = (.56-broad)*.10 + (.53-grain)*.08;
  var paint = rgb + vec3f((tone-light)*.72) - (1.-rgb)*stain*settings.pigment;
  paint *= vec3f(1.) - edge*vec3f(.50,.55,.58);
  let fibers = grain-.50 + (noise(p*vec2f(.105,.85))-.50)*.42;
  if (settings.landPalette > 0.) {
    let mask = textureSampleLevel(landMask,sourceSampler,f.uv,0.).a;
    paint = mix(paint,landingPigments(paint),clamp(mask*settings.landPalette,0.,1.));
  }
  paint += settings.paper*(fibers*.11 + (broad-.5)*.042)*vec3f(1.,.96,.88);
  paint = mix(vec3f(luma(paint)),paint,settings.saturation);
  return vec4f(clamp(mix(input.rgb,paint,settings.strength),vec3f(0),vec3f(1)),input.a);
}`;

export const watercolorDefaults = Object.freeze({
  strength: 0.92, paper: 0.85, pigment: 0.88, edge: 0.82,
  bands: 9, bleed: 0.60, paperScale: 1, landPalette: 0, saturation: 1
});
export const dandelionLandingPreset = Object.freeze({...watercolorDefaults, landPalette: 0.96});
export const vividLandingPreset = Object.freeze({...watercolorDefaults,
  paper: .48, pigment: .83, edge: 1.10, bands: 10, bleed: .13, landPalette: .24, saturation: 1.12
});
/** Olive meadow, slate ledges and dry walnut brushwork. */
export const cliffLandingPreset = Object.freeze({...watercolorDefaults,
  paper: .54, pigment: .87, edge: .77, bands: 13, bleed: .23, landPalette: .07, saturation: .91
});
export type WatercolorSettings = Record<keyof typeof watercolorDefaults, number>;

export function watercolorUniforms(overrides: Partial<WatercolorSettings> = {}): Float32Array {
  function value(key: keyof WatercolorSettings, min: number, max: number): number {
    const input = overrides[key];
    return typeof input === 'number' && Number.isFinite(input)
      ? Math.max(min, Math.min(max, input)) : watercolorDefaults[key];
  }
  return new Float32Array([value('strength',0,1), value('paper',0,2), value('pigment',0,2),
    value('edge',0,2), value('bands',2,32), value('bleed',0,2), value('paperScale',0.25,4), value('landPalette',0,1),
    value('saturation',0,2),0,0,0]);
}

/** Source must be a filterable, straight-alpha RGBA texture. Pass it to a different render target. */
export async function createWatercolorPass(device: GPUDevice, targetFormat: GPUTextureFormat) {
  const shader = device.createShaderModule({label:'Watercolor / ink and cold-press paper', code:watercolorWGSL});
  const pipeline = await device.createRenderPipelineAsync({
    label:'Watercolor paper wash', layout:'auto',
    vertex:{module:shader,entryPoint:'vertex'},
    fragment:{module:shader,entryPoint:'watercolor',targets:[{format:targetFormat}]},
    primitive:{topology:'triangle-list'}
  });
  const uniforms = device.createBuffer({label:'Watercolor controls', size:48, usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});
  const sampler = device.createSampler({minFilter:'linear',magFilter:'linear',addressModeU:'clamp-to-edge',addressModeV:'clamp-to-edge'});
  const groups = new WeakMap<GPUTextureView, WeakMap<GPUTextureView, GPUBindGroup>>();
  function configure(options: Partial<WatercolorSettings> = {}) {
    device.queue.writeBuffer(uniforms,0,watercolorUniforms(options));
  }
  configure();
  return {
    configure,
    render(encoder: GPUCommandEncoder, source: GPUTextureView, output: GPUTextureView, landMask: GPUTextureView = source) {
      let masks = groups.get(source);
      if (!masks) { masks = new WeakMap(); groups.set(source,masks); }
      let group = masks.get(landMask);
      if (!group) {
        group = device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[
          {binding:0,resource:source},{binding:1,resource:sampler},{binding:2,resource:{buffer:uniforms}},{binding:3,resource:landMask}
        ]});
        masks.set(landMask,group);
      }
      const pass = encoder.beginRenderPass({colorAttachments:[{view:output,loadOp:'clear',storeOp:'store',clearValue:[0,0,0,0]}]});
      pass.setPipeline(pipeline); pass.setBindGroup(0,group); pass.draw(3); pass.end();
    },
    dispose() { uniforms.destroy(); }
  };
}
