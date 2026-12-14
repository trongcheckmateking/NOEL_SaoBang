import { Settings, Timing, Tracks } from "../config.js";
import { TAU, sample, smooth } from "../math.js";

// Dùng chung quỹ đạo cho ngôi sao, dây sáng và lớp hào quang của cây.
export class StarPath {
  constructor(renderer) {
    this.renderer = renderer;
  }

  get fit() {
    return Math.min(1, (this.renderer.width - 0.129) / 0.91);
  }

  scale(time) {
    const initial = 0.405 * this.fit / Settings.baseRadius;
    return 1 + (initial - 1) * (1 - smooth(Timing.ribbonStart, 16.43, time));
  }

  radius(turns) {
    const remaining = Math.max(0, 1 - turns / Settings.ribbonTurns);
    return Settings.baseRadius * Math.pow(remaining, 0.86);
  }

  // Ghi vào đối tượng dùng lại vì mỗi khung hình có hơn một nghìn điểm đuôi sao.
  spiral(turns, scale, out) {
    const radius = this.radius(turns) * scale;
    const angle = turns * TAU + this.renderer.rotation;
    out.radius = radius;
    out.depth = Math.sin(angle);
    out.x = radius * Math.cos(angle);
    out.y = 0.805 - 0.113 * turns + 0.156 * radius * out.depth;
  }

  position(time, out) {
    if (time < Timing.ribbonStart) {
      out.x = sample(time, Tracks.starX) * this.fit;
      out.y = sample(time, Tracks.starY);
    } else if (time < Timing.ribbonEnd) {
      this.spiral(sample(time, Tracks.ribbonTurns), this.scale(time), out);
    } else {
      out.x = 0;
      out.y = 0.196 - 0.045 * smooth(Timing.ribbonEnd, 15.965, time);
    }
  }
}
