import { Settings } from "../config.js";
import { clamp } from "../math.js";

export class Controls {
  constructor(player, canvas) {
    this.player = player;
    this.canvas = canvas;
    this.bar = document.querySelector("nav");
    this.fullscreen = document.querySelector("#full");
    this.drag = null;

    this.bindButton(document.querySelector("#replay"), () => player.replay());
    this.bindButton(document.querySelector("#sound"), () => player.toggleMusic());
    this.bindButton(this.fullscreen, () => this.toggleFullscreen());

    const root = document.documentElement;
    this.fullscreen.hidden = !(root.requestFullscreen || root.webkitRequestFullscreen);
    canvas.addEventListener("pointerdown", event => this.startDrag(event));
    canvas.addEventListener("pointermove", event => this.moveDrag(event));
    canvas.addEventListener("pointerup", event => this.endDrag(event));
    canvas.addEventListener("pointercancel", () => this.cancelDrag());
    window.addEventListener("keydown", event => this.onKey(event));
    window.addEventListener("resize", () => player.resize());
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        this.cancelDrag();
        player.pause();
      } else {
        player.resume();
      }
    });

    canvas.addEventListener("webglcontextlost", event => {
      event.preventDefault();
      player.pause();
    });
    canvas.addEventListener("webglcontextrestored", () => location.reload());
  }

  show() {
    clearTimeout(this.timer);
    this.bar.classList.add("visible");
    this.timer = setTimeout(() => this.bar.classList.remove("visible"), Settings.controlTimeoutMs);
  }

  bindButton(button, action) {
    button.addEventListener("click", event => {
      action();
      if (event.detail > 0) button.blur();
      this.show();
    });
  }

  async toggleFullscreen() {
    const root = document.documentElement;
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        const exit = document.exitFullscreen || document.webkitExitFullscreen;
        await exit.call(document);
      } else {
        const enter = root.requestFullscreen || root.webkitRequestFullscreen;
        await enter.call(root);
      }
    } catch {
      this.fullscreen.hidden = true;
    }
  }

  startDrag(event) {
    if (!event.isPrimary) return;
    this.drag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      lastX: event.clientX,
      time: event.timeStamp,
      moved: false,
    };
    this.player.dragging = true;
    this.player.velocity = 0;
    this.canvas.setPointerCapture?.(event.pointerId);
  }

  moveDrag(event) {
    const { drag, canvas } = this;
    if (!drag || drag.id !== event.pointerId) {
      if (event.pointerType === "mouse") this.show();
      return;
    }

    // Dưới 6 px vẫn được xem là một lần chạm để bật nhạc.
    const distance = Math.hypot(event.clientX - drag.x, event.clientY - drag.y);
    if (distance > 6) drag.moved = true;
    if (drag.moved) {
      const side = Math.max(1, Math.min(canvas.clientWidth, canvas.clientHeight));
      const angle = (event.clientX - drag.lastX) * 5.8 / side;
      const speed = angle * 840 / Math.max(8, event.timeStamp - drag.time);
      this.player.rotateBy(angle, clamp(speed, -4, 4));
    }
    drag.lastX = event.clientX;
    drag.time = event.timeStamp;
  }

  endDrag(event) {
    if (!this.drag || this.drag.id !== event.pointerId) return;
    if (!this.drag.moved) {
      if (this.player.soundtrack.firstTap) this.player.toggleMusic();
      if (event.pointerType === "mouse" || !this.bar.classList.contains("visible")) {
        this.show();
      } else {
        this.bar.classList.remove("visible");
      }
    }
    if (event.timeStamp - this.drag.time > 90) this.player.velocity = 0;
    this.player.dragging = false;
    this.drag = null;
  }

  cancelDrag() {
    if (!this.drag) return;
    this.drag = null;
    this.player.dragging = false;
    this.player.velocity = 0;
  }

  onKey(event) {
    if (event.target instanceof HTMLButtonElement) return;
    if (event.ctrlKey || event.altKey || event.metaKey) return;

    switch (event.key.toLowerCase()) {
      case "r":
        this.player.replay();
        break;
      case "m":
      case " ":
        this.player.toggleMusic();
        break;
      case "f":
        this.fullscreen.click();
        break;
      case "arrowleft":
        this.player.rotateBy(-0.22);
        break;
      case "arrowright":
        this.player.rotateBy(0.22);
        break;
      default:
        return;
    }
    event.preventDefault();
    this.show();
  }
}
