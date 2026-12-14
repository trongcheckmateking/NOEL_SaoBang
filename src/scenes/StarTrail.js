import { Settings, Timing, Tracks } from "../config.js";
import { pulse, sample, smooth } from "../math.js";
import { Sprite } from "../graphics/SpriteAtlas.js";

export class StarTrail {
  constructor(renderer, sprites, path, random) {
    this.renderer = renderer;
    this.sprites = sprites;
    this.path = path;
    this.point = {};
    this.dust = Array.from({ length: Settings.trailCount }, () => ({
      offset: random.next(),
      dx: random.centered(),
      dy: random.centered(),
      size: random.next(),
      light: random.next(),
    }));
  }

  draw(time) {
    const travel = smooth(7.4, 7.65, time) * (1 - smooth(15.65, 15.94, time));
    if (travel > 0.001) this.drawDust(time, travel);

    this.path.position(time, this.point);
    const { x, y } = this.point;
    const sparkle = 0.5 + 0.5 * Math.sin(time * 2.64);
    if (time < 15.72) {
      const size = sample(time, Tracks.starSize);
      const star = 0.059 * travel * (1 - 0.47 * smooth(10.7, 11.39, time));
      this.sprites.flare(x, y, size, 0.757 + 0.093 * sparkle, false, star);
      this.sprites.add(Sprite.SOFT, x, y, size * 0.94, 0.0032, 0.65, 1, 0.87, 0.75);
    } else {
      const flash = pulse(time, 15.992, 0.238);
      const fade = smooth(Timing.ribbonEnd, 16.34, time);
      const size = 0.198 + 0.368 * flash + 0.052 * fade + 0.036 * sparkle;
      const light = 0.85 + 0.246 * flash - 0.437 * fade;
      this.sprites.flare(x, y, size, light, false, 0.07 * fade);
      this.sprites.glow(x, y, 0.37, 0.21 * flash + 0.104, 1, 0.764, 0.379);
      this.sprites.add(Sprite.SOFT, x, y, 0.321 + 0.1 * flash, 0.0043, 0.437, 1, 0.855, 0.585);
    }
    this.sprites.flush();
  }

  drawDust(time, travel) {
    const span = 0.334 + 0.216 * smooth(8.1, 9.46, time) - 0.29 * smooth(10.67, 11.3, time);
    const power = 0.334 + 0.343 * smooth(8.24, 9.72, time) - 0.53 * smooth(11.2, 12, time);
    const width = 0.012 + 0.05 * smooth(8, 9.83, time) - 0.04 * smooth(10.4, 11.55, time);
    const scale = Math.max(1, 580 / this.renderer.unit);

    for (const particle of this.dust) {
      // Hạt càng cũ càng nằm xa ngôi sao và mờ dần.
      const age = (particle.offset + time * 1.35) % 1;
      const past = time - age * span;
      if (past < 7.45) continue;
      this.path.position(past, this.point);
      const x = this.point.x + age * width * particle.dx;
      const y = this.point.y + age * width * particle.dy + age * age * 0.012;
      const light = Math.pow(1 - age, 0.89) * travel * power * 0.89 * (0.27 + 0.73 * particle.light);
      const size = (0.0026 + 0.0038 * particle.size) * scale;
      const green = 0.614 + particle.light * 0.32;
      const blue = 0.437 + 0.45 * particle.size;

      this.sprites.add(Sprite.SOFT, x, y, size, size, light, 1, green, blue);
      if (particle.light > 0.965) {
        this.sprites.add(Sprite.GLINT, x, y, 0.03, 0.03, 0.49 * light, 1, 0.776, 0.68);
      }
    }
  }
}
