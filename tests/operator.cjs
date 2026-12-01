const { chromium } = require(process.env.NODE_REPL_NODE_MODULE_DIRS + '/playwright');
const assert = require('assert/strict');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage();
    await page.goto('http://127.0.0.1:8478/');
    const result = await page.evaluate(async () => {
      const T = await import('/vendor/three.module.js');
      const { buildModel } = await import('/model.js');
      const { createOperator } = await import('/operator.js');
      const model = buildModel(T), actor = createOperator(T);
      const hands = actor.root.children.filter(n => n.name === 'Gloved hand');
      const feet = actor.root.children.filter(n => n.name === 'Work shoe');
      const smooth = n => { n = Math.max(0, Math.min(1, n)); return n * n * (3 - 2 * n); };
      let worstContact = 0, samples = 0, finite = true, worstCuffGap = 0;
      for (let bay = 0; bay < 3; bay++) {
        for (const mode of ['pedal', 'handle', 'exchange']) {
          for (let step = 0; step <= 120; step++) {
            const t = step / 120, phase = t * 6;
            const state = { bay, demo: mode, demoT: t, service: mode === 'exchange' ? phase : 0, pedals: [0, 0, 0], lids: [0, 0, 0], locked: true };
            const travel = smooth((t - .2) / .2) * smooth((.88 - t) / .18);
            if (mode === 'pedal') state.pedals[bay] = travel;
            if (mode === 'handle') state.lids[bay] = travel;
            model.update(state);
            const anchors = model.operatorTargets(bay);
            actor.update(state, anchors);
            actor.root.updateMatrixWorld(true);
            actor.root.traverse(n => { finite = finite && n.matrixWorld.elements.every(Number.isFinite); });
            const near = bay === 0 ? 1 : 0;
            const check = (node, local, target) => {
              worstContact = Math.max(worstContact, node.localToWorld(new T.Vector3(...local)).distanceTo(target));
              samples++;
            };
            if (mode === 'pedal' && t >= .20 && t <= .88) check(feet[near], [0, .004, -.116], anchors.pedal);
            if (mode === 'handle' && t >= .20 && t <= .877) check(hands[near], [0, -.033, -.013], anchors.handle);
            if (mode === 'exchange') {
              if(phase>0){
                const sack=model.parts.find(n=>n.userData.id==='sack-'+bay);
                const cuff=model.parts.find(n=>n.userData.id==='cuff-'+bay);
                const mouth=sack.position.clone().add(new T.Vector3(0,.899*sack.scale.y,0));
                worstCuffGap=Math.max(worstCuffGap,cuff.position.distanceTo(mouth));
              }
              let grips;
              if (phase >= .32 && phase <= .96) grips = anchors.toggles;
              if (phase >= 1.14 && phase <= 1.92) grips = anchors.ring;
              if (phase >= 2.94 && phase <= 4) grips = anchors.slide;
              if (phase >= 4.09 && phase <= 4.40) grips = anchors.full;
              if (phase >= 4.49 && phase <= 4.96) grips = anchors.spare;
              if (phase >= 5.04 && phase <= 5.40) grips = anchors.slide;
              if (phase >= 5.49 && phase <= 5.76) grips = anchors.ring;
              if (phase >= 5.82) grips = anchors.toggles;
              if (grips) hands.forEach((hand, i) => check(hand, [0, -.033, -.013], grips[i]));
            }
          }
        }
      }
      return { samples, worstContact, worstCuffGap, finite, extraFrontBar: model.parts.some(n => /^(retainer|insert|surface)-/.test(n.userData.id)) };
    });
    assert(result.finite && result.worstCuffGap < 1e-7 && !result.extraFrontBar && result.samples > 500 && result.worstContact < 1e-7, JSON.stringify(result));
    console.log('Operator contacts across all bays and three scenarios passed.', result);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
