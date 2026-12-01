export const chapters=[
 ['Easy-Release Edition','SwapRack 4.0','Three waste streams share a mobile frame. Turn the rack to inspect it, or scroll to take it apart.','frame','Main frame'],
 ['Access','Lift the covers','Each top handle lifts one lid about its rear hinge. The pedal opens the same cover through a separate metal linkage.','handle-2','Top handle'],
 ['Retention','Release the collars','Two front clamps hold the folded sack mouth. Release both grips to let the fabric fall free while the slider supports the load.','clamps-2','Toggle latch'],
 ['Containment','Follow the sack','The woven sack folds around a fixed collar. The blue, green and red labels identify the three waste streams.','cuff-2','Woven cuff'],
 ['Transmission','Trace the linkage','The front pedal rotates a cross-shaft. Its crank raises the pinned push rod and turns the rocker beneath the lid.','linkage-2','Push rod'],
 ['Mobility','Inspect the base','The pull-out slide brings the released sack through the open front. Four braked swivel casters carry the assembled station.','slider-2','Transfer slide'],
 ['Reassembly','Back into service','Return the components to their mounting positions. Watch the operator use the station and change a sack.','wheel-3','Caster wheel']
];
export function buildTour(host,handlers){
 host.innerHTML='<section class="tour-copy"><div id="tourKicker"></div><h1 id="tourTitle"></h1><p id="tourText"></p><button id="tourPart"></button><div class="tour-actions"><button id="tourDrive">See pedal connection</button><button id="tourDemo">Watch operator demo</button><button id="tourStudio">Open workspace</button></div></section><div class="tour-strip"><div class="tour-meta"><span>Assembly tour</span><span>Scroll to separate · Drag to rotate</span></div><div id="tourStops"></div></div>';
 const get=id=>host.querySelector('#'+id);
 get('tourStops').innerHTML=chapters.map(([name],i)=>'<button data-index="'+i+'" aria-label="Chapter '+(i+1)+': '+name+'"><i></i><span>'+name+'</span></button>').join('');
 get('tourStops').onclick=e=>{const b=e.target.closest('button');if(b)handlers.seek(+b.dataset.index/6);};
 get('tourDrive').onclick=handlers.drive;get('tourDemo').onclick=handlers.demo;get('tourStudio').onclick=handlers.studio;
 let last=-1;
 return progress=>{const i=Math.min(6,Math.floor(progress*6+.5));if(i===last)return;last=i;
 const [name,title,body,id,part]=chapters[i];
 get('tourKicker').textContent=String(i+1).padStart(2,'0')+' / 07   ·   '+name;
 get('tourTitle').textContent=title;get('tourText').textContent=body;get('tourPart').textContent='Inspect '+part.toLowerCase();
 get('tourPart').onclick=()=>handlers.inspect(id);
 [...get('tourStops').children].forEach((b,j)=>b.setAttribute('aria-current',j===i?'step':'false'));
 };
}
