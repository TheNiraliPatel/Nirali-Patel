// The live 3D on the site: objects around the homepage dossier, and the molecule.
// Bundled into ../scene.js (see src/README.md). Nothing here loops: it draws only when something moves.
import {
  DirectionalLight, Group, Mesh, NeutralToneMapping, PerspectiveCamera, PlaneGeometry, PMREMGenerator,
  Scene, ShadowMaterial, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import * as models from './objects.js';
import { dossierFile } from './dossier.js';
import { impurityCheck, masterFiles, queryReply, safetyReport } from './stories.js';

const FAR = 1800; // camera distance in page pixels, so 1 unit = 1 pixel at depth 0

function stage(canvas) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.toneMapping = NeutralToneMapping;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new Scene();
  const light = new PMREMGenerator(renderer);
  scene.environment = light.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.75;
  light.dispose();
  const key = new DirectionalLight('#fff4e0', 2.4);
  key.position.set(-500, 700, 900);
  scene.add(key);
  const camera = new PerspectiveCamera(30, 1, 100, 4000);
  camera.position.z = FAR;
  const resize = (width, height) => {
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = (2 * Math.atan(height / 2 / FAR) * 180) / Math.PI;
    camera.updateProjectionMatrix();
  };
  // Everything the scene needs goes to the graphics card in small pieces, so scrolling does not stop for it
  const prepare = async () => {
    await renderer.compileAsync(scene, camera);
    const maps = new Set();
    scene.traverse((o) => { if (o.material?.map) maps.add(o.material.map); });
    for (const map of maps) {
      await new Promise(requestAnimationFrame);
      renderer.initTexture(map);
    }
  };
  return { renderer, scene, key, resize, prepare, draw: () => renderer.render(scene, camera) };
}

/* Homepage. `from`: loose, around the dossier. `to`: standing with the finished file. `row`: small screens.
   Positions are pixels from the centre of the dossier; `to` starts at one of its corners. */
const cast = [
  { make: 'bottle', size: 142, from: [-292, 66, 60], turn: [0.35, -0.9, 0.34], to: [-1, 1, -22, -66], rest: [0.06, 0.35, 0], row: -0.4 },
  { make: 'stamp', size: 118, from: [-306, -322, 20], turn: [0.6, 0.4, 0.5], to: [1, -1, -196, -58], rest: [0.12, 0, 0], row: -0.16 },
  { make: 'capsule', size: 96, from: [98, -318, 120], turn: [0.2, 0.3, -0.9], to: [-1, -1, 72, -19], rest: [0.1, 0.2, 1.57], row: 0.04, low: 26 },
  { make: 'vial', size: 108, from: [292, -214, 80], turn: [-0.3, 0.5, -0.36], to: [1, -1, -112, -53], rest: [0.08, 0.2, 0], row: 0.22 },
  { make: 'blister', size: 132, from: [318, 122, 120], turn: [0.5, -0.7, -0.4], to: [1, -1, -292, -72], rest: [-0.06, 0.3, 0.09], row: 0.42 },
  { make: 'tablet', size: 58, from: [-34, 372, 90], turn: [1.2, 0.2, 0.4], to: [-1, -1, 154, -10], rest: [0.16, 0, 0], row: null },
];

const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const clamp = (n) => Math.min(1, Math.max(0, n));
const mix = (a, b, t) => a + (b - a) * t;

export function hero(canvas, dossier) {
  const view = stage(canvas);
  const { renderer, scene, key } = view;
  renderer.shadowMap.enabled = true;
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 6;
  Object.assign(key.shadow.camera, { left: -900, right: 900, top: 900, bottom: -900, near: 10, far: 3000 });

  const world = new Group();
  const wall = new Mesh(new PlaneGeometry(4000, 4000), new ShadowMaterial({ opacity: 0.26 }));
  wall.position.z = -50;
  wall.receiveShadow = true;
  scene.add(world, wall);
  const things = cast.map((item) => {
    const object = models[item.make]();
    world.add(object);
    return { ...item, object };
  });

  let centre, half, fit, pinned;
  function measure(isPinned, scale) {
    pinned = isPinned;
    fit = scale;
    // canvas and dossier share the same positioned parent, the hero
    const { offsetWidth: width, offsetHeight: height, offsetTop: top } = canvas;
    view.resize(width, height);
    half = [dossier.offsetWidth / 2, dossier.offsetHeight / 2];
    const hero = canvas.parentElement;
    centre = [
      dossier.offsetLeft + half[0] - hero.offsetWidth / 2,
      height / 2 - (dossier.offsetTop - top) - half[1],
    ];
    world.position.set(centre[0], centre[1], 0);
    key.target.position.copy(world.position);
    key.position.set(centre[0] - 500, centre[1] + 700, 900);
    key.target.updateMatrixWorld();
  }

  function draw(p, tiltX, tiltY) {
    world.rotation.set(tiltX * 2.2, tiltY * 2.2, 0);
    // the finished file stands close to its background, so shadows get short and light
    const near = ease(clamp((p - 0.4) / 0.5));
    wall.position.z = mix(-50, -14, near);
    wall.material.opacity = mix(0.26, 0.15, near);
    things.forEach((t, i) => {
      const done = ease(clamp((p - 0.12 - i * 0.05) / 0.6));
      const spread = pinned ? [fit, fit] : [Math.min(1, half[0] / 285), 0.62];
      let to, size;
      if (pinned) {
        // the sheet is 56px narrower than the dossier, because of the tabs
        const edge = t.to[0] < 0 ? -half[0] : half[0] - 56;
        to = [edge + t.to[2] * fit, half[1] * t.to[1] + t.to[3] * fit];
        size = t.size * fit;
      } else {
        to = [half[0] * 2 * (t.row ?? 0), half[1] + 164 + (t.low ?? 0)];
        size = t.size * 0.68;
        t.object.visible = t.row !== null;
      }
      const s = size / 2;
      t.object.scale.setScalar(s);
      t.object.position.set(
        mix(t.from[0] * spread[0], to[0], done),
        -mix(t.from[1] * spread[1], to[1], done),
        mix(t.from[2], 30 + i * 4, done) + Math.sin(done * Math.PI) * 140,
      );
      t.object.rotation.set(
        mix(t.turn[0] - p * 0.5 * (1 - done), t.rest[0], done),
        mix(t.turn[1], t.rest[1] + Math.PI * 2 * (i % 2 ? 1 : -1), done),
        mix(t.turn[2], t.rest[2], done),
      );
    });
    view.draw();
  }
  return { measure, draw };
}

