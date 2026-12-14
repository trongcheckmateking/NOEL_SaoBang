import { TAU, smooth } from "../math.js";
import { Texture } from "./Renderer.js";

// Mỗi số là địa chỉ một ô trên bảng họa tiết 4 × 4.
export const Sprite = Object.freeze({
  SOFT: 0,
  HALO: 1,
  GLINT: 2,
  SNOW: 3,
  RAY: 4,
  DIFFUSE: 5,
  STAR: 6,
  FLAKE: 7,
  BAUBLE: 8,
  BELL: 9,
});

export class SpriteAtlas {
  constructor(renderer) {
    this.cell = 256;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 4 * this.cell;
    this.ctx = canvas.getContext("2d", { willReadFrequently: true });
    this.drawLights();
    this.drawIcon(Sprite.STAR, this.star);
    this.drawIcon(Sprite.FLAKE, this.snowflake);
    this.drawIcon(Sprite.BAUBLE, this.bauble);
    this.drawIcon(Sprite.BELL, this.bell);

    const { gl } = renderer;
    renderer.createTexture(Texture.ATLAS, canvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  }

  drawLights() {
    const { exp, pow, abs } = Math;
    this.light(Sprite.SOFT, r => exp(-r * r * 5.6));
    this.light(Sprite.HALO, r => exp(-r * 4.8));
    this.light(Sprite.GLINT, (r, x, y) => exp(-r * 8) + pow(1 - r, 2) * exp(-abs(x * y) * 210));
    this.light(Sprite.SNOW, r => smooth(0.9, 0.45, r) * (0.67 + 0.21 * r));
    this.light(Sprite.RAY, (r, x, y) => (
      exp(-r * 7)
      + exp(-abs(x) * 95) * exp(-abs(y) * 5)
      + exp(-abs(y) * 153) * pow(1 - r, 1.5)
    ));
    // Giữ ô sáng cạnh tia sao vì WebGL trộn màu các ô khi thu nhỏ bảng ảnh.
    this.light(Sprite.DIFFUSE, r => smooth(0.89, 0.16, r));
  }

  light(index, brightness) {
    const { ctx, cell } = this;
    const pixels = ctx.createImageData(cell, cell);
    const { data } = pixels;
    for (let row = 0; row < cell; row++) {
      for (let col = 0; col < cell; col++) {
        const x = (2 * col + 1) / cell - 1;
        const y = (2 * row + 1) / cell - 1;
        const radius = Math.sqrt(x * x + y * y);
        const intensity = brightness(radius, x, y) * smooth(0.995, 0.84, radius);
        const k = (row * cell + col) * 4;
        data[k] = data[k + 1] = data[k + 2] = intensity * 255;
        data[k + 3] = 255;
      }
    }
    ctx.putImageData(pixels, (index % 4) * cell, Math.floor(index / 4) * cell);
  }

  drawIcon(index, draw) {
    const { ctx, cell } = this;
    ctx.save();
    ctx.translate((index % 4 + 0.5) * cell, (Math.floor(index / 4) + 0.5) * cell);
    ctx.scale(cell / 2, cell / 2);
    draw.call(this, ctx);
    ctx.restore();
  }

  star(ctx) {
    for (let i = 0; i < 5; i++) {
      for (const side of [-1, 1]) {
        ctx.fillStyle = side < 0 ? "#fffdf2" : "#b09181";
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -0.92);
        ctx.lineTo(side * 0.253, -0.35);
        ctx.closePath();
        ctx.fill();
      }
      ctx.rotate(TAU / 5);
    }
  }

  snowflake(ctx) {
    ctx.strokeStyle = "#fff5f1";
    ctx.lineWidth = 0.06;
    ctx.lineCap = "round";
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -0.86);
      for (const side of [-1, 1]) {
        for (let j = 0; j < 2; j++) {
          ctx.moveTo(0, -(0.3 + j * 0.25));
          ctx.lineTo(side * (0.28 - j * 0.08), -(0.5 + j * 0.25));
        }
      }
      ctx.moveTo(0, -0.32);
      ctx.lineTo(0.277, -0.16);
      ctx.stroke();
      ctx.rotate(Math.PI / 3);
    }
  }

  gold(ctx) {
    const colors = ["#6f4035", "#facf8c", "#fffbea", "#c48654", "#ffebbd", "#9e6440"];
    const gradient = ctx.createLinearGradient(-0.65, 0, 0.65, 0.06);
    colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color));
    return gradient;
  }

  bauble(ctx) {
    ctx.fillStyle = this.gold(ctx);
    ctx.fillRect(-0.156, -0.905, 0.312, 0.216);

    const ball = ctx.createRadialGradient(-0.32, -0.33, 0.02, 0.04, 0.03, 0.8);
    ball.addColorStop(0, "#ffebe5");
    ball.addColorStop(0.19, "#ff8089");
    ball.addColorStop(0.52, "#c92e4c");
    ball.addColorStop(0.89, "#691228");
    ball.addColorStop(1, "#e99d9c");
    ctx.fillStyle = ball;
    ctx.beginPath();
    ctx.arc(0, 0.03, 0.77, 0, TAU);
    ctx.fill();

    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.ellipse(-0.25, -0.36, 0.14, 0.061, -0.65, 0, TAU);
    ctx.fill();
  }

  bell(ctx) {
    ctx.fillStyle = this.gold(ctx);
    ctx.beginPath();
    ctx.arc(0, -0.666, 0.159, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0.621, 0.183, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-0.74, 0.6);
    ctx.bezierCurveTo(-0.39, 0.19, -0.74, -0.63, 0, -0.63);
    ctx.bezierCurveTo(0.74, -0.63, 0.39, 0.19, 0.74, 0.6);
    ctx.quadraticCurveTo(0, 0.7, -0.74, 0.6);
    ctx.fill();
    ctx.fillRect(-0.73, 0.49, 1.46, 0.127);
  }
}
