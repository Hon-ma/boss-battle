window.TP = window.TP || {};

TP.Player = {
  x: 240, y: 238, vx: 0, vy: 0, facing: 1,
  hp: 100, maxHp: 100, gauge: 25, maxGauge: 100,
  grounded: true, jumpsLeft: 2,
  state: 'IDLE', stateTimer: 0, invulnTimer: 0,
  parryWindow: 0, counterWindow: 0, plungeCooldown: 0, dashCooldown: 0, slowTimer: 0,
  comboStep: 0, comboResetTimer: 0, attackType: 'NORMAL1',
  attackHitIds: new Set(), plungeStartY: 0, wireTarget: null,
  afterimages: [],
  scarf: [],
  lastSkillLabel: '', lastSkillTimer: 0,
  parryCount: 0, maxCombo: 0, currentHitCombo: 0, hitComboTimer: 0,

  reset() {
    const GY = TP.Const.GROUND_Y;
    this.x = 220; this.y = GY; this.vx = 0; this.vy = 0; this.facing = 1;
    this.hp = this.maxHp; this.gauge = 25;
    this.grounded = true; this.jumpsLeft = 2;
    this.state = 'IDLE'; this.stateTimer = 0; this.invulnTimer = 0;
    this.parryWindow = 0; this.counterWindow = 0;
    this.plungeCooldown = 0; this.dashCooldown = 0; this.slowTimer = 0;
    this.comboStep = 0; this.comboResetTimer = 0;
    this.afterimages = [];
    this.scarf = Array.from({ length: 7 }, () => ({ x: this.x, y: GY - 13 }));
    this.lastSkillLabel = ''; this.lastSkillTimer = 0;
    this.parryCount = 0; this.maxCombo = 0; this.currentHitCombo = 0; this.hitComboTimer = 0;
  },

  getBestWireTarget(boss) {
    const candidates = TP.Const.ANCHORS.map(a => ({ x: a.x, y: a.y, type: 'ANCHOR' }));
    if (boss && boss.getWireTargets) {
      candidates.push(...boss.getWireTargets());
    }
    const I = TP.Input;
    let aimDx = (I.isDown('right') ? 1 : 0) - (I.isDown('left') ? 1 : 0);
    let aimDy = (I.isDown('down') ? 1 : 0) - (I.isDown('up') ? 1 : 0);
    const hasDirInput = (aimDx !== 0 || aimDy !== 0);
    if (!hasDirInput) { aimDx = this.facing * 0.65; aimDy = -0.75; }
    const aimLen = Math.hypot(aimDx, aimDy) || 1;
    aimDx /= aimLen; aimDy /= aimLen;

    let best = null, bestScore = -Infinity;
    for (const c of candidates) {
      const dx = c.x - this.x, dy = c.y - (this.y - 12);
      const dist = Math.hypot(dx, dy);
      if (dist < 22 || dist > 360) continue;
      const dot = (dx / dist) * aimDx + (dy / dist) * aimDy;
      if (dot < (hasDirInput ? -0.15 : -0.35)) continue;
      const distScore = 1 - Math.abs(dist - 150) / 360;
      const bossBonus = c.type && c.type.startsWith('BOSS') ? 0.25 : 0;
      const score = dot * 2.2 + distScore + bossBonus;
      if (score > bestScore) { bestScore = score; best = c; }
    }
    return best;
  },

  startAttack(type, boss) {
    this.state = 'ATTACK';
    this.attackType = type;
    this.attackHitIds.clear();
    this.stateTimer = 0;
    const E = TP.Effects, S = TP.Sound;

    if (type === 'NORMAL1') {
      this.vx = this.facing * 1.8; S.slash(1);
      E.addSlash(this.x + this.facing * 10, this.y - 10, this.facing > 0 ? -0.2 : Math.PI + 0.2, 24, 1.8, '#66e0ff');
      this.lastSkillLabel = '斬撃 I';
    } else if (type === 'NORMAL2') {
      this.vx = this.facing * 2.4; S.slash(2);
      E.addSlash(this.x + this.facing * 11, this.y - 11, this.facing > 0 ? 0.2 : Math.PI - 0.2, 27, 2.0, '#88f0ff');
      this.lastSkillLabel = '斬撃 II';
    } else if (type === 'NORMAL3') {
      this.vx = this.facing * 3.4; S.slash(3);
      E.addSlash(this.x + this.facing * 12, this.y - 11, this.facing > 0 ? 0 : Math.PI, 32, 2.4, '#ffd866', true);
      this.lastSkillLabel = '連撃フィニッシュ';
    } else if (type === 'UPPER') {
      this.vy = -5.9; this.vx = this.facing * 1.2; this.grounded = false; S.slash(3);
      E.addSlash(this.x + this.facing * 7, this.y - 16, this.facing > 0 ? -Math.PI * 0.4 : -Math.PI * 0.6, 30, 2.2, '#70ffda', true);
      this.lastSkillLabel = 'コマンド: 昇竜斬り (↑+Space)';
    } else if (type === 'PLUNGE') {
      this.vx = this.facing * 0.8; this.vy = 8.2; this.plungeStartY = this.y;
      this.plungeCooldown = 58; S.slash(2);
      this.lastSkillLabel = 'コマンド: 兜割り (空中↓+Space)';
    } else if (type === 'STINGER') {
      this.vx = this.facing * 7.6; this.vy = Math.min(0, this.vy);
      S.slash(3); S.dash();
      E.addSlash(this.x + this.facing * 16, this.y - 10, this.facing > 0 ? 0 : Math.PI, 34, 0.8, '#ffaa44', true);
      this.lastSkillLabel = 'コマンド: 疾風突き (ダッシュ中+Space)';
    } else if (type === 'COUNTER') {
      this.vx = this.facing * 5.2; this.invulnTimer = 20; S.slash(4);
      E.addSlash(this.x + this.facing * 13, this.y - 11, this.facing > 0 ? -0.1 : Math.PI + 0.1, 46, 2.6, '#ffe066', true);
      E.addShockwave(this.x, this.y - 11, '#ffe066', 44, 2);
      this.lastSkillLabel = 'カウンター: 一閃！';
    } else if (type === 'ULT' || type === 'TRUE_ULT') {
      const isTrue = type === 'TRUE_ULT';
      this.gauge = 0; this.invulnTimer = 45;
      this.vx = this.facing * (isTrue ? 6.2 : 4.5); this.vy = -0.8;
      S.ultimate(isTrue);
      E.triggerFlash(isTrue ? 0.5 : 0.32, isTrue ? '#ffaa33' : '#66ddff');
      E.triggerSlowMo(isTrue ? 24 : 14, 0.35);
      E.addShockwave(this.x, this.y - 11, isTrue ? '#ff9922' : '#44ddff', isTrue ? 105 : 72, 3);
      E.addSlash(this.x + this.facing * 20, this.y - 12, this.facing > 0 ? 0 : Math.PI, isTrue ? 68 : 50, 3.0, isTrue ? '#ff7722' : '#44eeff', true);
      this.lastSkillLabel = isTrue ? '★コマンド奥義: 真・蒼炎一閃！' : '奥義: 蒼炎閃';
      E.spawnFloatingText(this.x, this.y - 32, isTrue ? 'COMMAND BONUS! 真・奥義' : '奥義発動！', isTrue ? '#ffcc33' : '#66eeff', isTrue ? 26 : 22);
    }
    this.lastSkillTimer = 95;
  },

  update(dt, now, boss) {
    const I = TP.Input, E = TP.Effects, S = TP.Sound;
    const GY = TP.Const.GROUND_Y, WW = TP.Const.WORLD_W;

    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.parryWindow > 0) this.parryWindow -= dt;
    if (this.counterWindow > 0) this.counterWindow -= dt;
    if (this.plungeCooldown > 0) this.plungeCooldown -= dt;
    if (this.dashCooldown > 0) this.dashCooldown -= dt;
    if (this.slowTimer > 0) this.slowTimer -= dt;
    if (this.comboResetTimer > 0) { this.comboResetTimer -= dt; if (this.comboResetTimer <= 0) this.comboStep = 0; }
    if (this.lastSkillTimer > 0) this.lastSkillTimer -= dt;
    if (this.hitComboTimer > 0) { this.hitComboTimer -= dt; if (this.hitComboTimer <= 0) this.currentHitCombo = 0; }

    this.gauge = Math.min(this.maxGauge, this.gauge + 0.022 * dt);
    const moveDir = (I.isDown('right') ? 1 : 0) - (I.isDown('left') ? 1 : 0);
    const canAct = (this.state === 'IDLE' || this.state === 'RUN' || this.state === 'JUMP');
    const canCancel = (this.state === 'ATTACK' && this.attackType.startsWith('NORMAL') && this.stateTimer > 9);

    const bossFocusX = boss ? boss.getFocusX(this.x) : this.x + this.facing;

    if ((canAct || canCancel || this.state === 'PARRY') && this.gauge >= this.maxGauge) {
      const hadou = I.checkHadouken(now);
      if (I.wasPressed('attack') && (I.isDown('parry') || hadou)) {
        if (bossFocusX !== this.x) this.facing = bossFocusX > this.x ? 1 : -1;
        this.startAttack(hadou ? 'TRUE_ULT' : 'ULT', boss);
      } else if (I.wasPressed('parry') && I.isDown('attack')) {
        if (bossFocusX !== this.x) this.facing = bossFocusX > this.x ? 1 : -1;
        this.startAttack('ULT', boss);
      }
    }

    if ((canAct || canCancel || this.state === 'DASH' || this.state === 'WIRE') && I.wasPressed('parry') && this.state !== 'ATTACK') {
      this.state = 'PARRY'; this.stateTimer = 0; this.parryWindow = 13;
      this.vx *= 0.25;
      if (moveDir !== 0) this.facing = moveDir;
    }

    if ((canAct || this.state === 'DASH' || canCancel) && I.wasPressed('wire')) {
      const target = this.getBestWireTarget(boss);
      if (target) {
        this.state = 'WIRE'; this.stateTimer = 0; this.wireTarget = target;
        this.grounded = false; this.jumpsLeft = Math.max(1, this.jumpsLeft);
        this.invulnTimer = Math.max(this.invulnTimer, 6);
        this.facing = target.x >= this.x ? 1 : -1;
        S.wire();
        E.spawnParticles(this.x, this.y - 12, '#55eeff', 8, 2.5, 1.5);
      }
    }

    if ((canAct || canCancel || this.state === 'WIRE') && I.dashQueueDir !== 0 && this.dashCooldown <= 0) {
      this.state = 'DASH'; this.stateTimer = 0;
      this.dashCooldown = 16;
      this.invulnTimer = Math.max(this.invulnTimer, 15);
      this.facing = I.dashQueueDir;
      this.vx = this.facing * 6.9; this.vy = 0;
      S.dash();
      E.spawnParticles(this.x, this.y - 10, '#88eeff', 7, 2.2, 1.5);
    }

    if (I.wasPressed('attack')) {
      if (this.state === 'IDLE' || this.state === 'RUN' || this.state === 'JUMP' || this.state === 'WIRE' || this.state === 'DASH') {
        if (this.counterWindow > 0) {
          this.counterWindow = 0;
          if (bossFocusX !== this.x) this.facing = bossFocusX > this.x ? 1 : -1;
          this.startAttack('COUNTER', boss);
        } else if (this.state === 'DASH') {
          this.startAttack('STINGER', boss);
        } else if (!this.grounded && I.isDown('down') && this.y < GY - 18 && this.plungeCooldown <= 0) {
          this.startAttack('PLUNGE', boss);
        } else if (this.grounded && I.isDown('up')) {
          if (moveDir !== 0) this.facing = moveDir;
          this.startAttack('UPPER', boss);
        } else {
          if (moveDir !== 0) this.facing = moveDir;
          this.comboStep = (this.comboStep % 3) + 1;
          this.comboResetTimer = 32;
          this.startAttack('NORMAL' + this.comboStep, boss);
        }
      } else if (canCancel && this.stateTimer > 9) {
        if (moveDir !== 0) this.facing = moveDir;
        this.comboStep = (this.comboStep % 3) + 1;
        this.comboResetTimer = 32;
        this.startAttack('NORMAL' + this.comboStep, boss);
      }
    }

    if (I.wasPressed('jump') && (canAct || this.state === 'WIRE' || this.state === 'DASH') && this.jumpsLeft > 0) {
      this.vy = -5.4; this.grounded = false; this.jumpsLeft--;
      this.state = 'JUMP';
      E.spawnParticles(this.x, this.y, '#aaddff', 6, 1.8, 1.5);
    }

    this.stateTimer += dt;
    const slowMult = this.slowTimer > 0 ? 0.52 : 1.0;

    if (this.state === 'IDLE' || this.state === 'RUN' || this.state === 'JUMP') {
      const accel = (this.grounded ? 0.65 : 0.42) * slowMult;
      const maxSpd = 3.05 * slowMult;
      if (moveDir !== 0) {
        this.facing = moveDir;
        this.vx = Math.max(-maxSpd, Math.min(maxSpd, this.vx + moveDir * accel * dt));
      } else this.vx *= Math.pow(this.grounded ? 0.72 : 0.9, dt);
      this.vy += 0.27 * dt;
      if (this.grounded) this.state = Math.abs(this.vx) > 0.25 ? 'RUN' : 'IDLE';
      else this.state = 'JUMP';
    } else if (this.state === 'DASH') {
      this.afterimages.push({ x: this.x, y: this.y, facing: this.facing, alpha: 0.7 });
      if (this.stateTimer >= 12) { this.vx *= 0.4; this.state = this.grounded ? 'IDLE' : 'JUMP'; }
    } else if (this.state === 'WIRE') {
      const t = this.wireTarget, dx = t.x - this.x, dy = t.y - (this.y - 10), dist = Math.hypot(dx, dy);
      if (dist < 20 || this.stateTimer > 22) {
        this.vx = (dx / (dist || 1)) * 2.8;
        this.vy = -2.8;
        this.jumpsLeft = Math.max(1, this.jumpsLeft);
        this.state = 'JUMP';
      } else {
        this.vx = (dx / dist) * 9.4; this.vy = (dy / dist) * 9.4;
        this.afterimages.push({ x: this.x, y: this.y, facing: this.facing, alpha: 0.55 });
      }
    } else if (this.state === 'PARRY') {
      this.vx *= 0.8; this.vy += 0.27 * dt;
      if ((!I.isDown('parry') && this.stateTimer > 14) || this.stateTimer > 28) {
        this.state = this.grounded ? 'IDLE' : 'JUMP';
      }
    } else if (this.state === 'ATTACK') {
      if (this.attackType === 'PLUNGE') {
        this.vy = 8.6;
        this.afterimages.push({ x: this.x, y: this.y, facing: this.facing, alpha: 0.6 });
        this.checkAttackHit(boss);
        if (this.y >= GY) {
          const dropDist = Math.max(15, GY - this.plungeStartY);
          S.bossSlam(); E.triggerHitStop(5, 3.5);
          E.addShockwave(this.x, GY, '#66eeff', 42 + dropDist * 0.2, 2);
          E.spawnParticles(this.x, GY, '#88eeff', 14, 3.2, 2);
          this.state = 'IDLE';
        }
      } else {
        this.vx *= Math.pow(0.84, dt);
        if (this.attackType !== 'STINGER' && this.attackType !== 'ULT' && this.attackType !== 'TRUE_ULT') this.vy += 0.22 * dt;
        if (this.stateTimer >= 2 && this.stateTimer <= 13) this.checkAttackHit(boss);
        const endDur = (this.attackType === 'ULT' || this.attackType === 'TRUE_ULT') ? 28 : (this.attackType === 'NORMAL3' ? 20 : 15);
        if (this.stateTimer >= endDur) this.state = this.grounded ? 'IDLE' : 'JUMP';
      }
    } else if (this.state === 'HURT') {
      this.vx *= 0.92; this.vy += 0.27 * dt;
      if (this.stateTimer > 20) this.state = this.grounded ? 'IDLE' : 'JUMP';
    }

    this.x += this.vx * dt; this.y += this.vy * dt;
    if (this.y >= GY) {
      this.y = GY; this.vy = 0; this.grounded = true; this.jumpsLeft = 2;
    } else this.grounded = false;
    this.x = Math.max(18, Math.min(WW - 18, this.x));

    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].alpha -= 0.08 * dt;
      if (this.afterimages[i].alpha <= 0) this.afterimages.splice(i, 1);
    }

    let prevX = this.x - this.facing * 2, prevY = this.y - 13;
    for (let i = 0; i < this.scarf.length; i++) {
      const s = this.scarf[i];
      s.x += -this.facing * 0.85 - this.vx * 0.15;
      s.y += Math.sin(performance.now() * 0.015 + i * 0.8) * 0.45 + 0.2;
      const dx = s.x - prevX, dy = s.y - prevY, d = Math.hypot(dx, dy) || 1;
      if (d > 2.6) { s.x = prevX + (dx / d) * 2.6; s.y = prevY + (dy / d) * 2.6; }
      prevX = s.x; prevY = s.y;
    }
  },

  checkAttackHit(boss) {
    if (!boss || boss.isDead()) return;
    let hx = this.x + this.facing * 18, hy = this.y - 12, reach = 26, baseDmg = 24;
    if (this.attackType === 'NORMAL2') baseDmg = 28;
    else if (this.attackType === 'NORMAL3') { baseDmg = 46; reach = 32; }
    else if (this.attackType === 'UPPER') { baseDmg = 48; hy -= 8; reach = 32; }
    else if (this.attackType === 'PLUNGE') {
      const dropBonus = Math.min(1.65, 1 + Math.max(0, this.y - this.plungeStartY) / 150);
      baseDmg = Math.round(78 * dropBonus); hx = this.x; hy = this.y - 6; reach = 26;
    }
    else if (this.attackType === 'STINGER') { baseDmg = 52; reach = 34; }
    else if (this.attackType === 'COUNTER') { baseDmg = 180; reach = 46; }
    else if (this.attackType === 'ULT') { baseDmg = 280; reach = 66; }
    else if (this.attackType === 'TRUE_ULT') { baseDmg = 410; reach = 84; }

    const targets = boss.getHitTargets();
    for (const t of targets) {
      if (this.attackHitIds.has('HIT')) break;
      if (Math.hypot(hx - t.x, hy - t.y) <= reach + t.r) {
        this.attackHitIds.add('HIT');
        const dmg = Math.round(baseDmg * t.mult);
        this.registerHit(dmg, t.crit);
        boss.onHit(dmg, (hx + t.x) * 0.5, (hy + t.y) * 0.5, t.crit, null, t.targetRef);

        const E = TP.Effects;
        if (this.attackType === 'COUNTER' || this.attackType === 'ULT' || this.attackType === 'TRUE_ULT') E.triggerHitStop(10, 5.5);
        else if (this.attackType === 'NORMAL3' || this.attackType === 'PLUNGE') E.triggerHitStop(5, 3);
        else E.triggerHitStop(2, 1.5);

        if (this.attackType === 'PLUNGE') {
          const fx = boss.getFocusX(this.x);
          this.vy = -3.8;
          this.vx = (this.x < fx ? -1 : 1) * 2.5;
          this.state = 'JUMP';
          this.jumpsLeft = 1;
          if (t.crit) E.spawnFloatingText(this.x, this.y - 22, 'WEAKPOINT CRUSH!', '#ffe066', 22);
        }
        break;
      }
    }
  },

  registerHit(dmg, isCrit) {
    this.currentHitCombo++;
    this.hitComboTimer = 140;
    if (this.currentHitCombo > this.maxCombo) this.maxCombo = this.currentHitCombo;
    this.gauge = Math.min(this.maxGauge, this.gauge + (isCrit ? 8 : 4));
  },

  receiveAttack(rawDmg, knockDir, ax, ay, canParry, boss, onParryCallback = null) {
    if (this.invulnTimer > 0 || TP.Game.state !== 'BATTLE') return;
    const E = TP.Effects, S = TP.Sound;

    if (canParry && this.state === 'PARRY' && this.parryWindow > 0) {
      this.parryCount++;
      this.invulnTimer = 26;
      this.counterWindow = 50;
      this.plungeCooldown = 0;
      this.gauge = Math.min(this.maxGauge, this.gauge + 30);
      this.hp = Math.min(this.maxHp, this.hp + 8);
      this.state = 'IDLE';
      this.vx = -knockDir * 1.4;

      S.parry();
      E.triggerHitStop(11, 5);
      E.triggerSlowMo(15, 0.3);
      E.triggerFlash(0.35, '#ffe877');

      const px = (this.x + ax) * 0.5, py = this.y - 12;
      E.addShockwave(px, py, '#ffe055', 75, 3);
      E.spawnParticles(px, py, '#ffee77', 30, 5.2, 2, 0.08);
      E.spawnFloatingText(this.x, this.y - 26, 'JUST PARRY! (+HP)', '#ffe055', 26);

      if (onParryCallback) {
        onParryCallback();
      } else if (boss && boss.onParried) {
        boss.onParried(knockDir);
      }
      return;
    }

    if (canParry && this.state === 'PARRY') {
      const chip = Math.round(rawDmg * 0.45);
      this.hp = Math.max(0, this.hp - chip);
      this.invulnTimer = 30;
      this.vx = knockDir * 3.8;
      S.guard();
      E.triggerHitStop(4, 2.5);
      E.spawnParticles(this.x, this.y - 10, '#aaaaff', 10, 2.8, 1.5);
      E.spawnFloatingText(this.x, this.y - 24, `GUARD -${chip}`, '#aaccff', 18);
    } else {
      this.hp = Math.max(0, this.hp - rawDmg);
      this.invulnTimer = 46;
      this.state = 'HURT';
      this.stateTimer = 0;
      this.vx = knockDir * 4.5;
      this.vy = -2.6;
      this.grounded = false;
      this.currentHitCombo = 0;
      S.damage();
      E.triggerHitStop(8, 5.5);
      E.triggerFlash(0.35, '#ff2222');
      E.spawnParticles(this.x, this.y - 10, '#ff4444', 18, 3.8, 2);
      E.spawnFloatingText(this.x, this.y - 24, `-${rawDmg}`, '#ff5555', 24);
    }

    if (this.hp <= 0) {
      TP.Game.onPlayerDied();
    }
  },

  draw(ctx) {
    if (this.state === 'WIRE' && this.wireTarget) {
      ctx.strokeStyle = '#66ffff'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(Math.round(this.x), Math.round(this.y - 12));
      ctx.lineTo(Math.round(this.wireTarget.x), Math.round(this.wireTarget.y)); ctx.stroke();
    }
    for (const ai of this.afterimages) {
      ctx.save(); ctx.globalAlpha = ai.alpha * 0.55; ctx.fillStyle = '#44ddff';
      ctx.fillRect(Math.round(ai.x - 4), Math.round(ai.y - 17), 8, 17); ctx.restore();
    }
    ctx.fillStyle = this.counterWindow > 0 ? '#ffe055' : (this.slowTimer > 0 ? '#44ffaa' : '#ff3355');
    for (let i = 0; i < this.scarf.length; i++) {
      const sz = i < 3 ? 2 : 1;
      ctx.fillRect(Math.round(this.scarf[i].x), Math.round(this.scarf[i].y), sz, sz);
    }

    const sp = TP.PixelArt.playerSprites;
    let spr = sp.idle;
    if (this.state === 'RUN') spr = (Math.floor(performance.now() / 110) % 2 === 0) ? sp.run1 : sp.run2;
    else if (this.state === 'JUMP' || this.state === 'WIRE') spr = sp.jump;
    else if (this.state === 'PARRY') spr = sp.parry;
    else if (this.state === 'ATTACK') spr = this.attackType === 'PLUNGE' ? sp.plunge : sp.attack;

    ctx.save();
    if (this.invulnTimer > 0 && Math.floor(this.invulnTimer / 3) % 2 === 0 && this.state !== 'DASH') {
      ctx.globalAlpha = 0.45;
    }
    ctx.translate(Math.round(this.x), Math.round(this.y));
    ctx.scale(this.facing, 1);
    ctx.drawImage(spr, -Math.floor(spr.width / 2), -spr.height);
    ctx.restore();
  }
};
