import * as THREE from './vendor/three.module.js';
import {createOperator} from './operator.js';
import { buildModel } from './model.js';

const V = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z);
const clamp = THREE.MathUtils.clamp;
const presets = {
  operator:[-.78,.32,1.25],operatorleft:[.78,.32,1.25],linkage:[1,.28,.65],collar:[.55,.92,1],isometric:[.62,.46,1.15], front:[0,0,1], rear:[0,0,-1], back:[0,0,-1],
  left:[-1,0,0], right:[1,0,0], side:[1,0,0], top:[0,1,.0001],
  bottom:[0,-1,.0001], inspection:[.75,.49,1], 'close-up':[.75,.49,1],
  exploded:[.62,.46,1.15]
};
const viewState = {explode:0,group:'all',lids:[0,0,0],pedals:[0,0,0],service:0,bay:0,locked:true,roll:false,stage:0,filled:true,grid:true,dimensions:false,wire:false,xray:false,rain:false,ortho:false,drawing:false,quality:'Balanced',selected:null,isolate:false,annotations:false,studio:true,time:0};

function isVisible(node) {
  while (node) { if (!node.visible) return false; node=node.parent; }
  return true;
}

function addStudio(scene) {
  const hemi = new THREE.HemisphereLight(0xd3e8ee,0x10241d,.82);
  scene.add(hemi);
  function light(color, power, xyz) {
    const light = new THREE.DirectionalLight(color,power);
    light.position.set(...xyz); scene.add(light); return light;
  }
  const key=light(0xffe5c4,3.4,[-2,4,3]);
  key.castShadow=true;
  Object.assign(key.shadow.camera,{left:-1.9,right:1.9,top:2,bottom:-2,near:.1,far:12});
  key.shadow.mapSize.set(2048,2048); key.shadow.bias=-.00035; key.shadow.normalBias=.003;
  const fill=light(0xbbdaec,.55,[3,2,4]);
  const rim=light(0x7fcbf0,3.0,[1.5,3,-2]);
  // A small procedural studio environment gives polished steel readable softbox reflections.
  const canvas=document.createElement('canvas'); canvas.width=256; canvas.height=128;
  const ctx=canvas.getContext('2d');
  const grad=ctx.createLinearGradient(0,0,0,128);
  grad.addColorStop(0,'#303e40'); grad.addColorStop(.5,'#202d30'); grad.addColorStop(.55,'#0a1213'); grad.addColorStop(1,'#141c19');
  ctx.fillStyle=grad;ctx.fillRect(0,0,256,128);
  ctx.fillStyle='#fcfcf4';ctx.fillRect(25,22,64,15);ctx.fillRect(170,14,40,23);
  const env=new THREE.CanvasTexture(canvas);
  env.mapping=THREE.EquirectangularReflectionMapping; env.colorSpace=THREE.SRGBColorSpace;scene.environment=env;
  scene.environmentIntensity=.85;
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(32,32),new THREE.ShadowMaterial({opacity:.29,depthWrite:false}));
  floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;floor.position.y=-.004;scene.add(floor);
  const grid=new THREE.GridHelper(8,80,0x81958e,0x81958e);
  grid.position.y=-.003;grid.material.transparent=true;grid.material.opacity=.068;grid.material.depthWrite=false;
  scene.add(grid);
  const rainGeometry=new THREE.BufferGeometry(), count=100;
  const rainPositions=new Float32Array(count*6);
  rainGeometry.setAttribute('position',new THREE.BufferAttribute(rainPositions,3));
  const rain=new THREE.LineSegments(rainGeometry,new THREE.LineBasicMaterial({color:0x9bc6d4,transparent:true,opacity:.45}));
  rain.frustumCulled=false;scene.add(rain);
  return {grid,floor,key,fill,rim,hemi,rain,updateRain(time){
    for(let i=0;i<count;i++){
      const u=(i*.618034)%1,v=(i*.414214)%1,t=((time*1.6+i*.1732)%1);
      const x=(u-.5)*1.34+t*.065,z=(v-.5)*.58,y=1.7-t*.72;
      rainPositions.set([x,y,z,x+.002,y-.026,z+.002],i*6);
    }
    rainGeometry.attributes.position.needsUpdate=true;
  }};
}

