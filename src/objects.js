// 3D models used on the site. Every model is about 2 units tall and centred on 0,0,0.
import {
  BoxGeometry, CanvasTexture, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, LatheGeometry, Mesh,
  MeshPhysicalMaterial, Quaternion, Shape, SphereGeometry, SRGBColorSpace, Vector2, Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const mat = (color, roughness, extra) => new MeshPhysicalMaterial({ color, roughness, ...extra });
const glass = (color, opacity) => mat(color, 0.06, { transparent: true, opacity, side: DoubleSide, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.6 });

// Turn a list of [radius, height] points around the vertical axis
const lathe = (points, material, segments = 72) =>
  new Mesh(new LatheGeometry(points.map(([x, y]) => new Vector2(Math.max(x, 0.0001), y)), segments), material);

// Points along a quarter circle, for rounded ends and edges
const arc = (cx, cy, r, from, to, steps = 12) => Array.from({ length: steps + 1 }, (_, i) => {
  const a = from + ((to - from) * i) / steps;
  return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
});
const Q = Math.PI / 2;

function group(...parts) {
  const g = new Group();
  g.add(...parts);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = !o.material.transparent; o.receiveShadow = true; } });
  return g;
}

export function capsule() {
  const shell = { clearcoat: 0.7, clearcoatRoughness: 0.18 };
  const body = lathe([...arc(0, -0.62, 0.36, -Q, 0), [0.36, 0.1]], mat('#f4efe0', 0.34, shell));
  const cap = lathe([[0.36, -0.08], [0.385, -0.07], [0.385, 0.6], ...arc(0, 0.6, 0.385, 0, Q)], mat('#f0ab1c', 0.32, shell));
  return group(body, cap);
}

const tabletPoints = (r, h) => [[0, -h - r * 0.12], [r * 0.6, -h - r * 0.08], [r * 0.94, -h], [r, -h + 0.03], [r, h - 0.03], [r * 0.94, h], [r * 0.6, h + r * 0.08], [0, h + r * 0.12]];
export const tablet = () => group(lathe(tabletPoints(0.8, 0.2), mat('#fbfaf5', 0.72)));

export function blister() {
  const foil = new Mesh(new RoundedBoxGeometry(1.24, 2.5, 0.035, 4, 0.016), mat('#cfd6d6', 0.34, { metalness: 0.92, envMapIntensity: 1.3 }));
  const sheet = new Mesh(new RoundedBoxGeometry(1.24, 2.5, 0.02, 4, 0.009), glass('#e9f3f1', 0.24));
  sheet.position.z = 0.03;
  const parts = [foil, sheet];
  const white = mat('#fdfcf8', 0.7);
  const clear = glass('#f2fbfa', 0.26);
  for (let row = 0; row < 5; row += 1) {
    for (const x of [-0.29, 0.29]) {
      const y = 0.96 - row * 0.48;
      const pill = lathe(tabletPoints(0.155, 0.045), white, 40);
      const dome = lathe([[0.215, 0], [0.205, 0.09], ...arc(0.15, 0.1, 0.05, 0, Q, 6), [0, 0.158]], clear, 40);
      pill.rotation.x = Q; pill.position.set(x, y, 0.09);
      dome.rotation.x = Q; dome.position.set(x, y, 0.036);
      parts.push(pill, dome);
    }
  }
  return group(...parts);
}

