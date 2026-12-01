// Purchase allowances, in Philippine pesos, from the final revised study, pp. 20–21.
export const bom = [
  ['Square tube · 25 × 25 × 1.5 mm, 6 m', 3, 490, 7],
  ['Flat bar · 25 × 3 mm, 6 m', 2, 350, 24],
  ['Angle bar · 25 × 25 × 3 mm, 6 m', 1, 270, 25],
  ['Gussets and wheel mounting plates', 1, 280],
  ['HDPE sheet · 1,000 × 500 × 3 mm', 1, 970, 26],
  ['Aluminum reinforcing edges', 1, 230],
  ['Piano hinges', 3, 100, 27], ['U-pull handles', 3, 75],
  ['EPDM lid seals', 3, 45], ['Rubber bumpers', 3, 20],
  ['Outdoor labels', 3, 35], ['Collar rubber lining', 1, 50],
  ['Toggle clamps', 6, 130, 28], ['Pedal plates', 3, 60],
  ['Pedal lever arms', 3, 50], ['Round push rods', 3, 55],
  ['Clevis pins and clips', 6, 20], ['Pivot bushings', 6, 15],
  ['Return springs, if needed', 3, 30], ['Linkage guards', 3, 35],
  ['Steel-backed support platforms', 3, 180], ['Swing-away front retainers', 3, 80],
  ['Retainer hinge and latch sets', 3, 40], ['100 mm total-lock casters', 4, 810, 29],
  ['Bolt, nut and washer allowance', 1, 150], ['Tube caps', 8, 10],
  ['Protective coating and consumables', 1, 220], ['Side basket', 1, 130],
  ['Utility hooks', 2, 15], ['Work gloves, pair', 1, 60],
  ['Small spray bottle', 1, 30], ['Clean reused rice sacks', 3, 15, 10],
  ['Washable wet-waste insert', 1, 180], ['Leak-resistant liners', 1, 45],
  ['Washable drip tray', 1, 30], ['Packaging and inbound freight', 1, 350]
];

export const sources = {
  7: ['Ranflex · square tube', 'https://www.hollow-sections.net/tubular-steel-tube-price-list-in-philippines.html', 'Indicative list price'],
  8: ['Standard Plastics · PP alternative', 'https://stanplas.com.ph/products/details?product=pp-polypropylene', 'Material reference'],
  10: ['Lazada PH · woven sacks', 'https://www.lazada.com.ph/tag/50kg-sacks-for-sale/', 'Size reference only'],
  24: ['PhilRice · flat bar', 'https://www.philrice.gov.ph/wp-content/uploads/2024/01/Request-for-Quotation-SB-24-01-01-ALT24-01-0012C.pdf', 'Historical RFQ allowance'],
  25: ['Ranflex · angle bar', 'https://www.ranflexmetals.com/ph/angle-bar-price-list.html', 'Indicative upper range'],
  26: ['Lazada PH · HDPE sheet', 'https://www.lazada.com.ph/tag/3mm-thick-black-hdpe-plastic-sheet/', 'Marketplace estimate, UV grade unconfirmed'],
  27: ['Wilcon · piano hinge', 'https://shop.wilcon.com.ph/products/hardware/plp-door-accessories/hinges/piano-hinge-284400004768.html', 'Hardware type only'],
  28: ['Lazada PH · toggle clamp', 'https://www.lazada.com.ph/tag/toggle-clamp-local/', 'GH-201 type only'],
  29: ['Screwking · dual-lock caster', 'https://www.screwking.ph/4-inches-harlem-heavy-duty-industrial-pu-rubber-caster-wheel-fixed-swivel-castor-wheel-with-dual-lock-brake', 'Base listing plus lock variant'],
  33: ['RS Philippines · HDPE sheet', 'https://ph.rs-online.com/web/p/plastic-sheets/4083807', 'Alternative price anchor, UV grade unconfirmed']
};

export const estimates = {
  material: bom.reduce((total, [, count, rate]) => total + count * rate, 0),
  price: 17900, units: 10, wages: 30250, overhead: 8500,
  equipment: 80000, depreciationMonths: 60, deposit: 12000
};

export function costScenario(units) {
  const { material, price, wages, overhead, equipment, depreciationMonths } = estimates;
  const fixed = wages + overhead + equipment / depreciationMonths;
  const revenue = units * price;
  const total = units * material + fixed;
  return { units, revenue, total, profit: revenue - total, fixed };
}

