window.TP = window.TP || {};
TP.Bosses = TP.Bosses || {};

TP.Bosses.volcanos = (function () {
  const GY = () => TP.Const.GROUND_Y;
  const WW = () => TP.Const.WORLD_W;
  const lerp = TP.BossUtil.lerp;
  const pointToSeg = TP.BossUtil.pointToSeg;

  let spritesP1 = null, spritesP2 = null;

  function buildSprites(phase2) {
    const P = TP.PixelArt;
    const shades = phase2
      ? [ [26, 16, 28], [48, 28, 40], [84, 48, 60], [134, 82, 92] ]
      : [ [22, 27, 46], [40, 49, 76], [72, 88, 126], [122, 146, 192] ];
    const glowCol = phase2 ? [255, 76, 36] : [76, 212, 255];
    const brightCol = phase2 ? [255, 228, 145] : [220, 252, 255];
    const opt = (cracks) => ({ shades, glowCol, brightCol, cracks });

    const head = P.buildPart(80, 74, (x, y, w) => {
      const cx = x - w / 2;
      if (y < 38 && Math.abs(cx) > 15 && Math.abs(cx) < 37) {
        const distOut = Math.abs(cx) - 15;
        const hornY = 34 - Math.pow(distOut, 1.15) * 1.15;
        if (y >= hornY - 7 && y <= hornY + 6) {
          if (distOut > 15) return { type: 'GOLD', shade: 0.9 - y / 50 };
          return { shade: 0.88 - y / 40 };
        }
      }
      if (y >= 6 && y <= 24 && Math.abs(cx) <= Math.max(1, (y - 6) * 0.45)) return { type: 'GOLD', shade: 0.9 - Math.abs(cx) / 10 };
      if (y >= 20 && y <= 66) {
        const halfW = y < 40 ? 22 + (y - 20) * 0.25 : 27 - (y - 40) * 0.52;
        if (Math.abs(cx) <= halfW) {
          if (y >= 22 && y <= 26 && Math.abs(cx) > 6 && Math.abs(cx) < 18) return { type: 'GOLD', shade: 0.78 };
          if (y >= 26 && y <= 33 && Math.abs(cx) <= 2) return { type: 'GLOW', bright: true };
          if (y >= 50 && y <= 60 && Math.abs(cx) < 13 && Math.abs(cx) % 4 === 0) return { shade: 0.06 };
          return { shade: 0.92 - Math.abs(cx) / 40 - (y - 20) / 85 };
        }
      }
      return null;
    }, opt([{ x: 28, y: 30, dx: 0.4, dy: 1, len: 16, glow: phase2 }]));

    const torso = P.buildPart(144, 136, (x, y, w) => {
      const cx = x - w / 2, t = Math.max(0, Math.min(1, (y - 12) / 112));
      const halfW = 64 * (1 - t) + 38 * t;
      if (y >= 12 && y <= 126 && Math.abs(cx) <= halfW) {
        const cd = Math.hypot(cx, y - 58);
        if (cd < 16) return { type: 'GLOW', bright: cd < 7 };
        if (cd < 23 && cd >= 18) return { type: 'GOLD', shade: 0.92 - Math.abs(cx) / 40 };
        if (y >= 12 && y <= 22 && Math.abs(cx) < 34) return { type: 'GOLD', shade: 0.85 - Math.abs(cx) / 50 };
        if (Math.abs(Math.abs(cx) - 36) < 2 && y > 26 && y < 80) return { type: 'GLOW', bright: false };
        const rib = (y > 86 && y % 9 < 3) ? -0.18 : 0;
        return { shade: 0.9 - Math.abs(cx) / 92 - t * 0.35 + rib };
      }
      return null;
    }, opt([
      { x: 40, y: 34, dx: 0.6, dy: 0.9, len: 34, glow: true },
      { x: 102, y: 34, dx: -0.6, dy: 0.9, len: 34, glow: true },
      { x: 54, y: 92, dx: 0.7, dy: 0.8, len: 22, glow: phase2 }
    ]));

    const pauldron = P.buildPart(68, 64, (x, y, w) => {
      const cx = x - w / 2;
      if (y < 24 && x > 14 && x < 28 && y > 24 - (x - 14) * 1.6) return { shade: 0.92 - y / 40 };
      if (y < 20 && x > 36 && x < 52 && y > 20 - (52 - x) * 1.4) return { type: 'GOLD', shade: 0.9 };
      if (y >= 18 && y <= 56) {
        const hw = 28 - Math.max(0, y - 34) * 0.45;
        if (Math.abs(cx) <= hw) {
          if (y >= 46 && y <= 51) return { type: 'GOLD', shade: 0.85 };
          if (y >= 30 && y <= 34 && Math.abs(cx) < 16) return { type: 'GLOW', bright: false };
          return { shade: 0.92 - Math.abs(cx) / 42 - (y - 18) / 70 };
        }
      }
      return null;
    }, opt());

    const legs = P.buildPart(124, 90, (x, y, w) => {
      const cx = x - w / 2;
      if (y >= 4 && y <= 25 && Math.abs(cx) <= 46) {
        if (Math.abs(cx) < 8 && y > 8 && y < 20) return { type: 'GOLD', shade: 0.92 };
        return { shade: 0.78 - Math.abs(cx) / 70 };
      }
      if (y > 20 && y <= 86) {
        const inL = x >= 10 && x <= 48, inR = x >= 76 && x <= 114;
        if (inL || inR) {
          const lx = inL ? (x - 29) : (x - 95);
          const knee = (y >= 44 && y <= 54) ? 0.22 : 0;
          if (y >= 47 && y <= 51 && Math.abs(lx) < 8) return { type: 'GLOW', bright: false };
          if (y >= 78) return { type: 'GOLD', shade: 0.8 };
          return { shade: 0.82 - Math.abs(lx) / 30 - (y / 140) + knee };
        }
      }
      return null;
    }, opt());

    const armSeg = P.buildPart(36, 78, (x, y, w) => {
      const cx = Math.abs(x - w / 2);
      if (y >= 4 && y <= 74 && cx <= 13 - Math.abs(y - 39) * 0.08) {
        if (y % 12 === 0 && cx < 8) return { type: 'GLOW', bright: false };
        return { shade: 0.86 - cx / 20 - (y / 130) };
      }
      return null;
    }, opt());

    const fist = P.buildPart(64, 66, (x, y, w) => {
      const dx = x - w / 2, dy = y - 28;
      if (y >= 46 && y <= 62) {
        if (Math.abs(dx + 14) < 4 - (y - 46) * 0.2 || Math.abs(dx) < 4 - (y - 46) * 0.2 || Math.abs(dx - 14) < 4 - (y - 46) * 0.2) {
          return { type: 'GOLD', shade: 0.92 - (y - 46) / 30 };
        }
      }
      if (Math.abs(dx) <= 23 && Math.abs(dy) <= 20) {
        if (Math.abs(dx) < 16 && dy > 8 && dy < 14) return { type: 'GLOW', bright: phase2 };
        return { shade: 0.92 - (dx + 24) / 70 - (dy + 22) / 75 };
      }
      return null;
    }, opt([{ x: 20, y: 18, dx: 0.6, dy: 0.8, len: 18, glow: phase2 }]));

    const greatsword = P.buildPart(46, 172, (x, y, w) => {
      const cx = x - w / 2;
      if (y >= 4 && y <= 24 && Math.abs(cx) <= 4) return { shade: 0.65 };
      if (y >= 4 && y <= 10 && Math.abs(cx) <= 7) return { type: 'GOLD', shade: 0.9 };
      if (y >= 24 && y <= 34 && Math.abs(cx) <= 19 - Math.abs(y - 29) * 0.8) return { type: 'GOLD', shade: 0.92 - Math.abs(cx) / 28 };
      if (y > 34 && y <= 164) {
        let halfW = 13;
        if (y > 134) halfW = Math.max(1, 13 - (y - 134) * 0.44);
        if (y > 46 && y < 130 && (y % 14 < 4) && Math.abs(cx) > 10) return null;
        if (Math.abs(cx) <= halfW) {
          if (Math.abs(cx) <= 2 && y > 40 && y < 144) return { type: 'GLOW', bright: true };
          if (Math.abs(cx) > halfW - 4) return { shade: 0.98 };
          return { shade: 0.78 - Math.abs(cx) / 25 };
        }
      }
      return null;
    }, opt());

    const tablet = P.buildPart(22, 36, (x, y) => {
      if (x >= 3 && x <= 18 && y >= 3 && y <= 32) {
        if (Math.abs(x - 10.5) < 1.5 && y > 8 && y < 27) return { type: 'GLOW', bright: true };
        return { shade: 0.85 - (x / 30) - (y / 50) };
      }
      return null;
    }, opt());

    const boulder = P.buildPart(24, 24, (x, y) => {
      const d = Math.hypot(x - 12, y - 12);
      if (d <= 9.5 + Math.sin(x * 0.7) * 1.2) return { shade: 0.8 - d / 16 };
      return null;
    }, { shades: [ [26, 16, 28], [48, 28, 40], [84, 48, 60], [134, 82, 92] ] });

    return { head, torso, pauldron, legs, armSeg, fist, greatsword, tablet, boulder };
  }

  return {
    id: 'volcanos',
    name: '深淵の鉄巨人 ヴォルカノス',
    subName: 'ANCIENT COLOSSUS',
    stageTheme: 'ruins',
    phase2Label: '第2形態：深淵翼覚醒',
    desc: '大剣と鉄拳を操る黒鉄の巨像。第2形態で紅蓮の翼が開き、レーザーや大跳躍プレスを放つ。',
    color: '#44bbff',
    p2Color: '#ff5533',

    x: 680, y: 238, jumpY: 0, vx: 0, facing: -1,
    hp: 4200, delayedHp: 4200, maxHp: 4200,
    phase: 1, state: 'IDLE', stateTimer: 0,
    currentPattern: '', lastPattern: '',
    isParryable: false, isUnblockable: false, hitPlayerThisAttack: false,
    breathPhase: 0, armAngleFist: 1.9, armAngleSword: 1.25, swordRot: 0.35,
    fistPos: { x: 600, y: 170, r: 24 }, fistShoulderPos: { x: 630, y: 90 },
    swordHandPos: { x: 720, y: 150 }, swordTipPos: { x: 620, y: 210 }, swordMidPos: { x: 670, y: 180 },
    headPos: { x: 680, y: 52, r: 24 }, corePos: { x: 680, y: 122, r: 20 },
    bodyDropY: 0, laserAngle: 0, laserActive: false, meteorTargetX: 480, closeTicks: 0,
    shockProjectiles: [], swordWaves: [], boulders: [], eruptions: [], debris: [], swordTrail: [],
    hitFlash: 0, comboHitsLeft: 0,

    initSprites() {
      if (!spritesP1) { spritesP1 = buildSprites(false); spritesP2 = buildSprites(true); }
    },
    localToWorld(lx, ly) { return { x: this.x + lx * (-this.facing), y: ly }; },
    isDead() { return this.state === 'DEAD'; },
    isDeathDone() { return this.state === 'DEAD' && this.stateTimer > 95; },
    getFocusX() { return this.x; },
    getHudInfo() { return { name: this.name, p2Title: this.phase === 2 ? `【${this.phase2Label}】` : '', hp: this.hp, delayedHp: this.delayedHp, maxHp: this.maxHp, phase: this.phase }; },

    reset() {
      this.initSprites();
      this.x = 680; this.y = GY(); this.jumpY = 0; this.vx = 0; this.facing = -1;
      this.hp = this.maxHp; this.delayedHp = this.maxHp;
      this.phase = 1; this.state = 'IDLE'; this.stateTimer = 20;
      this.currentPattern = ''; this.lastPattern = '';
      this.isParryable = false; this.isUnblockable = false;
      this.bodyDropY = 0; this.laserActive = false; this.closeTicks = 0;
      this.shockProjectiles = []; this.swordWaves = []; this.boulders = [];
      this.eruptions = []; this.debris = []; this.swordTrail = [];
      this.hitFlash = 0; this.comboHitsLeft = 0;
      this.updateParts();
    },

    setupMovie() {
      this.reset();
      this.jumpY = 300;
      this.bodyDropY = 30;
      this.updateParts();
    },

    updateMovie(t, flags) {
      const E = TP.Effects, S = TP.Sound;
      this.breathPhase += 0.035;
      if (t < 70) {
        E.camX = lerp(E.camX, 400, 0.045);
      } else if (t < 95) {
        E.camX = lerp(E.camX, 400, 0.1);
        this.jumpY = Math.max(0, this.jumpY - 14);
        if (this.jumpY === 0 && !flags.landed) {
          flags.landed = true; S.bossSlam(); E.shakeMag = 8;
          E.addShockwave(this.x, GY(), '#66ccff', 160, 4);
          E.spawnParticles(this.x, GY(), '#7799bb', 34, 4.5, 2.5, 0.12);
        }
      } else if (t < 145) {
        this.bodyDropY = lerp(this.bodyDropY, 0, 0.06);
        this.armAngleFist = lerp(this.armAngleFist, 1.88, 0.08);
        this.armAngleSword = lerp(this.armAngleSword, 1.24, 0.08);
      } else if (t < 235) {
        if (!flags.eyeFlashed) {
          flags.eyeFlashed = true; S.eyeFlash();
          E.spawnParticles(this.headPos.x, this.headPos.y, '#66ffff', 22, 4.2, 2, 0.02);
        }
        if (t >= 165 && !flags.roared) {
          flags.roared = true; S.bossRoar(); E.shakeMag = 5.5;
          E.addShockwave(this.corePos.x, this.corePos.y, '#44ccff', 190, 3);
        }
        this.bodyDropY = 0;
      } else if (t < 275) {
        const targetCam = Math.max(0, Math.min(WW() - TP.Const.PW, (TP.Player.x * 0.65 + this.x * 0.35) - TP.Const.PW / 2));
        E.camX = lerp(E.camX, targetCam, 0.12);
      } else {
        return true;
      }
      this.updateParts();
      return false;
    },

    updateParts() {
      const b = Math.sin(this.breathPhase) * 3;
      const drop = this.bodyDropY - this.jumpY;
      this.headPos.x = this.x; this.headPos.y = GY() - 186 + b + drop;
      this.corePos.x = this.x; this.corePos.y = GY() - 118 + b * 0.7 + drop;
      const fSX = -52, fSY = GY() - 144 + b + drop;
      const sSX = +50, sSY = GY() - 144 + b + drop;
      if (this.state === 'IDLE' || this.state === 'MOVE') {
        this.armAngleFist = 1.88 + Math.sin(this.breathPhase * 0.8) * 0.1;
        this.armAngleSword = 1.24 - Math.sin(this.breathPhase * 0.8) * 0.1;
        this.swordRot = -0.35 + Math.sin(this.breathPhase * 0.8) * 0.08;
      }
      const armLen = 112;
      const lFistX = fSX + Math.cos(this.armAngleFist) * armLen;
      const lFistY = Math.min(GY() - 10 - this.jumpY, fSY + Math.sin(this.armAngleFist) * armLen);
      this.fistShoulderPos = this.localToWorld(fSX, fSY);
      this.fistPos.x = this.x + lFistX * (-this.facing); this.fistPos.y = lFistY;

      const lSwX = sSX + Math.cos(this.armAngleSword) * armLen;
      const lSwY = Math.min(GY() - 12 - this.jumpY, sSY + Math.sin(this.armAngleSword) * armLen);
      this.swordHandPos = this.localToWorld(lSwX, lSwY);
      const swDirX = -Math.sin(this.swordRot), swDirY = Math.cos(this.swordRot);
      this.swordMidPos = this.localToWorld(lSwX + swDirX * 72, lSwY + swDirY * 72);
      this.swordTipPos = this.localToWorld(lSwX + swDirX * 142, lSwY + swDirY * 142);
    },

    getWireTargets() {
      return [
        { x: this.headPos.x, y: this.headPos.y, type: 'BOSS_HEAD' },
        { x: this.corePos.x, y: this.corePos.y, type: 'BOSS_CORE' },
        { x: this.x - 44 * this.facing, y: this.corePos.y - 26, type: 'BOSS_SHOULDER' }
      ];
    },

    getHitTargets() {
      if (this.jumpY > 80) return [];
      return [
        { id: 'HEAD', x: this.headPos.x, y: this.headPos.y, r: this.headPos.r + 4, mult: 1.7, crit: true },
        { id: 'CORE', x: this.corePos.x, y: this.corePos.y, r: this.corePos.r + 3, mult: 1.55, crit: true },
        { id: 'BODY', x: this.x, y: GY() - 108 + this.bodyDropY, r: 44, mult: 0.72, crit: false },
        { id: 'LOWER', x: this.x, y: GY() - 36, r: 40, mult: 0.62, crit: false }
      ];
    },

    onHit(dmg, hitX, hitY, isCrit, label) {
      if (this.state === 'DEAD') return;
      const E = TP.Effects, S = TP.Sound;
      if (this.state === 'STAGGER') dmg = Math.round(dmg * 1.6);
      this.hp = Math.max(0, this.hp - dmg);
      this.hitFlash = 5;
      S.hit(isCrit);
      E.spawnParticles(hitX, hitY, isCrit ? '#ffe066' : '#66e0ff', isCrit ? 16 : 8, isCrit ? 4.2 : 2.8, isCrit ? 2.5 : 1.5);
      E.spawnFloatingText(hitX + (Math.random() - 0.5) * 14, hitY - 8, label || `${dmg}${isCrit ? '!' : ''}`, isCrit ? '#ffdd44' : '#ffffff', isCrit ? 26 : 18);

      if (this.phase === 1 && this.hp <= this.maxHp * 0.5 && this.hp > 0) {
        this.phase = 2; this.state = 'PHASE_CHANGE'; this.stateTimer = 0;
        this.isParryable = false; this.isUnblockable = false; this.laserActive = false; this.jumpY = 0;
        S.bossSlam(); E.triggerHitStop(10, 6); E.triggerFlash(0.5, '#ff3322');
        E.addShockwave(this.corePos.x, this.corePos.y, '#ff4422', 180, 3);
        E.spawnFloatingText(this.x, this.headPos.y - 16, 'PHASE 2: 深淵翼覚醒！', '#ff5533', 32);
      }
      if (this.hp <= 0) {
        this.state = 'DEAD'; this.stateTimer = 0; this.laserActive = false; this.jumpY = 0;
        E.triggerSlowMo(50, 0.25); E.triggerFlash(0.7, '#ffffff');
        E.triggerHitStop(14, 8); S.ultimate(true);
        E.addShockwave(this.corePos.x, this.corePos.y, '#ffaa33', 220, 4);
      }
    },

    onParried(knockDir) {
      if ((this.currentPattern === 'CROSS_COMBO' || this.currentPattern === 'TRIPLE_FRENZY') && this.comboHitsLeft > 1) {
        this.hitFlash = 5;
      } else {
        this.state = 'STAGGER'; this.stateTimer = 0;
        this.isParryable = false; this.isUnblockable = false;
        this.vx = knockDir * 1.2;
        TP.Effects.spawnFloatingText(this.headPos.x, this.headPos.y - 12, 'STAGGERED!! 弱点露出！', '#66eeff', 26);
      }
    },

    chooseAttack(player) {
      this.facing = player.x < this.x ? -1 : 1;
      this.hitPlayerThisAttack = false;
      this.swordTrail = [];
      const dist = Math.abs(player.x - this.x), p2 = this.phase === 2;
      let pool = [];
      if (dist < 76 && this.closeTicks > 42) pool.push('SHOCK_BURST', 'SHOCK_BURST', 'UPPERCUT', 'STOMP');
      else if (dist <= 190) {
        pool.push('SWORD_SLAM', 'SWORD_SWEEP', 'FIST_SLAM', 'UPPERCUT', 'CROSS_COMBO', 'STOMP', 'ERUPTION');
        if (p2) pool.push('TRIPLE_FRENZY', 'LASER', 'METEOR_DROP', 'SHOCK_BURST');
      } else {
        pool.push('THRUST_CHARGE', 'THRUST_CHARGE', 'SWORD_WAVE', 'BOULDER_THROW', 'ERUPTION');
        if (p2) pool.push('LASER', 'METEOR_DROP');
      }
      pool = pool.filter(p => p !== this.lastPattern);
      if (pool.length === 0) pool = [dist <= 190 ? 'SWORD_SWEEP' : 'THRUST_CHARGE'];
      const pick = pool[Math.floor(Math.random() * pool.length)];
      this.currentPattern = pick; this.lastPattern = pick;
      this.state = 'WINDUP'; this.stateTimer = 0;
      if (pick === 'SHOCK_BURST') this.closeTicks = 0;

      this.isUnblockable = ['STOMP', 'ERUPTION', 'LASER', 'METEOR_DROP', 'SHOCK_BURST'].includes(pick);
      this.isParryable = !this.isUnblockable;
      this.comboHitsLeft = pick === 'CROSS_COMBO' ? 2 : (pick === 'TRIPLE_FRENZY' ? 3 : 1);

      if (pick === 'ERUPTION') {
        this.eruptions = [
          { x: Math.max(40, Math.min(WW() - 40, player.x)), timer: 0, active: false },
          { x: Math.max(40, Math.min(WW() - 40, player.x - 68)), timer: 0, active: false },
          { x: Math.max(40, Math.min(WW() - 40, player.x + 68)), timer: 0, active: false }
        ];
      }
      TP.Sound.bossWarn(this.isUnblockable);
    },

    finishCombo(player) {
      if (this.comboHitsLeft > 1) {
        this.comboHitsLeft--; this.hitPlayerThisAttack = false;
        this.facing = player.x < this.x ? -1 : 1;
        this.state = 'WINDUP'; this.stateTimer = 14;
        TP.Sound.bossWarn(false);
      } else { this.state = 'RECOVER'; this.stateTimer = 0; }
    },

    update(dt, player) {
      const E = TP.Effects, S = TP.Sound;
      this.breathPhase += 0.045 * dt;
      if (this.hitFlash > 0) this.hitFlash -= dt;
      if (this.delayedHp > this.hp) this.delayedHp = Math.max(this.hp, this.delayedHp - 5.2 * dt);

      if (Math.abs(player.x - this.x) < 78 && this.state !== 'STAGGER' && this.state !== 'DEAD') this.closeTicks += dt;
      else this.closeTicks = Math.max(0, this.closeTicks - 0.5 * dt);

      const p2 = this.phase === 2, spdScale = p2 ? 1.28 : 1.05;

      if (this.state === 'DEAD') {
        this.stateTimer += dt;
        this.bodyDropY = Math.min(82, this.stateTimer * 1.1);
        if (Math.random() < 0.6) E.spawnParticles(this.x + (Math.random() - 0.5) * 80, GY() - 50 - Math.random() * 90, '#ff8833', 5, 3, 2);
        this.updateParts(); return;
      }

      this.stateTimer += dt * spdScale;

      if (this.state === 'IDLE') {
        this.bodyDropY *= 0.88; this.jumpY *= 0.85;
        this.facing = player.x < this.x ? -1 : 1;
        if (this.stateTimer > (p2 ? 13 : 20)) {
          if (Math.abs(player.x - this.x) > 205 && Math.random() < 0.45) { this.state = 'MOVE'; this.stateTimer = 0; }
          else this.chooseAttack(player);
        }
      } else if (this.state === 'MOVE') {
        const dir = player.x < this.x ? -1 : 1; this.facing = dir;
        this.x = Math.max(85, Math.min(WW() - 85, this.x + dir * (p2 ? 2.3 : 1.75) * dt));
        if (Math.abs(player.x - this.x) < 145 || this.stateTimer > 45) this.chooseAttack(player);
      } else if (this.state === 'PHASE_CHANGE') {
        E.camX = lerp(E.camX, Math.max(0, Math.min(WW() - TP.Const.PW, this.x - TP.Const.PW / 2)), 0.1);
        this.bodyDropY = Math.sin(this.stateTimer * 0.35) * 4;
        this.armAngleSword = lerp(this.armAngleSword, -1.65, 0.12);
        this.swordRot = lerp(this.swordRot, 3.0, 0.12);
        if (this.stateTimer < 18 && Math.abs(player.x - this.x) < 175) player.vx = (player.x < this.x ? -1 : 1) * 4.5;
        if (Math.floor(this.stateTimer) === 48) {
          S.bossRoar(); E.shakeMag = 7;
          E.addShockwave(this.corePos.x, this.corePos.y, '#ff4422', 220, 4);
          E.spawnParticles(this.corePos.x, this.corePos.y, '#ff5522', 36, 5.5, 2.5);
        }
        if (this.stateTimer > 88) { this.bodyDropY = 0; this.state = 'IDLE'; this.stateTimer = 0; }
      } else if (this.state === 'STAGGER') {
        this.bodyDropY = Math.min(62, this.bodyDropY + 4.2 * dt);
        this.armAngleFist = 2.5; this.armAngleSword = 0.6; this.swordRot = -0.9;
        this.vx *= 0.85; this.x = Math.max(85, Math.min(WW() - 85, this.x + this.vx * dt));
        if (this.stateTimer > 115) { this.state = 'IDLE'; this.stateTimer = 0; }
      } else if (this.state === 'WINDUP') {
        const t = this.stateTimer, pat = this.currentPattern;
        if (pat === 'SWORD_SLAM' || pat === 'SWORD_WAVE' || (pat === 'TRIPLE_FRENZY' && this.comboHitsLeft === 3)) {
          this.armAngleSword = lerp(this.armAngleSword, -1.7, 0.16); this.swordRot = lerp(this.swordRot, 2.7, 0.16);
          if (t >= 30) { this.state = 'ATTACK'; this.stateTimer = 0; S.swordSwing(); }
        } else if (pat === 'SWORD_SWEEP' || (pat === 'CROSS_COMBO' && this.comboHitsLeft === 1) || (pat === 'TRIPLE_FRENZY' && this.comboHitsLeft === 1)) {
          this.armAngleSword = lerp(this.armAngleSword, -0.3, 0.16); this.swordRot = lerp(this.swordRot, -1.65, 0.16);
          if (t >= 32) { this.state = 'ATTACK'; this.stateTimer = 0; S.swordSwing(); }
        } else if (pat === 'FIST_SLAM' || (pat === 'CROSS_COMBO' && this.comboHitsLeft === 2) || (pat === 'TRIPLE_FRENZY' && this.comboHitsLeft === 2)) {
          this.armAngleFist = lerp(this.armAngleFist, -1.65, 0.17);
          if (t >= 28) { this.state = 'ATTACK'; this.stateTimer = 0; }
        } else if (pat === 'UPPERCUT') {
          this.armAngleFist = lerp(this.armAngleFist, 2.75, 0.16); this.bodyDropY = lerp(this.bodyDropY, 18, 0.14);
          if (t >= 30) { this.state = 'ATTACK'; this.stateTimer = 0; S.swordSwing(); }
        } else if (pat === 'THRUST_CHARGE') {
          this.armAngleSword = lerp(this.armAngleSword, 0.25, 0.16); this.swordRot = lerp(this.swordRot, 1.57, 0.18);
          this.bodyDropY = lerp(this.bodyDropY, 12, 0.14);
          if (t >= 34) { this.state = 'ATTACK'; this.stateTimer = 0; S.swordSwing(); }
        } else if (pat === 'BOULDER_THROW') {
          this.armAngleFist = lerp(this.armAngleFist, -1.2, 0.16);
          if (t >= 32) {
            this.state = 'ATTACK'; this.stateTimer = 0;
            const dx = player.x - this.fistPos.x, dy = (player.y - 10) - this.fistPos.y;
            this.boulders.push({ x: this.fistPos.x, y: this.fistPos.y, vx: (dx / Math.hypot(dx, dy)) * 5.4, vy: -1.8, reflected: false, life: 160 });
            S.bossSlam();
          }
        } else if (pat === 'SHOCK_BURST') {
          this.bodyDropY = lerp(this.bodyDropY, 14, 0.18);
          if (t >= 34) {
            this.state = 'ATTACK'; this.stateTimer = 0;
            S.bossSlam(); E.triggerHitStop(6, 7);
            E.addShockwave(this.corePos.x, this.corePos.y, '#ff3322', 125, 4);
            E.spawnParticles(this.corePos.x, this.corePos.y, '#ff5533', 24, 5, 2.5);
            if (Math.hypot(player.x - this.x, (player.y - 10) - (GY() - 55)) < 115) {
              player.receiveAttack(30, player.x < this.x ? -1 : 1, this.corePos.x, this.corePos.y, false, this);
            }
          }
        } else if (pat === 'STOMP') {
          this.bodyDropY = lerp(this.bodyDropY, -12, 0.15);
          if (t >= 40) {
            this.state = 'ATTACK'; this.stateTimer = 0; S.bossSlam(); E.triggerHitStop(5, 6);
            E.addShockwave(this.x, GY(), '#ff3322', 110, 3);
            this.shockProjectiles.push({ x: this.x - 16, vx: -4.6, life: 140 });
            this.shockProjectiles.push({ x: this.x + 16, vx: 4.6, life: 140 });
            for (let i = 0; i < 8; i++) this.debris.push({ x: Math.max(40, Math.min(WW() - 40, player.x + (Math.random() - 0.5) * 340)), y: -15 - Math.random() * 45, vy: 2 + Math.random() * 1.5, r: 6 });
          }
        } else if (pat === 'ERUPTION') {
          this.armAngleFist = lerp(this.armAngleFist, -1.4, 0.14);
          if (t >= 34) { this.state = 'ATTACK'; this.stateTimer = 0; S.bossSlam(); E.shakeMag = Math.max(E.shakeMag, 4); }
        } else if (pat === 'LASER') {
          this.armAngleFist = lerp(this.armAngleFist, -1.1, 0.12); this.armAngleSword = lerp(this.armAngleSword, -1.8, 0.12);
          if (t >= 46) {
            this.state = 'ATTACK'; this.stateTimer = 0; this.laserActive = true;
            this.laserAngle = this.facing < 0 ? Math.PI * 0.65 : Math.PI * 0.35; S.ultimate(false);
          }
        } else if (pat === 'METEOR_DROP') {
          this.bodyDropY = lerp(this.bodyDropY, 24, 0.16);
          if (t >= 28) { this.state = 'ATTACK'; this.stateTimer = 0; this.meteorTargetX = Math.max(85, Math.min(WW() - 85, player.x)); S.bossSlam(); }
        }
      } else if (this.state === 'ATTACK') {
        const t = this.stateTimer, pat = this.currentPattern;
        if (pat === 'SWORD_SLAM' || pat === 'SWORD_WAVE' || (pat === 'TRIPLE_FRENZY' && this.comboHitsLeft === 3)) {
          if (t < 8 && Math.abs(player.x - this.x) > 75) this.x = Math.max(70, Math.min(WW() - 70, this.x + this.facing * 2.8 * dt));
          this.armAngleSword = lerp(this.armAngleSword, 2.25, 0.38); this.swordRot = lerp(this.swordRot, 1.52, 0.38);
          if (t < 12) this.swordTrail.push({ x1: this.swordMidPos.x, y1: this.swordMidPos.y, x2: this.swordTipPos.x, y2: this.swordTipPos.y, life: 8 });
          if (t >= 3 && t <= 14 && !this.hitPlayerThisAttack) {
            if (pointToSeg(player.x, player.y - 9, this.swordHandPos.x, this.swordHandPos.y, this.swordTipPos.x, this.swordTipPos.y) < 18) {
              this.hitPlayerThisAttack = true;
              player.receiveAttack(34, this.facing, this.swordTipPos.x, this.swordTipPos.y, true, this);
            }
          }
          if (Math.floor(t) === 9) {
            S.bossSlam(); E.shakeMag = Math.max(E.shakeMag, 4.5);
            E.addShockwave(this.swordTipPos.x, GY(), '#ffaa44', 65, 2);
            if (pat === 'SWORD_WAVE') this.swordWaves.push({ x: this.swordTipPos.x, y: GY() - 14, vx: this.facing * 5.4, reflected: false, life: 140 });
          }
          if (t >= 18) this.finishCombo(player);
        } else if (pat === 'SWORD_SWEEP' || (pat === 'CROSS_COMBO' && this.comboHitsLeft === 1) || (pat === 'TRIPLE_FRENZY' && this.comboHitsLeft === 1)) {
          if (t < 9 && Math.abs(player.x - this.x) > 75) this.x = Math.max(70, Math.min(WW() - 70, this.x + this.facing * 3.0 * dt));
          this.armAngleSword = lerp(this.armAngleSword, 2.68, 0.32); this.swordRot = lerp(this.swordRot, 1.55, 0.34);
          if (t < 14) this.swordTrail.push({ x1: this.swordMidPos.x, y1: this.swordMidPos.y, x2: this.swordTipPos.x, y2: this.swordTipPos.y, life: 9 });
          if (t >= 4 && t <= 15 && !this.hitPlayerThisAttack) {
            if (pointToSeg(player.x, player.y - 9, this.swordHandPos.x, this.swordHandPos.y, this.swordTipPos.x, this.swordTipPos.y) < 20) {
              this.hitPlayerThisAttack = true;
              player.receiveAttack(32, this.facing, this.swordMidPos.x, this.swordMidPos.y, true, this);
            }
          }
          if (t >= 20) this.finishCombo(player);
        } else if (pat === 'FIST_SLAM' || (pat === 'CROSS_COMBO' && this.comboHitsLeft === 2) || (pat === 'TRIPLE_FRENZY' && this.comboHitsLeft === 2)) {
          const dist = Math.abs(player.x - this.x);
          if (t < 8 && dist > 95) this.x = Math.max(70, Math.min(WW() - 70, this.x + this.facing * 2.8 * dt));
          this.armAngleFist = lerp(this.armAngleFist, dist > 110 ? 2.55 : 1.98, 0.4);
          if (t >= 4 && t <= 14 && !this.hitPlayerThisAttack) {
            const hitArm = pointToSeg(player.x, player.y - 9, this.fistShoulderPos.x, this.fistShoulderPos.y, this.fistPos.x, this.fistPos.y) < 22;
            const hitSlam = (Math.floor(t) >= 8 && Math.floor(t) <= 12 && Math.hypot(player.x - this.fistPos.x, (player.y - 9) - GY()) < 42);
            if (hitArm || hitSlam) {
              this.hitPlayerThisAttack = true;
              player.receiveAttack(30, this.facing, this.fistPos.x, this.fistPos.y, true, this);
            }
          }
          if (Math.floor(t) === 9) {
            S.bossSlam(); E.shakeMag = Math.max(E.shakeMag, 4.5);
            E.addShockwave(this.fistPos.x, GY(), '#ffaa44', 70, 2);
            E.spawnParticles(this.fistPos.x, GY(), '#ddaa77', 14, 3.2, 2);
          }
          if (t >= 18) this.finishCombo(player);
        } else if (pat === 'UPPERCUT') {
          if (t < 7) this.x = Math.max(70, Math.min(WW() - 70, this.x + this.facing * 2.5 * dt));
          this.armAngleFist = lerp(this.armAngleFist, -1.9, 0.34); this.bodyDropY = lerp(this.bodyDropY, -8, 0.25);
          if (t >= 3 && t <= 14 && !this.hitPlayerThisAttack) {
            if (pointToSeg(player.x, player.y - 9, this.fistShoulderPos.x, this.fistShoulderPos.y, this.fistPos.x, this.fistPos.y) < 24) {
              this.hitPlayerThisAttack = true;
              player.receiveAttack(30, this.facing, this.fistPos.x, this.fistPos.y, true, this);
            }
          }
          if (t >= 20) { this.state = 'RECOVER'; this.stateTimer = 0; }
        } else if (pat === 'THRUST_CHARGE') {
          this.x = Math.max(65, Math.min(WW() - 65, this.x + this.facing * 7.2 * dt));
          this.armAngleSword = lerp(this.armAngleSword, 2.55, 0.3); this.swordRot = lerp(this.swordRot, 1.57, 0.3);
          if (t >= 2 && t <= 22 && !this.hitPlayerThisAttack) {
            if (pointToSeg(player.x, player.y - 9, this.swordHandPos.x, this.swordHandPos.y, this.swordTipPos.x, this.swordTipPos.y) < 19) {
              this.hitPlayerThisAttack = true;
              player.receiveAttack(34, this.facing, this.swordTipPos.x, this.swordTipPos.y, true, this);
            }
          }
          if (t >= 24) { this.state = 'RECOVER'; this.stateTimer = 0; }
        } else if (pat === 'BOULDER_THROW' || pat === 'SHOCK_BURST' || pat === 'STOMP') {
          this.bodyDropY = lerp(this.bodyDropY, 0, 0.25);
          if (t >= 18) { this.state = 'RECOVER'; this.stateTimer = 0; }
        } else if (pat === 'ERUPTION') {
          this.armAngleFist = lerp(this.armAngleFist, 2.1, 0.35);
          for (const er of this.eruptions) {
            er.timer += dt;
            if (er.timer >= 24 && !er.active) { er.active = true; S.bossSlam(); E.spawnParticles(er.x, GY() - 12, '#ff4422', 14, 4, 2); }
            if (er.active && er.timer < 44 && Math.abs(player.x - er.x) < 16 && player.y > GY() - 78) {
              player.receiveAttack(28, player.x < er.x ? -1 : 1, er.x, GY() - 30, false, this);
            }
          }
          if (t >= 48) { this.eruptions = []; this.state = 'RECOVER'; this.stateTimer = 0; }
        } else if (pat === 'LASER') {
          this.laserAngle += (this.facing < 0 ? -0.016 : 0.016) * dt; E.shakeMag = Math.max(E.shakeMag, 2);
          const lx1 = this.corePos.x, ly1 = this.corePos.y;
          const lx2 = lx1 + Math.cos(this.laserAngle) * 520, ly2 = ly1 + Math.sin(this.laserAngle) * 520;
          if (pointToSeg(player.x, player.y - 10, lx1, ly1, lx2, ly2) < 12) {
            player.receiveAttack(36, this.facing, player.x, player.y - 10, false, this);
          }
          if (t >= 52) { this.laserActive = false; this.state = 'RECOVER'; this.stateTimer = 0; }
        } else if (pat === 'METEOR_DROP') {
          if (t < 24) { this.jumpY = lerp(this.jumpY, 260, 0.22); this.x = lerp(this.x, this.meteorTargetX, 0.16); }
          else if (t < 38) {
            this.jumpY = Math.max(0, this.jumpY - 26 * dt);
            if (this.jumpY === 0 && !this.hitPlayerThisAttack) {
              this.hitPlayerThisAttack = true; S.bossSlam(); E.triggerHitStop(8, 8);
              E.addShockwave(this.x, GY(), '#ff3322', 140, 4);
              E.spawnParticles(this.x, GY(), '#ff7744', 28, 5, 2.5);
              if (Math.abs(player.x - this.x) < 76 && player.y > GY() - 65) {
                player.receiveAttack(40, player.x < this.x ? -1 : 1, this.x, GY() - 20, false, this);
              }
            }
          } else { this.state = 'RECOVER'; this.stateTimer = 0; }
        }
      } else if (this.state === 'RECOVER') {
        this.isParryable = false; this.isUnblockable = false;
        this.bodyDropY *= 0.85; this.jumpY *= 0.85;
        if (this.stateTimer > (p2 ? 12 : 18)) { this.state = 'IDLE'; this.stateTimer = 0; }
      }

      for (let i = this.swordTrail.length - 1; i >= 0; i--) {
        this.swordTrail[i].life -= dt; if (this.swordTrail[i].life <= 0) this.swordTrail.splice(i, 1);
      }
      for (let i = this.swordWaves.length - 1; i >= 0; i--) {
        const sw = this.swordWaves[i]; sw.x += sw.vx * dt; sw.life -= dt;
        if (!sw.reflected) {
          if (Math.abs(player.x - sw.x) < 16 && Math.abs((player.y - 10) - sw.y) < 26) {
            player.receiveAttack(28, sw.vx > 0 ? 1 : -1, sw.x, sw.y, true, this, () => {
              sw.reflected = true; sw.vx = -sw.vx * 1.6; sw.life = 100;
              E.spawnFloatingText(player.x, player.y - 36, 'REFLECT!!', '#66ffff', 24);
            });
            if (!sw.reflected) { this.swordWaves.splice(i, 1); continue; }
          }
        } else if (Math.abs(sw.x - this.corePos.x) < 42) {
          player.registerHit(240, true);
          this.onHit(240, sw.x, sw.y, true, '反射斬撃 240!!');
          this.swordWaves.splice(i, 1); continue;
        }
        if (sw.life <= 0 || sw.x < -30 || sw.x > WW() + 30) this.swordWaves.splice(i, 1);
      }
      for (let i = this.boulders.length - 1; i >= 0; i--) {
        const b = this.boulders[i]; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 0.08 * dt; b.life -= dt;
        if (!b.reflected) {
          if (Math.hypot(player.x - b.x, (player.y - 10) - b.y) < 16) {
            player.receiveAttack(26, b.vx > 0 ? 1 : -1, b.x, b.y, true, this, () => {
              b.reflected = true;
              b.vx = (this.corePos.x - b.x) * 0.06; b.vy = (this.corePos.y - b.y) * 0.06 - 0.5;
              E.spawnFloatingText(player.x, player.y - 36, 'COUNTER SMASH!!', '#ffe055', 24);
            });
            if (!b.reflected) { E.spawnParticles(b.x, b.y, '#886655', 10, 3, 2); this.boulders.splice(i, 1); continue; }
          }
        } else if (Math.hypot(b.x - this.corePos.x, b.y - this.corePos.y) < 42) {
          player.registerHit(260, true);
          this.onHit(260, b.x, b.y, true, '岩返し 260!!');
          E.spawnParticles(b.x, b.y, '#ffaa44', 18, 4, 2);
          this.boulders.splice(i, 1); continue;
        }
        if (b.y >= GY() || b.life <= 0) { E.spawnParticles(b.x, Math.min(GY(), b.y), '#886655', 10, 3, 2); this.boulders.splice(i, 1); }
      }
      for (let i = this.shockProjectiles.length - 1; i >= 0; i--) {
        const sp = this.shockProjectiles[i]; sp.x += sp.vx * dt; sp.life -= dt;
        if (Math.random() < 0.5) E.spawnParticles(sp.x, GY() - 4, '#ff4422', 2, 1.5, 1.5);
        if (Math.abs(player.x - sp.x) < 11 && player.y > GY() - 24) player.receiveAttack(28, sp.vx > 0 ? 1 : -1, sp.x, GY() - 10, false, this);
        if (sp.life <= 0 || sp.x < -20 || sp.x > WW() + 20) this.shockProjectiles.splice(i, 1);
      }
      for (let i = this.debris.length - 1; i >= 0; i--) {
        const db = this.debris[i]; db.y += db.vy * dt; db.vy += 0.14 * dt;
        if (Math.hypot(player.x - db.x, (player.y - 10) - db.y) < db.r + 7) {
          player.receiveAttack(22, player.x < db.x ? -1 : 1, db.x, db.y, false, this);
          E.spawnParticles(db.x, db.y, '#ff6644', 8, 2.5, 1.5); this.debris.splice(i, 1); continue;
        }
        if (db.y >= GY()) { E.spawnParticles(db.x, GY(), '#aa8866', 6, 2, 1.5); this.debris.splice(i, 1); }
      }

      this.updateParts();
    },

    draw(ctx, gameState, movieTimer) {
      const sp = this.phase === 2 ? spritesP2 : spritesP1;
      const b = Math.round(Math.sin(this.breathPhase) * 3);
      const drop = Math.round(this.bodyDropY - this.jumpY);
      const bx = Math.round(this.x), gy = GY();
      const accent = this.phase === 2 ? '#ff4422' : '#44ccff';

      if (this.currentPattern === 'METEOR_DROP' && this.jumpY > 20) {
        ctx.fillStyle = 'rgba(255, 40, 20, 0.45)';
        ctx.fillRect(Math.round(this.x - 68), gy - 4, 136, 4);
      }
      for (const er of this.eruptions) {
        if (!er.active) {
          const w = 8 + (Math.floor(performance.now() / 50) % 4);
          ctx.fillStyle = 'rgba(255, 50, 30, 0.55)'; ctx.fillRect(Math.round(er.x - w), 0, w * 2, gy);
          ctx.fillStyle = '#ff3322'; ctx.fillRect(Math.round(er.x - 14), gy - 4, 28, 4);
        } else if (er.timer < 44) {
          ctx.fillStyle = '#ff3311'; ctx.fillRect(Math.round(er.x - 14), gy - 86, 28, 86);
          ctx.fillStyle = '#ffaa33'; ctx.fillRect(Math.round(er.x - 8), gy - 86, 16, 86);
          ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(er.x - 3), gy - 82, 6, 82);
        }
      }
      for (const tr of this.swordTrail) {
        ctx.save(); ctx.globalAlpha = tr.life / 9;
        ctx.strokeStyle = this.phase === 2 ? '#ff6633' : '#66eeff'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(tr.x1, tr.y1); ctx.lineTo(tr.x2, tr.y2); ctx.stroke(); ctx.restore();
      }

      ctx.save();
      ctx.translate(bx, 0); ctx.scale(-this.facing, 1);
      if (this.hitFlash > 0) ctx.filter = 'brightness(1.85)';

      const haloY = gy - 146 + drop;
      ctx.save(); ctx.translate(0, haloY);
      const haloAng = performance.now() * 0.0008;
      ctx.strokeStyle = this.phase === 2 ? 'rgba(255, 70, 30, 0.5)' : 'rgba(70, 190, 255, 0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 88, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 74, haloAng, haloAng + Math.PI * 1.4); ctx.stroke();
      if (this.phase === 2) {
        ctx.fillStyle = 'rgba(255, 55, 25, 0.52)';
        for (const side of [-1, 1]) {
          for (let w = 0; w < 3; w++) {
            const flap = Math.sin(performance.now() * 0.006 + w) * 6;
            ctx.beginPath();
            ctx.moveTo(side * 30, -10 + w * 14);
            ctx.lineTo(side * (128 - w * 16), -62 + w * 22 + flap);
            ctx.lineTo(side * (92 - w * 12), -24 + w * 20 + flap);
            ctx.closePath(); ctx.fill();
          }
        }
      }
      ctx.restore();

      for (let i = 0; i < 4; i++) {
        const ang = performance.now() * 0.001 + i * Math.PI / 2;
        ctx.drawImage(sp.tablet, Math.round(Math.cos(ang) * 90 - 11), Math.round(haloY + Math.sin(ang * 2) * 14 - 18));
      }
      ctx.drawImage(sp.legs, -62, gy - 86 + Math.round(drop * 0.35) - Math.round(this.jumpY * 0.65));

      const sSX = 50, sSY = gy - 144 + b + drop, armLen = 112;
      const swHX = sSX + Math.cos(this.armAngleSword) * armLen;
      const swHY = Math.min(gy - 12 - this.jumpY, sSY + Math.sin(this.armAngleSword) * armLen);
      this.drawArm(ctx, sp, sSX, sSY, swHX, swHY, false);
      ctx.drawImage(sp.pauldron, sSX - 30, sSY - 34);
      ctx.save(); ctx.translate(Math.round(swHX), Math.round(swHY)); ctx.rotate(this.swordRot);
      ctx.drawImage(sp.greatsword, -23, -16); ctx.restore();

      ctx.drawImage(sp.torso, -72, gy - 184 + b + drop);
      const hy = gy - 186 + b + drop;
      ctx.drawImage(sp.head, -40, hy - 38);
      const eyeCol = this.isUnblockable ? '#ff2222' : (this.isParryable ? '#ffe044' : accent);
      ctx.fillStyle = eyeCol; ctx.fillRect(-14, hy - 3, 24, 4);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(-7, hy - 2, 7, 2);

      if (gameState === 'MOVIE' && movieTimer >= 145 && movieTimer <= 178) {
        const len = 36 - Math.abs(movieTimer - 160) * 1.5;
        if (len > 2) { ctx.fillStyle = '#aaffff'; ctx.fillRect(-4 - len, hy - 2, len * 2, 2); ctx.fillRect(-5, hy - 1 - len * 0.6, 2, len * 1.2); }
      }

      const fSX = -52, fSY = gy - 144 + b + drop;
      const fHX = fSX + Math.cos(this.armAngleFist) * armLen;
      const fHY = Math.min(gy - 10 - this.jumpY, fSY + Math.sin(this.armAngleFist) * armLen);
      this.drawArm(ctx, sp, fSX, fSY, fHX, fHY, true);
      ctx.drawImage(sp.fist, Math.round(fHX) - 32, Math.round(fHY) - 30);
      ctx.save(); ctx.translate(fSX, fSY); ctx.scale(-1, 1); ctx.drawImage(sp.pauldron, -36, -34); ctx.restore();
      ctx.restore();

      if (this.state === 'WINDUP') {
        let tp = this.headPos;
        if (this.currentPattern === 'SHOCK_BURST') tp = this.corePos;
        else if (!this.isUnblockable) {
          const useSw = ['SWORD_SLAM', 'SWORD_SWEEP', 'THRUST_CHARGE', 'SWORD_WAVE'].includes(this.currentPattern)
            || (this.currentPattern === 'CROSS_COMBO' && this.comboHitsLeft === 1)
            || (this.currentPattern === 'TRIPLE_FRENZY' && this.comboHitsLeft !== 2);
          tp = useSw ? this.swordHandPos : this.fistPos;
        }
        TP.BossUtil.drawWindupCross(ctx, tp.x, tp.y, this.isUnblockable);
      }
      if (this.laserActive) {
        const lx1 = Math.round(this.corePos.x), ly1 = Math.round(this.corePos.y);
        const lx2 = Math.round(lx1 + Math.cos(this.laserAngle) * 520), ly2 = Math.round(ly1 + Math.sin(this.laserAngle) * 520);
        ctx.strokeStyle = '#ff3322'; ctx.lineWidth = 14 + (Math.floor(performance.now() / 40) % 4);
        ctx.beginPath(); ctx.moveTo(lx1, ly1); ctx.lineTo(lx2, ly2); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(lx1, ly1); ctx.lineTo(lx2, ly2); ctx.stroke();
      }
      for (const sw of this.swordWaves) {
        const wx = Math.round(sw.x), wy = Math.round(sw.y), dir = sw.vx >= 0 ? 1 : -1;
        ctx.fillStyle = sw.reflected ? '#66ffff' : '#ffe055';
        ctx.beginPath(); ctx.moveTo(wx + dir * 10, wy); ctx.lineTo(wx - dir * 8, wy - 20);
        ctx.lineTo(wx, wy); ctx.lineTo(wx - dir * 8, wy + 18); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.fillRect(wx - 2, wy - 8, 4, 16);
      }
      for (const bld of this.boulders) {
        ctx.drawImage(sp.boulder, Math.round(bld.x - 12), Math.round(bld.y - 12));
        if (!bld.reflected) { ctx.strokeStyle = '#ffe055'; ctx.lineWidth = 1; ctx.strokeRect(Math.round(bld.x - 11), Math.round(bld.y - 11), 22, 22); }
      }
      for (const spj of this.shockProjectiles) {
        const sx = Math.round(spj.x); ctx.fillStyle = '#ff3322';
        ctx.beginPath(); ctx.moveTo(sx - 9, gy); ctx.lineTo(sx, gy - 24); ctx.lineTo(sx + 9, gy); ctx.fill();
        ctx.fillStyle = '#ffe066'; ctx.fillRect(sx - 2, gy - 16, 4, 14);
      }
      for (const db of this.debris) {
        const dx = Math.round(db.x), dy = Math.round(db.y);
        ctx.fillStyle = '#110d14'; ctx.fillRect(dx - 6, dy - 6, 12, 12);
        ctx.fillStyle = '#ff5533'; ctx.fillRect(dx - 4, dy - 4, 8, 8);
        ctx.fillStyle = '#3d2a2a'; ctx.fillRect(dx - 3, dy - 3, 6, 6);
      }
    },

    drawArm(ctx, sp, sx, sy, fx, fy, isFront) {
      const mx = (sx + fx) * 0.5 + (isFront ? -12 : 12), my = (sy + fy) * 0.5 - 6;
      const seg = (x1, y1, x2, y2) => {
        ctx.save(); ctx.translate(Math.round((x1 + x2) * 0.5), Math.round((y1 + y2) * 0.5));
        ctx.rotate(Math.atan2(y2 - y1, x2 - x1) - Math.PI / 2); ctx.drawImage(sp.armSeg, -18, -39); ctx.restore();
      };
      seg(sx, sy, mx, my); seg(mx, my, fx, fy);
    }
  };
})();
