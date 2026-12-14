import assert from "node:assert/strict";
import test from "node:test";
import { Settings, Timing, Tracks } from "../src/config.js";
import { SeededRandom, sample } from "../src/math.js";
import { AnimationPlayer, AdaptiveQuality } from "../src/player/AnimationPlayer.js";
import { StarPath } from "../src/scenes/StarPath.js";

test("Mốc thời gian tăng dần và đường cong đi qua từng mốc", () => {
  for (const keys of Object.values(Tracks)) {
    let previous = -Infinity;
    for (const [time, value] of keys) {
      assert.ok(time > previous);
      assert.ok(Math.abs(sample(time, keys) - value) < 1e-12);
      previous = time;
    }
    assert.equal(sample(-1, keys), keys[0][1]);
    assert.equal(sample(120, keys), keys.at(-1)[1]);
  }
});

test("Cùng seed tạo lại cùng một trường hạt", () => {
  const a = new SeededRandom(Settings.seed);
  const b = new SeededRandom(Settings.seed);
  for (let i = 0; i < 100; i++) assert.equal(a.centered(), b.centered());
});

test("Sao luôn nằm trong màn hình dọc và ngang, rồi dừng trên đỉnh cây", () => {
  for (const width of [Settings.minAspect, 1, 16 / 9]) {
    const path = new StarPath({ width, rotation: 0 });
    const point = {};
    for (let frame = 0; frame <= 2400; frame++) {
      path.position(frame / 120, point);
      assert.ok(Math.abs(point.x) < width / 2);
      assert.ok(point.y > 0 && point.y < 1);
    }
    assert.equal(point.x, 0);
    assert.ok(Math.abs(point.y - 0.151) < 1e-9);
    assert.equal(path.radius(Settings.ribbonTurns), 0);
  }
});

test("Ngôi sao đi cùng đường xoắn với dải sáng", () => {
  const path = new StarPath({ width: 16 / 9, rotation: 0.6 });
  const star = {};
  const ribbon = {};
  for (const time of [Timing.ribbonStart, 12.5, 14, 15.65]) {
    path.position(time, star);
    path.spiral(sample(time, Tracks.ribbonTurns), path.scale(time), ribbon);
    assert.deepEqual(star, ribbon);
  }
});

test("Đổi cảnh đúng mốc, chỉ xoay khi cây mọc xong và đặt lại khi phát lại", () => {
  const calls = [];
  const renderer = {};
  const space = { draw: () => calls.push("space") };
  const lake = { draw: () => calls.push("lake") };
  const audio = { pause() {}, sync: time => calls.push(time) };
  const player = new AnimationPlayer(renderer, space, lake, audio);

  player.draw(Timing.lakeStart - 0.01);
  player.draw(Timing.lakeStart);
  player.rotateBy(1);
  assert.equal(player.target, 0);
  player.draw(Timing.dragStart + 0.1);
  player.rotateBy(1);
  player.updateRotation(1 / 60);
  assert.ok(renderer.rotation > 0);
  player.replay();
  assert.equal(player.time, 0);
  assert.equal(renderer.rotation, 0);
  assert.deepEqual(calls, ["space", "lake", "lake", 0]);
});

test("Độ phân giải tự điều chỉnh trong giới hạn cho phép", () => {
  const quality = new AdaptiveQuality();
  let now = 1400;
  for (const delta of [0.04, 0.008]) {
    for (let i = 0; i < 10000; i++) {
      now += delta * 1000;
      quality.update(now, delta);
      assert.ok(quality.scale >= 0.62 && quality.scale <= 1);
    }
    if (delta === 0.04) assert.ok(quality.scale < 1);
  }
  assert.ok(quality.scale > 0.95);
});
