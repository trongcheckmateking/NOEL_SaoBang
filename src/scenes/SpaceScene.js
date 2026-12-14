import { Settings, Timing, Tracks } from "../config.js";
import { TAU, pulse, sample, smooth } from "../math.js";
import { ParticleField, ShaderProgram } from "../graphics/ShaderProgram.js";
import { Sprite } from "../graphics/SpriteAtlas.js";
import { Texture } from "../graphics/Renderer.js";
import { galaxyShader, iceShader, motionBlurShader, starFieldShader } from "../shaders/space.js";
import { IceGeometry } from "./IceGeometry.js";

export class SpaceScene {
  constructor(renderer, sprites, random) {
    this.renderer = renderer;
    this.sprites = sprites;
    this.stars = new ParticleField(renderer, starFieldShader, Settings.starCount, () => [
      random.next(), random.next(), random.next(), random.next(),
    ]);

    const ice = new IceGeometry(renderer, random);
    this.snowflake = ice.snowflake();
    this.tunnel = ice.tunnel();
    this.glass = new ShaderProgram(renderer, iceShader);
    this.galaxy = new ParticleField(renderer, galaxyShader, Settings.galaxyCount, i =>
      this.galaxyParticle(i, random),
    );
    this.blur = new ShaderProgram(renderer, motionBlurShader);
  }

  galaxyParticle(index, random) {
    const scattered = random.next() < 0.13;
    const distance = Math.pow(random.next(), 0.86);
    const radius = distance * (1.01 + random.centered() * 0.088);
    const arm = Math.floor(random.next() * 3);
    const z = random.centered() * (0.011 + 0.026 * distance);
    const spiral = arm * TAU / 3 + 4.58 * Math.log(0.178 + radius) * 0.977
      + random.centered() * (0.194 + 0.127 * distance);
    const angle = scattered ? random.next() * TAU : spiral;
    const light = 0.55 + Math.pow(random.next(), 5) * 2;

    return [
      Math.cos(angle) * radius, Math.sin(angle) * radius, z, distance,
      random.next(), index % 13 === 0 ? 1 : 0, light,
    ];
  }

  draw(time) {
    const sway = smooth(1.5, 2, time) * (1 - smooth(3, 3.75, time));
    const x = 0.075 * Math.sin((time - 1.5) * 3.4) * sway;
    const y = 0.5 - 0.068 * Math.sin((time - 1.5) * 2.18) * sway;

    this.renderer.beginLayer();
    this.renderer.drawBackground(0);
    this.drawStars(time);
    if (time < Timing.tunnelEnd) this.drawIce(time, x, y);
    if (time > Timing.galaxyStart) this.drawGalaxy(time);
    this.drawFlare(time, x, y);
    this.sprites.flush();
    this.renderer.endLayer();
    this.drawMotionBlur(time);
  }

  drawStars(time) {
    const { gl } = this.renderer;
    const uniforms = this.stars.bind();
    const zoom = 0.5 * smooth(0.3, 1.65, time)
      + 0.25 * (1 - Math.cos((time - 3.2) * 1.3)) + 0.42 * smooth(6.8, 7.7, time);
    const roll = 1.1 * smooth(0.05, 1.36, time) + 0.7 * smooth(4.2, 6.1, time);
    const streak = smooth(0, 0.57, time) * (1 - 0.75 * smooth(4.3, 6.9, time));
    const angle = 1.25 * (1 - smooth(0.5, 1.4, time)) + 0.51 * smooth(4.6, 5.2, time);

    gl.uniform4f(uniforms.cam, zoom, roll, streak, angle);
    this.stars.draw(time < 0.3 ? Math.floor(this.stars.count / 2) : this.stars.count);
  }

