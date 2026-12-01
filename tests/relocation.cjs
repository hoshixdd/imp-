const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const dist=path.join(__dirname,'..','dist'),url=text=>'data:text/javascript;base64,'+Buffer.from(text).toString('base64');
 const ctx=new Proxy({measureText:t=>({width:t.length*12}),createPattern:()=>({}),createLinearGradient:()=>({addColorStop(){}}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})},{get:(o,k)=>k in o?o[k]:(()=>{})});
 global.document={createElement:()=>({width:0,height:0,getContext:()=>ctx})};
 const T=await import(url(fs.readFileSync(path.join(dist,'vendor/three.module.js'),'utf8')));
 const shared=url(fs.readFileSync(path.join(dist,'relocation.js'),'utf8'));
 const load=async name=>import(url(fs.readFileSync(path.join(dist,name),'utf8').replace("'./relocation.js'",JSON.stringify(shared))));
 const {buildModel}=await load('model.js'),{createOperator}=await load('operator.js'),{relocationPose}=await import(shared);
 const model=buildModel(T),actor=createOperator(T),hands=actor.root.children.filter(o=>o.name==='Gloved hand');let gap=0;
 const sample=t=>{const state={demo:'relocate',demoT:t,bay:0,locked:relocationPose(t).locked,lids:[0,0,0],pedals:[0,0,0],service:0};model.update(state);const anchors=model.operatorTargets(0);actor.update(state,anchors);actor.root.updateMatrixWorld(true);model.root.updateMatrixWorld(true);return anchors;};
 for(let k=0;k<=120;k++){
  const t=k/120,a=sample(t);for(const root of [model.root,actor.root])root.traverse(o=>assert(o.matrixWorld.elements.every(Number.isFinite),o.name));
  if(t>=.26&&t<=.85)for(let i=0;i<hands.length;i++)gap=Math.max(gap,hands[i].localToWorld(new T.Vector3(0,-.033,-.013)).distanceTo(a.push[1-i]));
  assert(Math.abs(model.root.position.x-relocationPose(t).offset)<1e-9);
  assert.equal(model.parts.find(p=>p.userData.id==='brake-3').rotation.x,relocationPose(t).locked?.30:-.32);
 }
 assert(gap<1e-7,'Both grips stay on handle: '+gap);
 sample(.60);const expected=model.parts.find(p=>p.userData.id==='wheel-0').rotation.x;
 sample(.9);sample(.2);sample(.6);assert.equal(model.parts.find(p=>p.userData.id==='wheel-0').rotation.x,expected,'Seeking is deterministic');
 sample(1);assert(Math.abs(model.root.position.x+.9)<1e-9);assert(relocationPose(1).locked);
 model.update({locked:true});assert.equal(model.root.position.x,0,'Leaving relocation restores origin');
 console.log(JSON.stringify({poses:121,gripError:gap,travelMetres:.9,deterministic:true,restored:true}));
 if(process.env.RELOCATION_POSE_EXPORT){
  sample(.55);const meshes=[];
  for(const root of [model.root,actor.root])root.traverse(o=>{if(!o.isMesh)return;let n=o;while(n){if(!n.visible)return;n=n.parent;}const pos=o.geometry.attributes.position;const verts=[];for(let i=0;i<pos.count;i++){const q=new T.Vector3().fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);verts.push([q.x,-q.z,q.y]);}meshes.push({name:o.name,verts,indices:o.geometry.index?Array.from(o.geometry.index.array):Array.from({length:pos.count},(_,i)=>i),color:o.material.color?.getHex()||0x777777});});
  fs.writeFileSync(process.env.RELOCATION_POSE_EXPORT,JSON.stringify(meshes));
 }
})().catch(e=>{console.error(e.message);process.exit(1)});
