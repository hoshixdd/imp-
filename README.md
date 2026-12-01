# SwapRack Studio

An interactive engineering model for *SwapRack 4.0*, the proposed three-stream waste station in the VSU-Isabel IEng 152 mini feasibility study. The studio combines the study's preliminary dimensions with the later Easy-Release product illustration.

## Run locally

Keep the project files together. From the directory containing `serve.cjs`, run:

```sh
node serve.cjs
```

Open the local address printed by the server. To stop it, press Ctrl+C. The local server requires Node.js. The browser loads JavaScript modules over HTTP. After downloading the project, core visualization assets are local. Vendor and supplier reference links need an internet connection.

## Design basis

| Assembly | Preliminary specification | Source |
| --- | --- | --- |
| Main frame | 1,200 mm wide x 500 mm deep x 1,000 mm high envelope, excluding projecting pedals and basket. Coated 25 x 25 x 1.5 mm mild-steel tube, welded with replaceable bolted hardware. | Final revised study, pp. 4-6, 10-12 |
| Waste streams | Green biodegradable, blue recyclable, red residual. Three nominal 530 x 970 mm flat woven PP sacks and a washable lined insert for wet waste. | pp. 4-6, 12 |
| WeatherLock covers | Three nominal 300 x 300 x 3 mm UV-grade HDPE sheets, reinforced perimeter, manual U-handles, stainless piano hinges and EPDM seals. | pp. 4-6, 10-12 |
| QuickSwap collars | Nominal 240 x 240 mm outside dimension, 25 x 3 mm flat bar, removable ring, rubber cushioning, two GH-201-B-type clamps per bay. | pp. 4-6, 12, 20 |
| Independent pedal assemblies | Pedal, lever and guarded push rod lift one lid. Main hinge remains attached while its collar is serviced. | pp. 6, 12 |
| Sack removal | Guided load slide, open front and horizontal transfer onto an adjacent supported receiving surface. | pp. 3-6, 11-12 |
| Mobility and accessories | Four nominal 100 mm total-lock swivel casters, small side basket, two hooks, gloves and a spray bottle. | pp. 4, 12, 21 |

The appearance illustration suggests a folding frame, a pedal-actuated retainer and a perforated insert. The later Easy-Release illustration governs the displayed cover, collar and open-front arrangement. The physical frame is welded, the pedals actuate lids, and wet waste uses a washable insert with leak-resistant lining. Digital explosion illustrates how parts relate.

## Cost basis and sourcing

The Materials and costing panel contains the 36 purchase allowances from pp. 20-21, the material and joining alternatives from pp. 10-11, the operating assumptions on p. 22 and the matching procurement references on pp. 25-28. Amounts marked as estimates await quotes. The old ?350 caster allowance on p. 26 is superseded by the ?810 dual-lock variant on p. 21.

At ?17,900 per sale and ?11,965 direct materials, each sale contributes ?5,935 before monthly fixed costs. Payroll including the reserve is ?30,250/month, cash overhead is ?8,500/month, and ?80,000 of equipment is depreciated over 60 months. At ten units, accounting profit rounds to ?19,267/month or ?1,927/unit. Operating break-even rounds up to seven stations per month. The ?250,400 funding estimate includes equipment, deposit, initial inventory and one month of cash operating costs.

## Engineering validation still required

Check actual sack seams and clamp allowance, platform-to-receiver alignment, clearances through the full slide and pedal travel, fastener sizes and purchased caster drawings. Confirm the UV grade, seal and coating performance, drainage, closing behavior, brake function and stability with a physical prototype. The study's 10 kg per-bay screening target is provisional. The 50 kg sack description refers to rice packaging. The browser model illustrates qualitative kinematics and supplies no rated capacity, clearance certificate, force analysis or water-resistance measurement.

The course's facility drawing remains an AutoCAD deliverable unless the instructor approves a substitution. Product dimensions, material choices, local prices and sales scenarios remain preliminary.

## Asset attribution

The model geometry, motion and procedural surface appearance are project assets created for this visualization from the group's specification. The original study's appearance illustration is a visual reference. Three.js is copyright the Three.js Authors and distributed under the MIT License. Supplier names and references identify sourcing evidence from the feasibility study.

## Mechanism inspection revision

