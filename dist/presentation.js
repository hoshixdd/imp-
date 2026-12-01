// Blender presentation and the live engineering model share one workspace.
function mountPresentation(){
 const stage=document.querySelector('.viewport'),caption=document.querySelector('.bench-caption');
 if(!stage||!caption)return false;
 document.title='SAKOFLOW — Product studio';
 const controls=document.createElement('div');controls.className='appearance-switch';controls.setAttribute('aria-label','Presentation mode');
 controls.innerHTML='<button id="studioMode" aria-pressed="true">Studio</button><button id="modelMode" aria-pressed="false">Live model</button>';
 document.querySelector('header .spacer').after(controls);
 const gallery=document.createElement('section');gallery.className='render-stage';gallery.setAttribute('aria-label','Blender product renders');
 gallery.innerHTML='<img id="studioImage" src="./assets/sakoflow-studio.jpg" alt="SAKOFLOW with green Bio, blue Recyclable and black Non-Bio lids, rendered in Blender" fetchpriority="high"><div class="render-caption"><span>SAKOFLOW / STUDIO COLLECTION</span><span id="renderCaption">The complete station</span></div><div class="render-views" role="group" aria-label="Studio camera"><button data-render="studio" aria-pressed="true">Overview</button><button data-render="open" aria-pressed="false">Lid open</button><button data-render="detail" aria-pressed="false">Collar detail</button></div>';
 stage.append(gallery);
 const intro=document.createElement('button');intro.className='explore-model';intro.textContent='Explore the live model';caption.querySelector('p').after(intro);
 const streams=document.createElement('div');streams.className='stream-key';streams.innerHTML='<span><i></i>Bio</span><span><i></i>Recyclable</span><span><i></i>Non-Bio</span>';caption.append(streams);
 function mode(render){document.body.classList.toggle('atelier',render);document.getElementById('studioMode').setAttribute('aria-pressed',String(render));document.getElementById('modelMode').setAttribute('aria-pressed',String(!render));if(render)document.getElementById('benchHint').textContent='A mobile sorting station. Three waste streams. One reusable system.';}
 document.getElementById('studioMode').onclick=()=>{document.getElementById('benchPlay')?.getAttribute('aria-label')?.includes('Pause')&&document.getElementById('benchPlay').click();mode(true);};
 document.getElementById('modelMode').onclick=()=>{mode(false);document.querySelector('[data-action="assemble"]').click();const range=document.getElementById('benchRange');range.value=0;range.dispatchEvent(new Event('input'));};
 intro.onclick=()=>document.getElementById('modelMode').click();
 document.addEventListener('click',e=>{if(e.target.closest('[data-action],[data-chapter],#benchPlay,#present'))mode(false);},true);
 gallery.onclick=e=>{const b=e.target.closest('[data-render]');if(!b)return;const k=b.dataset.render;document.getElementById('studioImage').src='./assets/sakoflow-'+k+'.jpg';document.getElementById('studioImage').alt={studio:'Complete SAKOFLOW station with black Non-Bio lid',open:'SAKOFLOW center lid open',detail:'Close view of the sack collar and clamps'}[k];document.getElementById('renderCaption').textContent={studio:'The complete station',open:'Open. Sort. Close.',detail:'Held securely. Released simply.'}[k];gallery.querySelectorAll('[data-render]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));};
 mode(true);return true;
}
if(!mountPresentation()){const observer=new MutationObserver(()=>{if(mountPresentation())observer.disconnect();});observer.observe(document.body,{childList:true,subtree:true});}
