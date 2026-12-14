import { particleFragment } from "./common.js";

// Kéo dài sao theo hướng camera bay.
export const starFieldShader = {
  attributes: { a: 4 },
  vertex: `
    attribute vec4 a;
    uniform vec4 cam;
    varying vec3 col;
    varying vec2 axis;
    varying float spread;

    void main() {
      float d = fract(a.y + cam.x * (0.4 + 0.57 * a.z));
      float rad = 0.016 + pow(d, 1.65) * 1.54;
      vec2 u = rot(a.x * 6.283 + cam.y) * vec2(1.0, 0.0);
      vec2 p = u * rad;
      float lum = (0.1 + 0.86 * pow(a.w, 4.0)) * smoothstep(0.02, 0.29, d);
      float w = clamp((1.2 + 2.3 * a.w) * view.z / 720.0, 1.4, 8.0);
      spread = 1.0 + cam.z * rad * 3.3;
      axis = normalize(rot(cam.w) * u);
      gl_PointSize = w * spread;
      gl_Position = at(p + vec2(0.0, 0.5));
      col = mix(vec3(0.65, 0.79, 1.0), vec3(1.0, 0.8, 0.63), pow(a.z, 3.0)) * lum;
    }
  `,
  fragment: `
    varying vec3 col;
    varying vec2 axis;
    varying float spread;

    void main() {
      vec2 q = gl_PointCoord * 2.0 - 1.0;
      q = vec2(dot(q, axis), dot(q, vec2(-axis.y, axis.x)) * spread);
      gl_FragColor = vec4(col * max(0.0, exp(-dot(q, q) * 4.0) - 0.017), 1.0);
    }
  `,
};

// Dùng pháp tuyến từng mặt để tạo phản quang trên băng.
export const iceShader = {
  attributes: { pos: 3, n: 3, facet: 2 },
  vertex: `
    attribute vec3 pos, n;
    attribute vec2 facet;
    uniform vec4 motion;
    uniform vec2 centre;
    uniform float tunnel;
    varying vec3 color;

    void main() {
      vec3 p = pos, N = n;
      float dist = 1.0, bright = 1.0;
      if (tunnel < 0.5) {
        p.xy = rot(motion.x) * p.xy;
        N.xy = rot(motion.x) * N.xy;
        p.yz = rot(motion.y) * p.yz;
        N.yz = rot(motion.y) * N.yz;
        p.xz = rot(motion.z) * p.xz;
        N.xz = rot(motion.z) * N.xz;
        dist = 1.0 - p.z * motion.w * 0.68;
        gl_Position = at(p.xy * motion.w / max(0.04, dist) + centre);
        gl_Position.z = clamp(-p.z * 0.77, -0.95, 0.95);
      } else {
        float dep = mod(facet.y - motion.x, 8.4);
        dist = dep + pos.z - facet.y + 0.66;
        float ang = motion.y + dep * 0.16;
        p.xy = rot(ang) * p.xy;
        N.xy = rot(ang) * N.xy;
        p.xy += vec2(0.103 * sin(dep * 1.3 + motion.x), 0.147 * cos(dep * 1.4 + motion.y));
        gl_Position = vec4(
          p.xy * view.xy * vec2(1.0, -1.0) * 0.76 * motion.z
            + (centre - vec2(0.0, 0.5)) * view.xy * vec2(1.0, -1.0) * dist,
          0.58 * dist - 0.28,
          dist
        );
        bright = smoothstep(0.1, 1.0, dist)
          * (1.0 - smoothstep(3.0, 8.3, dist))
          * (1.0 - smoothstep(7.55, 8.4, dep))
          * smoothstep(0.0, 0.49, dep);
      }
      vec3 eye = normalize(vec3(p.xy * 0.41, 1.0));
      vec3 r = reflect(eye, N);
      float k = facet.x;
      float line = sin(r.y * 9.0 + r.x * 3.0 + r.z * 5.0 + k * 2.0 + 0.4 * t);
      float shine = pow(abs(line), 13.0);
      vec3 clr = mix(
        vec3(0.10, 0.185, 0.29),
        vec3(0.52, 0.72, 0.914),
        0.13 + 0.74 * abs(N.y * 0.68 + N.z * 0.58 + N.x * 0.62)
      );
      clr *= 0.48 + 0.57 * k + 0.15 * line;
      clr += vec3(0.62, 0.75, 0.85) * shine * (0.4 + 0.47 * k);
      clr += vec3(0.54, 0.365, 0.12) * smoothstep(0.81, 0.96, k) * pow(abs(r.x), 1.2);
      if (tunnel > 0.5) clr = clr * (0.37 + 0.24 * k) + vec3(0.006, 0.021, 0.052);
      color = mix(vec3(0.049, 0.097, 0.17), clr, bright) * motion.w;
      if (tunnel < 0.5) color = clr * 1.072 + vec3(0.035, 0.049, 0.056);
    }
  `,
  fragment: `
    varying vec3 color;

    void main() {
      gl_FragColor = vec4(color, 1.0);
    }
  `,
};

