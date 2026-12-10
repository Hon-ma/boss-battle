window.TP = window.TP || {};
TP.Bosses = TP.Bosses || {};

TP.BossUtil = {
  lerp(a, b, t) { return a + (b - a) * t; },
  pointToSeg(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy;
    if (l2 === 0) return Math.hypot(px - x1, py - y1);
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / l2));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  },
  drawWindupCross(ctx, x, y, isUnblockable) {
    const col = isUnblockable ? '#ff2222' : '#ffe044';
    const sx = Math.round(x), sy = Math.round(y);
    const len = 15 + (Math.floor(performance.now() / 55) % 5);
    ctx.fillStyle = col;
    ctx.fillRect(sx - len, sy - 1, len * 2, 2);
    ctx.fillRect(sx - 1, sy - len, 2, len * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx - 3, sy - 3, 6, 6);
  }
};
