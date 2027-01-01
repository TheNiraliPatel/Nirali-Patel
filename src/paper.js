// Printed paper and small helpers shared by the scenes on the Services page
import { CanvasTexture, MeshPhysicalMaterial, SRGBColorSpace } from 'three';

export const W = 2, H = 2.83; // page
export const INK = '#151d2e', SOFT = '#36405a', LINE = '#c3ccdb';

export const paint = (width, height, draw) => {
  const c = Object.assign(document.createElement('canvas'), { width, height });
  draw(c.getContext('2d'), width, height);
  const texture = new CanvasTexture(c);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
};
export const serif = (size) => `400 ${size}px "Young Serif", Georgia, serif`;
export const sans = (size, weight = 400) => `${weight} ${size}px "Instrument Sans", "Segoe UI", sans-serif`;

// The largest heading that still fits the line
export const heading = (x, text, size, width, left, y) => {
  x.font = serif(size);
  x.font = serif(Math.min(size, (size * width) / x.measureText(text).width));
  x.fillStyle = INK; x.fillText(text, left, y);
};

export const sheet = ({ title, sub, rows = [], color, blank, curve, holes, draw }) => paint(720, 1019, (x) => {
  x.scale(0.72, 0.72);
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, 1000, 1415);
  if (color) { x.fillStyle = color; x.fillRect(150, 150, 120, 20); }
  heading(x, title, 124, 750, 146, 290);
  x.fillStyle = SOFT; x.font = sans(58, 500); x.fillText(sub, 150, 380);
  x.strokeStyle = LINE; x.lineWidth = 5;
  const line = (y) => { x.beginPath(); x.moveTo(150, y); x.lineTo(900, y); x.stroke(); };
  line(450);
  rows.forEach((row, i) => {
    const y = 450 + (i + 1) * 148;
    const [code, name] = row.includes('|') ? row.split('|') : ['', row];
    x.fillStyle = SOFT; x.font = sans(52, 500); x.fillText(code, 150, y - 42);
    x.fillStyle = blank ? SOFT : INK; x.font = sans(60, 500); x.fillText(name, code ? 430 : 150, y - 42);
    line(y);
  });
  if (curve) { // test and reference product over time
    const draw = (peak, colour, width) => {
      x.strokeStyle = colour; x.lineWidth = width; x.beginPath(); x.moveTo(170, 1000);
      x.bezierCurveTo(290, 980, 300, 1000 - peak, 400, 1000 - peak); x.bezierCurveTo(540, 1000 - peak, 600, 960, 890, 975); x.stroke();
    };
    x.strokeStyle = SOFT; x.lineWidth = 6; x.beginPath(); x.moveTo(150, 540); x.lineTo(150, 1010); x.lineTo(900, 1010); x.stroke();
    draw(400, '#153e8a', 16); draw(360, '#f2b632', 16);
    x.font = sans(52, 500);
    [['#153e8a', 'Test product', 150], ['#f2b632', 'Reference', 540]].forEach(([colour, text, at]) => {
      x.fillStyle = colour; x.fillRect(at, 1086, 44, 14); x.fillStyle = INK; x.fillText(text, at + 62, 1108);
    });
  }
  draw?.(x);
  if (holes) for (const y of [435, 980]) { x.fillStyle = '#d5dcea'; x.beginPath(); x.arc(62, y, 20, 0, 7); x.fill(); }
});

export const divider = ({ title, color }) => paint(600, 849, (x) => {
  x.fillStyle = color; x.fillRect(0, 0, 600, 849);
  heading(x, title, 84, 430, 56, 770);
});

export const label = (width, height, lines, turned) => paint(width, height, (x) => {
  x.fillStyle = '#fcfdfe'; x.fillRect(0, 0, width, height);
  x.fillStyle = INK; x.textAlign = 'center'; x.textBaseline = 'middle'; x.translate(width / 2, height / 2);
  if (turned) x.rotate(-Math.PI / 2);
  lines.forEach(([text, font, y]) => { x.font = font; x.fillText(text, 0, y); });
});

export const mat = (color, roughness, extra) => new MeshPhysicalMaterial({ color, roughness, ...extra });
export const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
export const clamp = (n) => Math.min(1, Math.max(0, n));
export const mix = (a, b, t) => a + (b - a) * t;
export const part = (p, from, to) => ease(clamp((p - from) / (to - from))); // one move inside the scroll
