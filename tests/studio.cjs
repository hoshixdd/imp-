const {chromium}=require(process.env.NODE_REPL_NODE_MODULE_DIRS?process.env.NODE_REPL_NODE_MODULE_DIRS+'/playwright':'playwright');
const assert=require('assert/strict');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});try{
 const p=await b.newPage({reducedMotion:'reduce'}), errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:8478');await p.waitForSelector('.bench-dock');
 await p.setViewportSize({width:1366,height:768});
 assert.equal(await p.locator('[data-action=assemble]').getAttribute('aria-pressed'),'true');
 assert.equal(await p.locator('#studioMode').count(),0);
 assert.equal(await p.locator('#benchRange').inputValue(),'0');
 await p.click('[data-action=demo]');
 assert.equal(await p.locator('[data-action=demo]').getAttribute('aria-pressed'),'true');
 await p.locator('#benchRange').fill('30');assert.match(await p.locator('#benchStep').innerText(),/Lid handle/);
 await p.locator('#benchRange').fill('70');assert.match(await p.locator('#benchStep').innerText(),/Sack replacement/);
 await p.click('[data-chapter="3"]');assert.match(await p.locator('#benchStep').innerText(),/Relocate SAKOFLOW/);
 await p.locator('#benchRange').fill('90');assert.match(await p.locator('#benchStep').innerText(),/Push SAKOFLOW/);
 await p.locator('#benchRange').fill('100');assert.match(await p.locator('#benchStep').innerText(),/wheels locked/);
 await p.click('[data-chapter="0"]');assert.equal(await p.locator('#benchRange').inputValue(),'0');
 for(const k of ['assemble','pedal','handle','collar','exchange']){
   await p.click('[data-action="'+k+'"]');await p.locator('#benchRange').fill('55');
   assert.equal(await p.locator('#benchProgress').innerText(),'55%');
   if(k==='pedal'){assert.equal(await p.locator('[data-command=actor]').getAttribute('aria-pressed'),'true');await p.click('[data-command=cut]');await p.click('[data-command=joint]');await p.click('[data-command=actor]');assert.equal(await p.locator('[data-command=actor]').getAttribute('aria-pressed'),'true');}
 }
 await p.click('[data-command=reference]');await p.fill('#benchSearch','roller');await p.locator('.bench-results button').first().click();
 assert(await p.locator('#partFocus').isVisible());await p.click('[data-command=operate]');assert.equal(await p.locator('[data-action=pedal]').getAttribute('aria-pressed'),'true');
 await p.click('#reset');await p.waitForTimeout(180);
 if(process.env.STUDIO_SCREENSHOTS)await p.screenshot({path:process.env.STUDIO_SCREENSHOTS+'/workbench.png'});
 await p.setViewportSize({width:390,height:844});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await p.click('[data-action=exchange]');await p.locator('#benchRange').fill('80');
 await p.setViewportSize({width:1280,height:720});await p.goto('http://127.0.0.1:8478/?view=tour');await p.waitForSelector('#tourTitle');
 await p.click('#tourDrive');
 await p.locator('#explode').fill('65');assert.equal(await p.locator('#stroke').inputValue(),'65');assert.equal(await p.locator('#expheading').innerText(),'Pedal travel');
 await p.click('[data-act="driveUpper"]');await p.waitForTimeout(200);
 if(process.env.STUDIO_SCREENSHOTS)await p.screenshot({path:process.env.STUDIO_SCREENSHOTS+'/lid-drive.png'});
 await p.click('#reset');await p.click('[data-mode="tour"]');
 const checked=await p.evaluate(async()=>{
   const T=await import('/vendor/three.module.js'),{buildModel}=await import('/model.js'),m=buildModel(T),v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
   const part=(id,i)=>m.parts.find(a=>a.userData.id===id+'-'+i);
   let worstGap=0,worstRod=0,manualGap=0,otherMotion=0;
   for(let bay=0;bay<3;bay++){
     let rest;
     for(let step=0;step<=100;step++){
       const pedals=[0,0,0];pedals[bay]=step/100;m.update({bay,pedals});m.root.updateMatrixWorld(true);
       const rocker=part('rocker',bay),shoe=part('drive-shoe',bay),rod=part('linkage',bay),lower=part('pedal',bay);
       const contact=rocker.localToWorld(v(-.034,-.004,.058));
       worstGap=Math.max(worstGap,contact.distanceTo(shoe.localToWorld(v())));
       const lowerPin=rod.children[0].getWorldPosition(v()),upperPin=rod.children[1].getWorldPosition(v());
       const length=lowerPin.distanceTo(upperPin);if(step===0)rest=length;
       worstRod=Math.max(worstRod,Math.abs(length-rest),upperPin.distanceTo(rocker.localToWorld(v(0,0,.058))),lowerPin.distanceTo(lower.localToWorld(v(.171,0,-.11))));
       otherMotion=Math.max(otherMotion,Math.abs(part('lid',(bay+1)%3).rotation.x));
     }
     const lids=[0,0,0];lids[bay]=1;m.update({bay,lids});m.root.updateMatrixWorld(true);
     manualGap=part('drive-shoe',bay).getWorldPosition(v()).distanceTo(part('rocker',bay).localToWorld(v(-.034,-.004,.058)));
   }
   return {worstGap,worstRod,manualGap,otherMotion};
 });
 assert(checked.worstGap<1e-7&&checked.worstRod<1e-6&&checked.otherMotion===0&&checked.manualGap>.04,JSON.stringify(checked));
 console.log('Checked both rod pins, roller-to-shoe contact and independent lids at 303 pedal positions.',checked);
 await p.emulateMedia({reducedMotion:'no-preference'});await p.locator('[data-index="4"]').click();await p.waitForFunction(()=>+document.querySelector('#explode').value>0&&+document.querySelector('#explode').value<66);await p.waitForFunction(()=>+document.querySelector('#explode').value===67);
 await p.emulateMedia({reducedMotion:'reduce'});await p.locator('[data-index="0"]').click();
 for(const [width,height] of [[1920,1080],[1440,900],[1366,768],[768,1024],[390,844]]){await p.setViewportSize({width,height});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));if(process.env.STUDIO_SCREENSHOTS)await p.screenshot({path:process.env.STUDIO_SCREENSHOTS+'/'+width+'.png'});}
 await p.locator('[data-index="2"]').click();assert.equal(await p.locator('#tourTitle').innerText(),'Release the collars');
 await p.locator('#scene').hover();await p.mouse.wheel(0,550);await p.waitForFunction(()=>+document.querySelector('#explode').value>50);
 await p.locator('[data-index="6"]').click();assert.equal(await p.locator('#explode').inputValue(),'100');
 await p.locator('[data-index="0"]').click();
 const click=s=>p.locator(s).click(),mode=k=>click('[data-mode="'+k+'"]'),act=k=>click('[data-act="'+k+'"]');
 await click('#menu');await mode('parts');await p.setViewportSize({width:1366,height:768});await p.fill('#search','clamp');await p.locator('[data-part]').first().click();await act('isolate');await act('clear');
 await mode('explode');await act('allOut');await p.waitForFunction(()=>document.querySelector('#percent').textContent==='100%');await act('allIn');await p.waitForFunction(()=>document.querySelector('#percent').textContent==='0%');
 await mode('mechanisms');for(let i=0;i<3;i++){await p.selectOption('#bay',String(i));for(const a of ['pedal','pedal','lid','lid'])await act(a);}for(let i=0;i<6;i++)await act('serviceNext');await act('lock');await act('roll');await act('rain');
 await mode('overview');await act('inspectCollar');
 const slider=(id,value)=>p.locator(id).evaluate((input,v)=>{input.value=v;input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));},String(value));
 await slider('#explode',70);assert.equal(await p.locator('#percent').innerText(),'70%');
 await act('inspectPedal');await act('pedal');await act('inspectTransfer');await slider('#removal',4);assert.match(await p.locator('#serviceLabel').innerText(),/Pull sack/);
 await act('inspectExit');
 await mode('overview');
 const canvas=p.locator('#scene canvas').first(),bounds=await canvas.boundingBox();
 let found=false;
 for(let j=3;j<=7&&!found;j++){for(let i=3;i<=7&&!found;i++){
   await p.mouse.move(bounds.x+bounds.width*i/10,bounds.y+bounds.height*j/10);
   found=await p.locator('.part-tooltip').isVisible();
 }}
 assert(found,'Hover identifies visible geometry');assert.match(await p.locator('.part-tooltip').innerText(),/mm/);
 if(process.env.STUDIO_SCREENSHOTS)await p.screenshot({path:process.env.STUDIO_SCREENSHOTS+'/inspection.png'});
 await p.mouse.move(1,1);assert(!(await p.locator('.part-tooltip').isVisible()));
 await click('#ruler');
 for(const fx of [.48,.52]){await p.mouse.click(bounds.x+bounds.width*fx,bounds.y+bounds.height*.50);}
 assert.match(await p.locator('.ruler-note').innerText(),/mm/);
 await click('#ruler');
 await mode('demo');
 for(const scenario of ['pedal','handle','exchange']){
   await act('demo-'+scenario);
   await slider('#explode',scenario==='exchange'?68:46);
   assert((await p.locator('#demoCaption').innerText()).length>4);
   if(scenario==='pedal')assert(await p.locator('#liveMechanism line').count()>=4);
   await p.waitForTimeout(180);
   if(process.env.STUDIO_SCREENSHOTS)await p.screenshot({path:process.env.STUDIO_SCREENSHOTS+'/demo-'+scenario+'.png'});
 }
 await slider('#explode',100);await click('#play');await p.waitForTimeout(300);await click('#play');
 await click('#reset');
 await mode('assembly');for(let i=0;i<11;i++)await act('stageNext');await mode('draw');await act('viewTop');const download=p.waitForEvent('download');await act('export');assert((await download).suggestedFilename().endsWith('.png'));
 await mode('cost');assert((await p.locator('.research').innerText()).includes('11,965'));await click('#present');for(let i=0;i<9;i++)await act('slideNext');await click('#reset');assert.equal(await p.locator('#title').textContent(),'Product overview');assert.deepEqual(errors,[]);console.log('All studio interaction and responsive checks passed.');
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});