// Nghiêng đĩa thiên hà rồi chiếu các hạt lên mặt phẳng.
export const galaxyShader = {
  attributes: { p: 4, k: 3 },
  vertex: `
    attribute vec4 p;
    attribute vec3 k;
    uniform vec4 tilt;
    uniform vec2 intensity;
    varying vec3 col;

    void main() {
      vec2 a = rot(tilt.x) * p.xy;
      float depth = max(0.48, 1.0 - a.y * tilt.y * 0.77 * sqrt(1.0 - tilt.z * tilt.z));
      vec2 w = rot(tilt.w) * vec2(a.x, tilt.z * a.y + p.z) * tilt.y / depth;
      gl_Position = at(w + vec2(0.0, 0.5));
      float s = view.z / 720.0;
      float size = (1.25 + 1.38 * k.x) * s;
      float alpha = 0.5 + 0.55 * p.w;
      float l = (0.06 + 0.169 * alpha) * k.z * intensity.x * (1.0 - smoothstep(0.55, 1.04, p.w));
      if (k.y > 0.5) {
        size = (27.0 + 33.0 * k.x) * s * clamp(tilt.y, 0.36, 1.1) / depth;
        l *= 0.113;
      } else {
        size = max(1.0, size * clamp(tilt.y, 0.74, 1.2) / depth);
        l *= 0.80;
      }
      vec3 c = mix(vec3(1.0, 0.79, 0.55), vec3(0.715, 0.614, 1.0), smoothstep(0.034, 0.47, p.w));
      c = mix(c, vec3(0.52, 0.63, 1.0), 0.4 * k.x);
      c = mix(c, vec3(0.89, 0.884, 1.0), step(0.76, k.x));
      col = c * l * intensity.y * (0.32 + 0.85 * smoothstep(0.018, 0.187, p.w) + 0.55
        * smoothstep(0.4, 0.58, p.w));
      gl_PointSize = size;
    }
  `,
  fragment: particleFragment,
};

// Lấy mẫu dọc hướng chuyển động của camera.
export const motionBlurShader = {
  attributes: { pos: 2 },
  vertex: `
    attribute vec2 pos;
    varying vec2 uv;

    void main() {
      gl_Position = vec4(pos, 0.0, 1.0);
      uv = pos * 0.5 + 0.5;
    }
  `,
  fragment: `
    varying vec2 uv;
    uniform sampler2D light;
    uniform vec3 blur;

    void main() {
      vec2 m = uv - 0.5, stepP = 0.5 * view.xy / view.z;
      vec2 u = m * blur.x + vec2(-m.y, m.x) * blur.y;
      vec3 c = texture2D(light, uv).rgb * 0.32;
      c += (
        texture2D(light, uv + 0.59 * stepP).rgb
        + texture2D(light, uv - 0.59 * stepP).rgb
        + texture2D(light, uv + vec2(0.59, -0.59) * stepP).rgb
        + texture2D(light, uv + vec2(-0.59, 0.59) * stepP).rgb
      ) * 0.095;
      c += 0.15 * (texture2D(light, uv - u * 0.44).rgb + texture2D(light, uv + u * 0.63).rgb);
      c = mix(c, 0.25 * (
        texture2D(light, uv + u * 1.31).rgb
        + texture2D(light, uv - u * 1.21).rgb
        + texture2D(light, uv + u * 0.79).rgb
        + texture2D(light, uv - u * 0.79).rgb
      ), blur.z);
      gl_FragColor = vec4(c, 1.0);
    }
  `,
};