  drawIce(time, x, y) {
    const { gl } = this.renderer;
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.depthFunc(gl.LEQUAL);

    if (time >= Timing.tunnelStart) {
      const uniforms = this.glass.bind(this.tunnel.buffer);
      const zoom = 1 + 25 * Math.pow(1 - smooth(1.23, 1.6, time), 3)
        + 30 * Math.pow(smooth(3.35, 3.8, time), 2);
      const tilt = time * 1.07 + 0.38 * Math.sin(4 * time);
      gl.uniform4f(uniforms.motion, (time - 1.15) * 4.37, tilt, zoom, 1);
      gl.uniform2f(uniforms.centre, x, y);
      gl.uniform1f(uniforms.tunnel, 1);
      gl.drawArrays(gl.TRIANGLES, 0, this.tunnel.count);
    }

    if (time < Timing.snowflakeEnd) {
      gl.clear(gl.DEPTH_BUFFER_BIT);
      const uniforms = this.glass.bind(this.snowflake.buffer);
      const scale = 0.265 / (1 - 0.975 * Math.pow(Math.min(time / 1.466, 1.005), 1.63));
      gl.uniform4f(
        uniforms.motion,
        0.35 * time * time + 0.29 * time,
        0.55 * Math.sin(2.06 * time) * smooth(0, 1, time),
        -0.34 * Math.sin(time * 2.8),
        scale,
      );
      gl.uniform2f(uniforms.centre, 0, 0.5);
      gl.uniform1f(uniforms.tunnel, 0);
      gl.drawArrays(gl.TRIANGLES, 0, this.snowflake.count);
    }

    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
  }

  drawGalaxy(time) {
    const { gl } = this.renderer;
    const tilt = sample(time, Tracks.galaxyTilt);
    const scale = sample(time, Tracks.galaxyScale);
    const height = sample(time, Tracks.galaxyHeight);
    const light = sample(time, Tracks.galaxyLight);
    const uniforms = this.galaxy.bind();
    gl.uniform4f(uniforms.tilt, -0.51 * (time - 5.6) + 1.2, scale, height, tilt);
    gl.uniform2f(uniforms.intensity, light, 1);
    this.galaxy.draw();

    const band = scale * (0.045 + 0.18 * Math.abs(height));
    this.sprites.glow(0, 0.5, 0.38 * scale, 0.64 * light, 1, 0.78, 0.58);
    this.sprites.add(Sprite.SOFT, 0, 0.5, scale * 0.59, band, light * 0.27, 0.87, 0.81, 1, tilt);
    this.sprites.add(
      Sprite.SOFT, 0, 0.5, 0.21 * scale, 0.099 * scale, 0.33 * light, 1, 0.85, 0.59, tilt,
    );
  }

  drawFlare(time, x, y) {
    const size = sample(time, Tracks.flareSize);
    const light = sample(time, Tracks.flareLight);
    const cold = time < 1.73 || (time > 3.66 && time < 4.18) || time > 7.19;
    const halo = 0.42 * pulse(time, 1.47, 0.15)
      + 0.37 * pulse(time, 3.825, 0.31) + 0.43 * pulse(time, 7.43, 0.155);

    this.sprites.flare(x, y, size, light, cold);
    this.sprites.glow(x, y, 1.32, halo, 0.63, 0.819, 1);
    this.sprites.add(Sprite.SOFT, x, y, size * 1.38, 0.005, 0.78 * light, 0.87, 0.94, 1);
    this.sprites.glow(0, 0.5, 0.789, 0.289 * (1 - smooth(0.87, 1.66, time)), 0.54, 0.74, 1);
  }

  drawMotionBlur(time) {
    const { gl, quad } = this.renderer;
    const rush = smooth(0.47, 1.6, time) * (1 - smooth(3.5, 4.55, time));
    gl.disable(gl.BLEND);
    const uniforms = this.blur.bind(quad);
    gl.uniform1i(uniforms.light, Texture.LIGHT);
    gl.uniform3f(uniforms.blur, 0.018 * rush + 0.0017, 0.004 * rush, 0.15 + 0.38 * rush);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.BLEND);
  }
}
