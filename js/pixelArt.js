window.TP = window.TP || {};

TP.Const = {
  PW: 480,
  PH: 270,
  WORLD_W: 960,
  GROUND_Y: 238,
  ANCHORS: [
    { x: 130, y: 76 },
    { x: 300, y: 52 },
    { x: 480, y: 68 },
    { x: 660, y: 52 },
    { x: 830, y: 76 }
  ],
  BRAZIERS: [75, 340, 620, 885]
};

TP.PixelArt = {
  BAYER4: [
    [ 0,  8,  2, 10],
    [12,  4, 14,  6],
    [ 3, 11,  1,  9],
    [15,  7, 13,  5]
  ],

  createSprite(rows, palette) {
    const h = rows.length, w = rows[0].length;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const ch = rows[y][x];
        if (ch !== '.' && palette[ch]) {
          g.fillStyle = palette[ch];
          g.fillRect(x, y, 1, 1);
        }
      }
    }
    return c;
  },

  // 汎用ピクセルアート・シェーダー（陰影＋ベイヤーディザリング＋ひび割れ＋1pxアウトライン）
  buildPart(w, h, shapeFn, opts = {}) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    const img = g.createImageData(w, h);
    const data = img.data;
    const mask = new Uint8Array(w * h);

    const shades = opts.shades || [ [22, 27, 46], [40, 49, 76], [72, 88, 126], [122, 146, 192] ];
    const goldShades = opts.altShades || [ [92, 68, 26], [148, 110, 42], [212, 164, 62], [255, 224, 115] ];
    const glowCol = opts.glowCol || [76, 212, 255];
    const brightCol = opts.brightCol || [220, 252, 255];
    const outlineCol = opts.outlineCol || [8, 10, 18];

    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const info = shapeFn(x, y, w, h);
        if (!info) continue;
        const idx = y * w + x;
        mask[idx] = 1;

        let rgb;
        if (info.type === 'GLOW') {
          rgb = info.bright ? brightCol : glowCol;
        } else {
          const pal = info.type === 'GOLD' ? goldShades : shades;
          const light = (info.shade !== undefined) ? info.shade : (1 - (x / w) * 0.52 - (y / h) * 0.42);
          const scaled = Math.max(0, Math.min(2.99, light * 3.15));
          const baseIdx = Math.floor(scaled);
          const frac = scaled - baseIdx;
          const threshold = this.BAYER4[y & 3][x & 3] / 16;
          const finalIdx = Math.min(3, baseIdx + (frac > threshold ? 1 : 0));
          rgb = pal[finalIdx];
          if (((x * 17 + y * 31) % 29 === 0) && finalIdx > 0 && info.type !== 'GOLD' && !opts.noNoise) {
            rgb = pal[finalIdx - 1];
          }
        }
        const p = idx * 4;
        data[p] = rgb[0]; data[p + 1] = rgb[1]; data[p + 2] = rgb[2];
        data[p + 3] = (info.alpha !== undefined) ? info.alpha : 255;
      }
    }

    if (opts.cracks) {
      for (const cr of opts.cracks) {
        let cx = cr.x, cy = cr.y;
        for (let i = 0; i < cr.len; i++) {
          const ix = Math.round(cx), iy = Math.round(cy);
          if (ix > 1 && ix < w - 1 && iy > 1 && iy < h - 1 && mask[iy * w + ix]) {
            const p = (iy * w + ix) * 4;
            const col = cr.glow ? glowCol : outlineCol;
            data[p] = col[0]; data[p + 1] = col[1]; data[p + 2] = col[2];
          }
          cx += cr.dx + Math.sin(i * 0.7) * 0.6;
          cy += cr.dy;
        }
      }
    }

    if (!opts.noOutline) {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const idx = y * w + x;
          if (mask[idx]) continue;
          const near = (x > 0 && mask[idx - 1]) || (x < w - 1 && mask[idx + 1]) ||
                       (y > 0 && mask[idx - w]) || (y < h - 1 && mask[idx + w]);
          if (near) {
            const p = idx * 4;
            data[p] = outlineCol[0]; data[p + 1] = outlineCol[1]; data[p + 2] = outlineCol[2]; data[p + 3] = 255;
          }
        }
      }
    }
    g.putImageData(img, 0, 0);
    return c;
  },

  initAssets() {
    const P_PAL = {
      'K': '#090a12', 'D': '#1e2840', 'M': '#384e7a', 'L': '#668cd1',
      'E': '#66ffff', 'R': '#ff3355', 'S': '#d4ebff', 'W': '#ffffff'
    };
    this.playerSprites = {
      idle: this.createSprite([
        '.......KKKK.......', '......KMMMMK......', '.....KMMLLMMK.....', '.....KMKKKEEK.....',
        '.....KDDDDDDK.....', '....KRRDDDDMMK....', '...KRRKMMMMMMMK...', '......KMMLLMMMK...',
        '......KDDDDDDK....', '.....KSDDDDDDSK...', '.....KMMMMMMMMK...', '.....KDDKKKKDDK...',
        '.....KDDK..KDDK...', '.....KDDK..KDDK...', '.....KMMK..KMMK...', '.....KDDK..KDDK...',
        '....KDDDK..KDDDK..', '....KKKKK..KKKKK..'
      ], P_PAL),
      run1: this.createSprite([
        '........KKKK......', '.......KMMMMK.....', '......KMMLLMMK....', '......KMKKKEEK....',
        '......KDDDDDDK....', '....KKRRDDDDMK....', '..KRRRKMMMMMMMK...', '......KMMLLMMK....',
        '.....KSDDDDDDK....', '....KSSMMMMMMK....', '.....KDDDDDDK.....', '....KDDK..KDDK....',
        '...KDDK....KDDK...', '...KMMK.....KMMK..', '..KDDK......KDDDK.', '..KKKK......KKKKK.'
      ], P_PAL),
      run2: this.createSprite([
        '.......KKKK.......', '......KMMMMK......', '.....KMMLLMMK.....', '.....KMKKKEEK.....',
        '.....KDDDDDDK.....', '....KRRDDDDMK.....', '...KRRKMMMMMMK....', '......KMMLLMMK....',
        '......KDDDDDDK....', '.....KSMMMMMMSK...', '......KDDDDDDK....', '......KDDKKDDK....',
        '.....KDDK..KDDK...', '.....KMMK..KMMK...', '.....KDDDK.KDDK...', '.....KKKKKKKKKK...'
      ], P_PAL),
      jump: this.createSprite([
        '.......KKKK.......', '......KMMMMK......', '.....KMMLLMMK.....', '.....KMKKKEEK.....',
        '.....KDDDDDDK.....', '....KRRDDDDMMK....', '...KRRKMMMMMMMK...', '.....KSMMLLMMK....',
        '....KSSDDDDDDK....', '.....KMMMMMMMK....', '.....KDDKKKDDK....', '....KDDK...KDDK...',
        '....KMMK...KMMK...', '...KDDDK....KDDK..', '...KKKKK....KKKK..'
      ], P_PAL),
      attack: this.createSprite([
        '........KKKK......', '.......KMMMMK.....', '......KMMLLMMK....', '......KMKKKEEK....',
        '......KDDDDDDK....', '....KRRDDDDMMKSSWW', '..KRRKMMMMMMKSSSSW', '.....KMMLLMMKSSWW.',
        '.....KDDDDDDK.....', '....KMMMMMMMMK....', '....KDDK..KDDK....', '...KDDK....KDDK...',
        '..KMMK......KMMK..', '..KDDDK.....KDDDK.', '..KKKKK.....KKKKK.'
      ], P_PAL),
      parry: this.createSprite([
        '.......KKKK...WW..', '......KMMMMK..SW..', '.....KMMLLMMK.SW..', '.....KMKKKEEK.SW..',
        '.....KDDDDDDK.SW..', '....KRRDDDDMMKSW..', '...KRRKMMMMMMKSW..', '.....KMMLLMMKKSW..',
        '.....KDDDDDDK.SK..', '....KMMMMMMMMK....', '....KDDK..KDDK....', '....KDDK..KDDK....',
        '...KMMK....KMMK...', '...KDDDK..KDDDK...', '...KKKKK..KKKKK...'
      ], P_PAL),
      plunge: this.createSprite([
        '......KKKK........', '.....KMMMMK.......', '....KMMLLMMK......', '....KMKKKEEK......',
        '....KDDDDDDK......', '...KRRDDDDMMK.....', '..KRRKMMMMMMK.....', '....KMMLLMMK......',
        '....KDDDDDDK......', '....KMMMMMMK......', '....KDDKKDDK......', '.....KDDKDDK......',
        '.....KSSKSSK......', '......KSSSK.......', '......KSWSK.......', '......KSWSK.......',
        '.......KWWK.......', '.......KWK........', '........K.........'
      ], P_PAL)
    };

    const GY = TP.Const.GROUND_Y, PH = TP.Const.PH, WW = TP.Const.WORLD_W;

    // 遠景：夜空と割れた巨月
    const sky = document.createElement('canvas');
    sky.width = 640; sky.height = GY;
    const sg = sky.getContext('2d');
    const skyCols = ['#060710', '#090b18', '#0d1022', '#12162e', '#171c38'];
    for (let y = 0; y < GY; y++) {
      sg.fillStyle = skyCols[Math.min(skyCols.length - 1, Math.floor((y / GY) * skyCols.length))];
      sg.fillRect(0, y, sky.width, 1);
    }
    const mx = 220, my = 78, mr = 46;
    for (let y = my - mr; y <= my + mr; y++) {
      for (let x = mx - mr; x <= mx + mr; x++) {
        if (Math.hypot(x - mx, y - my) <= mr) {
          if (Math.abs((x - mx) * 0.7 - (y - my) * 0.4 + Math.sin(y * 0.2) * 3) < 1.8 && y > my - 25) continue;
          const lit = 1 - (x - (mx - mr)) / (mr * 2.2) - (y - (my - mr)) / (mr * 2.4);
          sg.fillStyle = lit > (this.BAYER4[y & 3][x & 3] / 16) * 0.9 ? '#364575' : '#202848';
          sg.fillRect(x, y, 1, 1);
        }
      }
    }
    this.skyCache = sky;

    // 中景：古代遺跡の柱群
    const mid = document.createElement('canvas');
    mid.width = 760; mid.height = GY;
    const mg = mid.getContext('2d');
    const pillars = [
      { x: 35, w: 28, top: 20 }, { x: 140, w: 20, top: 68 },
      { x: 265, w: 26, top: 40 }, { x: 390, w: 22, top: 55 },
      { x: 520, w: 28, top: 28 }, { x: 650, w: 24, top: 48 }
    ];
    for (const p of pillars) {
      mg.fillStyle = '#0a0d1a'; mg.fillRect(p.x, p.top, p.w, GY - p.top);
      mg.fillStyle = '#151c33'; mg.fillRect(p.x + 2, p.top + 4, 3, GY - p.top - 8);
      mg.fillStyle = '#060710'; mg.fillRect(p.x + p.w - 6, p.top, 6, 8);
    }
    this.midCache = mid;

    // 床石畳
    const fl = document.createElement('canvas');
    fl.width = WW; fl.height = PH - GY;
    const fg = fl.getContext('2d');
    fg.fillStyle = '#121524'; fg.fillRect(0, 0, WW, fl.height);
    for (let y = 0; y < fl.height; y += 8) {
      fg.fillStyle = '#090a12'; fg.fillRect(0, y, WW, 1);
      const off = (y % 16 === 0) ? 0 : 12;
      for (let x = off; x < WW; x += 24) fg.fillRect(x, y, 1, 8);
      fg.fillStyle = '#1f253d'; fg.fillRect(0, y + 1, WW, 1);
    }
    this.floorCache = fl;
  }
};