// A cylinder with fine ribs, for screw caps
function ribbedCap(radius, height, material) {
  const shape = new Shape();
  const ribs = 48;
  for (let i = 0; i <= ribs * 2; i += 1) {
    const a = (i / (ribs * 2)) * Math.PI * 2;
    const r = radius * (i % 2 ? 1 : 0.965);
    shape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  const cap = new Mesh(new ExtrudeGeometry(shape, { depth: height, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3 }), material);
  cap.rotation.x = -Q;
  return cap;
}

export function bottle() {
  const wall = lathe([[0, -1.1], [0.52, -1.1], ...arc(0.52, -1.0, 0.1, -Q, 0, 6), [0.62, 0.3], ...arc(0.42, 0.3, 0.2, 0, Q, 8), [0.32, 0.56], [0.32, 0.72]],
    mat('#8a4211', 0.1, { transparent: true, opacity: 0.94, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.5 }));
  const label = new Mesh(new CylinderGeometry(0.628, 0.628, 0.86, 72, 1, true), mat('#f6f1e2', 0.82));
  label.position.y = -0.42;
  const stripe = new Mesh(new CylinderGeometry(0.631, 0.631, 0.1, 72, 1, true), mat('#153e8a', 0.8));
  stripe.position.y = -0.1;
  const cap = ribbedCap(0.41, 0.42, mat('#fbfaf6', 0.5));
  cap.position.y = 0.66;
  return group(wall, label, stripe, cap);
}

export function vial() {
  const wall = lathe([[0, -1], [0.3, -1], ...arc(0.3, -0.92, 0.08, -Q, 0, 6), [0.38, 0.42], ...arc(0.28, 0.42, 0.1, 0, Q, 6), [0.25, 0.54], [0.25, 0.66]], glass('#dff1ec', 0.3));
  const powder = lathe([[0, -0.95], [0.3, -0.95], [0.345, -0.88], [0.345, -0.4], [0.24, -0.33], [0.1, -0.3], [0, -0.3]], mat('#fffdf7', 0.95));
  const cap = ribbedCap(0.3, 0.32, mat('#1b2130', 0.5));
  cap.position.y = 0.6;
  return group(powder, wall, cap);
}

function woodTexture() {
  const c = Object.assign(document.createElement('canvas'), { width: 256, height: 256 });
  const x = c.getContext('2d');
  x.fillStyle = '#c58d55';
  x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i += 1) {
    x.strokeStyle = `rgba(105, 62, 28, ${0.06 + (i % 5) * 0.03})`;
    x.lineWidth = 1 + (i % 3);
    const at = (i * 47) % 256;
    x.beginPath(); x.moveTo(at, 0); x.bezierCurveTo(at + 8, 80, at - 8, 170, at + 3, 256); x.stroke();
  }
  const texture = new CanvasTexture(c);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

export function stamp() {
  const wood = mat('#ffffff', 0.42, { map: woodTexture(), clearcoat: 0.4, clearcoatRoughness: 0.3 });
  const handle = lathe([[0, -0.52], [0.4, -0.52], [0.42, -0.44], [0.24, -0.26], [0.16, 0.05], [0.2, 0.36], ...arc(0, 0.72, 0.36, -0.9, Q, 16)], wood);
  const base = lathe([[0, -0.86], [0.66, -0.86], [0.7, -0.82], [0.7, -0.6], [0.66, -0.54], [0.4, -0.52], [0, -0.52]], mat('#2f66c4', 0.4, { clearcoat: 0.5 }));
  const pad = lathe([[0, -0.96], [0.64, -0.96], [0.66, -0.94], [0.66, -0.86], [0, -0.86]], mat('#a8432f', 0.85));
  return group(handle, base, pad);
}

// Pyrido[2,3-d]pyrimidine: two fused six-rings, nitrogen at positions 1, 3 and 8
export function molecule() {
  const s = 1.4 * Math.cos(Math.PI / 6); // half steps of a hexagon with 1.4 A sides
  const atoms = [
    ['N', -s, 1.4], ['C', -2 * s, 0.7], ['N', -2 * s, -0.7], ['C', -s, -1.4], ['C', 0, -0.7], // N1 C2 N3 C4 C4a
    ['C', s, -1.4], ['C', 2 * s, -0.7], ['C', 2 * s, 0.7], ['N', s, 1.4], ['C', 0, 0.7], // C5 C6 C7 N8 C8a
    ['H', -2 * s - 0.94, 1.24], ['H', -s, -2.48], ['H', s, -2.48], ['H', 2 * s + 0.94, -1.24], ['H', 2 * s + 0.94, 1.24],
  ];
  const bonds = [[0, 1, 2], [1, 2], [2, 3, 2], [3, 4], [4, 9, 2], [9, 0], [4, 5], [5, 6, 2], [6, 7], [7, 8, 2], [8, 9], [1, 10], [3, 11], [5, 12], [6, 13], [7, 14]];
  const look = {
    C: [0.34, mat('#1f2a44', 0.3, { clearcoat: 0.8 })],
    N: [0.36, mat('#f0ab1c', 0.3, { clearcoat: 0.8 })],
    H: [0.22, mat('#f4f3ec', 0.35, { clearcoat: 0.8 })],
  };
  const stick = mat('#b9c4d8', 0.35, { clearcoat: 0.5 });
  const g = [];
  const at = (i) => new Vector3(atoms[i][1], atoms[i][2], 0);
  atoms.forEach(([kind], i) => {
    const ball = new Mesh(new SphereGeometry(look[kind][0], 40, 28), look[kind][1]);
    ball.position.copy(at(i));
    g.push(ball);
  });
  for (const [a, b, order = 1] of bonds) {
    const from = at(a), to = at(b), along = to.clone().sub(from);
    const side = new Vector3(-along.y, along.x, 0).normalize();
    for (const shift of order === 2 ? [-0.11, 0.11] : [0]) {
      const rod = new Mesh(new CylinderGeometry(order === 2 ? 0.065 : 0.09, order === 2 ? 0.065 : 0.09, along.length(), 16), stick);
      rod.position.copy(from).addScaledVector(along, 0.5).addScaledVector(side, shift);
      rod.quaternion.copy(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), along.clone().normalize()));
      g.push(rod);
    }
  }
  return group(...g);
}

