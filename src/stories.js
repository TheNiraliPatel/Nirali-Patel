// Scenes for the Services page: DMF folders, query replies, the impurity check and the safety report.
// Each returns a model whose userData.draw(p, space) poses it for the scroll progress p, 0 to 1,
// and returns the number of the list item being shown.
import { BoxGeometry, CircleGeometry, CylinderGeometry, DoubleSide, ExtrudeGeometry, Euler, Group, IcosahedronGeometry, Mesh, PlaneGeometry, Shape, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { blister, seal, tablet } from './objects.js';
import { clamp, H, INK, label, mat, mix, paint, part, sans, serif, sheet, SOFT, W } from './paper.js';

const Q = Math.PI / 2;
const BLUE = '#14429c', YELLOW = '#f2b632', CORAL = '#ee9478', SKY = '#8dbfe0', LILAC = '#bfb2ea', CREAM = '#f3e3bd';
const card = (color) => mat(color, 0.75, { envMapIntensity: 0.6 });
const add = (parent, geometry, material, x = 0, y = 0, z = 0) => {
  const m = new Mesh(geometry, material);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
};
const grown = (mesh, axis, t) => { mesh.visible = t > 0.01; mesh.scale[axis] = Math.max(0.01, t); };
const popped = (mesh, t) => { mesh.visible = t > 0.01; mesh.scale.setScalar(Math.max(0.01, t)); };
const box = (w, h, d) => new RoundedBoxGeometry(w, h, d, 3, Math.min(w, h, d) * 0.4);
const page = (w, h, map) => new Mesh(new PlaneGeometry(w, h), mat('#ffffff', 0.85, { map, side: DoubleSide }));

function shadows(model) {
  model.traverse((o) => { if (o.isMesh) { o.castShadow = !o.material.transparent; o.receiveShadow = true; } });
  return model;
}

// Put the model's point `at` in the middle of the slot, with `w` by `h` units in view
function look(model, space, at, w, h, turn) {
  const size = Math.min(space.width / w, space.height / h);
  const rotation = new Euler(...turn);
  const offset = new Vector3(...at).applyEuler(rotation).multiplyScalar(size);
  model.scale.setScalar(size);
  model.rotation.copy(rotation);
  model.position.set(space.x - offset.x, space.y - offset.y, -offset.z);
}

/* ---------- Drug master files: one folder opens, the other is tied and sealed ---------- */
function folder(color, title, sub, inside) {
  const g = new Group(), cover = new Group(), paper = card(color);
  add(g, box(1.92, 2.66, 0.04), paper, 0.96, 0, 0.02);
  add(g, box(1.78, 2.52, 0.12), mat('#f3f4f6', 0.9), 0.95, 0, 0.1);
  const sheetOnTop = page(1.78, 2.52, sheet(inside));
  sheetOnTop.position.set(0.95, 0, 0.163);
  cover.position.z = 0.19;
  add(cover, box(1.92, 2.66, 0.04), paper, 0.96, 0, 0);
  const name = page(1.24, 0.8, label(744, 480, [[title, serif(88), -44], [sub, sans(54, 500), 66]]));
  name.position.set(0.78, 0.62, 0.0225);
  cover.add(name);
  g.add(sheetOnTop, cover);
  return { g, cover };
}

export function masterFiles() {
  const model = new Group();
  const open = folder(CREAM, 'Open part', 'To share with your customer', {
    title: 'Open part', sub: 'For your customer', color: SKY,
    rows: ['3.2.S.1|General', '3.2.S.3|Structure', '3.2.S.4|Control', '3.2.S.7|Stability'],
  });
  const closed = folder(BLUE, 'Restricted part', 'For the authority only', { title: 'Restricted part', sub: '' });
  const ribbon = mat(YELLOW, 0.5);
  const down = add(closed.g, new BoxGeometry(0.15, 2.69, 0.24), ribbon, 1.57, 0, 0.106);
  const across = add(closed.g, new BoxGeometry(1.95, 0.15, 0.236), ribbon, 0.96, -0.55, 0.106);
  const wax = seal();
  closed.g.add(wax);
  model.add(open.g, closed.g);

  model.userData.draw = (p, space) => {
    const turn = part(p, 0.06, 0.3), near = part(p, 0.48, 0.7), press = part(p, 0.83, 0.91);
    open.cover.rotation.y = -turn * 2.3;
    open.g.position.x = mix(-2.06, -0.95, turn);
    closed.g.position.set(mix(mix(0.14, 1.08, turn), 0.36, near), mix(0, -0.06, near), near * 0.85);
    closed.g.rotation.z = near * -0.05;
    grown(down, 'y', part(p, 0.66, 0.77));
    grown(across, 'x', part(p, 0.72, 0.83));
    wax.visible = p > 0.79;
    wax.position.set(1.57, -0.55, mix(1.3, 0.226, press));
    wax.scale.setScalar(mix(1.3, 1, press));
    const focus = mix(0, mix(0.28, 0.02, near), turn);
    if (space.narrow) look(model, space, [mix(0, mix(0.06, 1.32, near), turn), 0, near * 0.8], mix(4.5, 2.55, turn), 3.1, [-0.34, 0, 0]);
    else look(model, space, [focus, 0, near * 0.4], mix(4.9, 5.5, turn), 3.2, [-0.34, mix(0.12, 0, turn), 0]);
    return p < 0.2 ? 0 : p < 0.58 ? 1 : 2;
  };
  return shadows(model);
}

/* ---------- Query replies: the letter unfolds, the answers land beside it ---------- */
const rowY = (i) => H / 2 - (450 + (i + 1) * 148 - 62) * 0.002; // where sheet() writes row i

export function queryReply() {
  const model = new Group();
  add(model, box(5, 3.3, 0.06), card('#f0a58e'), 0, 0, -0.035);
  const questions = ['Q1|Limits', 'Q2|Stability', 'Q3|Impurities'];

  // a letter in three panels
  const letter = new Group(), fold = H / 3;
  const print = sheet({ title: 'Questions', sub: 'From the authority', color: CORAL, rows: questions });
  const panel = (third) => {
    const g = new PlaneGeometry(W, fold), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i += 1) uv.setY(i, (uv.getY(i) + third) / 3);
    return new Mesh(g, mat('#ffffff', 0.85, { map: print, side: DoubleSide }));
  };
  const blank = (map) => { const m = page(W, fold, map); m.rotation.x = Math.PI; m.position.z = -0.006; return m; };
  const top = new Group(), bottom = new Group(), middle = panel(1), upper = panel(2), lower = panel(0);
  top.position.y = fold / 2; bottom.position.y = -fold / 2;
  upper.position.y = fold / 2; lower.position.y = -fold / 2;
  const front = blank(label(900, 424, [['Query letter', serif(104), -24], ['From the authority', sans(50, 500), 76]]));
  const plain = blank(null);
  front.position.y = fold / 2; plain.position.y = -fold / 2;
  top.add(upper, front); bottom.add(lower, plain);
  letter.add(middle, top, bottom);
  model.add(letter);

  // four answers, each with one detail that moves when it lands
  const answers = [
    { title: 'The reply', sub: 'Point by point', color: YELLOW, rows: questions },
    { title: 'Justification', sub: 'Reasons and evidence', color: CORAL, draw: (x) => {
      x.fillStyle = SOFT; x.font = sans(52, 500); x.fillText('Limit', 150, 600); x.fillText('Your batches', 150, 1130);
      x.strokeStyle = '#c8462f'; x.lineWidth = 9; x.setLineDash([30, 20]); x.beginPath(); x.moveTo(150, 640); x.lineTo(900, 640); x.stroke(); x.setLineDash([]);
    } },
    { title: 'Corrected section', sub: 'Ready to file again', color: SKY, rows: ['Before|Old wording', 'After|New wording'] },
    { title: 'Missing or weak', sub: 'From the gap review', color: LILAC, rows: ['Stability data', 'CoPP', 'Method report'] },
  ].map((a) => { const g = new Group(); g.add(page(W, H, sheet(a))); model.add(g); return g; });

  const tick = new Shape();
  [[-0.11, 0], [-0.075, 0.035], [-0.03, -0.01], [0.085, 0.11], [0.12, 0.075], [-0.03, -0.08]].forEach(([x, y], i) => tick[i ? 'lineTo' : 'moveTo'](x, y));
  const tickShape = new ExtrudeGeometry(tick, { depth: 0.03, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 });
  const grow = (i, n, pop) => clamp(pop * 1.8 - i * (0.8 / Math.max(1, n - 1))); // one after another
  const ticks = [0, 1, 2].map((i) => add(answers[0], tickShape, mat('#1f5fd0', 0.4), 0.74, rowY(i), 0.012));
  const bars = [300, 240, 270].map((h, i) => {
    const m = add(answers[1], new BoxGeometry(0.3, h * 0.002, 0.08).translate(0, h * 0.001, 0), mat(['#1f5fd0', '#4a7fd1', SKY][i], 0.45), -0.5 + i * 0.5, H / 2 - 1040 * 0.002, 0.042);
    return m;
  });
  const strike = add(answers[2], new BoxGeometry(0.72, 0.022, 0.012).translate(0.36, 0, 0), mat('#c8462f', 0.5), -0.16, rowY(0) + 0.005, 0.008);
  const fixed = add(answers[2], tickShape, mat('#1f5fd0', 0.4), 0.74, rowY(1), 0.012);
  const flags = [YELLOW, LILAC, SKY].map((color, i) => add(answers[3], new BoxGeometry(0.42, 0.17, 0.012), mat(color, 0.6), 0.9, rowY(i), -0.008));
  const details = [
    (t) => ticks.forEach((m, i) => popped(m, grow(i, 3, t))),
    (t) => bars.forEach((m, i) => { m.scale.z = Math.max(0.01, t); grown(m, 'y', grow(i, 3, t)); }),
    (t) => { grown(strike, 'x', grow(0, 2, t)); popped(fixed, grow(1, 2, t)); },
    (t) => flags.forEach((m, i) => { m.position.x = mix(0.78, 1.06, grow(i, 3, t)); }),
  ];
  const rest = [[0, 0, 0.02], [0.03, 0.02, -0.025], [-0.02, -0.02, 0.012], [0.01, 0.01, -0.008]];

  model.userData.draw = (p, space) => {
    const aside = part(p, 0.12, 0.25);
    top.rotation.x = (1 - part(p, 0.04, 0.16)) * Math.PI * 0.975;
    bottom.rotation.x = -(1 - part(p, 0.11, 0.23)) * Math.PI * 0.99;
    letter.position.set(mix(0, -1.12, aside), 0, 0.02);
    letter.rotation.z = mix(-0.08, 0.03, aside);
    let step = 0;
    const landed = answers.map((_, i) => part(p, 0.25 + i * 0.175, 0.35 + i * 0.175));
    answers.forEach((g, i) => {
      const t = landed[i], next = landed[i + 1] ?? 0, [x, y, z] = rest[i];
      g.visible = t > 0;
      g.position.set(mix(4.4, 1.14 + x, t), mix(-2.4, y, t), 0.03 + i * 0.02 + Math.sin(Math.PI * t) * 0.7);
      g.rotation.set(0, mix(-0.5, 0, t), mix(-0.6, z, t));
      details[i](part(p, 0.32 + i * 0.175, 0.41 + i * 0.175) * (i < 3 ? 1 - clamp(next * 1.6 - 0.6) : 1));
      if (t > 0.6) step = i + 1;
    });
    if (space.narrow) look(model, space, [mix(0, 1.14, part(p, 0.24, 0.36)), 0, 0], 2.55, 3.4, [-0.3, 0, 0]);
    else look(model, space, [0.04, 0, 0], mix(4.9, 5.25, aside), 3.5, [-0.34, 0, 0]);
    return step;
  };
  return shadows(model);
}

