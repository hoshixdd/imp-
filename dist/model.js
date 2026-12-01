/* SwapRack 4.0. All geometry, printed graphics and weave textures are procedural.
   Dimensions are metres. Each part's origin is its physical pivot or assembly datum. */
import {relocationPose} from './relocation.js';
export function buildModel(T) {
  const root = new T.Group();
  root.name = 'SAKOFLOW';
  const parts = [], transforms = [], motions = [];
  const clamp = (n,lo=0,hi=1) => Math.max(lo,Math.min(hi,n));
  const eased = n => (n=clamp(n),n*n*(3-2*n));
  const v = (x,y,z) => new T.Vector3(x,y,z);
  const mat = (color, metalness=0, roughness=.56, extra={}) =>
    new T.MeshStandardMaterial({color,metalness,roughness,...extra});
  const frame = mat(0x143d30,.56,.33), frameEdge=mat(0x395b49,.4,.5);
  const silver=mat(0xb5c3c9,.82,.25), zinc=mat(0x737f83,.52,.48);
  const rubber=mat(0x262b29,0,.9), black=mat(0x151e1b,.16,.63);
  const cream=mat(0xe7dfbf,0,.92), thread=mat(0xa99c79,0,.92);
  const colors=[0x258836,0x1955bf,0x171c20];
  const hex=['#367847','#2d6991','#252b30'], streams=['Biodegradable','Recyclable','Non-biodegradable'];
  const plastics=colors.map(c=>mat(c,.12,.32)), red=mat(0xcf4838,.04,.54);
  const stageOf = {frame:1,service:2,casters:3,collar:4,lid:6,pedal:8,sacks:10,utility:11};
  const families = {
    frame:['Coated mild steel','Cut, jig-weld and coat','Carries the three bays on a common welded frame.'],
    lid:['UV-stabilized HDPE','Cut sheet and assemble','Covers one waste opening and sheds rain toward the drip edge.'],
    pedal:['Steel linkage','Cut and assemble with pivot hardware','Transfers a foot press to the corresponding cover.'],
    collar:['Coated steel flat bar','Form and join','Secures the folded sack lip around the opening.'],
    service:['Coated steel and HDPE','Fabricate and bolt to frame','Supports controlled front access for sack servicing.'],
    casters:['Steel and polyurethane','Procure and bolt to frame','Supports the station and permits repositioning.'],
    utility:['Coated wire','Form and attach','Keeps cleaning accessories beside the bays.'],
    sacks:['Woven polypropylene','Procure and fit','Receives segregated material above the fixed support.']
  };
  const part=(id,name,system,pos,delta,options={},parent=root)=>{
    const p=new T.Group(), d=families[system];
    p.position.set(...pos); p.name=name; parent.add(p);
    p.userData={id,name,system,material:options.material||d[0],process:options.process||d[1],
      purpose:options.purpose||d[2],qty:options.qty||1,spec:options.spec||'Schematic geometry; dimensions to be verified.', ...options};
    p.userData.stage=options.stage||stageOf[system];
    parts.push(p);
    transforms.push({p,base:p.position.clone(),offset:v(...delta),index:parts.length});
    return p;
  };
  const mesh=(group,geo,material,x=0,y=0,z=0)=>{
    const m=new T.Mesh(geo,material); m.position.set(x,y,z); m.castShadow=true; m.receiveShadow=true;group.add(m);return m;
  };
  const unit=new T.BoxGeometry(1,1,1), cylcache=new Map();
  // Rounded square hollow-section profile, including the exposed 1.5 mm wall.
  const tubeCache=new Map();
  function tube(axis){
    if(tubeCache.has(axis))return tubeCache.get(axis);
    function profile(path,b,r){path.moveTo(r-b,-b);path.lineTo(b-r,-b);path.quadraticCurveTo(b,-b,b,r-b);path.lineTo(b,b-r);path.quadraticCurveTo(b,b,b-r,b);path.lineTo(r-b,b);path.quadraticCurveTo(-b,b,-b,b-r);path.lineTo(-b,r-b);path.quadraticCurveTo(-b,-b,r-b,-b);return path;}
    const shape=profile(new T.Shape(),.5,.075);shape.holes.push(profile(new T.Path(),.44,.035));
    const g=new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false,curveSegments:4});g.translate(0,0,-.5);
    if(axis===0)g.rotateY(Math.PI/2);if(axis===1)g.rotateX(-Math.PI/2);tubeCache.set(axis,g);return g;
  }
  const box=(g,x,y,z,w,h,d,m)=>{const dims=[w,h,d],long=dims.indexOf(Math.max(...dims));const tubular=m===frame&&dims.filter(n=>n===.025).length===2;const o=mesh(g,tubular?tube(long):unit,m,x,y,z);o.scale.set(w,h,d);o.userData.piece=[w,h,d].map(n=>+(n*1000).toFixed(1)).join(' × ')+' mm';return o};
  const cylinder=(g,x,y,z,r,h,m,axis='y',n=16)=>{
    if(!cylcache.has(n)) cylcache.set(n,new T.CylinderGeometry(1,1,1,n));
    const o=mesh(g,cylcache.get(n),m,x,y,z);o.scale.set(r,h,r);o.userData.piece='Ø '+ +(2000*r).toFixed(1)+' × '+ +(h*1000).toFixed(1)+' mm';
    if(axis==='z')o.rotation.x=Math.PI/2;if(axis==='x')o.rotation.z=Math.PI/2;return o;
  };
  const rod=(g,a,b,r,m,n=10)=>{
    let dir=v(...b).sub(v(...a)),mid=v(...a).add(v(...b)).multiplyScalar(.5);
    let o=cylinder(g,mid.x,mid.y,mid.z,r,dir.length(),m,'y',n);
    o.quaternion.setFromUnitVectors(v(0,1,0),dir.normalize());return o;
  };
  const ring=(g,w,d,y,h,t,m)=>{
    for(const s of [-1,1]){
      box(g,0,y,s*(d-t)/2,w,h,t,m);
      box(g,s*(w-t)/2,y,0,t,h,d-2*t,m);
    }
  };
  const texture=(w,h,draw)=>{
    const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
  };
  const labelTex=(i,kind)=>texture(768,kind==='badge'?192:512,(ctx,w,h)=>{
    const color=hex[i];ctx.textAlign='center';ctx.textBaseline='middle';
    if(kind==='badge'){
      ctx.fillStyle=color;ctx.fillRect(0,0,w,h);ctx.strokeStyle='#e0e4d4';ctx.lineWidth=3;
      ctx.strokeRect(12,12,w-24,h-24);
      ctx.fillStyle='#fff9e7';ctx.font='bold 82px Arial';ctx.fillText(streams[i].toUpperCase(),w/2,h*.51,w*.92);
      return;
    }
    ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=9;ctx.lineCap='round';ctx.lineJoin='round';
    ctx.save();ctx.translate(w/2,178);
    if(i===0){ctx.beginPath();ctx.moveTo(-58,50);ctx.bezierCurveTo(-102,-48,-30,-70,73,-78);
      ctx.bezierCurveTo(63,24,24,72,-58,50);ctx.stroke();ctx.beginPath();ctx.moveTo(-82,75);ctx.lineTo(44,-45);ctx.stroke();
    }else if(i===1){for(let a=0;a<3;a++){ctx.rotate(Math.PI*2/3);ctx.beginPath();ctx.moveTo(-56,-52);ctx.lineTo(-10,-94);ctx.lineTo(45,-52);ctx.stroke();ctx.beginPath();ctx.moveTo(21,-52);ctx.lineTo(46,-51);ctx.lineTo(43,-78);ctx.stroke();}}
    else{ctx.strokeRect(-43,-44,86,105);ctx.fillRect(-57,-62,114,8);ctx.strokeRect(-19,-78,38,14);for(const x of [-17,17]){ctx.beginPath();ctx.moveTo(x,-24);ctx.lineTo(x,41);ctx.stroke();}}
    ctx.restore();ctx.fillStyle=color;ctx.font='bold 60px Arial';ctx.fillText(['BIO','RECYCLABLE','NON-BIO'][i],w/2,324,665);
    ctx.font='bold 25px Arial';ctx.fillText(['BIODEGRADABLE','RECYCLABLE MATERIAL','RESIDUAL WASTE'][i],w/2,387);
  });
  const weave=texture(128,128,(c,w,h)=>{
    c.fillStyle='#e6e4d9';c.fillRect(0,0,w,h);
    for(let y=0;y<h;y+=4)for(let x=0;x<w;x+=4){let twill=((x+y)/4)%2===0,n=(Math.sin(x*43.2+y*5.1)*.5+.5);
      c.fillStyle='rgba(89,74,51,'+(.05+.1*n)+')';c.fillRect(x,y,twill?3:1,twill?1:3);
      c.fillStyle='rgba(255,255,241,.34)';c.fillRect(x+1,y+1,twill?3:1,twill?1:3);}
  });
  weave.wrapS=weave.wrapT=T.RepeatWrapping;weave.repeat.set(9,7);
  const sackFinishes=streams.map((name,i)=>{
    const textile=texture(1024,1024,(ctx,w,h)=>{
      ctx.fillStyle=ctx.createPattern(weave.image,'repeat');ctx.fillRect(0,0,w,h);
      for(const side of [.145,.855]){
        const x=Math.round(side*w);ctx.fillStyle=hex[i];
        ctx.fillRect(x-6,0,2,h);ctx.fillRect(x+5,0,2,h);
        ctx.lineWidth=1.5;ctx.strokeStyle=hex[i];ctx.beginPath();
        for(let y=0;y<h;y+=8){ctx.moveTo(x-2,y);ctx.lineTo(x+2,y+3);ctx.lineTo(x-2,y+7);}
        ctx.stroke();
      }
      for(let y of [15,h-16]){ctx.setLineDash([4,3]);ctx.lineWidth=1.5;ctx.strokeStyle='#b5b5a9';ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
    });
    return mat(0xffffff,0,.9,{map:textile,bumpMap:weave,bumpScale:.00045,side:T.DoubleSide});
  });
  const sackMat=mat(0xfff9e7,0,.99,{map:weave,bumpMap:weave,bumpScale:.00038,side:T.DoubleSide});
  const card=(g,x,y,z,w,h,tex,rx=0)=>{
    let m=mat(0xffffff,0,.88,{map:tex,transparent:true,alphaTest:.09,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2});
    let o=mesh(g,new T.PlaneGeometry(w,h),m,x,y,z);o.rotation.x=rx; return o;
  };
  // A rectangular sack cross-section with restrained diagonal pleats and a gathered mouth.
  const sackXYZ=(a,t,fill,seed)=>{
    const sn=Math.sin(a),cs=Math.cos(a),bulge=Math.pow(Math.sin(Math.PI*t),.65);
    const slack=.004*Math.sin(9*a+t*6+seed)+.003*Math.cos(17*a-t*10+seed);
    const hem=Math.exp(-Math.pow((t-.12)/.15,2));
    const crease=(.004*Math.sin(22*t+4*sn+seed)+.006*hem*Math.sin(48*t+6*sn+seed)+.003*Math.cos(7*a+9*t+seed)*Math.sin(15*t-3*cs))*bulge;
    const width=.131-.013*t+(.007+.023*fill)*bulge;
    const depth=.133-.017*t+(.019+.012*fill)*bulge;
    return [(width+slack+crease)*Math.sign(sn)*Math.abs(sn)**.62,
      .195+t*.690+ .003*Math.cos(5*a+seed)*Math.sin(Math.PI*t),
      (depth+slack+crease)*Math.sign(cs)*Math.abs(cs)**.64];
  };
  const sackGeometry=(seed,fill)=>{
    let p=[],uv=[],idx=[],steps=80,rows=48;
    for(let j=0;j<=rows;j++)for(let k=0;k<=steps;k++){
      p.push(...sackXYZ(k*2*Math.PI/steps,j/rows,fill,seed));uv.push(k/steps,j/rows);
      if(j<rows&&k<steps){let q=j*(steps+1)+k;idx.push(q,q+1,q+steps+1,q+1,q+steps+2,q+steps+1);}
    }
    let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
  };
  const printGeometry=(i,fill)=>{
    let p=[],uv=[],idx=[],n=24,m=20;
    for(let j=0;j<=m;j++)for(let k=0;k<=n;k++){let u=k/n,t=j/m;
      let [x,y,z]=sackXYZ(-.90+u*1.8,.25+t*.47,fill,i);
      p.push(x,y,z+.001);uv.push(u,t);
      if(k<n&&j<m){let q=j*(n+1)+k;idx.push(q,q+1,q+n+1,q+1,q+n+2,q+n+1);}}
    let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
  };
  const skeleton=part('frame','Welded main frame','frame',[0,0,0],[0,0,0],
    {spec:'1,200 × 500 × 1,000 mm main envelope. 25 × 25 × 1.5 mm tube.',purpose:'Connects three 400 mm bays and holds the operating hardware.'});
  for(let x of [-.5875,-.2,.2,.5875]) for(let z of [-.2375,.2375]){
    box(skeleton,x,.54,z,.025,.77,.025,frame);
    box(skeleton,x,.928,z,.027,.005,.027,black);
  }
  for(let y of [.17,.922]){ring(skeleton,1.2,.50,y,.025,.025,frame);
    for(let x of [-.20,.2])box(skeleton,x,y,0,.025,.025,.45,frame);}
  box(skeleton,.5875,.780,0,.025,.025,.475,frame);
  box(skeleton,.5875,.756,0,.025,.025,.475,frame);
  box(skeleton,0,.47,-.237,.1*12,.025,.025,frame);
  for(let x of [-.588,.588]){rod(skeleton,[x,.18,-.218],[x,.48,.21],.009,frameEdge);
    rod(skeleton,[x,.18,.218],[x,.48,-.21],.009,frameEdge);}
  const joints=part('frame-hardware','Gussets, caps and fasteners','frame',[0,0,0],[0,.04,-.28],
    {material:'Coated plate and zinc-plated steel',process:'Cut plate and assemble hardware',purpose:'Reinforces rail intersections and closes tube ends.'});
  for(let x of [-.587,-.2,.2,.587])for(let z of [-.237,.237]){
    const sign=x>0?-1:1;
    let s=new T.Shape();s.moveTo(0,0);s.lineTo(sign*.067,0);s.lineTo(0,-.063);s.closePath();
    mesh(joints,new T.ExtrudeGeometry(s,{depth:.004,bevelEnabled:false}),frameEdge,x,.909,z);
    cylinder(joints,x+sign*.014,.891,z+.004,.0045,.005,silver,'z',6);
  }
  // Main side push handle, bent from stock.
  const handle=part('push-handle','Push handle','frame',[.60,.81,0],[.16,0,0],
    {material:'Coated steel and rubber',process:'Form and fit',purpose:'Provides a grip for moving the unlocked rack.'});
  for(let z of [-.149,.149])rod(handle,[0,-.03,z],[.06,.025,z],.009,frameEdge);
  rod(handle,[.06,.025,-.149],[.06,.025,.149],.012,rubber);
  const targets=[];
  const bounds=[-.40,0,.40];
  bounds.forEach((x,i)=>{
    const bay=streams[i],s=i-1;
    const make=(key,n,sys,pos,d,o={},parent=root)=>part(key+'-'+i,bay+' · '+n,sys,pos,d,{bay:i,qty:3,...o},parent);
    const deck=make('platform','Fixed support platform','service',[x,.184,0],[s*.17,-.13,.22],
      {spec:'One per bay; top remains fixed throughout horizontal transfer.',purpose:'Carries the sack from below while the collar holds its mouth.'});
    box(deck,0,0,0,.361,.011,.468,zinc);box(deck,0,.006,0,.352,.008,.461,mat(0x9ca99a,.12,.67));
    for(let z of [-.205,.205])for(let dx of [-.146,.146])cylinder(deck,dx,.012,z,.005,.002,silver,'y',6);
    const collar=make('collar','Fixed collar','collar',[x,.895,0],[s*.15,.23,-.18],
      {spec:'240 × 240 mm outer target; 25 × 3 mm flat bar.',purpose:'Locates the folded sack mouth under the front clamps.'});
    ring(collar,.24,.24,0,.025,.003,silver);for(let dx of [-.12,.12])for(let dz of [-.12,.12]){
      box(collar,dx+Math.sign(dx)*.039,-.010,dz,.082,.006,.023,frameEdge);box(collar,Math.sign(dx)*.188,.003,dz,.008,.033,.023,frameEdge);cylinder(collar,Math.sign(dx)*.188,.019,dz,.004,.006,silver);}
    // Bent mounting ears bridge the collar brackets to the underside of the cross rails.
    for(const dx of [-.188,.188])for(const dz of [-.12,.12]){
      box(collar,dx,.010,dz,.008,.036,.023,frameEdge);
      cylinder(collar,dx,.022,dz,.004,.010,silver,'x',12);
    }
    const retaining=make('ring','Fixed clamp seating rim','collar',[x,.912,0],[s*.17,.40,.04],{stage:5,spec:'Fixed rim at the 240 mm collar. The front clamps secure the folded sack mouth.'});
    ring(retaining,.252,.252,0,.011,.009,zinc);ring(retaining,.248,.248,-.006,.006,.006,rubber);
    const clamps=make('clamps','Toggle clamps','collar',[x,.895,0],[s*.16,.15,.3],
      {stage:5,material:'Plated steel and molded grip',process:'Procure and bolt on',spec:'GH-201-B type or equivalent. Placement illustrative.',purpose:'Holds the folded sack mouth at the fixed collar. Releasing both grips lets the fabric fall clear.'});
    const clampLevers=[];
    for(let dx of [-.105,.105]){
      box(collar,dx,-.014,.181,.024,.01,.129,frameEdge);
      box(clamps,dx,-.026,.244,.026,.057,.006,silver);
      for(const y of [-.045,-.007])cylinder(clamps,dx,y,.249,.0038,.006,zinc,'z',6);
      const latch=new T.Group();latch.position.set(dx,-.014,.254);clamps.add(latch);clampLevers.push(latch);
      cylinder(latch,0,0,0,.006,.031,silver,'x');
      for(const a of [-.006,.006])rod(latch,[a,0,0],[a,-.041,.011],.0035,silver);
      rod(latch,[0,-.034,.011],[0,-.074,.015],.007,red);
      for(const a of [-.009,.009])rod(latch,[a,0,0],[a,.029,-.007],.0026,silver);
      rod(latch,[-.009,.029,-.007],[.009,.029,-.007],.0026,silver);
      box(retaining,dx,-.002,.183,.018,.005,.129,zinc);
      box(retaining,dx,-.004,.247,.031,.007,.008,silver);
    }
    const cover=make('lid','WeatherLock cover','lid',[x,.961,-.15],[s*.21,.54,-.08],{spec:'300 × 300 × 3 mm, slight fall, reinforced edges and overlap.'});
    // Hinge is at rear. Local +z runs from hinge to drip edge.
    const outline=new T.Shape(),h=.1493,c=.009;
    outline.moveTo(c-h,-h);outline.lineTo(h-c,-h);outline.quadraticCurveTo(h,-h,h,c-h);outline.lineTo(h,h-c);outline.quadraticCurveTo(h,h,h-c,h);outline.lineTo(c-h,h);outline.quadraticCurveTo(-h,h,-h,h-c);outline.lineTo(-h,c-h);outline.quadraticCurveTo(-h,-h,c-h,-h);
    const sheet=new T.ExtrudeGeometry(outline,{depth:.0016,bevelThickness:.0007,bevelSize:.0007,bevelSegments:3,curveSegments:8});sheet.rotateX(-Math.PI/2);
    const lidPlate=mesh(cover,sheet,plastics[i],0,.0432,.15);lidPlate.userData.piece='300 × 300 × 3 mm';lidPlate.rotation.x=.023;
    for(let dx of [-.147,.147]){let edge=box(cover,dx,.014,.15,.006,.056,.300,plastics[i]);edge.rotation.x=.023;}box(cover,0,.017,.002,.296,.059,.004,plastics[i]);
    box(cover,0,-.013,.298,.3,.013,.005,plastics[i]);box(cover,0,-.003,.004,.296,.01,.005,plastics[i]);
    const seat=make('lid-seat','WeatherLock landing flange','lid',[x,.935,0],[s*.18,.18,-.09],
      {material:'Coated mild steel',process:'Form flange and attach to frame',purpose:'Connects the lid seating surface to the upper rails and leaves the sack opening clear.',spec:'Illustrative flange. Seal compression and access to the clamp handles require a physical fit trial.'});
    ring(seat,.38,.46,-.002,.005,.031,frame);
    // Upper ledges carry the gasket; their narrow side reliefs leave access to the toggle handles.
    for(const sign of [-1,1]){
      box(seat,0,.004,sign*.167,.32,.014,.077,frameEdge);
      box(seat,0,.009,sign*.134,.278,.003,.013,black);
      for(const z of [-.093,.093]){
        box(seat,sign*.151,.004,z,.045,.014,.092,frameEdge);
        box(seat,sign*.134,.009,z,.013,.003,.092,black);
        cylinder(seat,sign*.164,.012,z,.0035,.002,zinc,'y',6);
      }
    }
    const gasket=make('seal','EPDM sealing strip','lid',[0,-.013,.15],[0,-.07,0],
      {stage:7,material:'EPDM rubber',process:'Cut strip and fit',purpose:'Cushions closure and limits splash at the collar.'},cover);
    ring(cover,.266,.266,-.006,.011,.007,plastics[i]);ring(gasket,.266,.266,0,.005,.007,rubber);
    const grip=make('handle','Top-center lid handle','lid',[0,.044,.15],[0,.105,.05],
      {stage:7,material:'Black polymer and steel',process:'Procure and bolt through lid',purpose:'Opens this cover independently of the foot pedal.'},cover);
    for(let dx of [-.053,.053]){
      box(grip,dx,.002,0,.024,.004,.035,silver);
      cylinder(grip,dx,.006,-.003,.009,.009,black);
      for(let dz of [-.012,.012])cylinder(grip,dx,.004,dz,.003,.003,zinc,'y',6);}
    const bend=new T.CatmullRomCurve3([[-.053,.005,-.003],[-.053,.027,.002],[-.050,.034,.004],[-.043,.037,.004],[.043,.037,.004],[.050,.034,.004],[.053,.027,.002],[.053,.005,-.003]].map(p=>v(...p)));
    mesh(grip,new T.TubeGeometry(bend,42,.0068,14,false),black);
    rod(grip,[-.038,.037,.004],[.038,.037,.004],.0082,rubber,28);
    const hinge=make('hinge','Piano hinge','lid',[x,.96,-.151],[s*.19,.26,-.32],
      {material:'Stainless steel',process:'Cut continuous hinge and fasten',purpose:'Defines the independent rear lid pivot.'});
    box(hinge,0,-.008,-.003,.277,.017,.003,silver);
    // The second leaf travels with the cover while sharing the fixed hinge pin.
    box(cover,0,-.001,.010,.277,.003,.022,silver);
    for(const dx of [-.11,-.05,.05,.11])cylinder(cover,dx,.002,.014,.003,.004,zinc,'y',12);
    for(let j=0;j<15;j++)cylinder(hinge,-.13+j*.0185,0,0,.004,.0165,j%2?zinc:silver,'x');
    for(let dx of [-.110,-.050,.05,.11])cylinder(hinge,dx,-.010,-.005,.003,.003,zinc,'z',6);
    for(let dx of [-.108,.108]){box(hinge,dx,-.025,-.046,.020,.012,.095,frameEdge);box(hinge,dx,-.014,-.004,.020,.022,.010,silver);cylinder(hinge,dx,-.018,-.085,.004,.004,silver,'y',6);}
    const signage=make('category','Sloping color-coded lid face','lid',[0,.009,.335],[0,.045,.07],
      {material:'Printed durable label on metal backing',process:'Print and affix',purpose:'Identifies the waste stream using both text and color.'},cover);
    signage.rotation.x=-.80;box(signage,0,0,0,.30,.099,.004,plastics[i]);
    const cheek=new T.Shape();cheek.moveTo(.296,.041);cheek.lineTo(.372,-.025);cheek.lineTo(.296,-.025);cheek.closePath();for(const dx of [-.15,.147]){let geo=new T.ExtrudeGeometry(cheek,{depth:.003,bevelEnabled:false});geo.rotateY(-Math.PI/2);mesh(cover,geo,plastics[i],dx+.003,0,0);}
    card(signage,0,0,.0022,.29,.094,labelTex(i,'badge'));
    const bag=make('sack','Woven rice sack','sacks',[x,0,0],[s*.30,-.01,.49],
      {spec:'530 × 970 mm flat reference. 50 kg is the rice package class.',purpose:'Reused woven sack receives ordinary waste while resting on the platform.'});
    const bagGeo=[sackGeometry(i,0),sackGeometry(i,1)],printGeo=[printGeometry(i,0),printGeometry(i,1)];
    const cloth=mesh(bag,bagGeo[1],sackFinishes[i]);
    const replacement=new T.Group();root.add(replacement);replacement.visible=false;mesh(replacement,bagGeo[0],sackFinishes[i]);mesh(replacement,printGeo[0],mat(0xffffff,0,1,{map:labelTex(i,'sack'),transparent:true,alphaTest:.10}));
    const ink=mesh(bag,printGeo[1],mat(0xffffff,0,1,{map:labelTex(i,'sack'),transparent:true,alphaTest:.10,polygonOffset:true,polygonOffsetFactor:-2}));
    for(let k of [0,1]){let a=k?1.63:4.60;for(let j=0;j<12;j++){
      let t0=j/12,t1=(j+1)/12;rod(bag,sackXYZ(a,t0,1,i),sackXYZ(a,t1,1,i),.0016,thread,6);}}
    // A folded woven cuff crosses the fixed collar and is secured directly by the clamps.
    const cuff=make('cuff','Folded woven sack mouth','collar',[x,.899,0],[s*.15,.32,-.06],
      {material:'Woven polypropylene',purpose:'The mouth folds over the fixed collar and is held by the clamps. Opening both clamps releases the fabric.'});
    // Continuous fabric turns over the rim from the gathered sack neck.
    const foldPositions=[],foldUV=[],foldIndices=[];
    for(let k=0;k<=64;k++){
      const angle=k*Math.PI/32, sx=Math.sin(angle), sz=Math.cos(angle), extent=Math.max(Math.abs(sx),Math.abs(sz));
      const neck=sackXYZ(angle,1,1,i);
      const levels=[[neck[0],neck[1]-.899,neck[2]],[.117*sx/extent,.007,.117*sz/extent],[.125*sx/extent,.009,.125*sz/extent],[.125*sx/extent,-.011,.125*sz/extent]];
      levels.forEach((p,j)=>{foldPositions.push(...p);foldUV.push(k/64,j/3);});
      if(k<64)for(let j=0;j<3;j++){const a=4*k+j;foldIndices.push(a,a+4,a+1,a+1,a+4,a+5);}
    }
    const fold=new T.BufferGeometry();fold.setAttribute('position',new T.Float32BufferAttribute(foldPositions,3));fold.setAttribute('uv',new T.Float32BufferAttribute(foldUV,2));fold.setIndex(foldIndices);fold.computeVertexNormals();mesh(cuff,fold,sackMat);
    ring(cuff,.251,.251,-.003,.025,.003,sackMat);
    ring(cuff,.251,.251,.009,.003,.009,cream);
    ring(cuff,.252,.252,-.013,.003,.002,thread);
    const replacementCuff=new T.Group();root.add(replacementCuff);
    for(const piece of cuff.children)replacementCuff.add(piece.clone());
    const pedal=make('pedal','Foot pedal and lever','pedal',[x,.149,.202],[s*.22,-.10,.45],
      {material:'Coated steel and ribbed rubber',purpose:'Rotates on the front pivot to drive only this bay’s push rod.'});
    box(pedal,0,0,.046,.023,.014,.158,zinc);const pad=new T.Shape();pad.moveTo(-.044,-.031);pad.quadraticCurveTo(-.052,-.031,-.052,-.023);pad.lineTo(-.052,.024);pad.quadraticCurveTo(-.052,.031,-.044,.031);pad.lineTo(.044,.031);pad.quadraticCurveTo(.052,.031,.052,.024);pad.lineTo(.052,-.023);pad.quadraticCurveTo(.052,-.031,.044,-.031);pad.closePath();
    const sole=new T.ExtrudeGeometry(pad,{depth:.008,bevelEnabled:true,bevelSize:.0013,bevelThickness:.0013,bevelSegments:2,curveSegments:5});sole.rotateX(-Math.PI/2);mesh(pedal,sole,plastics[i],0,-.003,.102);
    for(let k=0;k<5;k++)box(pedal,0,.009,.08+k*.01,.086,.004,.003,rubber);
    const side=.171,hingeY=cover.position.y;
    const driveFinish=mat(0xc18843,.46,.37);
    cylinder(pedal,side/2,0,0,.007,side+.027,silver,'x');
    box(pedal,side,0,-.055,.011,.016,.112,driveFinish);cylinder(pedal,side,0,-.11,.011,.012,driveFinish,'x',24);
    const linkage=make('linkage','Push rod and clevis pins','pedal',[x+side,0,0],[.14,.025,.12],
      {material:'Steel rod, zinc-plated pins and guard',purpose:'Illustrates the motion from the pedal to the lid lever; pivot locations are provisional.'});
    const pins=[new T.Group(),new T.Group()];linkage.add(...pins);
    for(const pin of pins){cylinder(pin,0,0,0,.007,.025,silver,'x');
      for(const side of [-1,1]){box(pin,side*.008,0,0,.004,.022,.013,zinc);cylinder(pin,side*.014,0,0,.005,.003,black,'x',6);}}
    const pushGroup=new T.Group();linkage.add(pushGroup);
    const brightSteel=mat(0xe1e5dd,.55,.24);const push=cylinder(pushGroup,0,0,0,.006,1,brightSteel);
    const rocker=make('rocker','Lid rocker and contact roller','pedal',[x+side,hingeY,-.15],[.14,.11,-.07],
      {material:'Plated steel lever and contact roller',purpose:'The rod turns this rocker. Its roller lifts the underside of the lid and allows independent manual opening.'});
    // The free rocker and lid turn on a common axis. Its follower bears against
    // a separate metal shoe bolted to the lid side wall, leaving the manual path free.
    box(rocker,0,0,.029,.012,.015,.071,driveFinish);
    cylinder(rocker,0,0,0,.012,.018,driveFinish,'x',24);
    box(rocker,-.004,-.007,.058,.012,.022,.013,driveFinish);
    cylinder(rocker,-.020,-.014,.058,.004,.043,silver,'x',20);
    cylinder(rocker,-.034,-.014,.058,.010,.015,black,'x',32);
    const shoe=make('drive-shoe','Bolted lid drive shoe','pedal',[side-.034,-.004,.058],[.085,.05,0],
      {material:'Formed steel with through-bolts',purpose:'The rocker roller bears against the underside of this shoe to lift the lid. Manual lifting carries the shoe away from the roller.'},cover);
    box(shoe,0,.002,0,.024,.004,.039,driveFinish);
    box(shoe,.007,.016,0,.004,.032,.039,driveFinish);
    for(const z of [-.012,.012]){cylinder(shoe,.011,.022,z,.003,.014,silver,'x');cylinder(shoe,.016,.022,z,.0045,.003,zinc,'x',6);}
    const bearings=make('drive-bearings','Shaft bearings and hinge pin','pedal',[x,0,0],[.10,-.04,-.03],
      {material:'Plated steel and bronze bushings',purpose:'Locates the pedal shaft and holds the rocker coaxial with the lid hinge.'});
    cylinder(bearings,side-.019,hingeY,-.15,.004,.070,silver,'x',20);
    for(const [y,z] of [[.149,.202],[hingeY,-.15]]){
      box(bearings,side+.018,y===hingeY?.924:.159,z,.024,.010,.040,frameEdge);box(bearings,side+.011,y-.016,z,.007,.055,.034,frameEdge);
      cylinder(bearings,side+.012,y,z,.010,.018,zinc,'x');}
    const baseLength=Math.hypot(hingeY-.149,(-.15+.058)-(.202-.11));
    const slider=make('slider','Pull-out sack transfer slide','service',[x,.199,0],[s*.12,-.04,.42],
      {stage:9,material:'Stainless runners and ribbed grip',purpose:'Pull the slide forward to bring the released sack through the open front. Return it after replacing the sack.'});
    box(slider,0,0,0,.336,.008,.454,zinc);
    for(const dx of [-.15,.15]){
      box(deck,dx,.012,0,.021,.015,.448,frameEdge);
      box(slider,dx,-.004,0,.012,.009,.452,silver);
      rod(slider,[dx*.48,.002,.214],[dx*.48,.036,.246],.0065,silver);
    }
    rod(slider,[-.072,.036,.246],[.072,.036,.246],.008,black);
    for(const dx of [-.105,0,.105])box(deck,dx,.0115,0,.028,.003,.463,cream);
    // Cache the moving hardware once. These sockets drive the operator's grip and sole.
    const world=(node,px,py,pz)=>node.localToWorld(v(px,py,pz));
    targets[i]=()=>({
      pedal:world(pedal,0,.011,.10),tilt:pedal.rotation.x,
      handle:world(grip,0,.037,.004),lidAngle:cover.rotation.x,
      toggles:clampLevers.map(node=>world(node,0,-.056,.013)),
      ring:[-1,1].map(n=>world(retaining,n*.104,0,.121)),
      slide:[-1,1].map(n=>world(slider,n*.048,.036,.246)),
      full:[-1,1].map(n=>world(bag,n*.107,.72,.104)),
      spare:[-1,1].map(n=>world(replacement,n*.10,.83,.086))
      ,push:[-.105,.105].map(z=>world(handle,.06,.025,z))
    });
    motions.push(state=>{
      const service=(state.bay===i?state.service:0)||0;
      const open=eased(service/.48)*eased((6-service)/.24);
      const move=eased((service-2.25)/1.25)*eased((5.48-service)/.52);
      slider.position.z+=.30*move;
      const serviceFoot=state.demo==='exchange'&&state.bay===i?eased((service-.15)/.30)*eased((1.72-service)/.30):0;
      const p=Math.max(serviceFoot,clamp(state.pedals?.[i]||0));
      pedal.rotation.x=.42*p;
      const bot=pins[0].position.set(0,.149+.11*Math.sin(pedal.rotation.x),.202-.11*Math.cos(pedal.rotation.x));
      // Solve the rocker angle at constant pin-to-pin rod length.
      let lo=0,hi=1.35;
      for(let iter=0;p>0&&iter<22;iter++){
        const a=(lo+hi)/2;
        const len=Math.hypot(hingeY+.058*Math.sin(a)-bot.y,-.15+.058*Math.cos(a)-bot.z);
        if(len<baseLength)lo=a;else hi=a;}
      const a=p?(lo+hi)/2:0;
      rocker.rotation.x=-a;cover.rotation.x=-Math.max(a,1.27*Math.max(state.lids?.[i]||0,state.demo==='exchange'?0:open));
      const top=pins[1].position.set(0,hingeY+.058*Math.sin(a),-.15+.058*Math.cos(a));
      push.position.copy(top).add(bot).multiplyScalar(.5);
      push.scale.y=top.distanceTo(bot);push.userData.piece='Ø 12 × '+Math.round(push.scale.y*1000)+' mm';
      push.quaternion.setFromUnitVectors(v(0,1,0),top.clone().sub(bot).normalize());
      // Release each grip in order. The collar and its seating rim remain mounted.
      for(let side=0;side<clampLevers.length;side++){
        const release=eased((service-(side===0?.36:.64))/.36);
        const close=eased((service-(side===0?5.65:5.82))/.18);
        clampLevers[side].rotation.x=-1.32*release*(1-close);
      }
      const exchanging=service>0;
      bag.position.y+=.008;
      bag.position.z+=.30*(exchanging?eased((service-2.25)/1.25):move);
      if(exchanging){
        const setDown=eased((service-4.09)/.31);
        bag.position.x+=(i===0?-.38:.38)*setDown;
        bag.position.z+=.20*setDown;
        bag.position.y-=.203*setDown;
      }
      replacement.visible=exchanging&&service>2.01;
      const unfold=eased((service-4.44)/.51),resecure=eased((service-5.05)/.48);
      replacement.scale.set(.94+.06*unfold,.075+.685*unfold+.24*resecure,.68+.32*unfold);
      const bottom=.008+.195*unfold;
      replacement.position.set(x,bottom-.195*replacement.scale.y,.30*(service<4.45?1:move)+.068*(1-unfold));
      // Gravity-shaped settling starts only once the second clamp is fully open.
      const fall=clamp((service-1.02)/.62);
      const settle=1-Math.pow(1-fall*fall,2);
      const squash=.22*settle;
      const bounce=.009*Math.sin((service-1.64)*17)*Math.exp(-Math.max(0,service-1.64)*7)*eased((service-1.64)/.10);
      bag.scale.set(1+.015*settle,1-squash,1+.025*settle);
      bag.position.y+=.195*squash+bounce;
      // Each folded mouth remains attached to its own sack through the exchange.
      if(exchanging){cuff.position.copy(bag.position);cuff.position.y+=.899*bag.scale.y;}
      cuff.scale.set(1-.20*settle,bag.scale.y,1-.20*settle);
      replacementCuff.visible=replacement.visible;
      replacementCuff.scale.copy(replacement.scale);
      replacementCuff.position.copy(replacement.position);
      replacementCuff.position.y+=.899*replacement.scale.y;
      let f=state.filled===false||(!exchanging&&service>=5)?0:1;cloth.geometry=bagGeo[f];ink.geometry=printGeo[f];
    });
  });
  // Independent swivel and axle pivots allow both movements to stop under total lock.
  let wheelNo=0;
  for(const x of [-.552,.552])for(const z of [-.210,.210]){
    const side=x<0?'Left':'Right',end=z>0?'front':'rear',id=wheelNo++;
    const base=part('caster-plate-'+id,side+' '+end+' · mounting plate','casters',[x,.152,z],[Math.sign(x)*.17,-.19,Math.sign(z)*.16],
      {qty:4,material:'Plated steel',process:'Procure and bolt to frame',spec:'100 mm nominal wheel. Plate and fastener pattern schematic.'});
    box(skeleton,x,.156,z,.079,.004,.072,frameEdge);box(base,0,0,0,.072,.006,.063,silver);for(let a of [-.027,.027])for(let b of [-.021,.021]){cylinder(base,a,-.005,b,.006,.003,zinc);cylinder(base,a,-.009,b,.004,.005,silver,'y',6);}
    const fork=part('caster-fork-'+id,side+' '+end+' · swivel fork','casters',[0,-.016,0],[0,-.035,0],
      {qty:4,material:'Formed steel',process:'Procure as caster assembly',purpose:'Turns independently about a vertical axis when unlocked.'},base);
    cylinder(fork,0,.007,0,.026,.012,zinc);cylinder(fork,0,-.002,0,.02,.009,silver);
    for(let a of [-.021,.021]){rod(fork,[a,-.003,.006],[a,-.085,.019],.006,silver);
      let b=box(fork,a,-.046,.011,.007,.084,.024,zinc);b.rotation.x=-.17;}
    box(fork,0,-.009,.003,.047,.006,.033,silver);
    const wheel=part('wheel-'+id,side+' '+end+' · caster wheel','casters',[0,-.086,.019],[0,-.052,0],
      {qty:4,material:'Polyurethane tread and polymer hub',process:'Procure as caster assembly',spec:'100 mm nominal diameter.',purpose:'Rotates about a horizontal axle when the total lock is released.'},fork);
    const treadProfile=[[.031,-.0155],[.039,-.0165],[.046,-.0155],[.049,-.013],[.050,-.009],[.050,.009],[.049,.013],[.046,.0155],[.039,.0165],[.031,.0155],[.031,-.0155]];
    const tread=new T.LatheGeometry(treadProfile.map(([r,y])=>new T.Vector2(r,y)),40);
    tread.rotateZ(Math.PI/2);mesh(wheel,tread,mat(0xaa493a,.06,.54));
    cylinder(wheel,0,0,0,.033,.028,black,'x',32);
    const rim=new T.TorusGeometry(.030,.0026,8,40);rim.rotateY(Math.PI/2);
    for(const a of [-.015,.015])mesh(wheel,rim,silver,a,0,0);
    for(let a of [-.019,.019]){cylinder(wheel,a,0,0,.019,.004,silver,'x');
      for(let k=0;k<6;k++){const t=k*Math.PI/3;rod(wheel,[a*.8,.014*Math.cos(t),.014*Math.sin(t)],[a*.8,.029*Math.cos(t+.19),.029*Math.sin(t+.19)],.0034,zinc,10);}}
    cylinder(wheel,0,0,0,.008,.055,silver,'x',6);
    const brake=part('brake-'+id,side+' '+end+' · total-lock lever','casters',[0,-.032,.033],[0,.02,.045],
      {qty:4,material:'Pressed steel and rubber',process:'Procure as caster assembly',purpose:'Engages both wheel and swivel locks.'},fork);
    box(brake,0,-.004,.014,.028,.007,.048,zinc);box(brake,0,-.002,.034,.035,.008,.026,black);
    const initial=.30+id*.17;
    let lastTime,rollAngle=0,swivelAngle=0;
    motions.push(state=>{
      const t=state.time||0;const dt=clamp(t-(lastTime??t),0,.1);lastTime=t;
      if(state.demo==='relocate'){
        const p=relocationPose(state.demoT);
        fork.rotation.y=Math.PI/2;wheel.rotation.x=-p.distance/.05;
        brake.rotation.x=p.locked?.30:-.32;return;
      }
      if(!state.locked&&state.roll){rollAngle+=dt*4;swivelAngle+=dt*.75;}
      if(state.locked&&!state.roll){rollAngle=0;swivelAngle=0;}
      fork.rotation.y=initial+.60*Math.sin(swivelAngle);wheel.rotation.x=rollAngle;
      brake.rotation.x=state.locked?.30:-.32;
    });
  }
  const basket=part('basket','Side utility basket','utility',[.605,.615,0],[.39,.02,0],
    {spec:'Small side basket for a spray bottle and a pair of gloves.',material:'Coated steel wire'});
  for(let h of [0,.038,.077,.117]){
    const coords=[[0,h,-.115],[.118,h,-.115],[.118,h,.115],[0,h,.115],[0,h,-.115]];
    coords.slice(1).forEach((b,j)=>rod(basket,coords[j],b,.0035,frameEdge));}
  for(let j=0;j<8;j++){let z=-.11+j*.0313;
    rod(basket,[0,0,z],[.118,0,z],.0027,zinc);rod(basket,[.118,0,z],[.118,.117,z],.0027,frameEdge);}
  for(let j=0;j<4;j++)for(let z of [-.115,.115])rod(basket,[j*.039,0,z],[j*.039,.117,z],.0027,frameEdge);
  for(let z of [-.087,.087]){box(basket,-.006,.077,z,.01,.14,.013,frame);box(basket,-.009,.144,z,.028,.009,.015,zinc);}
  // Bottle profile, trigger pump, folded work gloves.
  const bottle=part('bottle','Cleaning spray bottle','utility',[.660,.619,-.053],[.48,.20,-.12],
    {material:'Molded plastic',process:'Procure and place in basket',purpose:'Stores cleaning spray for service personnel.'});
  const profile=[[.018,0],[.025,.005],[.026,.083],[.023,.104],[.010,.119],[.010,.132]];
  mesh(bottle,new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),20),mat(0xd5d9c3,0,.45));
  cylinder(bottle,0,.130,0,.013,.013,black);box(bottle,0,.145,.004,.023,.015,.035,mat(0xc1a360));
  box(bottle,0,.147,.023,.016,.011,.015,black);rod(bottle,[0,.143,.019],[0,.126,.024],.003,zinc);
  const gloves=part('gloves','Work gloves','utility',[.670,.620,.062],[.49,.13,.16],
    {qty:'1 pair',material:'Coated work fabric',process:'Procure and place in basket',purpose:'Holds a pair of gloves for servicing.'});
  const cloth=mat(0xc0ad7a,0,.94),gripMat=mat(0x50554a,0,.9);
  for(let k=0;k<2;k++){
    const g=new T.Group();g.position.set(k*.017,.005,k*.004);g.rotation.x=.08+k*.1;g.rotation.z=(k?-.12:.11);gloves.add(g);
    box(g,0,.019,0,.035,.036,.035,gripMat);box(g,0,.063,0,.027,.065,.045,cloth);
    for(let j=0;j<4;j++){let dz=(j-1.5)*.011;rod(g,[0,.088,dz],[.003,.120-.006*Math.abs(j-1),dz],.005,cloth);}
    rod(g,[0,.051,.017],[.006,.081,.035],.007,gripMat);
  }
  // Batch static siblings sharing a material without merging across selectable parts or pivots.
  function batch(group){
    group.children.filter(c=>c.isGroup).forEach(batch);
    const buckets=new Map();
    for(let child of group.children){if(!child.isMesh||child.material.transparent)continue;
      const key=child.material;
      if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(child);}
    for(let [material,items] of buckets){if(items.length<3)continue;
      let pos=[],normal=[],uv=[],idx=[],base=0,sections=[];
      for(let o of items){
        let g=o.geometry;const pa=g.getAttribute('position'),na=g.getAttribute('normal'),ua=g.getAttribute('uv');
        o.updateMatrix();const nm=new T.Matrix3().getNormalMatrix(o.matrix),vec=new T.Vector3();
        for(let j=0;j<pa.count;j++){
          vec.fromBufferAttribute(pa,j).applyMatrix4(o.matrix);pos.push(vec.x,vec.y,vec.z);
          vec.fromBufferAttribute(na,j).applyNormalMatrix(nm);normal.push(vec.x,vec.y,vec.z);
          uv.push(ua?ua.getX(j):0,ua?ua.getY(j):0);}
        if(g.index){for(let j=0;j<g.index.count;j++)idx.push(base+g.index.getX(j));}
        else{for(let j=0;j<pa.count;j++)idx.push(base+j);}
        base+=pa.count;sections.push({end:idx.length/3,piece:o.userData.piece});group.remove(o);
      }
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      g.setAttribute('normal',new T.Float32BufferAttribute(normal,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);mesh(group,g,material).userData.sections=sections;
    }
  }
  batch(root);
  function update(state={}){
    root.position.x=state.demo==='relocate'?relocationPose(state.demoT).offset:0;
    const explode=clamp(Number(state.explode)||0), stage=state.stage||0;
    for(const {p,base,offset,index} of transforms){
      const active=!state.group||state.group==='all'||p.userData.system===state.group;
      const stagger=(index%6)*.027;
      const order={lid:0,collar:1,sacks:2,pedal:3,service:4,casters:4,frame:4,utility:4};
      const progress=state.tourProgress;
      let f=active?eased((explode-stagger)/(1-stagger)):0;
      if(progress!=null){
        const start=order[p.userData.system]/6+.018;
        const separated=eased((progress-start-stagger*.22)/.15);
        f=separated*(1-eased((progress-.846)/.154));
      }
      p.position.copy(base).addScaledVector(offset,f);
      p.visible=!stage||stage>=p.userData.stage;
    }
    motions.forEach(move=>move(state));
    if(state.inspect){
      for(const p of parts){
        const {bay,system,id}=p.userData;
        const relevant=state.inspect==='pedal' ? system==='pedal'||id==='lid-'+state.bay||id==='handle-'+state.bay||id==='hinge-'+state.bay : state.inspect==='collar' ? system==='collar' : ['sacks','service','collar'].includes(system);
        p.visible=p.visible&&bay===state.bay&&relevant;
      }
    }
  }
  update({locked:true,filled:true});
  return {root,parts,update,operatorTargets:bay=>targets[bay]()};
}

