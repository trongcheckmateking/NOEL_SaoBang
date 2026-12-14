import { Settings, Timing, Tracks } from "../config.js";
import { TAU, sample, smooth } from "../math.js";
import { ParticleField } from "../graphics/ShaderProgram.js";
import { Sprite } from "../graphics/SpriteAtlas.js";
import { rippleShader } from "../shaders/tree.js";
import { ChristmasTree } from "./ChristmasTree.js";
import { StarPath } from "./StarPath.js";
import { StarTrail } from "./StarTrail.js";

export class LakeScene {
  constructor(renderer, sprites, random) {
    this.renderer = renderer;
    this.sprites = sprites;
    this.path = new StarPath(renderer);
    this.tree = new ChristmasTree(renderer, sprites, this.path, random);
    this.ripples = new ParticleField(renderer, rippleShader, Settings.rippleCount, i => [
      random.next() * TAU, random.centered() * 0.006,
      random.next(), random.next(), i % 4, random.next(),
    ]);
    this.tree.decorate(random);

    const seed = () => ({
      u: random.next(), v: random.next(), size: random.next(), phase: random.next(),
    });
    this.glints = Array.from({ length: 181 }, seed);
    this.snow = Array.from({ length: 137 }, seed);
    this.star = new StarTrail(renderer, sprites, this.path, random);
  }

  draw(time) {
    // Vẽ cây và sao vào lớp riêng để mặt hồ phản chiếu đúng hai đối tượng này.
    this.renderer.beginLayer();
    this.tree.draw(time);
    this.star.draw(time);
    this.renderer.endLayer();

    this.renderer.drawBackground(smooth(7.382, 7.637, time));
    if (time >= Timing.rippleStart) this.drawRipples(time);
    this.drawSnow(time);
    this.drawMeteor(time);
    this.sprites.flush();

    if (time < 7.824) {
      const fade = 1 - smooth(Timing.lakeStart, 7.722, time);
      this.sprites.flare(0, 0.5, 0.731 * fade, 0.84 * fade, true);
      this.sprites.glow(0, 0.5, 1.32, 0.396 * fade, 0.63, 0.819, 1);
      this.sprites.flush();
    }
  }

  drawRipples(time) {
    const { gl } = this.renderer;
    const light = smooth(Timing.rippleStart, 9.88, time) * (0.78 - 0.11 * smooth(12.17, 15.7, time));
    const offset = -0.104 * (1 - smooth(10.1, 11.17, time)) * this.path.fit;
    gl.uniform4f(
      this.ripples.bind().swell,
      light, sample(time, Tracks.rippleScale), offset, sample(time, Tracks.rippleCount),
    );
    this.ripples.draw();
  }

  drawSnow(time) {
    const { width, height } = this.renderer;
    for (const { u, v, size, phase } of this.glints) {
      const x = (u - 0.5) * width;
      const y = 0.495 + (v - 0.5) * height * 0.918;
      const twinkle = 0.096 + 0.584 * Math.pow(0.5 + 0.5 * Math.sin(1.912 * time + phase * 54), 9);
      const radius = 0.014 + 0.055 * size * size;
      const light = twinkle * (0.31 + 0.63 * phase);
      this.sprites.add(Sprite.GLINT, x, y, radius, radius, light, 0.813, 0.827, 1);
    }

    for (const { u, v, size, phase } of this.snow) {
      const x = (u - 0.5) * width + 0.027 * Math.cos(time * 0.36 + u * 45)
        + 0.012 * Math.sin(time * 0.44 + phase * 44);
      const y = 0.5 + (((v + time * (0.011 + 0.049 * size)) % 1) - 0.5) * (height + 0.076);
      const radius = 0.003 + 0.029 * size * size * size;
      this.sprites.add(Sprite.SNOW, x, y, radius, radius, 0.05 + 0.104 * phase, 0.924, 0.87, 0.942);
    }
  }

  drawMeteor(time) {
    const age = (time - Timing.meteorStart + 18) % 9;
    if (time <= Timing.meteorStart || age >= 1.367) return;

    const x = this.renderer.width * (0.479 - age * 0.295);
    const y = 0.208 + age * 0.214;
    const alpha = smooth(0, 0.28, age) * (1 - smooth(0.62, 1.367, age));
    this.sprites.add(
      Sprite.SOFT, x + 0.066, y - 0.024, 0.31, 0.0026, 0.46 * alpha, 0.68, 0.83, 1, -0.379,
    );
    this.sprites.add(Sprite.GLINT, x, y, 0.029, 0.026, 0.45 * alpha, 0.831, 0.904, 1);
  }
}
