// Keyboard and mouse input. Arrows or WASD drive, SPACE or E uses
// the held item, SHIFT drifts, M mutes. The mouse steers by where it
// sits across the window and a click uses the item, so the game is
// playable with either hand or both, as the brief asks.

export class FairInput {
  constructor(target) {
    this.keys = new Set();
    this.mouseX = 0.5;
    this.mouseActive = false;
    this.itemPressed = false;
    this.menuPressed = [];
    const el = target || window;
    el.addEventListener('keydown', (event) => {
      const key = event.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
        event.preventDefault();
      }
      if (!this.keys.has(key)) this.menuPressed.push(key);
      this.keys.add(key);
      if (key === ' ' || key === 'e') this.itemPressed = true;
    });
    el.addEventListener('keyup', (event) => {
      this.keys.delete(event.key.toLowerCase());
    });
    el.addEventListener('mousemove', (event) => {
      this.mouseX = event.clientX / Math.max(1, window.innerWidth);
      this.mouseActive = true;
    });
    el.addEventListener('mousedown', () => { this.itemPressed = true; });
    el.addEventListener('touchstart', (event) => {
      const touch = event.touches[0];
      if (touch) this.mouseX = touch.clientX / Math.max(1, window.innerWidth);
      this.mouseActive = true;
    }, { passive: true });
  }

  takeMenuPress() {
    return this.menuPressed.length ? this.menuPressed.shift() : null;
  }

  takeItemPress() {
    const pressed = this.itemPressed;
    this.itemPressed = false;
    return pressed;
  }

  control() {
    const left = this.keys.has('arrowleft') || this.keys.has('a');
    const right = this.keys.has('arrowright') || this.keys.has('d');
    const up = this.keys.has('arrowup') || this.keys.has('w');
    const down = this.keys.has('arrowdown') || this.keys.has('s');
    let steer = (right ? 1 : 0) - (left ? 1 : 0);
    if (steer === 0 && this.mouseActive && up) {
      steer = Math.max(-1, Math.min(1, (this.mouseX - 0.5) * 2.4));
    }
    return {
      steer,
      throttle: up ? 1 : 0,
      brake: down ? 1 : 0,
      drift: this.keys.has('shift'),
    };
  }
}

export const AUTOPILOT_CONTROL = { steer: 0, throttle: 1, brake: 0, drift: false };
