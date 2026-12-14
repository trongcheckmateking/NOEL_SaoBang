import { ShaderProgram } from "./ShaderProgram.js";
import { Sprite, SpriteAtlas } from "./SpriteAtlas.js";
import { Texture } from "./Renderer.js";
import { spriteShader } from "../shaders/common.js";

// Một hình chữ nhật gồm hai tam giác. Mỗi đỉnh chứa x, y, u, v, r, g, b.
const CORNER_X = [-1, 1, -1, -1, 1, 1];
const CORNER_Y = [-1, -1, 1, 1, -1, 1];
const FLOATS_PER_VERTEX = 7;
const WARM = [1, 0.869, 0.696];
const COLD = [0.68, 0.838, 1];

export class SpriteBatch {
  constructor(renderer) {
    this.gl = renderer.gl;
    this.program = new ShaderProgram(renderer, spriteShader);
    this.data = new Float32Array(5000 * 6 * FLOATS_PER_VERTEX);
    this.buffer = renderer.createBuffer(this.data, true);
    this.used = 0;
    new SpriteAtlas(renderer);
  }

  add(tile, x, y, width, height, alpha, red = 1, green = 1, blue = 1, angle = 0) {
    if (alpha < 0.003 || width <= 0) return;
    const { data } = this;
    if (this.used === data.length) this.flush();

    const cos = Math.cos(angle) * 0.5;
    const sin = Math.sin(angle) * 0.5;
    const centerU = (tile % 4 + 0.5) * 0.25;
    const centerV = (Math.floor(tile / 4) + 0.5) * 0.25;

    let offset = this.used;
    for (let i = 0; i < 6; i++) {
      const u = CORNER_X[i];
      const v = CORNER_Y[i];
      data[offset++] = x + width * u * cos - height * v * sin;
      data[offset++] = y + height * v * cos + width * u * sin;
      data[offset++] = centerU + u * 0.124;
      data[offset++] = centerV + v * 0.124;
      data[offset++] = alpha * red;
      data[offset++] = alpha * green;
      data[offset++] = alpha * blue;
    }
    this.used = offset;
  }

  glow(x, y, size, alpha, red = 1, green = 0.82, blue = 0.67) {
    this.add(Sprite.HALO, x, y, size, size, alpha, red, green, blue);
  }

  flare(x, y, size, alpha, cold = false, starSize = 0) {
    const color = cold ? COLD : WARM;
    this.glow(x, y, size * 0.96, 0.6 * alpha, ...color);
    this.glow(x, y, size * 0.33, 0.9 * alpha, ...color);
    this.add(Sprite.RAY, x, y, size * 1.05, size * 0.94, alpha * 0.87, ...color);
    for (const angle of [-1.047, 1.047]) {
      this.add(Sprite.SOFT, x, y, size * 0.57, size * 0.006, alpha * 0.53, ...color, angle);
    }
    this.add(Sprite.SOFT, x, y, size * 0.101, size * 0.101, 0.97 * alpha, ...color);
    if (starSize) this.add(Sprite.STAR, x, y, starSize, starSize, 0.785, 1, 0.949, 0.867);
  }

  // Gửi cả nhóm lên GPU một lần và tái sử dụng vùng nhớ ở khung tiếp theo.
  flush() {
    if (!this.used) return;
    const { gl } = this;
    const uniforms = this.program.bind(this.buffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data.subarray(0, this.used));
    gl.uniform1i(uniforms.lightmap, Texture.ATLAS);
    gl.drawArrays(gl.TRIANGLES, 0, this.used / FLOATS_PER_VERTEX);
    this.used = 0;
  }
}
