import { particleFragment } from "./common.js";

// Hạt hình thành dần từ chân cây lên đỉnh.
export const pineShader = {
  attributes: { a: 4, k: 4 },
  vertex: `
    attribute vec4 a, k;
    uniform vec3 growth;
    varying vec3 col;

    void main() {
      vec2 r = rot(spin + t * 0.172 + a.w * 0.68 + 0.03 * sin(1.47 * t + k.z)) * a.xz;
      float theta = atan(a.z, a.x);
      float wave = sin(theta * 6.0 + a.w * 21.0 + t * 0.41);
      float y = a.y + r.y * 0.136 + 0.009 * wave + 0.003 * sin(t * 1.24 + theta * 4.0);
      float emerged = smoothstep(-0.042, 0.117, y - growth.x);
      float glow = pow(0.5 + 0.5 * sin(t * (3.0 + k.x * 4.0) + k.z * 32.0), 5.0);
      float v = 1.0 + 0.5 * glow;
      float size = 0.0029 + 0.0013 * k.x;
      float l = 0.067 + 0.37 * pow(k.x, 6.0);
      if (k.w > 0.5) {
        size = 0.032 + 0.016 * k.y;
        l = 0.021 + 0.011 * k.x;
      }
      gl_PointSize = max(1.0, view.z * size);
      vec3 c = mix(vec3(1.0, 0.335, 0.417), vec3(1.0, 0.82, 0.765), k.y);
      c = mix(c, vec3(0.81, 0.845, 1.0), smoothstep(0.86, 0.97, k.x) * 0.67);
      float back = 0.73 + r.y * 1.33;
      float gamma = emerged * growth.y * back * v;
      col = c * l * gamma;
      r.x += 0.022 * (1.0 - emerged) * sin(k.z * 8.0 + t * 3.0);
      gl_Position = at(vec2(r.x * growth.z, y - 0.04 * (1.0 - emerged) * k.y));
    }
  `,
  fragment: particleFragment,
};

// Tạo các tầng cành rủ xuống theo hình sin.
export const branchesShader = {
  attributes: { a: 4, k: 4 },
  vertex: `
    attribute vec4 a, k;
    uniform vec3 state;
    varying vec3 col;

    void main() {
      float theta = a.x + spin + t * 0.147;
      float scallop = sin(a.x * 7.0 + a.w * 16.0) * 0.014 + sin(a.x * 14.0 + a.w * 14.0) * 0.004;
      float x = cos(theta) * a.y;
      float y = a.z + scallop * (1.0 - a.w) + a.y * sin(theta) * 0.121
        - 0.005 * sin(t * 1.1 + a.x * 3.0);
      float vis = state.y * smoothstep(-0.053, 0.059, y - state.x) * (0.55 + 0.45 * sin(theta));
      float tw = 0.54 + 0.48 * sin(t * (1.52 + k.z * 2.1) + k.y * 42.0);
      float size = 0.0028 + 0.0019 * k.z;
      float power = vis * (0.046 + 0.29 * pow(k.y, 5.0)) * (0.66 + 0.56 * tw);
      if (k.w > 0.94) {
        power = vis * 0.023;
        size = 0.023;
      }
      gl_PointSize = max(1.0, view.z * size);
      gl_Position = at(vec2(x * state.z, y));
      col = mix(vec3(1.0, 0.52, 0.567), vec3(1.0, 0.886, 0.902), k.x) * power;
    }
  `,
  fragment: particleFragment,
};

// Xoắn dây sáng và giảm cường độ ở mặt sau của cây.
export const ribbonShader = {
  attributes: { p: 4, a: 3 },
  vertex: `
    attribute vec4 p;
    attribute vec3 a;
    uniform vec3 progress;
    varying vec3 col;

    void main() {
      float r = p.y * progress.y;
      float angle = p.x * 6.283185 + spin;
      float front = sin(angle), depth = 0.036 + 0.964 * smoothstep(-0.39, 0.33, front);
      float x = r * cos(angle) + p.z, y = 0.805 - 0.113 * p.x + 0.125 * r * front + a.x;
      float light = smoothstep(-0.03, 0.012, progress.x - p.x) * progress.z;
      float tw = 0.74 + 0.258 * sin(t * 4.0 + a.y * 119.0);
      float size = mix(0.0057, 0.0035, a.z);
      float power = (0.66 + 0.34 * tw) * mix(1.0, 0.67, a.z);
      float speed = length(vec2(6.283185 * r * front, 0.113 - 0.785 * r * cos(angle)));
      float gain = clamp(speed * 0.446, 0.033, 1.05);
      gl_Position = at(vec2(x, y));
      gl_PointSize = max(1.2, view.z * size);
      col = vec3(1.0, 0.754, 0.5) * light * depth * power * gain;
    }
  `,
  fragment: particleFragment,
};

// Bốn vòng gợn trên mặt hồ.
export const rippleShader = {
  attributes: { a: 4, b: 2 },
  vertex: `
    attribute vec4 a;
    attribute vec2 b;
    uniform vec4 swell;
    varying vec3 col;

    void main() {
      float n = b.x;
      float rad = (0.196 + 0.184 * n) * swell.y + a.y + 0.002 * cos(t * 4.0 + a.w * 65.0);
      float u = a.x + t * 0.067 * (1.0 + n * 0.177);
      float x = rad * cos(u) + swell.z;
      float y = 0.821 + 0.006 * n + (0.109 + 0.002 * n) * rad * sin(u) + a.y * 0.64 + 0.002
        * sin(50.0 * u + t * 2.0);
      float tw = pow(0.5 + 0.5 * sin(t * (1.0 + a.z * 4.0) + a.x * 131.0), 2.0);
      gl_PointSize = max(1.0, view.z * (0.0023 + 0.0033 * a.w));
      gl_Position = at(vec2(x, y));
      col = vec3(1.0, 0.691, 0.491) * swell.x * (0.105 + 0.35 * tw) * (0.76 + 0.24 * sin(u))
        * (0.77 + 0.28 * n) * smoothstep(-0.7, 0.5, swell.w - n);
    }
  `,
  fragment: particleFragment,
};
