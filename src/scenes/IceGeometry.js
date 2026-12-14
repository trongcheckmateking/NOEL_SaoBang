import { TAU, mix } from "../math.js";

// Các nhánh bông tuyết và mảnh băng đều ghép từ mặt tam giác.
export class IceGeometry {
  constructor(renderer, random) {
    this.renderer = renderer;
    this.random = random;
    this.vertices = [];
  }

  triangle(p, q, r, tint, depth = 0) {
    const u = q.map((value, i) => value - p[i]);
    const v = r.map((value, i) => value - p[i]);
    const cross = [
      u[1] * v[2] - v[1] * u[2],
      u[2] * v[0] - u[0] * v[2],
      u[0] * v[1] - u[1] * v[0],
    ];
    const length = Math.hypot(...cross) || 1;
    const normal = cross.map(value => value / length);
    for (const point of [p, q, r]) {
      this.vertices.push(...point, ...normal, tint, depth);
    }
  }

  upload() {
    const buffer = this.renderer.createBuffer(this.vertices);
    const count = this.vertices.length / 8;
    this.vertices.length = 0;
    return { buffer, count };
  }

  // Nối ba tiết diện lục giác để tạo một nhánh có gốc, thân và chóp.
  beam(x1, y1, x2, y2, radius, z, blunt = false) {
    const length = Math.hypot(x2 - x1, y2 - y1);
    const nx = -(y2 - y1) / length;
    const ny = (x2 - x1) / length;
    const ring = (distance, scale) => Array.from({ length: 6 }, (_, i) => {
      const angle = Math.PI * i / 3;
      return [
        mix(x1, x2, distance) + nx * radius * scale * Math.sin(angle),
        mix(y1, y2, distance) + ny * radius * scale * Math.sin(angle),
        z + radius * scale * Math.cos(angle) * 0.84,
      ];
    });

    const base = ring(0, 0.61);
    const middle = ring(blunt ? 0.93 : 0.73, 1);
    const tip = ring(1, blunt ? 0.71 : 0.001);
    for (let i = 0; i < 6; i++) {
      const next = (i + 1) % 6;
      for (const [a, b] of [[base, middle], [middle, tip]]) {
        const tint = this.random.next();
        this.triangle(a[i], a[next], b[next], tint);
        this.triangle(a[i], b[next], b[i], tint * 0.69 + this.random.next() * 0.31);
      }
    }
  }

  snowflake() {
    const twigs = [
      [0.25, 0.274, 0.043],
      [0.405, 0.345, 0.055],
      [0.56, 0.319, 0.055],
      [0.713, 0.235, 0.044],
      [0.835, 0.121, 0.031],
    ];

    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const arm = (x, y, u, v, radius, z, blunt) => this.beam(
        x * cos + y * sin, x * sin - y * cos,
        u * cos + v * sin, u * sin - v * cos,
        radius, z, blunt,
      );

      arm(0, 0.135, 0, 1, 0.064, 0.02);
      arm(0, 0.178, 0, 0.92, 0.013, 0.08);
      arm(0, 0.179, 0.155, 0.0895, 0.057, 0.06, true);
      arm(0, 0.14, 0.121, 0.07, 0.012, 0.102, true);

      for (const side of [-1, 1]) {
        for (const [y, length, radius] of twigs) {
          arm(0, y, side * length * 0.82, y + length * 0.584, radius, 0.013);
          if (length > 0.28) {
            const x = side * length * 0.48;
            const base = y + length * 0.34;
            arm(x, base, x, base + 0.138, radius * 0.48, 0.011);
          }
        }
        arm(0.126 * side, 0.08, 0.355 * side, 0.616, 0.042, -0.018);
        arm(0.252 * side, 0.439, 0.409 * side, 0.521, 0.031, -0.015);
        arm(0.255 * side, 0.441, 0.252 * side, 0.591, 0.034, -0.015);
      }
    }
    return this.upload();
  }

  tunnel() {
    const { random } = this;
    for (let i = 0; i < 1150; i++) {
      const angle = random.next() * TAU;
      const radius = 0.67 + random.next() * 0.56;
      const z = random.next() * 8.4;
      const tipRadius = 0.25 + random.next() * 0.64;
      const tilt = angle + random.centered() * 0.2;
      const tip = [
        Math.cos(tilt) * tipRadius,
        Math.sin(tilt) * tipRadius,
        z - 0.28 - random.next() * 1.05,
      ];
      const base = Array.from({ length: 5 }, (_, j) => {
        const phase = 2 * j * Math.PI / 5;
        const theta = angle + Math.sin(phase) * 0.36;
        const r = radius + Math.cos(phase) * 0.28;
        return [Math.cos(theta) * r, Math.sin(theta) * r, z + random.centered() * 0.33];
      });
      for (let j = 0; j < 5; j++) {
        this.triangle(base[j], base[(j + 1) % 5], tip, random.next(), z);
      }
    }
    return this.upload();
  }
}
