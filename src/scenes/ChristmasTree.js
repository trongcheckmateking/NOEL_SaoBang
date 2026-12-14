import { Settings, Timing, Tracks } from "../config.js";
import { TAU, smooth, sample } from "../math.js";
import { ParticleField } from "../graphics/ShaderProgram.js";
import { Sprite } from "../graphics/SpriteAtlas.js";
import { branchesShader, pineShader, ribbonShader } from "../shaders/tree.js";

// Mỗi hàng lưu vị trí dọc, vị trí ngang và loại đồ trang trí khi nhìn từ trước.
const ORNAMENTS = [
  [0.320,  0.019, Sprite.BELL],
  [0.360, -0.061, Sprite.BAUBLE],
  [0.381,  0.083, Sprite.FLAKE],
  [0.401,  0.005, Sprite.FLAKE],
  [0.421,  0.103, Sprite.BAUBLE],
  [0.430, -0.056, Sprite.BELL],
  [0.471, -0.090, Sprite.BAUBLE],
  [0.491, -0.134, Sprite.BELL],
  [0.490,  0.048, Sprite.FLAKE],
  [0.530,  0.027, Sprite.BAUBLE],
  [0.552, -0.178, Sprite.BAUBLE],
  [0.558, -0.109, Sprite.FLAKE],
  [0.551,  0.139, Sprite.BELL],
  [0.592, -0.174, Sprite.BELL],
  [0.599, -0.092, Sprite.FLAKE],
  [0.621,  0.158, Sprite.BELL],
  [0.635,  0.203, Sprite.BAUBLE],
  [0.634,  0.020, Sprite.BAUBLE],
  [0.689, -0.139, Sprite.FLAKE],
  [0.690, -0.217, Sprite.BAUBLE],
  [0.704,  0.016, Sprite.BELL],
  [0.714,  0.234, Sprite.BELL],
  [0.747, -0.206, Sprite.FLAKE],
  [0.747,  0.232, Sprite.BAUBLE],
  [0.750,  0.017, Sprite.BAUBLE],
  [0.769, -0.154, Sprite.BELL],
  [0.776,  0.186, Sprite.FLAKE],
];

const ICON_SIZE = {
  [Sprite.FLAKE]: 0.031,
  [Sprite.BELL]: 0.028,
  [Sprite.BAUBLE]: 0.022,
};

function pineParticle(index, random) {
  const level = Math.floor(9.98 * (1 - Math.pow(random.next(), 0.7))) / 10;
  const distance = Math.pow(random.next(), 0.49);
  const direction = TAU * random.next();
  const strand = Math.floor(random.next() * 9);
  let angle = direction + 0.087 * Math.sin(8 * direction + strand * 1.5 + level * 8)
    + 0.058 * random.centered();
  const wave = Math.cos(7 * angle + 0.74 * strand + level * 4) * 0.026
    + Math.cos(angle * 14 + strand * 3.1) * 0.016;
  let y = 0.725 - level * 0.566 + 0.071 * distance + 0.044 * Math.sin(distance * Math.PI)
    + wave * distance * 0.48 + random.centered() * (0.009 + random.next() * 0.021);
  let radius = (0.295 - 0.288 * level) * distance
    * (1 + 0.061 * Math.cos(angle * 8 + level * 16) + random.centered() * 0.064);

  // Rải thêm hạt vào khoảng trống giữa các tầng.
  if (index % 7 === 0) {
    y = 0.207 + random.next() * 0.594;
    radius = (y - 0.184) * (0.04 + random.next() * 0.4);
    angle = TAU * random.next();
  }

  const color = random.next();
  const brightness = random.next();
  return [
    Math.cos(angle) * radius, y, Math.sin(angle) * radius, level,
    brightness, color, random.next() * TAU, index % 24 === 0 ? 1 : 0,
  ];
}

function branchParticle(random) {
  const level = Math.floor(9 * (1 - Math.pow(random.next(), 0.693))) / 9;
  const distance = 0.535 + 0.445 * random.next();
  const angle = random.next() * TAU;
  const radius = (0.29 - 0.288 * level) * distance;
  const y = 0.796 - 0.618 * level + random.centered() * 0.007
    - 0.083 * Math.pow(1 - distance, 1.32);
  return [angle, radius, y, level, random.next(), random.next(), random.next(), random.next()];
}

export class ChristmasTree {
  constructor(renderer, sprites, path, random) {
    this.renderer = renderer;
    this.sprites = sprites;
    this.path = path;
    this.point = {};

    this.pine = new ParticleField(renderer, pineShader, Settings.pineCount, i =>
      pineParticle(i, random),
    );
    this.branches = new ParticleField(renderer, branchesShader, Settings.branchCount, () =>
      branchParticle(random),
    );
    this.ribbon = new ParticleField(renderer, ribbonShader, Settings.ribbonCount, i => {
      const dust = i >= Settings.ribbonCore;
      const turns = (dust ? random.next() : i / Settings.ribbonCore) * Settings.ribbonTurns;
      return [
        turns, path.radius(turns), dust ? 0.0055 * random.centered() : 0, random.next(),
        dust ? 0.009 * random.centered() : 0, random.next(), dust ? 1 : 0,
      ];
    });
  }