// Document folders for the DMF picture: one open, one tied and sealed
export function folders() {
  const board = mat('#e3c98f', 0.85), page = mat('#ffffff', 0.9);
  const parts = [];
  const slab = (w, h, d, x, y, z, material, turn = 0) => {
    const m = new Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(h, 0.03) / 2.2), material);
    m.position.set(x, y, z); m.rotation.z = turn; parts.push(m);
    return m;
  };
  // open part
  slab(1.5, 0.04, 2.1, -1.1, 0.02, 0, board);
  slab(1.5, 0.04, 2.1, -2.58, 0.2, 0, board, -0.24);
  for (let i = 0; i < 9; i += 1) slab(1.38, 0.018, 1.96, -1.1 + (i % 3) * 0.012, 0.055 + i * 0.022, (i % 2) * 0.014, page);
  // printed lines on the open page
  const ink = mat('#3b455a', 0.9);
  const print = (w, d, x, z) => { const m = new Mesh(new BoxGeometry(w, 0.004, d), ink); m.position.set(x, 0.244, z); parts.push(m); };
  print(0.62, 0.05, -1.4, -0.74);
  for (let i = 0; i < 9; i += 1) print(i % 4 === 3 ? 0.66 : 1.06, 0.018, i % 4 === 3 ? -1.38 : -1.18, -0.52 + i * 0.15);
  // restricted part: closed, ribbon and wax seal
  slab(1.5, 0.05, 2.1, 1, 0.025, 0, board);
  for (let i = 0; i < 9; i += 1) slab(1.42, 0.02, 2.02, 1, 0.062 + i * 0.023, 0, page);
  slab(1.5, 0.05, 2.1, 1, 0.29, 0, board);
  const ribbon = mat('#153e8a', 0.6);
  const strap = (w, d) => { const m = new Mesh(new BoxGeometry(w, 0.31, d), ribbon); m.position.set(1, 0.168, 0); parts.push(m); };
  strap(0.09, 2.13); strap(1.53, 0.09);
  const seal = lathe([[0, 0], [0.27, 0], [0.31, 0.03], [0.29, 0.07], [0.22, 0.075], [0.2, 0.055], [0, 0.055]], mat('#a8432f', 0.32, { clearcoat: 0.8 }));
  seal.position.set(1, 0.318, 0); parts.push(seal);
  return group(...parts);
}

export function report() {
  const parts = [];
  const add = (geometry, material, x, y, z) => { const m = new Mesh(geometry, material); m.position.set(x, y, z); parts.push(m); };
  add(new RoundedBoxGeometry(2.3, 0.04, 3, 3, 0.015), mat('#ffffff', 0.85), 0, 0.02, 0);
  for (let i = 0; i < 12; i += 1) add(new BoxGeometry(2.24, 0.016, 2.94), mat(i % 2 ? '#ffffff' : '#eeeee8', 0.9), 0, 0.05 + i * 0.018, 0);
  add(new RoundedBoxGeometry(2.3, 0.04, 3, 3, 0.015), mat('#fdfdf9', 0.8), 0, 0.285, 0);
  add(new RoundedBoxGeometry(0.34, 0.32, 3.02, 3, 0.03), mat('#153e8a', 0.75), -1.04, 0.155, 0);
  return group(...parts);
}

// Round wax seal, facing forward
export function seal() {
  const wax = lathe([[0, 0], [0.27, 0], [0.31, 0.03], [0.29, 0.07], [0.22, 0.075], [0.2, 0.055], [0, 0.055]], mat('#b03a28', 0.32, { clearcoat: 0.8 }));
  wax.rotation.x = Q;
  return group(wax);
}
