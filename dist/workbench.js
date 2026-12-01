import {icon} from './icons.js';
import {researchHTML} from './research.js';
import {relocationPose} from './relocation.js';

const actions={
 demo:['play','Full demo','Watch the operator use the lids, replace a sack, and push SAKOFLOW to a new position.','Ready','Complete'],
 assemble:['explode','Assembly','Separate the rack or return every part to its mount.','Assembled','Exploded'],
 pedal:['mechanisms','Foot pedal','Follow the lower crank, push rod and roller as the lid opens.','Released','Pressed'],
 handle:['overview','Lid handle','Lift one cover by its handle. The pedal linkage stays at rest.','Closed','Open'],
 collar:['parts','Sack collar','Release both front clamps and watch the sack mouth fall free of the fixed collar.','Clamped','Sack released'],
 exchange:['assembly','Sack exchange','Release the collar, slide the load out, then fit a fresh sack.','Secured','Replacement secured']
};
const streams=['Biodegradable','Recyclable','Non-biodegradable'];
const button=(key,label)=>'<button type="button" data-command="'+key+'">'+label+'</button>';
const smooth=n=>{n=Math.min(1,Math.max(0,n));return n*n*(3-2*n);};
const shortName=p=>p.name.split(' · ').pop();

function demoChapter(value){
 const seconds=value*53,index=seconds<9?0:seconds<18?1:seconds<39?2:3;
 return {index,mode:['pedal','handle','exchange','relocate'][index],label:['Foot pedal','Lid handle','Sack replacement','Relocate SAKOFLOW'][index],time:Math.min(1,(seconds-[0,9,18,39][index])/[9,9,21,14][index])};
}
function narration(mode,t){
 if(mode==='relocate')return t<.12?'Release caster brakes before moving':t<.30?'Grip the pushing handle with both hands':t<.76?'Push SAKOFLOW to the new position':t<.90?'Stop and steady the rack':t<.98?'Engage the caster brakes':'Relocation complete — wheels locked';
 if(mode==='exchange'){
   const phase=t*6;
   return phase<.32?'Reach for the clamp grips':phase<.64?'Release the first clamp':phase<1.02?'Release the second clamp':phase<1.72?'Let the sack mouth drop clear of the collar':phase<2.25?'Crouch and grip the slider':phase<4.09?'Pull the supported sack forward':phase<4.44?'Set the released sack down':phase<5.04?'Unfold and position the fresh sack':phase<5.48?'Return the slider':phase<5.63?'Fold the fresh sack mouth over the collar':'Close both clamps to secure the sack';
 }
 return t<.2?'Approach and position the grip':t<.4?(mode==='pedal'?'Press the pedal to raise the lid':'Lift the lid by its top handle'):t<.48?'Keep the opening clear':t<.68?'Drop the waste into the sack':t<.88?'Lower the lid gently':'Release and step back';
}