function buildAppearance(model) {
  const meshes=[], partFor=new Map(), variants=new WeakMap();
  const parts=new Set(model.parts);
  model.root.traverse(o=>{
    if(!o.isMesh)return;
    let p=o;
    while(p&&!parts.has(p))p=p.parent;
    if(p)partFor.set(o,p);
    meshes.push({object:o,original:o.material,part:p});
  });
  function variant(m,key,s) {
    if(!key)return m;
    if(!variants.has(m))variants.set(m,new Map());
    let collection=variants.get(m);
    if(collection.has(key))return collection.get(key);
    const n=m.clone();
    if(s.ghost||s.xray){n.transparent=true;n.opacity=s.ghost?.12:.28;n.depthWrite=false;}
    if(s.wire)n.wireframe=true;
    if(s.highlight){
      if(n.emissive){n.emissive.setHex(0x3f8e60);n.emissiveIntensity=.58;}
      else n.color?.lerp(new THREE.Color(0x89e7a8),.3);
    }
    collection.set(key,n);return n;
  }
  return {partFor,meshes,apply(s){
    for(const {object,original,part} of meshes) {
      const highlight=Boolean(part&&(part.userData.id===s.selected||part.userData.id===s.hover));
      const ghost=Boolean(s.isolate&&s.selected&&!highlight);
      const k=(s.wire?1:0)|(s.xray?2:0)|(highlight?4:0)|(ghost?8:0);
      const get=m=>variant(m,k,{wire:s.wire,xray:s.xray,highlight,ghost});
      object.material=Array.isArray(original)?original.map(get):get(original);
    }
  }};
}