// One scene for each service. Services page: `slot` is the empty space beside the text that the scene fills.
// Homepage list: `slot` is the photo's place, and the whole scene is shown `small` in it
const stories = { dossiers: dossierFile, dmf: masterFiles, queries: queryReply, impurities: impurityCheck, safety: safetyReport };

export async function story(canvas, slot, name, small) {
  await Promise.all(['400 40px "Young Serif"', '400 40px "Instrument Sans"', '500 40px "Instrument Sans"'].map((font) => document.fonts.load(font)));
  const view = stage(canvas);
  const { renderer, scene, key } = view;
  renderer.shadowMap.enabled = true;
  key.castShadow = true;
  key.shadow.mapSize.setScalar(small ? 1024 : 2048);
  key.shadow.radius = 5;
  key.shadow.normalBias = 1.5;
  Object.assign(key.shadow.camera, { left: -800, right: 800, top: 800, bottom: -800, near: 10, far: 3000 });
  const model = stories[name]();
  const table = new Mesh(new PlaneGeometry(40, 40), new ShadowMaterial({ opacity: 0.2, color: '#06102c' }));
  const { floor } = model.userData; // most scenes lie on the table, the safety report stands on it
  if (floor === undefined) table.position.z = -0.01;
  else { table.rotation.x = -Math.PI / 2; table.position.y = floor; }
  table.receiveShadow = true;
  model.add(table);
  scene.add(model);
  await view.prepare();

  let space;
  return {
    measure() {
      const box = canvas.getBoundingClientRect(), at = slot.getBoundingClientRect();
      view.resize(box.width, box.height);
      space = {
        x: at.left + at.width / 2 - box.left - box.width / 2, y: box.top + box.height / 2 - at.top - at.height / 2,
        width: at.width, height: at.height, narrow: !small && at.width < 560,
      };
      key.position.set(space.x - 500, space.y + 700, 1100);
      key.target.position.set(space.x, space.y, 0);
      key.target.updateMatrixWorld();
    },
    // returns the number of the list item that is being shown, 0 for none
    draw(p) {
      const step = model.userData.draw(p, space);
      view.draw();
      return step;
    },
    rest: () => view.resize(1, 1), // off screen: give the picture memory back
  };
}

export function molecule(canvas) {
  const view = stage(canvas);
  const object = models.molecule();
  view.scene.add(object);
  let x = -0.42, y = 0.5, dx = 0, dy = 0, held = null, frame = 0;

  function draw() {
    object.rotation.set(x, y, 0.12);
    view.draw();
  }
  function settle() {
    dx *= 0.94; dy *= 0.94;
    x = Math.max(-1.3, Math.min(1.3, x + dx)); y += dy;
    draw();
    frame = !held && Math.abs(dx) + Math.abs(dy) > 0.0004 ? requestAnimationFrame(settle) : 0;
  }
  new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w) return;
    view.resize(w, h);
    object.scale.setScalar(Math.min(w / 8.2, h / 6.4));
    draw();
  }).observe(canvas);

  canvas.addEventListener('pointerdown', (e) => { held = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (!held) return;
    dy = (e.clientX - held[0]) * 0.009; dx = (e.clientY - held[1]) * 0.009;
    held = [e.clientX, e.clientY];
    x = Math.max(-1.3, Math.min(1.3, x + dx)); y += dy;
    draw();
  });
  const release = () => { if (held) { held = null; if (!frame) settle(); } };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  // turns a little as the page scrolls past
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let last = scrollY;
    addEventListener('scroll', () => {
      const box = canvas.getBoundingClientRect();
      const moved = scrollY - last;
      last = scrollY;
      if (box.bottom < 0 || box.top > innerHeight || held) return;
      y += moved * 0.0022;
      requestAnimationFrame(draw);
    }, { passive: true });
  }
}
