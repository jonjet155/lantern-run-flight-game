// input.js — keyboard + mouse, one job: tell the game what the pilot is doing.
// Keys: Up/W climb, Down/S descend, Left/A throttle down, Right/D throttle up,
// Space flare/brake, M mute, Enter confirm, Esc pause. Mouse clicks land on buttons.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, clicked: false };
    this._down = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (!this.keys.has(e.key)) this.pressed.add(e.key);
      this.keys.add(e.key);
    };
    this._up = (e) => this.keys.delete(e.key);
    this._move = (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
    };
    this._click = (e) => { this._move(e); this.mouse.clicked = true; };
    window.addEventListener('keydown', this._down);
    window.addEventListener('keyup', this._up);
    canvas.addEventListener('mousemove', this._move);
    canvas.addEventListener('click', this._click);
  }

  held(...names) {
    return names.some((n) => this.keys.has(n));
  }

  wasPressed(...names) {
    return names.some((n) => this.pressed.has(n));
  }

  takeClick() {
    const c = this.mouse.clicked;
    this.mouse.clicked = false;
    return c ? { x: this.mouse.x, y: this.mouse.y } : null;
  }

  endFrame() {
    this.pressed.clear();
  }
}
