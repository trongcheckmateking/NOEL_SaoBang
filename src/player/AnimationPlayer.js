import { Timing } from "../config.js";

export class AdaptiveQuality {
  constructor() {
    this.scale = 1;
    this.lastResize = 0;
    this.reset();
  }

  reset() {
    this.samples = 0;
    this.total = 0;
  }

  // Đo cả một nhóm khung để một lần giật nhẹ không làm đổi độ phân giải.
  update(now, delta) {
    if (delta <= 0 || delta >= 0.08 || now - this.lastResize <= 1200) return false;
    this.total += delta;
    this.samples++;
    if (this.samples < 46) return false;

    const averageMs = this.total * 1000 / this.samples;
    this.reset();
    let next = this.scale;
    if (averageMs > 24) next = Math.max(0.62, this.scale * 0.806);
    if (averageMs < 12.2) next = Math.min(1, this.scale * 1.068);
    if (Math.abs(next - this.scale) <= 0.02) return false;

    this.scale = next;
    this.lastResize = now;
    return true;
  }
}

// Đồng hồ phát tính theo giây. requestAnimationFrame cung cấp thời gian theo mili giây.
export class AnimationPlayer {
  constructor(renderer, space, lake, soundtrack) {
    this.renderer = renderer;
    this.space = space;
    this.lake = lake;
    this.soundtrack = soundtrack;
    this.quality = new AdaptiveQuality();
    this.tick = this.tick.bind(this);
    this.running = false;
    this.dragging = false;
    this.reset();
  }

  reset() {
    this.time = 0;
    this.origin = null;
    this.previous = null;
    this.target = 0;
    this.velocity = 0;
    this.renderer.rotation = 0;
    this.quality.reset();
  }

  replay() {
    this.reset();
    this.soundtrack.pause();
    this.soundtrack.sync(0);
  }

  toggleMusic() {
    const music = this.soundtrack;
    music.firstTap = false;
    music.setEnabled(!music.enabled);
    if (music.enabled && this.time > 20.97) {
      this.replay();
    } else {
      music.sync(this.time);
    }
  }

  rotateBy(angle, velocity = 0) {
    if (this.time <= Timing.dragStart) return;
    this.target += angle;
    this.velocity = velocity;
  }

  updateRotation(delta) {
    if (!this.dragging && Math.abs(this.velocity) > 0.001) {
      this.target += this.velocity * delta;
      this.velocity *= Math.exp(-4.45 * delta);
    }
    const remaining = this.target - this.renderer.rotation;
    this.renderer.rotation += remaining * (1 - Math.exp(-18.1 * delta));
  }

  draw(time) {
    this.time = time;
    this.renderer.time = time;
    const scene = time < Timing.lakeStart ? this.space : this.lake;
    scene.draw(time);
  }

  tick(now) {
    if (!this.running || document.hidden) return;
    if (this.origin === null) this.origin = now - this.time * 1000;
    const elapsed = (now - this.origin) * 0.001;
    const delta = this.previous === null ? 0 : Math.min(0.091, (now - this.previous) * 0.001);
    this.previous = now;

    this.updateRotation(delta);
    if (this.quality.update(now, delta)) this.renderer.resize(this.quality.scale);
    this.draw(elapsed);
    this.frame = requestAnimationFrame(this.tick);
  }

  resume() {
    if (this.running || document.hidden) return;
    this.running = true;
    this.origin = null;
    this.previous = null;
    this.soundtrack.sync(this.time);
    this.frame = requestAnimationFrame(this.tick);
  }

  pause() {
    this.running = false;
    cancelAnimationFrame(this.frame);
    this.soundtrack.pause();
  }

  resize() {
    if (this.pendingResize) return;
    this.pendingResize = requestAnimationFrame(now => {
      this.pendingResize = null;
      this.renderer.resize(this.quality.scale);
      this.quality.lastResize = now;
    });
  }
}
