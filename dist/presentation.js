// One interactive model. Blender presentation is delivered as a separate video.
function mountLiveModel(){
 if(!document.querySelector('.bench-caption'))return false;
 document.body.classList.remove('atelier');
 document.title='SAKOFLOW — Live model';
 document.querySelector('.brand em')?.remove();
 const note=document.querySelector('.headnote');if(note)note.textContent='Interactive product model';
 return true;
}
if(!mountLiveModel()){const observer=new MutationObserver(()=>{if(mountLiveModel())observer.disconnect();});observer.observe(document.body,{childList:true,subtree:true});}
