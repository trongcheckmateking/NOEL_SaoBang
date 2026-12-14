import { Settings } from "../config.js";
import { ShaderProgram } from "./ShaderProgram.js";
import { backgroundShader } from "../shaders/common.js";

export const Texture = Object.freeze({ SKY: 0, LAKE: 1, LIGHT: 2, NOISE: 3, ATLAS: 4 });

export class Renderer {
  constructor(canvas, sky, lake) {
    this.canvas = canvas;
    const options = { alpha: false, antialias: false, depth: true };
    const gl = canvas.getContext("webgl2", { ...options, powerPreference: "high-performance" })
      || canvas.getContext("webgl", options);

    if (!gl) throw new Error("Trình duyệt chưa bật WebGL.");
    this.gl = gl;
    this.time = 0;
    this.rotation = 0;
    this.maxPoint = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1];
    this.depth = gl.createRenderbuffer();
    this.framebuffer = gl.createFramebuffer();
    this.layer = this.createTexture(Texture.LIGHT);
    this.sky = this.createTexture(Texture.SKY, sky);
    this.createTexture(Texture.LAKE, lake);

    this.quad = this.createBuffer([-1, -1, 1, -1, -1, 1, 1, 1]);
    this.background = new ShaderProgram(this, backgroundShader);
    gl.clearColor(0, 0, 0, 1);
    gl.blendFunc(gl.ONE, gl.ONE);
    this.resize(1);
  }

  createBuffer(data, dynamic = false) {
    const { gl } = this;
    const buffer = gl.createBuffer();
    const values = data instanceof Float32Array ? data : new Float32Array(data);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, values, dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
    return buffer;
  }

  bindTexture(slot, texture) {
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE0 + slot);
    gl.bindTexture(gl.TEXTURE_2D, texture);
  }

  createTexture(slot, image = null, repeat = false) {
    const { gl } = this;
    const texture = gl.createTexture();
    this.bindTexture(slot, texture);
    const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (image) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    }
    return texture;
  }

  createWaterNoise(random) {
    const { gl } = this;
    const size = 256;
    const data = new Uint8Array(size * size * 4);
    for (let i = 0; i < data.length; i++) data[i] = random.next() * 256;

    this.createTexture(Texture.NOISE, null, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
  }

  resize(quality) {
    const { gl, canvas } = this;
    const width = Math.max(1, canvas.clientWidth);
    const height = Math.max(1, canvas.clientHeight);
    const ratio = Math.min(Settings.maxPixelRatio, window.devicePixelRatio || 1);
    const scale = Math.min(
      ratio * quality,
      Math.sqrt(Settings.pixelBudget * quality * quality / (width * height)),
      Settings.maxSide / Math.max(width, height),
    );

    const w = Math.max(1, Math.round(width * scale));
    const h = Math.max(1, Math.round(height * scale));
    if (this.unit && canvas.width === w && canvas.height === h) return;

    canvas.width = w;
    canvas.height = h;
    // Một đơn vị bằng chiều cao cảnh, thu nhỏ khi điện thoại dựng dọc.
    this.unit = Math.min(h, w / Settings.minAspect);
    this.width = w / this.unit;
    this.height = h / this.unit;

    this.bindTexture(Texture.LIGHT, this.layer);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.framebuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.layer, 0);
    gl.bindRenderbuffer(gl.RENDERBUFFER, this.depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.depth);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
  }

  beginLayer() {
    const { gl } = this;
    // Tránh đọc và ghi cùng một texture trong lúc dựng lớp ánh sáng.
    this.bindTexture(Texture.LIGHT, this.sky);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.framebuffer);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
  }

  endLayer() {
    const { gl } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.bindTexture(Texture.LIGHT, this.layer);
  }

  drawBackground(fade) {
    const { gl } = this;
    gl.disable(gl.BLEND);
    const uniforms = this.background.bind(this.quad);
    gl.uniform1i(uniforms.sky, Texture.SKY);
    gl.uniform1i(uniforms.lake, Texture.LAKE);
    gl.uniform1i(uniforms.light, Texture.LIGHT);
    gl.uniform1i(uniforms.noise, Texture.NOISE);
    gl.uniform1f(uniforms.fade, fade);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.BLEND);
  }
}
