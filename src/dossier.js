// The CTD file on the Services page: a binder that opens and turns its pages as the page scrolls.
// 1 unit = half a page width. The rings stand at x = 0, the closed cover lies over the pages.
import { BackSide, FrontSide, Group, Mesh, PlaneGeometry, RepeatWrapping, Shape, ShapeGeometry, TorusGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { clamp, divider, ease, H, INK, label, mat, mix, paint, sans, serif, sheet, W } from './paper.js';

const BOARD = 0.05, STACK = 0.2, TOP = BOARD + STACK; // cover thickness, paper height, where pages turn
const HINGE = -0.26, SPINE = 0.34, COVER = 2.46, TALL = 3.08;

const sections = [
  { tab: 'Module 1', color: '#f2b632', title: 'Module 1', sub: 'Country documents', rows: ['Application form', 'Cover letter', 'GMP certificate', 'CoPP'] },
  { tab: 'QOS, QIS', color: '#ee9478', title: 'Quality summaries', sub: 'QOS and QIS', rows: ['2.3.S|Drug substance', '2.3.P|Drug product', 'QIS|If requested'] },
  { tab: 'Module 3', color: '#8dbfe0', title: 'Module 3', sub: 'Quality', rows: ['3.2.S|Drug substance', '3.2.P|Drug product', '3.2.P.5.5|Impurities', '3.2.P.8|Stability'] },
  { tab: 'BE study', color: '#d9cba8', title: 'Bioequivalence', sub: 'Study overview, 2.7.1', curve: true },
  { tab: 'ACTD', color: '#bfb2ea', title: 'ACTD', sub: 'Layout for ASEAN filings', rows: ['Part I|Administrative', 'Part II|Quality', 'Part III|Nonclinical', 'Part IV|Clinical'] },
];
const cover = { title: 'Your product', sub: 'Registration dossier', rows: ['Dosage form', 'Applicant', 'Country'], blank: true };

// A sheet that bends: `along` is each point's distance from the rings
const STEPS = 24, REACH = W + 0.2;
function bend(geometry, along, path) {
  const at = geometry.attributes.position;
  for (let i = 0; i < at.count; i += 1) {
    const n = Math.min(STEPS - 0.001, (along[i] / REACH) * STEPS), k = Math.floor(n), f = n - k;
    at.setX(i, mix(path[k][0], path[k + 1][0], f));
    at.setZ(i, mix(path[k][1], path[k + 1][1], f));
  }
  at.needsUpdate = true;
  geometry.computeVertexNormals();
}

function leaf(front, section, index) {
  const g = new Group();
  const page = new PlaneGeometry(W, H, STEPS, 1).translate(W / 2, 0, 0);
  const back = divider(section);
  back.wrapS = RepeatWrapping; back.repeat.x = -1; // the back is seen from behind
  g.add(new Mesh(page, mat('#ffffff', 0.85, { map: sheet({ ...front, holes: true }), side: FrontSide })), new Mesh(page, mat('#ffffff', 0.8, { map: back, side: BackSide })));

  // the coloured tab, staggered down the edge
  const tall = 0.5, y = H / 2 - 0.12 - index * 0.525, r = 0.05, out = W + 0.15;
  const s = new Shape();
  s.moveTo(W - 0.01, y); s.lineTo(out - r, y); s.quadraticCurveTo(out, y, out, y - r);
  s.lineTo(out, y - tall + r); s.quadraticCurveTo(out, y - tall, out - r, y - tall); s.lineTo(W - 0.01, y - tall);
  const tab = new ShapeGeometry(s, 6);
  const uv = tab.attributes.uv, p = tab.attributes.position;
  for (let i = 0; i < p.count; i += 1) uv.setXY(i, (p.getX(i) - W) / 0.15, (p.getY(i) - y + tall) / tall);
  const name = paint(90, 300, (x) => {
    x.fillStyle = section.color; x.fillRect(0, 0, 90, 300);
    x.translate(45, 150); x.rotate(Math.PI / 2); x.fillStyle = INK; x.font = sans(52, 500); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(section.tab, 0, 4);
  });
  g.add(new Mesh(tab, mat('#ffffff', 0.7, { map: name, side: FrontSide })), new Mesh(tab, mat(section.color, 0.7, { side: BackSide })));

  const distances = (geometry) => Float32Array.from({ length: geometry.attributes.position.count }, (_, i) => geometry.attributes.position.getX(i));
  const parts = [[page, distances(page)], [tab, distances(tab)]];
  let last = -1;
  g.userData.turn = (t) => {
    if (t === last) return;
    last = t;
    const lift = Math.sin(Math.PI * t);
    const a = t * (Math.PI + 0.082 - index * 0.005); // ends resting on the open cover
    const path = [[0, TOP + mix(0.03 - index * 0.005, index * 0.005, t)]];
    for (let i = 1; i <= STEPS; i += 1) {
      const turn = a - lift * 0.95 * (i / STEPS); // the outer edge follows behind
      const [x, z] = path[i - 1];
      path.push([x + (Math.cos(turn) * REACH) / STEPS, z + (Math.sin(turn) * REACH) / STEPS]);
    }
    for (const [geometry, along] of parts) bend(geometry, along, path);
  };
  g.userData.turn(0);
  return g;
}

export function dossierFile() {
  const file = new Group();
  const blue = mat('#14429c', 0.7, { envMapIntensity: 0.55 });
  const board = (width, x) => { const m = new Mesh(new RoundedBoxGeometry(width, TALL, BOARD, 3, 0.02), blue); m.position.set(x, 0, BOARD / 2); return m; };
  const plate = (width, height, texture) => { const m = new Mesh(new PlaneGeometry(width, height), mat('#ffffff', 0.8, { map: texture })); m.rotation.y = Math.PI; m.position.z = -0.003; return m; };

  const spine = new Group(), front = new Group();
  spine.position.x = HINGE;
  const spineLabel = plate(0.24, 1.5, label(160, 1000, [['CTD dossier', serif(92), 4]], true));
  spineLabel.position.set(-SPINE / 2, 0.45, -0.003);
  front.position.x = -SPINE;
  const coverLabel = plate(1.5, 0.92, label(900, 552, [['CTD dossier', serif(112), -40], ['Modules 1 to 3', sans(64, 500), 84]]));
  coverLabel.position.set(-COVER / 2 - 0.05, 0.5, -0.003);
  front.add(board(COVER, -COVER / 2), coverLabel);
  spine.add(board(SPINE, -SPINE / 2), spineLabel, front);

  const paper = mat('#f3f4f6', 0.9);
  const block = new Mesh(new RoundedBoxGeometry(W - 0.02, H - 0.02, STACK, 2, 0.008), paper);
  block.position.set(W / 2, 0, BOARD + STACK / 2);
  const last = new Mesh(new PlaneGeometry(W, H), mat('#ffffff', 0.85, { map: sheet({ ...sections.at(-1), holes: true }) }));
  last.position.set(W / 2, 0, TOP + 0.002);
  const steel = mat('#c9ced8', 0.22, { metalness: 1 });
  const rings = [0.545, -0.545].map((y) => { const m = new Mesh(new TorusGeometry(0.124, 0.016, 12, 48), steel); m.rotation.x = Math.PI / 2; m.position.set(0, y, TOP - 0.01); return m; });
  const leaves = sections.map((section, i) => leaf(i ? sections[i - 1] : cover, section, i));

  file.add(board(COVER, HINGE + COVER / 2), spine, block, last, ...rings, ...leaves);
  file.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

  // open: 0 closed, 1 flat. turned: how many pages have gone over, 0 to 5
  file.userData.pose = (open, turned) => {
    spine.rotation.y = (1 - open) * (Math.PI / 2);
    front.rotation.y = (1 - open) * (Math.PI / 2);
    for (const ring of rings) ring.visible = open > 0.12; // the closed cover presses on them
    leaves.forEach((l, i) => l.userData.turn(ease(clamp(turned - i))));
  };
  file.userData.draw = (p, space) => pose(file, p, space);
  return file;
}

// Scroll progress 0 to 1: the cover opens first, then five pages turn
const OPENED = 0.24, FIRST = 0.27, EACH = 0.135;
const pagesTurned = (p) => Math.min(sections.length, Math.max(0, (p - FIRST) / EACH));
function pose(file, p, { x, y, width, height, narrow }) {
  const open = ease(clamp((p - 0.04) / (OPENED - 0.04)));
  const turned = pagesTurned(p);
  // each page takes most of its share of the scroll, then rests
  const whole = Math.floor(turned);
  file.userData.pose(open, whole + clamp((turned - whole) / 0.72));
  const shut = Math.min(width / 3.5, height / 4);
  const wide = narrow ? Math.min(width / 2.72, height / 3.05) : Math.min(width / 5.3, height / 3.1);
  const size = mix(shut, wide, open) * (1 - 0.16 * Math.sin(Math.PI * open)); // room for the cover as it swings past
  const centre = mix(0.97, narrow ? 0.86 : -0.45, open);
  file.scale.setScalar(size);
  file.rotation.set(mix(-0.28, -0.34, open), mix(0.5, 0, open), mix(0.05, 0, open));
  file.position.set(x - centre * size * Math.cos(file.rotation.y), y, 0);
  return Math.floor(turned + 0.62); // the page that now lies open: 0 is the title page
}
