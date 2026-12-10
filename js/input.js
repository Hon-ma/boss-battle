window.TP = window.TP || {};

TP.Input = {
  keys: {},
  justPressed: {},
  history: [],
  lastTapDir: { dir: 0, time: 0 },
  dashQueueDir: 0,

  init() {
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      TP.Sound.init();
      if (e.repeat) return;

      if (!this.keys[e.code]) {
        this.justPressed[e.code] = true;
        if (e.code === 'KeyM') TP.Sound.muted = !TP.Sound.muted;
        const now = performance.now();
        if (e.code === 'KeyD' || e.code === 'ArrowRight') {
          if (this.lastTapDir.dir === 1 && now - this.lastTapDir.time < 250) {
            this.dashQueueDir = 1;
            this.lastTapDir = { dir: 0, time: 0 };
          } else {
            this.lastTapDir = { dir: 1, time: now };
          }
        } else if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
          if (this.lastTapDir.dir === -1 && now - this.lastTapDir.time < 250) {
            this.dashQueueDir = -1;
            this.lastTapDir = { dir: 0, time: 0 };
          } else {
            this.lastTapDir = { dir: -1, time: now };
          }
        }
      }
      this.keys[e.code] = true;
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });
  },

  isDown(action) {
    const k = this.keys;
    switch (action) {
      case 'left': return k['KeyA'] || k['ArrowLeft'];
      case 'right': return k['KeyD'] || k['ArrowRight'];
      case 'up': return k['KeyW'] || k['ArrowUp'];
      case 'down': return k['KeyS'] || k['ArrowDown'];
      case 'jump': return k['KeyW'] || k['ArrowUp'];
      case 'attack': return k['Space'];
      case 'parry': return k['KeyC'];
      case 'wire': return k['KeyX'];
    }
    return false;
  },

  wasPressed(action) {
    const jp = this.justPressed;
    switch (action) {
      case 'left': return jp['KeyA'] || jp['ArrowLeft'];
      case 'right': return jp['KeyD'] || jp['ArrowRight'];
      case 'up': return jp['KeyW'] || jp['ArrowUp'];
      case 'down': return jp['KeyS'] || jp['ArrowDown'];
      case 'jump': return jp['KeyW'] || jp['ArrowUp'];
      case 'attack': return jp['Space'];
      case 'parry': return jp['KeyC'];
      case 'wire': return jp['KeyX'];
      case 'confirm': return jp['Enter'] || jp['KeyR'];
      case 'selectConfirm': return jp['Enter'] || jp['Space'];
      case 'back': return jp['Escape'];
      case 'skip': return jp['Enter'];
    }
    return false;
  },

  anyPressed() {
    return Object.values(this.justPressed).some(Boolean);
  },

  recordDirection(facing, now) {
    const l = this.isDown('left'), r = this.isDown('right'), u = this.isDown('up'), d = this.isDown('down');
    let hx = (r ? 1 : 0) - (l ? 1 : 0);
    if (facing < 0) hx = -hx;
    const vy = (u ? 1 : 0) - (d ? 1 : 0);
    let dir = 5;
    if (vy < 0) dir = hx === 0 ? 2 : (hx > 0 ? 3 : 1);
    else if (vy > 0) dir = hx === 0 ? 8 : (hx > 0 ? 9 : 7);
    else dir = hx === 0 ? 5 : (hx > 0 ? 6 : 4);

    if (this.history.length === 0 || this.history[this.history.length - 1].dir !== dir) {
      this.history.push({ dir, time: now });
      if (this.history.length > 20) this.history.shift();
    }
  },

  checkHadouken(now) {
    const recent = this.history.filter(h => now - h.time <= 380).map(h => h.dir);
    let step = 0;
    for (const d of recent) {
      if (step === 0 && d === 2) step = 1;
      else if (step === 1 && (d === 3 || d === 6)) step = d === 3 ? 2 : 3;
      else if (step === 2 && d === 6) step = 3;
    }
    return step === 3;
  },

  endFrame() {
    this.dashQueueDir = 0;
    for (const k in this.justPressed) this.justPressed[k] = false;
  }
};