From Product overview, open Collar cutaway, Pedal linkage or Sack transfer. Select a bay in Mechanisms. The assembly slider separates and reassembles the selected system. The sack removal slider releases the collar, then transfers the load to a separate receiving surface. Next and Previous also cover replacement and re-securing. The fixed platform and its wear strips remain attached.

The lid pulls sit at the top center of each cover. The cross-shaft, crank, two pinned joints, push rod and contact rocker show a proposed pedal linkage. The modeled rod keeps a constant distance between its pins. Handle position, pivots, clearances and service motion are illustrative pending a fit trial.

## Surface inspection and dimensions

Hover over visible geometry to see the component and its modeled dimensions. Fabricated stock pieces retain their own nominal geometry dimensions through draw-call batching. Other surfaces report their parent component envelope in its assembled local axes. Click or tap for material, function and study specifications. The two-point ruler measures straight-line distances in the displayed model. Take fit measurements with the assembly closed and fully reassembled. Actual supplier hardware, clearances, tolerances and sack fit require physical verification.

The illustrated attachment rails, hinge brackets and mounting pads are proposed geometry. The source envelope excludes projections such as the basket and pedals. The study dimensions are planning targets. Hover and ruler results are model measurements.

## Easy-Release operator demonstration and product tour

The opening tour supports wheel scrubbing, drag-to-orbit, chapter selection, surface inspection, playback and reverse scrolling. Its stages separate covers, collars, sacks, linkages and running gear before returning to the assembled position. Select Watch operator demo for three animated sequences, switch bays, or scrub the timeline. The pedal diagram reads the current pin and lid positions from the model.

This illustration-led revision introduces a top-centered lid handle, raised colored cover with sloping labeled face, upper collar toggle clamps, a guided horizontal load slide and a separate receiving bench. The full sack stays supported while sliding out. The bench holds the used sack and a spare sack during exchange. The operator is an original articulated 3D figure. Movements, reach, raised hood clearance and load slide dimensions are illustrative. The attached study's envelope and cost figures predate the revised hood and slider and require reconciliation before fabrication.

Interaction references supplied by the project owner: Code That Moves, Exploded Headphones; Innovation Fasteners, Gate Valve Exploded View; Animorio, Exploded Watch. The rack, its tour and its operator are implemented in the local project.

## Pedal connection revision

Choose See pedal connection on the opening tour. Scrub Pedal travel or play a full stroke. The lower crank acts on the pinned rod. At the top, the rocker and lid share a hinge axis. A roller on the rocker presses a steel shoe fastened to the side of the lid. The manual handle lifts the shoe away from the roller. The camera controls include close views of each joint. This is proposed mechanism geometry.

The browser regression test checks rod length, the positions of both rod pins, roller contact with the shoe, independent manual opening and isolation of the neighboring lids at 101 pedal positions per bay. These checks cover digital kinematics. Physical closing behavior, loads and fabrication tolerances require a prototype.

Tour wheel input and chapter selection use a damped progress target. The camera follows the separating parts with continuous framing and a reversible orbit. Reduced-motion mode applies chapter positions directly.

## Unified model studio

The opening screen keeps the model, active bay and five action controls together. Select Assembly, Foot pedal, Lid handle, Sack collar or Sack exchange. One slider and play button control the selected action. Operator shows the animated person for disposal and sack exchange. Cutaway exposes the selected system. Select a visible part to see its material, digital envelope and related action. Caster selection offers its brake control. Reference contains searchable parts, drawing views, export and the study tables. Present opens the defense sequence.

The current rendering assets include continuous bent lid grips, molded pedal pads, contoured polyurethane caster treads, spoked hubs and woven sack textures with colored selvage and stitched hems. Surface and finish details are illustrative. The local Three.js dependency remains bundled for offline use.

## Complete demonstration

The studio opens with the operator visible. Full demo plays a 39-second sequence covering foot-pedal disposal, manual lid-handle disposal, and sack exchange. Chapter buttons jump directly to each task. The progress slider supports forward and reverse seeking. Individual disposal and exchange actions also include the operator by default. Playback starts on request and respects reduced-motion preferences for automatic previews.

The operator uses shaped procedural geometry, woven garment surface detail and contact targets attached to the moving hardware. These animations illustrate the proposed operating sequence and require prototype confirmation for physical reach and clearances.