export function createWorkbench(viewer,getState){
 const stage=document.querySelector('.viewport'),head=document.querySelector('header');
 const overlay=document.createElement('section');overlay.className='bench-overlay';stage.append(overlay);
 const dock=document.createElement('section');dock.className='bench-dock';document.querySelector('.work').after(dock);
 const drawer=document.createElement('dialog');drawer.className='bench-drawer';document.body.append(drawer);
 const back=document.createElement('button');back.id='benchHome';back.textContent='Model studio';head.querySelector('.spacer').after(back);
 const bayOptions=streams.map((n,i)=>'<option value="'+i+'">'+n+'</option>').join('');
 overlay.innerHTML='<div class="bench-caption"><span class="bench-rev">DESIGNED FOR EVERYDAY CHANGE</span><h1>SAKOFLOW<span>Waste, in its place.</span></h1><p id="benchHint"></p><div id="partFocus" hidden></div></div><div class="bench-bay"><label for="streamSelect">Active bay</label><select id="streamSelect">'+bayOptions+'</select></div>';
 dock.innerHTML='<div class="bench-tabs" role="group" aria-label="Model actions">'+Object.entries(actions).map(([k,[ic,label]])=>'<button data-action="'+k+'">'+icon(ic)+'<span>'+label+'</span></button>').join('')+'</div><div class="bench-transport"><button id="benchPlay" aria-label="Play action"></button><div class="bench-track"><div><b id="benchStep"></b><output id="benchProgress"></output></div><input id="benchRange" aria-label="Action progress" type="range" min="0" max="100" step=".1" value="0"></div><div id="benchTools"></div></div>';
 const chapters=document.createElement('div');chapters.id='benchChapters';chapters.className='bench-chapters';
 chapters.innerHTML=['Foot pedal','Lid handle','Replace the sack','Relocate SAKOFLOW'].map((label,index)=>'<button data-chapter="'+index+'">'+label+'</button>').join('');
 overlay.querySelector('.bench-caption').append(chapters);
 const details=document.createElement('div');details.className='bench-spec';
 details.innerHTML='<span>Design envelope</span><strong>1200 × 500 × 1000 <small>mm</small></strong><p>Nominal concept dimensions</p><div><span>Three waste streams</span><span>Easy-Release</span></div>';
 overlay.querySelector('.bench-caption').append(details);
 const orbitHelp=document.createElement('div');orbitHelp.className='bench-orbit';orbitHelp.textContent='Drag to orbit · Scroll to zoom · Select to inspect';stage.append(orbitHelp);
 chapters.onclick=e=>{const b=e.target.closest('[data-chapter]');if(!b)return;stop();apply([0,9/53,18/53,39/53][+b.dataset.chapter]);};
 const $=id=>document.getElementById(id);
 let kind='demo',value=0,raf=0,actor=true,cut=false,selected=null,scrollFrame=0,scrollGoal=0;
 function stop(){cancelAnimationFrame(raf);cancelAnimationFrame(scrollFrame);raf=scrollFrame=0;}
 function textTools(){
   const choices=[];
   if(!['assemble','demo'].includes(kind))choices.push(button('cut',icon('parts')+' Cutaway'));
   if(['pedal','handle','exchange'].includes(kind))choices.push(button('actor',icon('present')+' Operator'));
   if(getState().drawing)choices.push(button('export','Export PNG')+button('studio','Exit drawing'));if(kind==='pedal'&&cut)choices.push(button('joint','Lid joint'));if(kind==='handle')choices.push(button('rain',getState().rain?'Stop rain':'Rain test'));
   choices.push(button('reference',icon('info')+' Reference'));
   $('benchTools').innerHTML=choices.join('');
   for(const [key,state] of [['actor',actor],['cut',cut]])$('benchTools').querySelector('[data-command="'+key+'"]')?.setAttribute('aria-pressed',state);
 }
 function display(){
   const [,label,hint,start,end]=actions[kind];
   $('benchHint').textContent=hint;
   stage.dataset.mode=kind;
   $('benchPlay').title=raf?'Pause sequence':'Play sequence';
   const chapter=demoChapter(value);
   $('benchChapters').hidden=kind!=='demo';
   for(const b of $('benchChapters').querySelectorAll('button'))b.setAttribute('aria-current',+b.dataset.chapter===chapter.index?'step':'false');
   $('benchStep').textContent=actor?'Operator · '+label:kind==='exchange'?['Sack secured','Release front toggles','Let the sack mouth drop','Grasp the slide handle','Pull the sack forward on the slider','Fit replacement sack','Close both clamps'][Math.round(value*6)]:label+' · '+(value===0?start:value===1?end:'In motion');
   if(kind==='demo')$('benchStep').textContent=chapter.label+' — '+narration(chapter.mode,chapter.time);
   else if(actor)$('benchStep').textContent=narration(kind,value);
   if(kind==='assemble'&&value>0&&value<1)$('benchStep').textContent=['Separating covers','Releasing collars','Separating sacks','Exposing the linkages','Separating base hardware'][Math.min(4,Math.floor(value*5))];
   $('benchProgress').value=Math.round(value*100)+'%';$('benchRange').value=value*100;
   $('benchPlay').innerHTML=icon(raf?'pause':'play');$('benchPlay').setAttribute('aria-label',raf?'Pause action':'Play action');
   $('streamSelect').value=String(getState().bay);
 }
 function apply(t){
   value=Math.max(0,Math.min(1,t));const s=getState();
   const chapter=demoChapter(value),mode=kind==='demo'?chapter.mode:kind,progress=kind==='demo'?chapter.time:value;
   Object.assign(s,{group:'all',stage:0,tourProgress:null,tourCallout:null,demo:actor?mode:null,demoT:progress,inspect:cut?(kind==='handle'?'pedal':kind==='exchange'?'service':kind):null,explode:0,service:0,lids:[0,0,0],pedals:[0,0,0]});
   if(kind==='assemble'){s.explode=smooth(value);s.tourProgress=value*.845;}
   if(kind==='collar')s.service=value*2;
   if(mode==='exchange')s.service=progress*6;
   if(mode==='relocate'){s.locked=relocationPose(progress).locked;s.roll=false;}
   else if(s.relocating){s.locked=true;s.roll=false;}
   s.relocating=mode==='relocate';
   const travel=actor?smooth((progress-.2)/.2)*smooth((.88-progress)/.18):progress;
   if(mode==='handle')s.lids[s.bay]=travel;
   if(mode==='pedal')s.pedals[s.bay]=travel;
   viewer.setState(s);display();
 }
 function play(){
   if(raf){stop();display();return;}
   stop();if(value>=.999)apply(0);
   const initial=value,start=performance.now(),duration=kind==='demo'?53000:actor?(kind==='exchange'?21000:9000):kind==='exchange'?11500:3800;
   function tick(now){const t=Math.min(1,initial+(now-start)/duration);raf=t<1?requestAnimationFrame(tick):0;apply(t);}
   raf=requestAnimationFrame(tick);display();
 }
 function frame(){viewer.view(actor?(getState().bay===0?'operatorleft':'operator'):cut?(kind==='collar'?'collar':'linkage'):'Isometric');if(actor)viewer.zoom(1.10);}
 function select(k,{retain=false,preview=false}={}){
   stop();kind=k;actor=['demo','pedal','handle','exchange'].includes(k);cut=k==='collar';getState().drawing=false;getState().ortho=false;getState().roll=false;getState().rain=false;if(k==='exchange')getState().locked=true;
   if(!retain)clearPart();textTools();apply(0);frame();
   for(const b of dock.querySelectorAll('[data-action]'))b.setAttribute('aria-pressed',b.dataset.action===k);
   if(preview&&!matchMedia('(prefers-reduced-motion: reduce)').matches)play();
 }
 function clearPart(){selected=null;getState().selected=null;getState().isolate=false;$('partFocus').hidden=true;}
 function pick(id){
   const p=viewer.parts.find(o=>o.userData.id===id)?.userData;if(!p)return;stop();selected=p;
   if(p.bay!=null)getState().bay=p.bay;getState().selected=p.id;apply(value);
   const target={pedal:'pedal',collar:'collar',sacks:'exchange',service:'exchange',lid:'handle'}[p.system]||'assemble';
   const el=$('partFocus');el.hidden=false;el.innerHTML='<strong></strong><small></small><div>'+(p.system==='casters'?button('brake',getState().locked?'Unlock caster':'Lock caster'):button('operate',actions[target][1]))+button('isolate','Isolate')+button('dismiss','Close')+'</div>';
   el.querySelector('strong').textContent=shortName(p);el.querySelector('small').textContent=p.material+' · '+p.envelope;
   el.onclick=e=>{const c=e.target.closest('button')?.dataset.command;if(c==='brake'){getState().locked=!getState().locked;getState().roll=!getState().locked;viewer.setState(getState());e.target.textContent=getState().locked?'Unlock caster':'Lock caster';}if(c==='operate'){select(target,{retain:true,preview:true});}if(c==='isolate'){getState().isolate=!getState().isolate;viewer.setState(getState());if(getState().isolate)viewer.focus(id);else frame();e.target.textContent=getState().isolate?'Show all':'Isolate';}if(c==='dismiss'){clearPart();viewer.setState(getState());frame();}};
 }
 function reference(tab='parts'){
   drawer.innerHTML='<div class="drawer-head"><h2>Reference</h2>'+button('close','Close')+'</div><div class="drawer-tabs">'+['parts','drawings','study'].map((k,i)=>button(k,['Find a part','Drawings','Materials & cost'][i])).join('')+'</div><div id="drawerBody"></div>';
   drawer.querySelector('[data-command="'+tab+'"]').setAttribute('aria-pressed','true');const body=$('drawerBody');if(tab==='study')body.innerHTML=researchHTML();
   else if(tab==='drawings')body.innerHTML='<p>Choose an orthographic view. Use the ruler to inspect two points on the model.</p>'+['Front','Right','Top','Isometric'].map(n=>button('draw-'+n,n)).join('')+button('png','Export viewport PNG');
   else{body.innerHTML='<input id="benchSearch" type="search" placeholder="Find a part or material" aria-label="Search model components"><div class="bench-results"></div>';
   const list=()=>{const q=$('benchSearch').value.toLowerCase();const candidates=viewer.parts.filter(o=>[o.name,o.userData.material].join(' ').toLowerCase().includes(q));body.querySelector('.bench-results').innerHTML=candidates.map(o=>button('find-'+o.userData.id,o.name)).join('')||'<p>No matching parts.</p>';};list();$('benchSearch').oninput=list;}
   drawer.onclick=e=>{const c=e.target.closest('button')?.dataset.command;if(!c)return;if(c==='close')drawer.close();else if(c.startsWith('find-')){drawer.close();select('assemble');pick(c.slice(5));viewer.focus(c.slice(5));}else if(c.startsWith('draw-')){drawer.close();select('assemble');Object.assign(getState(),{drawing:true,ortho:true,dimensions:true});viewer.setState(getState());viewer.view(c.slice(5));textTools();}else if(c==='png'){viewer.exportPNG();}else reference(c);};if(!drawer.open)drawer.showModal();
 }
 dock.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.action)select(b.dataset.action,{preview:true});if(b.id==='benchPlay')play();
   if(b.dataset.command==='reference'){stop();display();reference();}
   if(b.dataset.command==='actor'){stop();actor=!actor;if(actor)cut=false;clearPart();textTools();apply(0);frame();if(actor&&!matchMedia('(prefers-reduced-motion: reduce)').matches)play();}
   if(b.dataset.command==='cut'){stop();cut=!cut;actor=false;clearPart();textTools();apply(value);frame();}
   if(b.dataset.command==='export')viewer.exportPNG();if(b.dataset.command==='studio'){getState().dimensions=false;select('assemble');}if(b.dataset.command==='rain'){getState().rain=!getState().rain;viewer.setState(getState());textTools();}if(b.dataset.command==='joint')viewer.driveView('driveUpper',getState().bay);
 };
 $('benchRange').oninput=e=>{stop();apply(+e.target.value/100);};
 $('streamSelect').onchange=e=>{stop();getState().bay=+e.target.value;clearPart();apply(value);frame();};
 const wheel=e=>{if(!document.body.classList.contains('bench')||kind!=='assemble'||e.ctrlKey)return;e.preventDefault();e.stopImmediatePropagation();
   cancelAnimationFrame(raf);raf=0;scrollGoal=Math.max(0,Math.min(1,(scrollFrame?scrollGoal:value)+e.deltaY*(e.deltaMode===1?16:1)/2000));
   if(matchMedia('(prefers-reduced-motion: reduce)').matches){apply(scrollGoal);return;}
   if(scrollFrame)return;let last=performance.now();function advance(now){const v=value+(scrollGoal-value)*(1-Math.exp(-Math.min(90,now-last)/110));last=now;if(Math.abs(scrollGoal-v)<.0002){scrollFrame=0;apply(scrollGoal);}else{apply(v);scrollFrame=requestAnimationFrame(advance);}}
   scrollFrame=requestAnimationFrame(advance);
 };
 stage.addEventListener('wheel',wheel,{capture:true,passive:false});
 return {pick,open(){getState().bay=0;getState().grid=false;select('assemble');},leave(){stop();if(drawer.open)drawer.close();},reference};
}

