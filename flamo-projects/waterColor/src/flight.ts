import { FlightScore } from './flight-music';
import { defineNodeScript } from '/vendor/flamo-runtime/index.es.js';
import { createWorldRenderer } from './flight-gpu';
import { Visit } from './flight-walk';

const width=1920,height=1080;
function attachControls(canvas:HTMLCanvasElement,visit:Visit,score:FlightScore,toStage:(p:{x:number;y:number})=>{x:number;y:number},trace:(name:string)=>void){
  let parent=canvas.parentElement??document.body;
  while(parent.parentElement&&parent!==document.body&&parent.getBoundingClientRect().height<40)parent=parent.parentElement;
  const bar=document.createElement('div');bar.setAttribute('aria-label','第三人称游览控制');
  Object.assign(bar.style,{position:'absolute',bottom:'17px',left:'50%',transform:'translateX(-50%)',
    zIndex:'8',display:'flex',alignItems:'center',gap:'6px',maxWidth:'96%',boxSizing:'border-box',whiteSpace:'nowrap',
    color:'#fff9e7',background:'rgba(37,48,48,.82)',border:'1px solid rgba(237,226,197,.30)',
    borderRadius:'8px',padding:'6px 8px',font:'12px/1.5 system-ui,sans-serif',pointerEvents:'auto',userSelect:'none'});
  const hint=document.createElement('span');const touchMode=window.matchMedia('(pointer:coarse)').matches;
  hint.textContent=touchMode?'轻点行走 · 拖动环视':'点击行走 · 拖动环视';
  const status=document.createElement('span');status.style.color='#e4d5ad';
  const button=document.createElement('button');button.type='button';
  Object.assign(button.style,{padding:'3px 9px',border:'1px solid rgba(241,227,187,.65)',borderRadius:'4px',background:'transparent',color:'#fff5d5',font:'inherit',cursor:'pointer'});
  const help=document.createElement('button');help.type='button';help.textContent='?';help.setAttribute('aria-label','查看游览操作');
  Object.assign(help.style,{border:'0',background:'transparent',color:'#f4ead5',padding:'2px 4px',font:'inherit',cursor:'pointer'});
  const details=document.createElement('div');details.hidden=true;
  Object.assign(details.style,{position:'absolute',bottom:'calc(100% + 6px)',right:'0',background:'#283332',padding:'9px 13px',width:'min(270px,80vw)',whiteSpace:'normal',borderRadius:'5px',lineHeight:'1.7'});
  details.textContent=touchMode?'左侧滑动行走，右侧环视，双指缩放。到栈桥尽头可登篮。':'WASD 或方向键行走，Shift 快跑，空格跳跃。滚轮缩放，E 登篮或返航，V 切换水彩，R 回到起点。';
  const music=document.createElement('button');music.type='button';
  music.style.cssText=button.style.cssText;
  bar.append(hint,status,button,music,help,details);parent.append(bar);
  const originalTouch=canvas.style.touchAction;canvas.style.touchAction='none';
  const originalTab=canvas.getAttribute('tabindex');canvas.tabIndex=0;
  const points=new Map<number,{x:number;y:number;sx:number;sy:number;dragged:boolean;mode:'look'|'walk'}>();
  let pinch=0;const abort=new AbortController(),signal=abort.signal;
  const opts={signal,capture:true,passive:false};
  function keys(e:KeyboardEvent,down:boolean){
    if(e.target instanceof HTMLElement&&(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.target.isContentEditable))return;
    if(e.metaKey||e.altKey||e.ctrlKey)return;
    const allowed=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','Space','ShiftLeft','ShiftRight','KeyV','KeyR','KeyE'];
    if(!allowed.includes(e.code))return;e.preventDefault();
    if(down){
      if(e.isTrusted)score.unlock();visit.keys.add(e.code);if(e.repeat)return;
      if(e.code==='KeyE')visit.interact();
      if(e.code==='Space')visit.hop();
      if(e.code==='KeyR')visit.reset();
      if(e.code==='KeyV'){visit.filtered=!visit.filtered;trace('watercolor-toggle');}
    }else{visit.keys.delete(e.code);if(/Key[WASD]|Arrow/.test(e.code))trace('walk-stop');}
  }
  window.addEventListener('keydown',e=>keys(e,true),{signal});window.addEventListener('keyup',e=>keys(e,false),{signal});
  const clear=()=>{visit.keys.clear();visit.touch=[0,0];points.clear();pinch=0;};
  window.addEventListener('blur',clear,{signal});document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();},{signal});
  music.addEventListener('click',()=>{score.toggle();refresh();},{signal});
  button.addEventListener('click',()=>{score.unlock();visit.interact();canvas.focus({preventScroll:true});},{signal});
  help.addEventListener('click',()=>{score.unlock();details.hidden=!details.hidden;},{signal});
  canvas.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='touch'&&e.button!==0)return;
    if(e.isTrusted)score.unlock();e.preventDefault();e.stopImmediatePropagation();canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
    const rect=canvas.getBoundingClientRect(),mode=e.pointerType==='touch'&&e.clientX<rect.left+rect.width*.42?'walk':'look';
    points.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,dragged:false,mode});
    if(points.size===2){const a=[...points.values()];for(const p of a)p.dragged=true;pinch=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);visit.touch=[0,0];}
  },opts);
  canvas.addEventListener('pointermove',e=>{
    const p=points.get(e.pointerId);if(!p)return;e.preventDefault();e.stopImmediatePropagation();
    const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
    if(points.size===2){const a=[...points.values()],d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);if(d>8&&pinch>8)visit.zoom(645*Math.log(pinch/d));pinch=d;return;}
    if(!p.dragged&&Math.hypot(p.x-p.sx,p.y-p.sy)<5)return;
    const lookX=p.dragged?dx:p.x-p.sx,lookY=p.dragged?dy:p.y-p.sy;p.dragged=true;
    if(p.mode==='look')visit.orbit(lookX,lookY);else{
      const x=(p.x-p.sx)/50,y=(p.y-p.sy)/50,n=Math.max(1,Math.hypot(x,y));visit.touch=[x/n,y/n];}
  },opts);
  function release(e:PointerEvent){const p=points.get(e.pointerId);if(!p)return;
    e.preventDefault();e.stopImmediatePropagation();points.delete(e.pointerId);pinch=0;visit.touch=[0,0];
    for(const remaining of points.values()){remaining.sx=remaining.x;remaining.sy=remaining.y;}
    if(e.type!=='pointerup')return;
    if(e.isTrusted)score.unlock();
    if(!p.dragged&&Math.hypot(e.clientX-p.sx,e.clientY-p.sy)<5){
      const rect=canvas.getBoundingClientRect();
      const point=toStage({x:(e.clientX-rect.left)*canvas.clientWidth/rect.width,y:(e.clientY-rect.top)*canvas.clientHeight/rect.height});
      visit.goTo(point.x/width,point.y/height,width/height);
    }else trace(p.mode==='look'?'orbit-end':'walk-stop');}
  canvas.addEventListener('pointerup',release,opts);canvas.addEventListener('pointercancel',release,opts);
  canvas.addEventListener('lostpointercapture',e=>{if(points.has(e.pointerId))release(e);},opts);
  canvas.addEventListener('wheel',e=>{e.preventDefault();e.stopImmediatePropagation();visit.zoom(e.deltaY*(e.deltaMode===1?16:1));trace('zoom');},opts);
  let last='';
  function refresh(){
    const near=visit.nearBasket,riding=visit.mode!=='walk',msg=riding?(visit.mode==='return'?'返航中':'飞行中'):(near?'已到栈桥':'栈桥 '+Math.round(visit.dockDistance)+' 米');
    const audible=score.running&&!score.muted;const sig=msg+visit.mode+near+audible;if(last===sig)return;last=sig;status.textContent=msg;
    music.textContent=audible?'静音':'开启音乐';music.setAttribute('aria-label',audible?'静音':'开启音乐');music.setAttribute('aria-pressed',String(audible));button.style.display=near||visit.mode==='ride'?'':'none';
    button.textContent=riding?'返航':'登篮';button.setAttribute('aria-label',button.textContent);
  }
  refresh();
  return {refresh,dispose(){abort.abort();bar.remove();clear();canvas.style.touchAction=originalTouch;if(originalTab===null)canvas.removeAttribute('tabindex');else canvas.setAttribute('tabindex',originalTab);}};
}
export default defineNodeScript({
 setup(_props,ctx){
   const visit=new Visit();let closed=false;
   const score=new FlightScore(name=>trace(name));
   const trace=(name:string)=>ctx.trace(name,{...visit.snapshot(),music:score.inspect()});
   visit.onAction=name=>{
     if(name==='board')score.change('boarding');
     if(name==='lift-off')score.change('flight');
     if(name==='return')score.change('return');
     if(name==='land'||name==='reset')score.change('island');
     trace(name);
   };
   ctx.dispose(()=>score.dispose());
   ctx.dispose(()=>{closed=true;});
   async function mount(){
     const imageId='watercolor-world-'+ctx.instance.id+'-'+ctx.nodeId;
     const gpu=ctx.createGpuSurface({imageId,width,height,sampling:'linear'});
     await gpu.ready;if(closed)return;
     const renderer=await createWorldRenderer(gpu.device,width,height,gpu.outputTexture.format);
     if(closed){renderer.dispose();return;}ctx.dispose(()=>renderer.dispose());
     const draw=(dt:number)=>{const frame=visit.update(dt,width/height);gpu.render(f=>renderer.draw(frame,f.encoder,f.color,visit.filtered));};
     draw(0);
     const surface=ctx.scene.create('image',{name:'三维渡口 · 实时颜色缓冲',assetId:imageId,position:{x:0,y:0},size:{width,height},fit:'FILL',interactive:false});
     const stage=ctx.scene.get(ctx.nodeId);if(!stage)throw new Error('The watercolor world needs its stage');
     // Keep authored overlays above the live scene and the editor cover below it.
     const cover=stage.children.find(child=>child.name==='渡口 · 编辑器封面');
     if(cover)cover.after(surface.id);else stage.prepend(surface.id);
     ctx.dispose(()=>surface.remove());await ctx.scene.flush();if(closed)return;
     const canvas=ctx.instance.canvas??ctx.instance.target?.querySelector('canvas')??document.querySelector('canvas');
     if(!(canvas instanceof HTMLCanvasElement))throw new Error('The Flamo Preview canvas is unavailable');
     const controls=attachControls(canvas,visit,score,p=>ctx.camera.screenToWorld(p),trace);ctx.dispose(()=>controls.dispose());
     ctx.trace('watercolor-world-ready',{...visit.snapshot(),renderSize:[gpu.outputTexture.width,gpu.outputTexture.height],triangles:renderer.solidCount/3,segments:renderer.lineCount/2});
     ctx.onUpdate(dt=>{if(closed)return;draw(dt);controls.refresh();});
   }
   void mount().catch(e=>{ctx.trace('watercolor-world-error',String(e));console.error('[Watercolor world]',e);});
 }
});