/* ---------- Impurities: the tablet breaks, the magnifier shows what is checked ---------- */
function ball(parent, text, color, r, x, y, ink = '#ffffff') {
  const g = new Group();
  add(g, new SphereGeometry(r, 40, 28), mat(color, 0.35, { clearcoat: 0.7 }));
  const name = paint(128, 128, (c) => { c.fillStyle = ink; c.font = sans(text.length > 1 ? 68 : 84, 500); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 64, 68); });
  add(g, new PlaneGeometry(r * 1.7, r * 1.7), mat('#ffffff', 0.6, { map: name, transparent: true }), 0, 0, r + 0.01);
  g.position.set(x, y, 0);
  g.rotation.set(0.34, -x * 0.1, 0); // letters face the reader
  parent.add(g);
}

export function impurityCheck() {
  const model = new Group();
  add(model, box(4.9, 3.1, 0.06), card(SKY), 0, 0, 0.03);

  // two halves that share one rough edge
  const R = 1.06, deep = 0.34, rough = [0, 0.05, -0.04, 0.07, -0.02, 0.05, -0.07, 0.03, -0.05, 0.04, 0];
  const chalk = mat('#fdfcf8', 0.9);
  const halves = [-1, 1].map((side) => {
    const s = new Shape(), n = rough.length - 1;
    rough.forEach((x, i) => s[i ? 'lineTo' : 'moveTo'](x, R - (i / n) * 2 * R));
    for (let i = 1; i < 40; i += 1) { const a = -Q + (i / 40) * Math.PI; s.lineTo(Math.cos(a) * R * side, Math.sin(a) * R); }
    const g = new Group();
    add(g, new ExtrudeGeometry(s, { depth: deep, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.05, bevelSegments: 4 }), chalk, 0, 0, 0.11);
    add(g, new BoxGeometry(0.72, 0.035, 0.012), mat('#cfd3dc', 0.9), side * 0.56, 0, 0.5); // score line
    model.add(g);
    return g;
  });
  const crumbs = [[-0.1, 0.5], [0.08, 0.2], [-0.05, -0.15], [0.12, -0.42], [-0.14, -0.6], [0.02, 0.72], [0.15, -0.78]].map(([x, y], i) => {
    const m = add(model, new IcosahedronGeometry(0.035 + (i % 3) * 0.014), chalk, x, y, 0.09);
    m.rotation.set(i, i * 2, 0);
    return m;
  });

  const brass = mat('#c79a45', 0.28, { metalness: 0.95 });
  const glass = new Group();
  add(glass, new TorusGeometry(0.98, 0.085, 20, 80), brass);
  const plate = paint(700, 700, (x) => { const g = x.createRadialGradient(300, 260, 40, 350, 350, 360); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#dfe9f8'); x.fillStyle = g; x.fillRect(0, 0, 700, 700); });
  add(glass, new CircleGeometry(0.96, 72), mat('#ffffff', 0.5, { map: plate }));
  const handle = new Group();
  add(handle, new CylinderGeometry(0.07, 0.07, 0.3, 24), brass, 0, -1.16, 0);
  add(handle, new CylinderGeometry(0.11, 0.135, 1.05, 32), mat('#18233c', 0.35, { clearcoat: 0.8 }), 0, -1.8, 0);
  handle.rotation.z = 0.5;
  glass.add(handle);
  model.add(glass);

  const caption = (lines) => { const m = add(new Group(), new PlaneGeometry(1.3, 0.32), mat('#ffffff', 0.7, { transparent: true, map: paint(650, 160, (x) => { x.fillStyle = INK; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = serif(74); x.fillText(lines, 325, 84); }) }), 0, -0.6, 0.02); return m; };
  // N-nitrosodimethylamine, without its hydrogens
  const nitrosamine = new Group(), atoms = [[-0.56, 0.42], [-0.24, 0.17], [-0.3, -0.24], [0.2, 0.32], [0.56, 0.1]];
  const rod = mat('#aab4c8', 0.35);
  const bond = (a, b, shift = 0, r = 0.045) => {
    const [x1, y1] = atoms[a], [x2, y2] = atoms[b], long = Math.hypot(x2 - x1, y2 - y1);
    const m = add(nitrosamine, new CylinderGeometry(r, r, long, 16), rod, (x1 + x2) / 2 - ((y2 - y1) / long) * shift, (y1 + y2) / 2 + ((x2 - x1) / long) * shift, 0);
    m.rotation.z = Math.atan2(y2 - y1, x2 - x1) - Q;
  };
  bond(0, 1); bond(1, 2); bond(1, 3); bond(3, 4, 0.05, 0.032); bond(3, 4, -0.05, 0.032);
  [['C', '#2a3650', 0.16], ['N', '#d9960f', 0.19], ['C', '#2a3650', 0.16], ['N', '#d9960f', 0.19], ['O', '#c8462f', 0.18]].forEach(([text, color, r], i) => ball(nitrosamine, text, color, r, ...atoms[i]));
  nitrosamine.add(caption('Nitrosamines'));
  const elements = new Group();
  [['Pb', '#5b6579', -0.33, 0.42], ['Cd', '#4a7fd1', 0.3, 0.46], ['As', '#7d6bc4', -0.3, -0.12], ['Hg', '#98a2b5', 0.34, -0.08]].forEach(([text, color, x, y]) => ball(elements, text, color, 0.24, x, y));
  elements.add(caption('ICH Q3D'));
  glass.add(nitrosamine, elements);
  nitrosamine.position.z = elements.position.z = 0.2;

  model.userData.draw = (p, space) => {
    const split = part(p, 0.05, 0.22), into = part(p, 0.2, 0.36), over = part(p, 0.56, 0.74);
    halves.forEach((g, i) => { const side = i ? 1 : -1; g.position.x = side * split * 0.78; g.rotation.z = side * split * -0.1; });
    crumbs.forEach((m, i) => { popped(m, clamp(split * 2 - 0.4)); m.position.x = (i % 2 ? 1 : -1) * 0.1 + Math.sin(i * 5) * 0.16 * split; });
    glass.position.set(mix(mix(3.4, -1.06, into), 1.0, over), mix(2.6, 0.12, into) + Math.sin(Math.PI * over) * 0.25, mix(2, 0.95, into));
    glass.rotation.z = mix(0.5, 0, into) + Math.sin(Math.PI * over) * -0.12;
    const first = part(p, 0.32, 0.43) * (1 - part(p, 0.54, 0.62)), second = part(p, 0.69, 0.8);
    popped(nitrosamine, first);
    popped(elements, second);
    nitrosamine.rotation.y = (1 - first) * 1.2; elements.rotation.y = (1 - second) * -1.2;
    if (space.narrow) look(model, space, [mix(0, mix(-0.9, 0.95, over), into), mix(0, -0.1, into), 0.4], mix(3.1, 2.75, into), 3.3, [-0.3, 0, 0]);
    else look(model, space, [over * 0.16, -0.12, 0.3], 5.4, 3.7, [-0.36, mix(0.1, 0, into), 0]);
    return p < 0.34 ? 0 : p < 0.7 ? 1 : 2;
  };
  return shadows(model);
}

/* ---------- Pharmacovigilance: a standing report, its pages flip over the top ---------- */
const STEPS = 28;
function flipPage(map, index) {
  const geometry = new PlaneGeometry(W, H, 1, STEPS).translate(0, -H / 2, 0);
  const at = geometry.attributes.position;
  const along = Array.from({ length: at.count }, (_, i) => Math.round((-at.getY(i) / H) * STEPS));
  const mesh = new Mesh(geometry, mat('#ffffff', 0.85, { map, side: DoubleSide }));
  mesh.frustumCulled = false;
  let last = -1;
  mesh.userData.turn = (t) => {
    if (t === last) return;
    last = t;
    const end = Math.PI * 2 - 0.45, lag = Math.sin(Math.PI * t) * 1.75; // the lower edge follows behind
    let y = 0, z = mix(0.075 - index * 0.008, -0.05 - index * 0.008, t);
    const path = [[y, z]];
    for (let i = 1; i <= STEPS; i += 1) {
      const a = t * end - lag * (i / STEPS);
      y -= (Math.cos(a) * H) / STEPS; z += (Math.sin(a) * H) / STEPS;
      path.push([y, z]);
    }
    along.forEach((k, i) => { at.setY(i, path[k][0]); at.setZ(i, path[k][1]); });
    at.needsUpdate = true;
    geometry.computeVertexNormals();
  };
  mesh.userData.turn(0);
  return mesh;
}

export function safetyReport() {
  const model = new Group(), floor = -1.5, lean = 0.2, tall = 2.97;
  model.userData.floor = floor;
  const stand = new Group();
  stand.position.set(-0.42, floor + tall * Math.cos(lean) + 0.02, -0.1);
  stand.rotation.x = -lean;
  const board = card(BLUE);
  add(stand, box(2.12, tall, 0.05).translate(0, -tall / 2 + 0.03, 0), board);
  add(stand, box(2.12, tall, 0.05).translate(0, -tall / 2 + 0.03, 0), board, 0, 0, -0.03).rotation.x = lean * 2;
  const sheets = [
    { title: 'Safety report', sub: 'Your product', color: YELLOW, rows: ['Company', 'Product', 'Period'], blank: true },
    { title: 'PSUR', sub: 'Periodic safety update', color: LILAC, rows: ['Sales and use', 'New safety data', 'Benefit and risk'] },
    { title: 'PSMF', sub: 'System master file', color: CORAL, rows: ['Responsible person', 'Safety database', 'Procedures'] },
    { title: 'RMP', sub: 'Risk management plan', color: SKY, rows: ['Safety concerns', 'Monitoring', 'Risk reduction'] },
  ].map((s) => sheet(s));
  const last = page(W, H, sheets[3]);
  last.position.set(0, -H / 2, 0.045);
  const leaves = sheets.slice(0, 3).map((map, i) => flipPage(map, i));
  const steel = mat('#c9ced8', 0.22, { metalness: 1 });
  for (let i = 0; i < 14; i += 1) add(stand, new TorusGeometry(0.095, 0.012, 10, 32), steel, -0.91 + i * 0.14, -0.02, 0.01).rotation.y = Q;
  stand.add(last, ...leaves);

  const pack = blister();
  pack.children[0].material.color.set('#c3cde0');
  pack.scale.setScalar(0.74);
  pack.position.set(1.42, floor + 0.93, 0.25);
  pack.rotation.set(-0.16, -0.3, 0.05);
  pack.updateMatrix();
  const pills = [[0, 0.98, 0.72], [3, 1.42, 0.98], [4, 0.66, 1.0]].map(([slot, x, z]) => {
    const inside = pack.children[2 + slot * 2]; // foil, sheet, then pill and dome in turn
    const from = inside.position.clone().applyMatrix4(pack.matrix);
    const pill = tablet();
    pill.scale.setScalar(0.155);
    model.add(pill);
    return { inside, pill, from, to: new Vector3(x, floor + 0.045, z) };
  });
  model.add(stand, pack);

  model.userData.draw = (p, space) => {
    let step = 0;
    leaves.forEach((leaf, i) => {
      const t = part(p, 0.08 + i * 0.29, 0.3 + i * 0.29);
      leaf.userData.turn(t);
      if (t > 0.5) step = i + 1;
      const { inside, pill, from, to } = pills[i], fall = clamp((p - 0.12 - i * 0.29) / 0.16);
      pill.visible = fall > 0; inside.visible = !pill.visible;
      pill.position.lerpVectors(from, to, fall);
      pill.position.y = mix(from.y, to.y, fall * fall) + Math.sin(Math.PI * fall) * 0.25;
      pill.rotation.set(mix(Q, Math.PI * 2, fall), 0, mix(0, Math.PI, fall) * (i % 2 ? 1 : -1));
    });
    if (space.narrow) look(model, space, [0.12, -0.08, 0], 3.3, 3.9, [0.2, -0.2, 0]);
    else look(model, space, [0.22, 0, 0], 4.3, 4.1, [0.2, -0.3, 0]);
    return step;
  };
  return shadows(model);
}
