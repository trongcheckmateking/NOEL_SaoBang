export const TAU = 2 * Math.PI;

export function mix(start, end, amount) {
  return start + (end - start) * amount;
}

export function clamp(value, low = 0, high = 1) {
  return Math.max(low, Math.min(high, value));
}

// Đổi chỗ start và end để hiệu ứng mờ dần thay vì sáng dần.
export function smooth(start, end, time) {
  const x = clamp((time - start) / (end - start));
  return x * x * (3 - 2 * x);
}

export function pulse(time, center, width) {
  return Math.exp(-Math.pow((time - center) / width, 2));
}

// Nội suy Hermite giữa hai mốc. Đạo hàm ở mỗi đầu lấy từ mốc lân cận.
export function sample(time, keys) {
  let i = 0;
  const last = keys.length - 1;
  while (i < last && keys[i + 1][0] < time) i++;
  if (i === last) return keys[last][1];

  const [start, from] = keys[i];
  const [end, to] = keys[i + 1];
  const span = end - start;
  const x = clamp((time - start) / span);
  const prev = keys[i - 1];
  const next = keys[i + 2];
  const slopeIn = prev ? (to - prev[1]) * span / (end - prev[0]) : 0;
  const slopeOut = next ? (next[1] - from) * span / (next[0] - start) : 0;

  return mix(from, to, x * x * (3 - 2 * x))
    + x * (1 - x) * ((1 - x) * slopeIn - x * slopeOut);
}

// Cùng seed và cùng thứ tự khởi tạo sẽ cho đúng bố cục hạt ở lần phát lại.
export class SeededRandom {
  constructor(seed) {
    this.seed = seed;
  }

  next() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  centered() {
    return this.next() + this.next() + this.next() + this.next() - 2;
  }
}
