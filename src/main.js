import { Settings } from "./config.js";
import { SeededRandom } from "./math.js";
import { Renderer } from "./graphics/Renderer.js";
import { SpriteBatch } from "./graphics/SpriteBatch.js";
import { SpaceScene } from "./scenes/SpaceScene.js";
import { LakeScene } from "./scenes/LakeScene.js";
import { AnimationPlayer } from "./player/AnimationPlayer.js";
import { Soundtrack } from "./player/Soundtrack.js";
import { Controls } from "./player/Controls.js";

// Bản HTML đóng gói có dữ liệu ở cuối tệp. Bản mã nguồn đọc từ thư mục assets.
function asset(name, mime) {
  const embedded = document.getElementById("asset-" + name);
  if (!embedded) return "./assets/" + name;
  const encoded = embedded.textContent.replace(/\s/g, "");
  return "data:" + mime + ";base64," + encoded;
}

function loadImage(name) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Không tải được ảnh " + name));
    image.src = asset(name, "image/webp");
  });
}

// Điểm bắt đầu của chương trình. Mỗi cảnh nhận chung renderer và bảng họa tiết.
async function start() {
  const canvas = document.querySelector("canvas");
  const audio = document.querySelector("#music");
  audio.src = asset("music.m4a", "audio/mp4");
  const [sky, lake] = await Promise.all([loadImage("sky.webp"), loadImage("lake.webp")]);

  const random = new SeededRandom(Settings.seed);
  const renderer = new Renderer(canvas, sky, lake);
  const sprites = new SpriteBatch(renderer);
  const spaceScene = new SpaceScene(renderer, sprites, random);
  const lakeScene = new LakeScene(renderer, sprites, random);
  renderer.createWaterNoise(random);

  const music = new Soundtrack(audio, document.querySelector("#sound"));
  const player = new AnimationPlayer(renderer, spaceScene, lakeScene, music);
  new Controls(player, canvas);
  player.draw(0);
  player.resume();
}

function boot() {
  start().catch(error => {
    document.querySelector("#error").hidden = false;
    console.error(error);
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot, { once: true });
} else {
  boot();
}
