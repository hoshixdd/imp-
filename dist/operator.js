/* Original, procedural operator illustration. Coordinates are metres in rack space.
   Limb joints follow two-segment IK. The rig and prop poses depend only on the
   demonstration timeline, so seeking backwards reproduces the same contact. */
import {relocationPose} from './relocation.js';
export function createOperator(T) {
  const root = new T.Group();
  root.name = 'Service operator';
  root.visible = false;
  const vec = (x=0,y=0,z=0) => new T.Vector3(x,y,z);
  const group = (parent,name) => {
    const g = new T.Group();
    g.name = name;
    parent.add(g);
    return g;
  };
  const material = (color,roughness=.78,metalness=0) =>
    new T.MeshStandardMaterial({color,roughness,metalness});
  const skin=material(0xb77751,.78), ear=material(0xa9694b), skinLight=material(0xc78d64);
  const hair=material(0x24231f,.86), brow=material(0x3b3028), eye=material(0x342d26);
  const shirt=material(0x436a69), yoke=material(0x648480), darkTrim=material(0x2d4b4d);
  const pockets=material(0x485663), trousers=material(0x36444e), belt=material(0x363b3c);
  const boot=material(0x594f40), sole=material(0x302f2c), lace=material(0xa59a7f);
  const glove=material(0xb6a26f), coated=material(0x4b514b), buckle=material(0x949896,.36,.45);
  const white=material(0xdad7cc), mouth=material(0x865244);
  // Fine woven normals soften the broad garment surfaces under the studio lights.
  const weave=document.createElement('canvas');weave.width=weave.height=64;
  const weaveContext=weave.getContext('2d'),weavePixels=weaveContext.createImageData(64,64);
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
    const offset=(y*64+x)*4,shade=128+20*Math.sin(x*Math.PI/2)*Math.cos(y*Math.PI/2);
    weavePixels.data.set([shade,shade,shade,255],offset);
  }
  weaveContext.putImageData(weavePixels,0,0);
  const fabric=new T.CanvasTexture(weave);fabric.wrapS=fabric.wrapT=T.RepeatWrapping;fabric.repeat.set(5,7);
  for(const garment of [shirt,yoke,trousers,pockets]){garment.bumpMap=fabric;garment.bumpScale=.00055;garment.roughness=.91;}
  const sphere=new T.SphereGeometry(1,24,18), unit=new T.BoxGeometry(1,1,1);
  const mesh=(p,g,m,x=0,y=0,z=0)=>{
    const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o;
  };
  const ell=(p,x,y,z,a,b,c,m)=>{
    const o=mesh(p,sphere,m,x,y,z);o.scale.set(a,b,c);return o;
  };
  const box=(p,x,y,z,a,b,c,m)=>{
    const o=mesh(p,unit,m,x,y,z);o.scale.set(a,b,c);return o;
  };
  // Stacked elliptical sections permit separately shaped jaw, forehead, garments and shoes.
  function loft(p,rings,m,count=32) {
    const positions=[],idx=[];
    for(const [h,rx,rz,dz=0,dx=0] of rings){
      for(let j=0;j<count;j++){const a=j*Math.PI*2/count;
        positions.push(dx+Math.sin(a)*rx,h,dz+Math.cos(a)*rz);}
    }
    for(let r=0;r<rings.length-1;r++)for(let j=0;j<count;j++){
      const a=r*count+j,b=r*count+(j+1)%count;
      idx.push(a,b,a+count,b,b+count,a+count);
    }
    for(let j=1;j<count-1;j++){let last=(rings.length-1)*count;
      idx.push(0,j+1,j,last,last+j,last+j+1);}
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    const uv=[];
    for(let row=0;row<rings.length;row++)for(let column=0;column<count;column++)uv.push(column/count,row/(rings.length-1));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(idx);geo.computeVertexNormals();return mesh(p,geo,m);
  }
  const axis=vec(0,1,0);
  const rod=(p,a,b,r,m,r2=r)=>{
    const direction=b.clone().sub(a),o=mesh(p,new T.CylinderGeometry(r2,r,direction.length(),8),m);
    o.position.copy(a).lerp(b,.5);o.quaternion.setFromUnitVectors(axis,direction.normalize());return o;
  };
  const torso=group(root,'Operator torso and head'),hips=group(root,'Pelvis');
  loft(hips,[[-.102,.108,.070,.009],[-.06,.145,.093],[.013,.147,.093],[.067,.132,.083]],trousers);
  loft(hips,[[.038,.137,.087],[.060,.137,.087]],belt);
  box(hips,0,.05,-.09,.031,.018,.008,buckle);
  loft(torso,[[.043,.137,.088],[.080,.144,.094],[.17,.137,.093,.006],[.27,.15,.096,.004],
    [.37,.17,.103],[.427,.181,.09],[.455,.148,.078],[.485,.086,.064]],shirt);
  loft(torso,[[.432,.174,.09],[.453,.153,.084],[.48,.095,.067]],yoke);
  // Small placket, folded polo collar and chest pocket with a stitched top.
  box(torso,0,.397,-.095,.014,.088,.004,darkTrim);
  for(let j=0;j<2;j++)ell(torso,0,.414-j*.03,-.1,.0029,.0029,.002,white);
  for(let side of [-1,1]){
    const s=new T.Shape();s.moveTo(0,.046);s.lineTo(side*.063,.045);s.lineTo(side*.05,.007);
    s.lineTo(side*.023,-.006);s.closePath();const collar=mesh(torso,new T.ShapeGeometry(s),darkTrim,0,.419,-.094);
    collar.material=darkTrim;collar.rotation.x=-.36;
  }
  box(torso,.084,.326,-.084,.058,.066,.006,yoke);box(torso,.084,.354,-.087,.056,.006,.004,darkTrim);
  const neck=loft(torso,[[.459,.048,.042],[.49,.052,.045],[.551,.047,.049]],skin);
  neck.name='Neck';
  const head=group(torso,'Head');
  head.position.y=.535;
  loft(head,[[.003,.036,.044,-.012],[.023,.051,.067,-.014],[.049,.066,.077,-.010],
    [.091,.074,.084,-.002],[.142,.075,.087],[.183,.069,.080],[.208,.049,.060],[.217,.023,.034]],skin);
  for(let s of [-1,1]){
    ell(head,s*.073,.103,.004,.012,.023,.013,skin);
    ell(head,s*.079,.103,.002,.007,.013,.008,ear);
    const eyelid=ell(head,s*.032,.115,-.078,.017,.0055,.006,skinLight);
    eyelid.rotation.z=s*.08;
    ell(head,s*.032,.116,-.083,.010,.0032,.003,eye);
    const eyebrow=ell(head,s*.034,.132,-.078,.019,.0035,.004,brow);eyebrow.rotation.z=s*.11;
  }
  ell(head,0,.098,-.083,.011,.025,.012,skin);
  ell(head,0,.082,-.094,.014,.010,.012,skinLight);
  ell(head,0,.049,-.084,.018,.0025,.0026,mouth);
  // Shaped hairline leaves the forehead, temples and ears exposed.
  const capGeometry=new T.SphereGeometry(1,24,14,0,Math.PI*2,0,Math.PI*.53);
  const hp=capGeometry.getAttribute('position');
  for(let i=0;i<hp.count;i++){
    const x=hp.getX(i),y=hp.getY(i),z=hp.getZ(i);
    const front=Math.max(0,-z),back=Math.max(0,z);
    const base=.112+.055*front-.048*back+.009*x;
    hp.setXYZ(i,.089*x,base+y*(.235-base),.102*z+.004);
  }
  capGeometry.computeVertexNormals();mesh(head,capGeometry,hair);
  for(let s of [-1,1])ell(head,s*.068,.134,-.023,.008,.027,.014,hair);
  // Each limb has a shaped mesh between joint centres. Endpoints can be inspected
  // directly in the scene graph; the same hierarchy is reused for every action.
  function segment(name,profile,mat){
    const g=group(root,name);loft(g,profile,mat,24);return g;
  }
  const limbs=[-1,1].map(side=>{
    const sleeve=segment('Upper arm and sleeve',[[0,.065,.065],[.13,.073,.071],[.45,.065,.062],[.75,.056,.055],[1,.052,.051]],shirt);
    loft(sleeve,[[.88,.056,.054],[1,.054,.053]],darkTrim,16);
    const arm=segment('Exposed upper arm',[[0,.044,.047],[.32,.049,.050],[.76,.037,.039],[1,.032,.034]],skin);
    const fore=segment('Forearm',[[0,.035,.034],[.18,.042,.04],[.52,.031,.033],[1,.021,.022]],skin);
    const hand=group(root,'Gloved hand');
    ell(hand,0,0,0,.037,.040,.021,glove);
    ell(hand,0,-.01,-.007,.034,.032,.017,coated);
    const fingers=[];
    for(let i=0;i<4;i++){
      const finger=ell(hand,(i-1.5)*.014,-.038+Math.abs(i-1.4)*.004,-.009,.0064,.024,.009,coated);
      finger.rotation.x=-.24;fingers.push(finger);
    }
    const thumb=ell(hand,side*.031,-.012,-.013,.011,.023,.011,glove);thumb.rotation.z=side*.49;
    const thigh=segment('Trouser thigh',[[0,.08,.087],[.13,.084,.091],[.4,.076,.082],[.75,.055,.061],[1,.051,.054]],trousers);
    box(thigh,side*.066,.36,.008,.008,.225,.067,pockets);
    box(thigh,side*.073,.29,.007,.009,.052,.071,trousers);
    const shin=segment('Trouser shin',[[0,.055,.058],[.19,.056,.061],[.55,.048,.055],[.9,.045,.05],[1,.046,.05]],trousers);
    loft(shin,[[.94,.046,.052],[1,.049,.053]],pockets,16);
    const foot=group(root,'Work shoe');
    loft(foot,[[.004,.052,.105,-.036],[.015,.054,.111,-.036],[.023,.054,.11,-.035]],sole);
    loft(foot,[[.020,.051,.105,-.033],[.038,.053,.107,-.034],[.058,.051,.091,-.024],
      [.082,.045,.065,-.002],[.10,.042,.047,.012],[.116,.039,.043,.012]],boot);
    for(let j=0;j<3;j++){const z=-.045+j*.011;
      rod(foot,vec(-.023,.073+j*.004,z),vec(.022,.075+j*.004,z+.006),.0025,lace);}
    return {side,sleeve,arm,fore,hand,fingers,thigh,shin,foot};
  });
  const rubbish=[0,1,2].map(i=>group(root,['Vegetable peel','Discarded aluminium can','Crumpled paper'][i]));
  const peel=material(0xc3a140),stalk=material(0x6b6542);
  for(let j=0;j<3;j++){
    const points=[],idx=[];
    for(let k=0;k<9;k++){let u=k/8,a=j*Math.PI*2/3;
      const r=.04*u,h=.037-.040*u-.03*Math.sin(u*Math.PI);
      for(let side of [-1,1]){let w=(.003+.010*Math.sin(Math.PI*u))*side;
        points.push(r*Math.cos(a)-w*Math.sin(a),h,r*Math.sin(a)+w*Math.cos(a));}
      if(k<8){const n=k*2;idx.push(n,n+1,n+2,n+2,n+1,n+3);}
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(idx);g.computeVertexNormals();
    peel.side=T.DoubleSide;mesh(rubbish[0],g,peel);
  }
  rod(rubbish[0],vec(0,.032,0),vec(.009,.049,0),.003,stalk);
  loft(rubbish[1],[[-.045,.021,.021],[-.04,.026,.026],[-.022,.023,.024],[.014,.028,.024],[.038,.025,.025],[.043,.022,.022]],material(0x6b8e98,.47,.5));
  const aluminum=material(0xb8c2be,.32,.68);
  loft(rubbish[1],[[.039,.023,.023],[.045,.024,.024],[.046,.022,.022]],aluminum);
  box(rubbish[1],0,.048,-.003,.008,.002,.013,sole);
  const paper=new T.IcosahedronGeometry(.037,1),pa=paper.getAttribute('position');
  for(let i=0;i<pa.count;i++){const x=pa.getX(i),y=pa.getY(i),z=pa.getZ(i),f=1+.19*Math.sin(210*x+123*y-184*z);
    pa.setXYZ(i,x*f,y*f*.83,z*f*.81);}
  paper.computeVertexNormals();mesh(rubbish[2],paper,material(0xdacfb4));
  const sat=n=>Math.max(0,Math.min(1,n));
  const step=(a,b,t)=>{const u=sat((t-a)/(b-a));return u*u*(3-2*u);};
  const window=(a,b,c,d,t)=>step(a,b,t)*(1-step(c,d,t));
  const mix=(a,b,t)=>a+(b-a)*t;
  const keyed=(t,keys)=>{
    if(t<=keys[0][0])return keys[0].slice(1);
    let p=keys[0];for(let j=1;j<keys.length;j++){let q=keys[j];
      if(t<=q[0]){let u=step(p[0],q[0],t);return q.slice(1).map((n,i)=>mix(p[i+1],n,u));}p=q;}
    return p.slice(1);
  };
  function setSegment(g,a,b){
    const d=b.clone().sub(a),length=d.length();g.position.copy(a);
    g.quaternion.setFromUnitVectors(axis,d.multiplyScalar(1/Math.max(.0001,length)));
    g.scale.set(1,length,1);
  }
  function joint(start,end,a,b,pole){
    // Inverse kinematics in the plane selected by the elbow/knee pole.
    const dir=end.clone().sub(start),distance=Math.max(.0001,dir.length());dir.divideScalar(distance);
    const d=Math.max(Math.abs(a-b)+.0001,Math.min(distance,a+b-.0001));
    const along=(a*a-b*b+d*d)/(2*d),height=Math.sqrt(Math.max(0,a*a-along*along));
    const norm=pole.clone().addScaledVector(dir,-pole.dot(dir)).normalize();
    return start.clone().addScaledVector(dir,along*distance/d).addScaledVector(norm,height);
  }
  function drawArm(l,shoulder,goal,yaw,grasp=0) {
    l.hand.rotation.set(-.17-grasp*.76,yaw,grasp*l.side*.16,'YXZ');
    l.fingers.forEach((finger,i)=>{finger.rotation.x=-.18-grasp*(.85+.08*i);});
    // The target is inside the curled fingers; the palm and wrist sit behind it.
    const socket=vec(0,-.033,-.013).applyQuaternion(l.hand.quaternion);
    l.hand.position.copy(goal).sub(socket);
    const wrist=l.hand.position.clone().add(vec(0,.022,.007).applyQuaternion(l.hand.quaternion));
    const elbow=joint(shoulder,wrist,.306,.298,vec(l.side*.81,-.47,.26));
    const cuff=shoulder.clone().lerp(elbow,.58);
    setSegment(l.sleeve,shoulder,cuff);setSegment(l.arm,cuff,elbow);setSegment(l.fore,elbow,wrist);
  }
  function drawLeg(l,hip,shoe,yaw,pitch) {
    l.foot.rotation.set(pitch,yaw,0,'YXZ');
    const ankle=shoe.clone().add(vec(0,.093,.014).applyQuaternion(l.foot.quaternion));
    const knee=joint(hip,ankle,.425,.415,vec(-Math.sin(yaw),.02,-Math.cos(yaw)));
    setSegment(l.thigh,hip,knee);setSegment(l.shin,knee,ankle);
    l.foot.position.copy(shoe);l.foot.rotation.set(pitch,yaw,0,'YXZ');
  }
  // All feet and hands target world-space points so body rotations and crouches
  // cannot displace a hand from the mechanism it is demonstrating.
  function update(s={},anchors) {
    const mode=s.demo;
    root.visible=['pedal','handle','exchange','relocate'].includes(mode);
    if(!root.visible||!anchors)return;
    if(mode==='relocate'){
      const smooth=n=>step(0,1,n);
      const t=sat(s.demoT||0),p=relocationPose(t),yaw=Math.PI/2;
      root.position.set(0,0,0);rubbish.forEach(o=>o.visible=false);
      const bodyX=p.offset+1.065+.19*(1-p.grip),bodyZ=.015;
      const pelvisY=.90-.045*p.grip+.009*Math.sin(p.distance/.32*Math.PI*2)*p.walk;
      hips.position.set(bodyX,pelvisY,bodyZ);hips.rotation.set(0,yaw,0);
      torso.position.copy(hips.position);torso.rotation.set(-.23*p.grip,yaw,0,'YXZ');
      head.rotation.set(.10*p.grip,0,0);hips.updateMatrixWorld(true);torso.updateMatrixWorld(true);
      for(const l of limbs){
        const shoulder=vec(l.side*.166,.415,.002).applyMatrix4(torso.matrixWorld);
        const idle=vec(l.side*.22,.03,-.025).applyMatrix4(torso.matrixWorld);
        const grip=anchors.push[l.side<0?1:0];
        drawArm(l,shoulder,idle.lerp(grip,p.grip),yaw,p.grip);
        const phaseOffset=l.side<0?0:.5,phase=p.distance/.32+phaseOffset;
        const cycle=Math.floor(phase),fraction=phase-cycle,swing=smooth((fraction-.55)/.45);
        const advance=(cycle+swing-phaseOffset)*.32;
        const shoe=vec(1.12-advance+.19*(1-p.grip),.055*Math.sin(Math.PI*swing)*p.walk,l.side*.105);
        const hip=vec(l.side*.087,-.035,0).applyMatrix4(hips.matrixWorld);
        drawLeg(l,hip,shoe,yaw,0);
      }
      return;
    }
    const t=sat(s.demoT||0),bay=Math.min(2,Math.max(0,s.bay||0)),x=(bay-1)*.4;
    const exchange=mode==='exchange', pedal=mode==='pedal', sign=bay===0?-1:1;
    const approach=window(0,.19,.88,1,t),active=window(.11,.24,.82,.94,t);
    const phase=t*6;
    const crouch=exchange?keyed(phase,[[0,0],[.45,.10],[1.4,.09],[1.85,.22],[2.18,.47],[3.5,.43],[4,.43],[4.34,.18],[4.49,.52],[4.9,.24],[5,.42],[5.47,.34],[5.65,.13],[6,.07]])[0]:.052*active;
    const transfer=exchange?window(2.18,3.50,5.45,5.9,phase):0;
    const lateral=exchange?.183:.195;
    const px=x+sign*(lateral+.14*(1-approach)+.11*window(4.05,4.40,4.42,4.7,phase)) + (pedal?sign*.045*active:0);
    const pz=(exchange?.413:.38)+.19*(1-approach)+.43*transfer;
    const yaw=sign*(exchange?.70:.48);
    const pelvisY=.905-crouch;
    hips.position.set(px,pelvisY,pz);hips.rotation.y=yaw;
    torso.position.set(px,pelvisY,pz);torso.rotation.set(-(.06+(exchange?.36:.34)*active+.63*crouch),yaw,-sign*.07*active,'YXZ');
    head.rotation.x=(exchange?.19:.08)*active;
    head.rotation.y=sign*.26*active;
    torso.updateMatrixWorld(true);hips.updateMatrixWorld(true);
    const scalePoint=(obj,local)=>local.applyMatrix4(obj.matrixWorld);
    const near=-sign;
    // The other hand carries the waste. During service both hands work near the bay.
    const held=keyed(t,[[0,.28,1.02,.65],[.18,.255,1.06,.39],[.31,.17,1.13,.26],
      [.46,.015,1.21,.016],[.54,.012,1.22,.013],[.68,.16,1.14,.27],[.85,.245,.96,.43],[1,.34,.96,.65]]);
    const heldWorld=vec(x+sign*held[0],held[1],held[2]);
    const lidPoint=anchors.handle;
    const hands={};
    for(let l of limbs){
      const nearSide=l.side===near;
      let idle=scalePoint(torso,vec(l.side*.225,.008,-.025));
      const should=scalePoint(torso,vec(l.side*.166,.415,.002));
      let goal=idle.clone();
      if(!exchange){
        if(nearSide){
          if(mode==='handle')goal.lerp(lidPoint,window(.04,.20,.877,.968,t));
          else goal.lerp(scalePoint(torso,vec(l.side*.205,.10,-.115)),active);
        }else goal.copy(heldWorld);
      }else{
        const sideIndex=l.side<0?0:1;
        const sequence=[
          [0,idle],[.32,anchors.toggles[sideIndex]],[1.10,anchors.toggles[sideIndex]],
          [1.42,vec(x+l.side*.15,.85,.38)],[1.72,vec(x+l.side*.15,.75,.39)],
          [2.18,anchors.slide[sideIndex]],
          [4,anchors.slide[sideIndex]],[4.09,anchors.full[sideIndex]],[4.40,anchors.full[sideIndex]],
          [4.49,anchors.spare[sideIndex]],[4.96,anchors.spare[sideIndex]],
          [5.04,anchors.slide[sideIndex]],[5.40,anchors.slide[sideIndex]],
          [5.49,anchors.spare[sideIndex]],[5.55,anchors.spare[sideIndex]],
          [5.63,anchors.toggles[sideIndex]],[6,anchors.toggles[sideIndex]]
        ];
        let k=1;while(k<sequence.length-1&&phase>sequence[k][0])k++;
        const [t0,p0]=sequence[k-1],[t1,p1]=sequence[k],u=step(t0,t1,phase);
        goal.copy(p0).lerp(p1,u);
        // Arc the wrist clear when changing grips. A held contact has no extra offset.
        const clearance=Math.min(.045,p0.distanceTo(p1)*.12)*Math.sin(Math.PI*u);
        goal.y+=clearance;goal.z+=clearance;
      }

      hands[l.side]=goal;
    }
    // Shift the centre of mass toward distant targets before bending arms.
    // Both shoulders, hips and neck move together; no detached shoulder corrections.
    const shift=vec();
    for(let n=0;n<4;n++){
      for(const l of limbs){
        const from=scalePoint(torso,vec(l.side*.166,.415,.002)).add(shift);
        const delta=hands[l.side].clone().sub(from),length=delta.length();
        if(length>.57)shift.addScaledVector(delta,(length-.57)/length);
      }
    }
    hips.position.add(shift);torso.position.add(shift);hips.updateMatrixWorld(true);torso.updateMatrixWorld(true);
    for(const l of limbs){
      const nearSide=l.side===near,should=scalePoint(torso,vec(l.side*.166,.415,.002));
      drawArm(l,should,hands[l.side],yaw,exchange?window(0,.32,6,6.2,phase):nearSide?active:.6*active);
      const hip=scalePoint(hips,vec(l.side*.087,-.035,0));
      // Two staggered steps shift the operator's weight before lifting the active toe.
      const stepTime=exchange?Math.min(t,.85):t;
      const moveIn=nearSide?window(.008,.125,.875,.98,stepTime):window(.065,.185,.921,.998,stepTime);
      const strideArc=Math.sin(Math.PI*moveIn)*.054;
      const foot=vec(x+sign*(lateral+.15*(1-moveIn))+l.side*.095,0,
         .49+.21*(1-moveIn)+(nearSide?-.04:.062));
      if(exchange){const shift=nearSide?window(1.72,2.18,6.01,6.3,phase):window(1.94,2.25,6.01,6.3,phase);foot.z+=.41*shift;foot.x+=sign*.07*shift;foot.y+=.057*Math.sin(Math.PI*shift);}
      foot.y+=strideArc;
      let pitch=0,footYaw=yaw;
      if(nearSide&&(pedal||exchange)){ 
        const f=exchange?window(.0,.15,1.42,1.72,phase):window(.075,.20,.88,.99,t);
        // The front outsole touches the colored pedal as it rotates downward.
        pitch=anchors.tilt*f;footYaw=yaw*(1-f);
        const soleOffset=vec(0,.004,-.116).applyAxisAngle(vec(1,0,0),pitch);
        const toeTarget=anchors.pedal.clone().sub(soleOffset);
        foot.lerp(toeTarget,f);foot.y+=Math.sin(Math.PI*f)*.054;
      }
      drawLeg(l,hip,foot,footYaw,pitch);
    }
    rubbish.forEach((item,i)=>{
      item.visible=!exchange&&i===bay&&t<.68;
      if(!item.visible)return;
      const r=keyed(.48,[[.46,.015,1.21,.016],[.54,.012,1.22,.013]]);
      const release=vec(x+sign*r[0],r[1]-.032,r[2]-.010),fall=sat((t-.48)/.20);
      if(t<=.48)item.position.copy(hands[sign]).add(vec(0,-.032,-.010));
      else item.position.copy(release).add(vec(-sign*.007*fall,-.61*fall*fall,-.011*fall));
      item.rotation.set(.18+fall*1.6,.41+fall*.7,sign*(.3+fall*1.6));
    });
  }
  return {root,update};
}

