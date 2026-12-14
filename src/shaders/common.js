// view.xy đổi tọa độ cảnh sang clip space. view.z là số pixel trên một đơn vị.
// Tâm khung hình nằm ở (0, 0.5), trục Y hướng xuống dưới.
export const vertexHeader = `
precision highp float;
uniform vec4 view;
uniform float t;
uniform float spin;

vec4 at(vec2 p) {
  return vec4(vec2(p.x, 0.5 - p.y) * view.xy, 0.0, 1.0);
}

mat2 rot(float angle) {
  float c = cos(angle);
  float s = sin(angle);
  return mat2(c, s, -s, c);
}
`;

export const fragmentHeader = `
precision highp float;
uniform float t;
uniform vec4 view;
`;

export const particleFragment = `
varying vec3 col;

void main() {
  vec2 u = gl_PointCoord * 2.0 - 1.0;
  float r = dot(u, u);
  gl_FragColor = vec4(col * max(0.0, exp2(-6.7 * r) - 0.01), 1.0);
}
`;

// Ghép trời, hồ và lớp ánh sáng phản chiếu.
export const backgroundShader = {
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
    uniform sampler2D sky, lake, light, noise;
    uniform float fade;

    void main() {
      vec2 m = vec2(uv.x - 0.5, 0.5 - uv.y) * 2.0 / view.xy;
      vec2 p = m + vec2(0.0, 0.5);
      float H = 2.0 / view.y;
      vec3 c = vec3(0.0);
      if (fade < 1.0) {
        vec2 b = m * vec2(0.48, 0.84) / (max(1.0, max(H, 1.04 / view.x)) * (1.0 + 0.17 * sin(t
          * 0.7))) + 0.5;
        b += 0.027 * vec2(cos(t * 1.2), sin(t));
        c = texture2D(sky, b).rgb * (0.78 + 0.041 * smoothstep(0.5, 3.0, t));
      }
      if (fade > 0.0) {
        float ax = p.x * min(0.56, view.x * 0.49) + 0.5;
        ax = mix(ax, 0.5 + 0.455 * sin((uv.x - 0.5) * 2.38), smoothstep(1.0, 2.5, H));
        float ym = 0.656 - (0.656 - p.y) / (1.0 + max(0.0, H - 1.0) * 0.76);
        float yl = 0.656 + (p.y - 0.656) / (1.0 + max(0.0, H - 1.0) * 1.46);
        float y = p.y > 0.656 ? yl : mix(ym, p.y, smoothstep(0.30, 0.55, p.y));
        vec2 a = vec2(ax, y);
        float au = 1.0 - smoothstep(0.0, 0.39, y);
        float swing = sin(ax * 14.0 + t * 0.61) + 0.6 * sin(ax * 22.0 - 0.8 * t);
        a.y += au * (0.048 * swing - 0.012);
        a.x += au * 0.022 * sin(7.0 * ax + 0.52 * t);
        a.y = abs(a.y);
        float wet = smoothstep(0.658, 0.75, p.y);
        vec2 rip = texture2D(noise, vec2(p.x * 0.073 + p.y * 0.1, p.y * 1.2 - t * 0.041)).rg - 0.5;
        a += wet * rip * vec2(0.021, 0.011);
        vec3 night = texture2D(lake, a).rgb;
        night *= 1.0 + au * (0.2 * sin(ax * 7.0 - t * 1.2) + 0.1);
        night += vec3(0.076, 0.043, 0.09) * au * max(0.0, swing) * 0.42;
        night *= 1.0 - 0.65 * smoothstep(1.0, 1.56, p.y);
        c = mix(c, night, fade);
        vec3 lit = texture2D(light, uv).rgb;
        if (p.y > 0.802) {
          float z = max(0.0, p.y - 0.824);
          vec2 r = vec2(p.x * 0.072, p.y * 1.57 - t * 0.022);
          vec3 v = texture2D(noise, r).rgb - 0.5;
          vec3 b = texture2D(noise, vec2(p.x * 0.46, p.y * 3.8 + t * 0.04)).rgb - 0.5;
          vec2 g = vec2(p.x, 1.656 - p.y * 1.0);
          g += (v.xy * 0.044 + b.yz * 0.017) * (0.45 + min(1.0, z * 8.0));
          g.y -= 0.027 * z;
          float f = (0.69 + 0.50 * b.r + 0.38 * v.z) * smoothstep(0.802, 0.85, p.y) * exp(-z * 3.8);
          vec2 ruv = 0.5 + vec2(g.x, 0.5 - g.y) * view.xy * 0.5;
          vec2 du = vec2(0.0045 * view.x, 0.0);
          lit += f * (texture2D(light, ruv).rgb * 0.6 + 0.25 * (texture2D(light, ruv - du).rgb
            + texture2D(light, ruv + du).rgb));
        }
        if (abs(p.x) < 0.5 && p.y > 0.112) {
          vec2 px = view.xy * 0.5 / view.z;
          vec3 hazy = texture2D(light, uv + px * vec2(0.51, 0.52)).rgb
            + texture2D(light, uv - px * vec2(0.51, 0.52)).rgb
            + texture2D(light, uv + px * vec2(-0.51, 0.52)).rgb
            + texture2D(light, uv + px * vec2(0.51, -0.52)).rgb;
          lit += 0.124 * (hazy - 4.0 * texture2D(light, uv).rgb);
        }
        c += lit * fade;
      }
      gl_FragColor = vec4(c, 1.0);
    }
  `,
};

// Đọc màu từ một ô trong bảng họa tiết.
export const spriteShader = {
  attributes: { xy: 2, uv0: 2, rgb: 3 },
  vertex: `
    attribute vec2 xy;
    attribute vec2 uv0;
    attribute vec3 rgb;
    varying vec3 c;
    varying vec2 uv;

    void main() {
      gl_Position = at(xy);
      c = rgb;
      uv = uv0;
    }
  `,
  fragment: `
    uniform sampler2D lightmap;
    varying vec3 c;
    varying vec2 uv;

    void main() {
      gl_FragColor = vec4(texture2D(lightmap, uv).rgb * c, 1.0);
    }
  `,
};