  decorate(random) {
    this.ornaments = ORNAMENTS.map(([y, x, icon], i) => {
      const radius = Math.max(Math.abs(x), 0.482 * (y - 0.164));
      return {
        radius, y, icon,
        phase: Math.acos(x / radius) * (i % 4 === 0 ? -1 : 1),
        start: Timing.ornamentsStart + random.next() * 3.59,
        variation: random.next(),
      };
    });

    this.twinkles = Array.from({ length: 186 }, () => {
      const y = 0.24 + random.next() * 0.58;
      return {
        y,
        radius: (y - 0.16) * (0.15 + 0.32 * random.next()),
        phase: TAU * random.next(),
        size: 0.015 + 0.071 * random.next(),
        speed: 2.17 + random.next() * 5.3,
      };
    });
  }

  draw(time) {
    if (time < Timing.treeStart) return;
    const turns = sample(time, Tracks.ribbonTurns);
    const scale = this.path.scale(time);
    this.drawFoliage(time, turns, scale);
    this.drawTwinkles(time, turns, scale);
    this.drawRibbon(time, turns, scale);
    this.drawOrnaments(time);
    this.sprites.flush();
  }

  drawFoliage(time, turns, scale) {
    const { gl } = this.renderer;
    const fade = smooth(Timing.treeStart, 11.5, time);
    gl.uniform3f(this.pine.bind().growth, 0.758 - turns * 0.109, fade, scale);
    this.pine.draw();
    gl.uniform3f(this.branches.bind().state, 0.751 - turns * 0.109, fade, scale);
    this.branches.draw();

    for (let i = 0; i < 9; i++) {
      const y = 0.799 - i * 0.066;
      const alpha = fade * smooth(0.85 - y, 0.96 - y, 0.16 + turns * 0.111);
      const width = 0.75 * (y - 0.14) * 1.57 * scale;
      this.sprites.add(Sprite.SOFT, 0, y - 0.03, width, 0.163, 0.079 * alpha, 1, 0.36, 0.513);
    }
  }

  drawTwinkles(time, turns, scale) {
    for (const { y, radius, phase, size, speed } of this.twinkles) {
      if (y < 0.831 - turns * 0.113) continue;
      const angle = time * 0.17 + phase + this.renderer.rotation;
      const light = Math.pow(0.5 + 0.5 * Math.sin(phase * 38 + time * speed), 7);
      const x = radius * Math.cos(angle) * scale;
      const height = y + 0.137 * radius * Math.sin(angle);
      this.sprites.add(Sprite.GLINT, x, height, size, size, light * 0.692, 1, 0.89, 0.86);
      this.sprites.glow(x, height, 0.061, light * 0.16, 1, 0.616, 0.684);
    }
  }

  drawRibbon(time, turns, scale) {
    const samples = 580;
    for (let i = 0; i < samples; i++) {
      const progress = (i / samples) * Settings.ribbonTurns;
      if (progress > turns) break;
      this.path.spiral(progress, scale, this.point);
      const { x, y, radius, depth } = this.point;
      const light = 0.03 + 0.97 * smooth(-0.36, 0.3, depth);
      const outer = light * Math.min(1, radius * 6.08) * 0.263;
      const inner = light * Math.min(1, radius * 6.61) * 0.272;
      this.sprites.glow(x, y, 0.051, outer, 1, 0.72, 0.423);
      this.sprites.glow(x, y, 0.023, inner, 1, 0.828, 0.53);
    }
    this.sprites.flush();

    const { gl } = this.renderer;
    gl.uniform3f(this.ribbon.bind().progress, turns, scale, smooth(11.1, 11.35, time));
    this.ribbon.draw();
  }

  drawOrnaments(time) {
    for (const { y, radius, icon, phase, start, variation } of this.ornaments) {
      const fade = smooth(start - 0.37, start + 0.38, time);
      if (fade <= 0.001) continue;

      const angle = phase + this.renderer.rotation + (time - 20.78) * 0.132;
      const size = ICON_SIZE[icon] * (0.81 + 0.21 * Math.sin(angle) + 0.16 * variation);
      const x = radius * Math.cos(angle);
      const height = y + 0.005 * Math.sin(time * 1.9 + variation * 53) + 0.25 * (1 - fade) * 0.038;
      const light = fade * (0.646 + 0.191 * Math.sin(angle));
      const tilt = 0.155 * Math.cos(time * 1.6 + variation * 27);
      const green = icon === Sprite.BAUBLE ? 0.29 : 0.775;
      this.sprites.add(icon, x, height, size, size, light, 1, 0.918, 0.935, tilt);
      this.sprites.glow(x, height, size * 2.12, light * 0.183, 1, green, 0.51);
    }
  }
}
