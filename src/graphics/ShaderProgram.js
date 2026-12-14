import { vertexHeader, fragmentHeader } from "../shaders/common.js";

// Mỗi chương trình giữ sẵn địa chỉ uniform và mô tả các cột trong bộ đệm.
export class ShaderProgram {
  constructor(renderer, { vertex, fragment, attributes }) {
    this.renderer = renderer;
    const { gl } = renderer;
    const program = gl.createProgram();
    this.program = program;

    this.attach(gl.VERTEX_SHADER, vertexHeader + vertex);
    this.attach(gl.FRAGMENT_SHADER, fragmentHeader + fragment);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program));
    }

    this.uniforms = {};
    const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < count; i++) {
      const { name } = gl.getActiveUniform(program, i);
      this.uniforms[name] = gl.getUniformLocation(program, name);
    }

    this.layout = [];
    this.stride = 0;
    for (const [name, size] of Object.entries(attributes)) {
      const index = gl.getAttribLocation(program, name);
      if (index >= 0) {
        this.layout.push({ index, size, offset: this.stride });
      }
      this.stride += size * Float32Array.BYTES_PER_ELEMENT;
    }
  }

  attach(type, source) {
    const { gl } = this.renderer;
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader) + "\n" + source);
    }

    gl.attachShader(this.program, shader);
    gl.deleteShader(shader);
  }

  bind(buffer) {
    const { gl, width, height, unit, time, rotation, maxPoint } = this.renderer;
    const uniforms = this.uniforms;
    gl.useProgram(this.program);
    if (uniforms.view) gl.uniform4f(uniforms.view, 2 / width, 2 / height, unit, maxPoint);
    if (uniforms.t) gl.uniform1f(uniforms.t, time);
    if (uniforms.spin) gl.uniform1f(uniforms.spin, rotation);

    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    for (const { index, size, offset } of this.layout) {
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(index, size, gl.FLOAT, false, this.stride, offset);
    }
    return uniforms;
  }
}

// Chỉ sinh hạt khi tạo cảnh. GPU nhận thời gian và góc xoay ở mỗi khung hình.
export class ParticleField {
  constructor(renderer, shader, count, makeParticle) {
    this.gl = renderer.gl;
    this.program = new ShaderProgram(renderer, shader);
    this.count = count;

    const columns = this.program.stride / Float32Array.BYTES_PER_ELEMENT;
    const data = new Float32Array(count * columns);
    for (let i = 0; i < count; i++) {
      data.set(makeParticle(i), i * columns);
    }
    this.buffer = renderer.createBuffer(data);
  }

  bind() {
    return this.program.bind(this.buffer);
  }

  draw(count = this.count) {
    this.gl.drawArrays(this.gl.POINTS, 0, count);
  }
}
