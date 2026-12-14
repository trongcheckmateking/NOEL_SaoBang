import { Timing } from "../config.js";

// Âm thanh chỉ khởi động sau thao tác đầu tiên của người xem.
export class Soundtrack {
  constructor(audio, button) {
    this.audio = audio;
    this.button = button;
    this.enabled = false;
    this.firstTap = true;
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    const label = enabled ? "Tắt nhạc" : "Bật nhạc";
    this.button.title = label;
    this.button.setAttribute("aria-label", label);
    this.button.setAttribute("aria-pressed", String(enabled));
    this.button.classList.toggle("on", enabled);
  }

  pause() {
    this.audio.pause();
  }

  async sync(time) {
    if (!this.enabled || document.hidden) {
      this.pause();
      return;
    }
    if (time >= Timing.audioEnd) return;

    try {
      this.audio.currentTime = Math.max(0, time);
      await this.audio.play();
    } catch (error) {
      // Khi vừa phát lại hoặc ẩn tab, trình duyệt có thể hủy lệnh play trước.
      if (error.name === "AbortError") return;
      this.setEnabled(false);
      this.firstTap = true;
    }
  }
}