const pesos = new Intl.NumberFormat('en-PH', {style: 'currency', currency: 'PHP', maximumFractionDigits: 0, minimumFractionDigits: 0});
const money = n => pesos.format(n);
const number = n => n.toLocaleString('en-PH');
function table(title, columns, rows) {
  return '<div style="max-width:100%;overflow-x:auto"><table><caption>' + title + '</caption><thead><tr>' +
    columns.map(c => '<th scope="col">' + c + '</th>').join('') + '</tr></thead><tbody>' +
    rows.map(([label, ...cells]) => '<tr><th scope="row">' + label + '</th>' +
      cells.map(c => '<td>' + c + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
}
function sourceLink(id, short = false) {
  const [name, url, basis] = sources[id];
  return '<a href="' + url + '" target="_blank" rel="noopener noreferrer" title="' + basis + '">' +
    (short ? 'Ref. ' + id : name) + '</a>';
}

export function researchHTML() {
  const { material, units, wages, overhead, equipment, deposit, price } = estimates;
  const base = costScenario(units);
  const breakEven = Math.ceil(base.fixed / (price - material));
  const capital = equipment + deposit + material * units + wages + overhead;
  return '<section class="research" aria-label="Materials and costing">' +
    '<h2>Materials and costing</h2><p>Preliminary estimates for one station, based on ten sales per month. All amounts are in Philippine pesos.</p>' +
    table('Unit economics · study p. 22', ['Measure', 'Estimate'], [
      ['Direct materials', money(material)], ['Production cost', money(base.total / units)],
      ['Proposed selling price', money(price)], ['Operating profit per station', money(base.profit / units)],
      ['Monthly operating profit', money(base.profit)], ['Operating break-even', breakEven + ' stations/month'],
      ['Initial funding', money(capital)]
    ]) +
    '<details><summary>Material and process selection</summary><p>The group scored alternatives on a five-point scale. The weighted totals are engineering judgments out of 100.</p>' +
    table('Selected alternatives · pp. 10–11', ['Decision', 'Choice and score', 'Other candidates'], [
      ['Frame', 'Coated mild steel · 88', 'Galvanized steel 85, aluminum 69'],
      ['Cover', 'UV-grade HDPE · 86', 'UV-grade PP 85, galvanized sheet 83'],
      ['Frame joining', 'Welded · 82', 'Bolted 78'],
      ['Cover process', 'Reinforced flat sheet · 90', 'Thermoformed 59']
    ]) +
    '<p>Coated steel supports local fabrication and repair but requires coating maintenance. Flat HDPE sheet avoids mold costs at small volumes. Its aluminum edges add stiffness. UV grade and thermal clearance still require confirmation.</p></details>' +
    '<details><summary>Bill of materials · ' + bom.length + ' allowances</summary><p>Quantities include stock purchases, offcuts and accessories. Both collar rings come from the flat-bar allowance.</p>' +
    table('One station · pp. 20–21', ['Purchase allowance', 'Qty', 'Each ₱', 'Total ₱', 'Basis'], bom.map(([part, q, p, ref]) => [part, q, number(p), number(q*p), ref ? sourceLink(ref,true) : 'Estimate'])) +
    '<p><strong>Total direct materials ' + money(material) + '</strong></p></details>' +
    '<details><summary>Operating assumptions and funding</summary>' +
    table('Monthly cost assumptions', ['Item', 'Amount'], [
      ['Wages including 25% reserve', money(wages)], ['Cash overhead', money(overhead)],
      ['Depreciation over 60 months', money(equipment / 60)], ['Monthly fixed cost', money(base.fixed)],
      ['Contribution per sale', money(price-material)]
    ]) +
    table('Sales scenarios · unchanged price and staffing', ['Stations/month', 'Revenue', 'Operating profit'],
      [6,10,14].map(n => {const s=costScenario(n); return [n, money(s.revenue), money(s.profit)];})) +
    '<p>Funding covers ₱80,000 equipment, ₱12,000 deposit, ₱119,650 initial inventory and ₱38,750 first-month wages and cash overhead. At ten sales a month, the study estimates ₱20,600 monthly cash surplus and 12.16 months to recover initial funding. Taxes, financing and outbound delivery are excluded. Volume, delivered prices and actual sales could change these figures.</p></details>' +
    '<details><summary>Procurement evidence</summary><p>Published references from the study, pp. 25–28. Type and size references identify candidate components. Budgeted prices require delivered quotations.</p>' +
    table('Purchasing references', ['Source', 'Evidence'], Object.entries(sources).map(([id, [, , basis]]) => [sourceLink(id),basis])) +
    '<p>The four total-lock casters use the final ₱810 allowance per wheel. The selected ₱970 sheet price does not establish UV grade. Other BOM rows without supplier references use planning allowances.</p></details>' +
    '<details><summary>Model assumptions and validation</summary><p>The 1,200 × 500 × 1,000 mm planning envelope excludes the pedals and side basket. Each 300 mm square cover overlaps a nominal 240 mm square collar. The 530 mm flat sack width gives roughly 100 mm of perimeter allowance before seams and folds. All fit dimensions need checking against purchased samples.</p>' +
    '<p>The open-front model follows the later product illustration. The cost table reproduces the original study, including historical allowances for retainers, latch sets, a wet-waste insert and liners that have been removed from the displayed design. The revised slide and its hardware require updated costing.</p>' +
    '<p>Pivot locations, surface finishes, sack deformation and service motion are visual approximations. The 50 kg marking identifies rice packaging. The 10 kg per-bay study target still requires physical load, stability, clearance, brake and weather tests.</p></details>' +
    '<p>Source · SwapRack 4.0 Final Revised Feasibility Study, VSU–Isabel, IEng 152, A.Y. 2026–2027.</p></section>';
}