export function createViewer(host,onSelect=()=>{}) {
  const model=buildModel(THREE), scene=new THREE.Scene();
  const operator=createOperator(THREE);scene.add(model.root,operator.root);
  const studio=addStudio(scene), appearance=buildAppearance(model),operatorMeshes=[];operator.root.traverse(object=>{if(object.isMesh)operatorMeshes.push({object});});
  const ctxCanvas=document.createElement('canvas');
  Object.assign(ctxCanvas.style,{position:'absolute',inset:'0',width:'100%',height:'100%',display:'block',touchAction:'none',outlineOffset:'-3px',cursor:'grab'});
  ctxCanvas.tabIndex=0;ctxCanvas.setAttribute('aria-label','Interactive SAKOFLOW model. Drag to orbit. Use arrow keys to rotate, plus and minus to zoom, Home to fit.');
  if(getComputedStyle(host).position==='static')host.style.position='relative';
  host.appendChild(ctxCanvas);
  const overlay=document.createElement('canvas');
  Object.assign(overlay.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none'});
  host.appendChild(overlay);
  const hud=overlay.getContext('2d');
  let renderer=null;
  try{
    renderer=new THREE.WebGLRenderer({canvas:ctxCanvas,antialias:true,alpha:true,powerPreference:'high-performance',preserveDrawingBuffer:false});
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.88;
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    renderer.setClearColor(0,0);
  }catch(e){host.dataset.graphics='software';}
  const persp=new THREE.PerspectiveCamera(32,1,.008,150),ortho=new THREE.OrthographicCamera(-1,1,1,-1,.008,150);
  let s={...viewState}, camera=persp, width=1,height=1,ratio=1,frame=0,last=0,sourceAppearance='';
  let lost=false,disposed=false,initial=true;
  let target=V(0,.5,0),goalTarget=target.clone(),angle=.494,polar=1.23,radius=2.75;
  let goalA=angle,goalP=polar,goalR=radius;
  let driveDetail='driveFull';
  let panMode=false,selectionAnchor=null,framedExplosion=0;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const rect=()=>ctxCanvas.getBoundingClientRect();
  const objects=appearance.meshes.map(m=>m.object), ray=new THREE.Raycaster(), pointer=new THREE.Vector2();
  function bounds(part) {
    model.root.updateWorldMatrix(true,true);
    const box=new THREE.Box3().makeEmpty();
    for(const {object,part:owner} of appearance.meshes){
      if(!isVisible(object)||(part&&owner!==part))continue;
      if(!object.geometry.boundingBox)object.geometry.computeBoundingBox();
      if(object.geometry.boundingBox)box.union(object.geometry.boundingBox.clone().applyMatrix4(object.matrixWorld));
    }
    if(s.demo==='relocate'&&!part){box.expandByPoint(V(-1.58,0,-.4));box.expandByPoint(V(1.6,1.73,.55));}
    else if(s.demo&&!part){box.expandByPoint(V(-1.02,0,-.27));box.expandByPoint(V(1.02,1.73,1.12));}if(box.isEmpty())box.set(V(-.65,0,-.28),V(.65,1,.28));
    return box;
  }
  function frameBounds(part,instant=false,extent=null) {
    const b=extent||bounds(part),center=b.getCenter(V());
    const direction=V(Math.sin(goalP)*Math.sin(goalA),Math.cos(goalP),Math.sin(goalP)*Math.cos(goalA));
    const right=V().crossVectors(V(0,1,0),direction).normalize(),up=V().crossVectors(direction,right);
    let d=0;
    const slope=Math.tan(THREE.MathUtils.degToRad(persp.fov*.5)),aspect=width/height;
    for(let x of [b.min.x,b.max.x])for(let y of [b.min.y,b.max.y])for(let z of [b.min.z,b.max.z]){
      const a=V(x,y,z).sub(center);
      const pad=part?1.40:1.12;
      d=Math.max(d,Math.abs(a.dot(right))*pad/(slope*aspect)+Math.max(0,a.dot(direction)),Math.abs(a.dot(up))*pad/slope+Math.max(0,a.dot(direction)));
    }
    goalTarget.copy(center); goalR=clamp(d,.28,12);
    if(instant){target.copy(goalTarget);radius=goalR;angle=goalA;polar=goalP;}
    invalidate();
  }
  function view(name='Isometric') {
    driveDetail='driveFull';
    const key=String(name).trim().toLowerCase();
    const xyz=presets[key]||presets.isometric;
    const v=V(...xyz).normalize(),a=Math.atan2(v.x,v.z);
    goalA=angle+Math.atan2(Math.sin(a-angle),Math.cos(a-angle)); goalP=Math.acos(clamp(v.y,-.9999999,.9999999));
    const part=/inspect|close/.test(key)&&model.parts.find(p=>p.userData.id===s.selected);
    frameBounds(part||null);
    if(/inspect|close/.test(key)&&!part)goalR*=.7;
  }
  function driveView(name,bay){
    driveDetail=name;const x=(bay-1)*.4+.171;
    if(name==='driveFull'){view('linkage');return;}
    const upper=name==='driveUpper';
    const v=upper?V(1,-.20,.62):V(1,.32,.65);
    v.normalize();const a=Math.atan2(v.x,v.z);goalA=angle+Math.atan2(Math.sin(a-angle),Math.cos(a-angle));goalP=Math.acos(v.y);
    const b=upper?new THREE.Box3(V(x-.075,.918,-.18),V(x+.027,1.035,-.057)):new THREE.Box3(V(x-.19,.07,.065),V(x+.035,.19,.345));
    frameBounds(null,false,b);
  }
  function zoom(factor){goalR=clamp(goalR/factor,.11,18);invalidate();}
  function focus(id){const p=model.parts.find(o=>o.userData.id===id);if(p)frameBounds(p);}
  function fit(){frameBounds();}
  function pan(dx,dy) {
    const scale=2*Math.tan(THREE.MathUtils.degToRad(persp.fov/2))*goalR/height;
    goalTarget.addScaledVector(V(1,0,0).applyQuaternion(camera.quaternion),-dx*scale);
    goalTarget.addScaledVector(V(0,1,0).applyQuaternion(camera.quaternion),dy*scale);
    invalidate();
  }
  function orbit(dx,dy){goalA-=dx*.008;goalP=clamp(goalP-dy*.008,.0004,Math.PI-.0004);invalidate();}
  // Freeze dimensions in each component's assembled coordinate system.
  model.root.updateMatrixWorld(true);
  for(const part of model.parts){
    const inverse=part.matrixWorld.clone().invert(), box=new THREE.Box3(), point=V();
    for(const {object,part:owner} of appearance.meshes){
      if(owner!==part)continue;
      const transform=inverse.clone().multiply(object.matrixWorld),positions=object.geometry.attributes.position;
      for(let i=0;i<positions.count;i++)box.expandByPoint(point.fromBufferAttribute(positions,i).applyMatrix4(transform));
    }
    part.userData.envelope=box.getSize(V()).toArray().map(n=>+(1000*n).toFixed(1)).join(' × ')+' mm';
  }
  const tooltip=document.createElement('div');tooltip.className='part-tooltip';tooltip.hidden=true;host.appendChild(tooltip);
  let hovered=null,measuring=false,marks=[];
  const rulerNote=document.createElement('output');rulerNote.className='ruler-note';rulerNote.hidden=true;host.appendChild(rulerNote);
  function measureMode(on){measuring=on;marks=[];clearHover();rulerNote.hidden=!on;rulerNote.textContent='Select the first surface point';invalidate();}
  function clearHover(){if(!hovered)return;hovered=null;tooltip.hidden=true;appearance.apply(s);invalidate();}
  function hitAt(x,y) {
    const r=rect();
    pointer.set((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1);
    ray.setFromCamera(pointer,camera);
    for(const hit of ray.intersectObjects(objects,false)){
      if(!isVisible(hit.object))continue;
      const part=appearance.partFor.get(hit.object);
      if(part)return {part,hit};
    }
  }
  function pick(x,y){
    const match=hitAt(x,y);if(!match)return;
    if(!measuring){onSelect(match.part.userData.id);return;}
    if(marks.length===2)marks=[];
    marks.push(match.hit.point.clone());
    rulerNote.textContent=marks.length===1?'Select the second surface point':(marks[0].distanceTo(marks[1])*1000).toFixed(1)+' mm · Select a point to measure again';
    invalidate();
  }
  function hover(e){
    const match=hitAt(e.clientX,e.clientY);
    if(!match){clearHover();return;}
    const {part,hit}=match,d=part.userData;
    if(hovered!==part){hovered=part;appearance.apply({...s,hover:d.id});invalidate();}
    const detail=hit.object.userData;
    const measure=detail.sections?.find(segment=>hit.faceIndex<segment.end)?.piece||detail.piece;
    const label=measure?'Modeled piece':'Modeled component';
    tooltip.replaceChildren();
    for(const [tag,value] of [['strong',d.name],['span',label+' · '+(measure||d.envelope)],['small',d.material]]){
      const el=document.createElement(tag);el.textContent=value;tooltip.appendChild(el);
    }
    tooltip.hidden=false;
    const r=rect(),w=tooltip.offsetWidth,h=tooltip.offsetHeight;
    tooltip.style.left=Math.max(4,Math.min(r.width-w-4,e.clientX-r.left+14))+'px';
    tooltip.style.top=Math.max(4,Math.min(r.height-h-4,e.clientY-r.top+16))+'px';
  }
  ctxCanvas.onpointerleave=clearHover;
  const active=new Map();let drag=null,moved=false;
  ctxCanvas.oncontextmenu=e=>e.preventDefault();
  ctxCanvas.onpointerdown=e=>{
    clearHover();ctxCanvas.setPointerCapture(e.pointerId);active.set(e.pointerId,[e.clientX,e.clientY]);
    if(active.size===1){drag=[e.clientX,e.clientY,e.button!==0||e.shiftKey||panMode];moved=false;}
    else moved=true;
    ctxCanvas.style.cursor='grabbing';
  };
  ctxCanvas.onpointermove=e=>{
    const was=active.get(e.pointerId);if(!was){if(e.pointerType!=='touch'&&!measuring)hover(e);return;}
    const next=[e.clientX,e.clientY];
    if(active.size>1){
      const other=[...active.entries()].find(([id])=>id!==e.pointerId)[1];
      const before=Math.hypot(was[0]-other[0],was[1]-other[1]);
      const after=Math.hypot(next[0]-other[0],next[1]-other[1]);
      if(before>2&&after>2)zoom(after/before);
      pan((next[0]-was[0])/2,(next[1]-was[1])/2);
    }else{
      const dx=next[0]-was[0],dy=next[1]-was[1];
      if(drag&&Math.hypot(next[0]-drag[0],next[1]-drag[1])>3)moved=true;
      if(moved)(drag?.[2]?pan:orbit)(dx,dy);
    }
    active.set(e.pointerId,next);
  };
  ctxCanvas.onpointerup=e=>{
    const tap=!moved&&drag&&!drag[2]&&active.size===1;
    active.delete(e.pointerId);if(!active.size){drag=null;ctxCanvas.style.cursor='grab';}
    if(tap)pick(e.clientX,e.clientY);
  };
  ctxCanvas.onpointercancel=e=>{active.delete(e.pointerId);moved=true;drag=null;ctxCanvas.style.cursor='grab';};
  ctxCanvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-200,200)*.0015));},{passive:false});
  ctxCanvas.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','Home'].includes(e.key))return;
    e.preventDefault();
    if(e.key==='Home')fit();else if(['+','=','-'].includes(e.key))zoom(e.key==='-'?.85:1.17);
    else {const dx=e.key==='ArrowLeft'?-10:e.key==='ArrowRight'?10:0,dy=e.key==='ArrowUp'?-10:e.key==='ArrowDown'?10:0;(e.shiftKey?pan:orbit)(dx,dy);}
  };
  function resize(){
    const oldAspect=width/height;
    const r=host.getBoundingClientRect();width=Math.max(1,r.width);height=Math.max(1,r.height);
    const dpr=window.devicePixelRatio||1;
    ratio=Math.min(dpr,s.quality==='Performance'?1:s.quality==='High'?2:1.5);
    if(renderer){renderer.setPixelRatio(ratio);renderer.setSize(width,height,false);}
    overlay.width=Math.round(width*ratio);overlay.height=Math.round(height*ratio);
    if(initial&&width>10&&height>10){frameBounds(null,true);initial=false;}
    else if(width>10&&height>10&&Math.abs(width/height-oldAspect)>.05){frameBounds(selectionAnchor,true);}
    invalidate();
  }
  const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(host);
  function setState(next){
    clearHover();if(measuring&&marks.length) {marks=[];rulerNote.textContent='Select the first surface point';}const old=s;s={...s,...next};model.update(s);operator.update(s,s.demo?model.operatorTargets(s.bay):null);
    if((s.demo==='relocate')!==(old.demo==='relocate'))view(s.demo==='relocate'?'Isometric':s.bay===0?'operatorleft':'operator');
    camera=s.drawing||s.ortho?ortho:persp;
    if(s.tourProgress!=null&&old.tourProgress!=null&&!reduced.matches){
      // Apply an incremental orbit so dragging still controls the viewing angle.
      const arc=p=>.24*Math.sin(Math.PI*2*p)-.11*Math.sin(Math.PI*4*p);
      goalA+=arc(s.tourProgress)-arc(old.tourProgress);
      goalP+=.09*(Math.sin(Math.PI*2*s.tourProgress)-Math.sin(Math.PI*2*old.tourProgress));
    }
    if((s.tourProgress!=null && s.tourProgress!==old.tourProgress) || (s.explode!==old.explode && (Math.abs(s.explode-framedExplosion)>.05 || s.explode===1 || s.explode===0))){frameBounds();framedExplosion=s.explode;}
    const appearanceKey=[s.selected,s.isolate,s.wire,s.xray].join('|');
    if(appearanceKey!==sourceAppearance){appearance.apply(s);sourceAppearance=appearanceKey;}
    if(old.selected!==s.selected){selectionAnchor=s.selected?model.parts.find(p=>p.userData.id===s.selected):null;}
    if(old.quality!==s.quality)resize();
    if(renderer)renderer.shadowMap.enabled=s.quality!=='Performance'&&s.studio!==false&&!s.drawing;
    studio.rim.intensity=s.studio===false?.3:3.0;
    studio.key.intensity=s.studio===false?1.5:3.4;
    if(host.dataset.drawing!==String(Boolean(s.drawing)))host.dataset.drawing=String(Boolean(s.drawing));
    invalidate();
  }
  function invalidate(){if(!frame&&!disposed)frame=requestAnimationFrame(draw);}
  function project(pos){const p=pos.clone().project(camera);return [(p.x+1)*width/2,(1-p.y)*height/2];}
  function label(str,x,y,dark){
    hud.font='500 11px Inter, system-ui, sans-serif';const len=hud.measureText(str).width;
    x=clamp(x,len/2+5,width-len/2-5);y=clamp(y,12,height-12);
    hud.fillStyle=dark?'rgba(247,249,247,.95)':'rgba(24,33,30,.94)';hud.fillRect(x-len/2-5,y-9,len+10,18);
    hud.fillStyle=dark?'#253e32':'#e1eee4';hud.textAlign='center';hud.textBaseline='middle';hud.fillText(str,x,y);
  }
  function dim(a,b,str) {
    const [x,y]=project(a),[X,Y]=project(b),len=Math.hypot(X-x,Y-y);if(len<28)return;
    const nx=-(Y-y)/len*4,ny=(X-x)/len*4;
    hud.strokeStyle=s.drawing?'#49715f':'#a6c8b4';hud.lineWidth=1;
    hud.beginPath();hud.moveTo(x,y);hud.lineTo(X,Y);hud.moveTo(x-nx,y-ny);hud.lineTo(x+nx,y+ny);hud.moveTo(X-nx,Y-ny);hud.lineTo(X+nx,Y+ny);hud.stroke();
    label(str,(x+X)/2,(y+Y)/2,s.drawing);
  }
  function drawOverlay(){
    hud.setTransform(ratio,0,0,ratio,0,0);hud.clearRect(0,0,width,height);
    if(!renderer||lost)drawSoftware();
    if(measuring){for(const m of marks){const [x,y]=project(m);hud.beginPath();hud.arc(x,y,4,0,Math.PI*2);hud.fillStyle='#e6b65d';hud.fill();}if(marks.length===2)dim(marks[0],marks[1],(marks[0].distanceTo(marks[1])*1000).toFixed(1)+' mm');}
    if(s.dimensions){
      dim(V(-.6,.08,.34),V(.6,.08,.34),'1,200 mm');
      dim(V(-.69,0,.23),V(-.69,1,.23),'1,000 mm');
      dim(V(.68,.07,-.25),V(.68,.07,.25),'500 mm');
    }
    if(s.inspect==='pedal'&&!s.explode){
        const part=(id)=>model.parts.find(p=>p.userData.id===id+'-'+s.bay);
        const tags=driveDetail==='driveUpper'?[[part('drive-shoe'),V(0,0,0),'Roller contact',-.19,28],[part('rocker'),V(0,0,0),'Hinge axis',.17,-24]]:driveDetail==='driveLower'?[[part('pedal'),V(.171,0,-.11),'Lower clevis pin',-.19,-24]]:[[part('drive-shoe'),V(),'Lid shoe',.18,-12],[part('linkage'),part('linkage').children[0].position.clone().lerp(part('linkage').children[1].position,.5),'Push rod',.19,0],[part('pedal'),V(.171,0,-.11),'Pedal crank',-.18,-16]];
        for(const [node,pos,name,dx,dy] of tags){
          if(!node)continue;const [px,py]=project(node.localToWorld(pos));if(px<5||px>width-5||py<10||py>height-28)continue;
          const ex=clamp(px+dx*width,65,width-65),ey=clamp(py+dy,54,height-58);
          hud.strokeStyle='#e7c68a';hud.fillStyle='#edc783';hud.beginPath();hud.arc(px,py,2.5,0,Math.PI*2);hud.fill();hud.beginPath();hud.moveTo(px,py);hud.lineTo(ex,ey);hud.stroke();label(name,ex,ey,false);
        }
      }
      if(s.annotations){
      const show=s.tourCallout?model.parts.filter(p=>p.userData.id===s.tourCallout):selectionAnchor?[selectionAnchor]:['lid','collar','sacks','casters'].map(sys=>model.parts.find(p=>p.userData.system===sys&&isVisible(p))).filter(Boolean);
      const positions=[];
      for(const p of show){
        const loc=bounds(p).getCenter(V()),[x,y]=project(loc);
        if(x<0||x>width||y<0||y>height)continue;
        let endY=y-24;while(positions.some(a=>Math.abs(a-endY)<20))endY+=22;
        positions.push(endY);
        const endX=clamp(x+(x>width*.5?60:-60),70,width-70);
        hud.strokeStyle=s.drawing?'#57836d':'#a1c7b3';hud.beginPath();hud.moveTo(x,y);hud.lineTo(endX,endY);hud.stroke();
        label(p.userData.name,endX,endY,s.drawing);
      }
    }
    if(s.drawing){
      hud.fillStyle='#34483b';hud.textAlign='left';hud.font='11px monospace';
      hud.fillText('SWAPRACK 4.0  /  CONCEPT DRAWING',14,height-29);
      hud.fillText('Preliminary dimensions  ·  mm  ·  NTS',14,height-13);
    }
  }
  // Project the actual scene geometry if a graphics context is unavailable.
  // The software preview preserves picking and camera controls in classroom browsers.
  const softwareGeometry=new WeakMap();
  function meshFaces(g){
    if(softwareGeometry.has(g))return softwareGeometry.get(g);
    const attr=g.attributes.position,index=g.index,faces=[], points=[];
    if(!attr)return {faces,points};
    for(let i=0;i<attr.count;i++)points.push(V().fromBufferAttribute(attr,i));
    const n=index?index.count:attr.count;
    for(let i=0;i<n;i+=3){
      const a=index?index.getX(i):i,b=index?index.getX(i+1):i+1,c=index?index.getX(i+2):i+2;
      faces.push([a,b,c]);
    }
    const obj={faces,points};softwareGeometry.set(g,obj);return obj;
  }
  function drawSoftware(){
    const drawList=[],viewMatrix=new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    const bg=s.drawing?'#fff':'#1b2223';
    hud.fillStyle=bg;hud.fillRect(0,0,width,height);
    if(!s.drawing&&s.grid){
      hud.strokeStyle='rgba(139,166,154,.15)';hud.lineWidth=.6;
      for(let i=-16;i<=16;i++){for(let j=0;j<2;j++){const a=project(j?V(-1.6,0,i/10):V(i/10,0,-1.6)),b=project(j?V(1.6,0,i/10):V(i/10,0,1.6));hud.beginPath();hud.moveTo(...a);hud.lineTo(...b);hud.stroke();}}
    }
    operator.root.updateMatrixWorld(true);for(const {object} of (s.demo?appearance.meshes.concat(operatorMeshes):appearance.meshes)){
      if(!isVisible(object))continue;
      const m=Array.isArray(object.material)?object.material[0]:object.material;if(!m||m.opacity<.02)continue;
      const g=meshFaces(object.geometry),matrix=new THREE.Matrix4().multiplyMatrices(viewMatrix,object.matrixWorld);
      const pts=g.points.map(p=>{const q=p.clone().applyMatrix4(matrix);return [(q.x+1)*width/2,(1-q.y)*height/2,q.z];});
      const base=m.color?.clone()||new THREE.Color(.7,.7,.7);
      let ca=base.clone().convertLinearToSRGB();const R=ca.r*255,G=ca.g*255,B=ca.b*255;
      for(const [ia,ib,ic] of g.faces){
        const a=pts[ia],b=pts[ib],c=pts[ic];if(!c)continue;
        const cross=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);
        if((m.side!==THREE.DoubleSide&&cross>0)||Math.abs(cross)<.12||a[2]>1||a[2]<-1)continue;
        const normal=V().subVectors(g.points[ib],g.points[ia]).cross(V().subVectors(g.points[ic],g.points[ia])).transformDirection(object.matrixWorld);
        const light=.68+.36*Math.max(0,normal.dot(softKey))+.13*Math.max(0,normal.y);
        const color='rgba('+[R,G,B].map(c=>Math.round(Math.min(255,c*light))).join(',')+','+m.opacity+')';
                const f={a,b,c,color,z:(a[2]+b[2]+c[2])/3,wire:m.wireframe};
        if(m.map?.image && m.transparent && object.geometry.attributes.uv) {
          const uv=object.geometry.attributes.uv,im=m.map.image;
          f.img=im;f.uv=[ia,ib,ic].map(i=>[uv.getX(i)*im.width,(1-uv.getY(i))*im.height]);f.opacity=m.opacity;
          f.z-=.000025;
        }
        drawList.push(f);
      }
    }
    drawList.sort((a,b)=>b.z-a.z);
    hud.lineWidth=.6;
    for(const f of drawList){hud.beginPath();hud.moveTo(f.a[0],f.a[1]);hud.lineTo(f.b[0],f.b[1]);hud.lineTo(f.c[0],f.c[1]);hud.closePath();if(f.img && !f.wire){
        const [p,q,r]=f.uv,du=q[0]-p[0],dv=q[1]-p[1],eu=r[0]-p[0],ev=r[1]-p[1],d=du*ev-dv*eu;
        if(Math.abs(d)<.0001)continue;
        const x=f.b[0]-f.a[0],u=f.c[0]-f.a[0],y=f.b[1]-f.a[1],v=f.c[1]-f.a[1];
        const A=(ev*x-dv*u)/d,B=(ev*y-dv*v)/d,C=(du*u-eu*x)/d,D=(du*v-eu*y)/d;
        hud.save();hud.clip();hud.transform(A,B,C,D,f.a[0]-A*p[0]-C*p[1],f.a[1]-B*p[0]-D*p[1]);
        hud.globalAlpha=f.opacity;hud.drawImage(f.img,0,0);hud.restore();
      }else{hud.strokeStyle=f.color;if(!f.wire){hud.fillStyle=f.color;hud.fill();}hud.stroke();}}
  }
  const softKey=V(-.5,1,1).normalize();
  function draw(now=performance.now()){
    frame=0; if(disposed)return;
    const dt=clamp((now-last)/1000,.001,.09);last=now;
    const t=reduced.matches?1:1-Math.exp(-14*dt);
    angle=THREE.MathUtils.lerp(angle,goalA,t);polar=THREE.MathUtils.lerp(polar,goalP,t);radius=THREE.MathUtils.lerp(radius,goalR,t);target.lerp(goalTarget,t);
    const aspect=width/height;
    if(camera===persp){camera.aspect=aspect;}
    else{const half=radius*Math.tan(THREE.MathUtils.degToRad(persp.fov/2));Object.assign(ortho,{top:half,bottom:-half,right:half*aspect,left:-half*aspect});}
    camera.position.setFromSphericalCoords(radius,polar,angle).add(target);camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld();
    if(s.roll){model.update({...s,time:now/1000});}
    model.root.updateWorldMatrix(true,true);
    studio.grid.position.y=-.003-s.explode*.44;
    studio.grid.visible=Boolean(s.grid&&!s.drawing&&camera.position.y>.001);
    studio.floor.visible=Boolean(!s.drawing&&camera.position.y>.001&&s.explode<.02);
    studio.rain.visible=Boolean(s.rain);if(s.rain)studio.updateRain(reduced.matches?0:now/1000);
    if(renderer&&!lost){renderer.setClearColor(s.drawing?0xffffff:0x000000,s.drawing?1:0);renderer.render(scene,camera);}
    drawOverlay();
    if(Math.abs(angle-goalA)+Math.abs(polar-goalP)+Math.abs(radius-goalR)+target.distanceTo(goalTarget)>.0002||((s.roll||s.rain)&&!reduced.matches))invalidate();
  }
  ctxCanvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;invalidate();});
  ctxCanvas.addEventListener('webglcontextrestored',()=>{lost=false;invalidate();});
  function exportPNG(){
    if(frame)cancelAnimationFrame(frame);
    draw();
    const out=document.createElement('canvas');out.width=overlay.width;out.height=overlay.height;
    const c=out.getContext('2d');c.fillStyle=s.drawing?'#fff':'#202827';c.fillRect(0,0,out.width,out.height);
    if(renderer&&!lost)c.drawImage(ctxCanvas,0,0,out.width,out.height);c.drawImage(overlay,0,0);
    const link=document.createElement('a');link.download='SwapRack-4.0-'+(s.drawing?'drawing':'viewport')+'.png';link.href=out.toDataURL('image/png');link.click();
  }
  function dispose(){
    disposed=true;if(frame)cancelAnimationFrame(frame);resizeObserver.disconnect();
    const materials=new Set(),geometries=new Set();
    scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)for(const m of [].concat(o.material))materials.add(m);});
    geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());scene.environment?.dispose();renderer?.dispose();ctxCanvas.remove();overlay.remove();tooltip.remove();
  }
  setState(viewState);resize();
  return {parts:model.parts,driveView,linkagePose(bay){const group=model.parts.find(p=>p.userData.id==='linkage-'+bay),lid=model.parts.find(p=>p.userData.id==='lid-'+bay);return {pins:group.children.slice(0,2).map(pin=>[pin.position.z,pin.position.y]),angle:lid.rotation.x};},measureMode,setState,view,fit,zoom,focus,exportPNG,dispose,setPanMode(value){panMode=Boolean(value);},get software(){return !renderer||lost;}};
}


