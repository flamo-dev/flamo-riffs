type Cue='island'|'boarding'|'flight'|'return';
type Voice='harp'|'flute'|'bell'|'bass';
type SoundGraph={ctx:AudioContext;master:GainNode;meter:AnalyserNode;echo:DelayNode;echoGain:GainNode};
const islandChords=[[50,57,62,66],[47,54,59,62],[43,55,59,62],[45,52,57,61]];
const flightChords=[[55,62,67,71],[50,57,66,69],[52,59,67,71],[48,55,64,67]];
const islandTune=[[74,0,0,69,0,71],[73,0,69,0,66,0],[67,0,71,74,0,0],[73,0,69,0,0,0],
  [74,0,78,0,76,0],[74,0,0,71,0,69],[67,0,69,71,0,0],[69,0,0,0,0,0]];
const flightTune=[[79,0,78,76,0,74],[78,0,81,0,78,74],[79,0,83,81,0,79],[76,0,74,0,72,0],
  [79,0,83,86,0,83],[81,0,78,0,74,0],[76,79,0,83,0,81],[79,0,76,0,0,0]];
const frequency=(note:number)=>440*Math.pow(2,(note-69)/12);

export class FlightScore {
  cue:Cue='island'; muted=false;
  private graph?:SoundGraph;private bus?:GainNode;private timer?:number;private disposed=false;
  private next=0;private tick=0;private buffers=new Float32Array(512);
  constructor(private report:(message:string)=>void){}
  get running(){return this.graph?.ctx.state==='running';}
  inspect(){
    let rms=0;const g=this.graph;if(g){g.meter.getFloatTimeDomainData(this.buffers);for(const s of this.buffers)rms+=s*s;}
    return {cue:this.cue,muted:this.muted,state:g?.ctx.state??'idle',rms:+Math.sqrt(rms/this.buffers.length).toFixed(5)};
  }
  unlock(){
    if(this.disposed||this.muted)return;
    if(!this.graph){
      const ctx=new AudioContext(),master=ctx.createGain(),meter=ctx.createAnalyser(),echo=ctx.createDelay(1),echoGain=ctx.createGain();
      master.gain.value=.65;meter.fftSize=512;echo.delayTime.value=.215;echoGain.gain.value=.16;
      echo.connect(echoGain).connect(master);master.connect(meter).connect(ctx.destination);
      this.graph={ctx,master,meter,echo,echoGain};this.startCue();
      this.timer=window.setInterval(()=>this.schedule(),60);
    }
    const ctx=this.graph.ctx;
    if(ctx.state!=='running')void ctx.resume().then(()=>{if(!this.disposed){this.schedule();this.report('music-resumed');}}).catch(()=>{});
    else this.schedule();
  }
  toggle(){
    if(!this.graph){this.unlock();return;}
    this.muted=!this.muted;const {ctx,master}=this.graph;
    master.gain.setTargetAtTime(this.muted?0:.65,ctx.currentTime,.035);
    if(!this.muted)this.unlock();this.report('music-toggle');
  }
  change(cue:Cue){if(this.cue===cue)return;this.cue=cue;if(this.graph)this.startCue();this.report('music-cue');}
  private startCue(){
    const g=this.graph!;const now=g.ctx.currentTime;
    const old=this.bus;if(old){old.gain.cancelScheduledValues(now);old.gain.setTargetAtTime(0,now,.10);
      window.setTimeout(()=>old.disconnect(),750);}
    this.bus=g.ctx.createGain();this.bus.gain.setValueAtTime(.001,now);this.bus.gain.linearRampToValueAtTime(1,now+.16);
    this.bus.connect(g.master);this.bus.connect(g.echo);this.tick=0;this.next=now+.035;this.schedule();
  }
  private note(midi:number,start:number,length:number,voice:Voice,volume:number){
    if(!midi||!this.graph||!this.bus)return;
    const ctx=this.graph.ctx, freq=frequency(midi);
    const attack=voice==='flute'?.095:voice==='bass'?.055:.009;
    const osc=ctx.createOscillator(),env=ctx.createGain();
    osc.type=voice==='harp'||voice==='bass'?'triangle':'sine';osc.frequency.value=freq;
    env.gain.setValueAtTime(.0001,start);env.gain.exponentialRampToValueAtTime(volume,start+attack);
    if(voice==='flute')env.gain.setValueAtTime(volume*.83,start+length*.58);
    env.gain.exponentialRampToValueAtTime(.0001,start+length);
    osc.connect(env);env.connect(this.bus);osc.start(start);osc.stop(start+length+.01);
    osc.onended=()=>{osc.disconnect();env.disconnect();};
    if(voice==='bell'||voice==='flute'){
      const partial=ctx.createOscillator(),level=ctx.createGain();partial.frequency.value=freq*(voice==='bell'?3.01:2);
      level.gain.setValueAtTime(.0001,start);level.gain.exponentialRampToValueAtTime(volume*(voice==='bell'?.32:.14),start+attack);
      level.gain.exponentialRampToValueAtTime(.0001,start+length*.72);partial.connect(level);level.connect(this.bus);
      partial.start(start);partial.stop(start+length*.72+.01);partial.onended=()=>{partial.disconnect();level.disconnect();};
    }
  }
  private schedule(){
    const g=this.graph;if(!g||g.ctx.state!=='running'||this.disposed)return;
    const now=g.ctx.currentTime;if(this.next<now-.16)this.next=now+.015;
    while(this.next<now+.19){
      const i=this.tick++,at=this.next;
      if(this.cue==='boarding'||this.cue==='return'){
        const boarding=this.cue==='boarding',notes=boarding?[62,69,74,78,81,86]:[83,79,76,74,69,62];
        if(i===0)this.note(boarding?50:55,at,1.4,'bass',.135);
        if(i<notes.length)this.note(notes[i],at,i===5?1.15:.57,'bell',.16);
        this.next+=boarding?.218:.29;continue;
      }
      const flight=this.cue==='flight',beat=flight?.246:.368,step=i%6,bar=Math.floor(i/6)%8;
      const chord=(flight?flightChords:islandChords)[bar%4],melody=(flight?flightTune:islandTune)[bar][step];
      if(step===0||flight&&step===3)this.note(chord[0]-(step?0:12),at,beat*2.7,'bass',.125);
      this.note(chord[[1,2,3,1,2,3][step]]+(flight&&step===5?12:0),at,beat*(flight?2.4:2.9),'harp',step%3===0?.098:.071);
      if(melody)this.note(melody,at+.036,beat*(step===0?2.3:1.65),'flute',flight?.126:.107);
      this.next+=beat;
    }
  }
  dispose(){this.disposed=true;if(this.timer!==undefined)clearInterval(this.timer);this.bus?.disconnect();
    if(this.graph)void this.graph.ctx.close().catch(()=>{});}
}
