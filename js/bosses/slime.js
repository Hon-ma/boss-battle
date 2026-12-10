window.TP = window.TP || {};
TP.Bosses = TP.Bosses || {};

TP.Bosses.slime = (function () {
  const GY = () => TP.Const.GROUND_Y;
  const WW = () => TP.Const.WORLD_W;
  const lerp = TP.BossUtil.lerp;
  const pointToSeg = TP.BossUtil.pointToSeg;

  let pillarSpr = null, debrisSpr = null;

  function ensureSprites() {
    if (pillarSpr) return;
    const P = TP.PixelArt;
    pillarSpr = P.buildPart(28, 70, (x, y) => {
      if (x >= 3 && x <= 24 && y >= 4 && y <= 65) {
        if (y % 18 < 2) return { shade: 0.25 };
        return { shade: 0.8 - x / 35 - y / 120 };
      }
      return null;
    }, { shades: [ [28, 32, 46], [46, 52, 74], [74, 84, 112], [112, 126, 158] ] });

    debrisSpr = P.buildPart(22, 22, (x, y) => {
      if (Math.hypot(x - 11, y - 11) < 8.5) return { shade: 0.85 - x / 28 };
      return null;
    }, { shades: [ [30, 36, 50], [52, 62, 84], [84, 96, 124], [124, 140, 174] ] });
  }

  return {
    id: 'slime',
    name: '崩食の粘液王 ゲル・アビス',
    subName: 'GIANT SLIME',
    phase2Label: '第2形態：遺跡吸収・超巨大化',
    desc: '粘液弾や触手で戦う巨大スライム。第2形態で周囲の遺跡の建物を吸収し、超巨大サイズへと膨張する！',
    color: '#33eeaa',
    p2Color: '#55ff66',

    x: 660, y: 238, jumpY: 0, vx: 0, vy: 0, facing: -1,
    hp: 4000, delayedHp: 4000, maxHp: 4000,
    phase: 1, state: 'IDLE', stateTimer: 0,
    currentPattern: '', lastPattern: '',
    isParryable: false, isUnblockable: false, hitPlayerThisAttack: false,
    radiusX: 72, radiusY: 82,
    squashX: 1.0, squashY: 1.0,
    corePos: { x: 660, y: 175, r: 20 },
    tentacleTip: { x: 560, y: 210 },
    tentacleProgress: 0,
    absorbedBuildings: [], // 第2形態で体内に浮く吸収建物
    absorbAnimItems: [],   // 吸収演出中の飛来建物
    slimeBalls: [],        // 粘液弾 / 吸収石柱弾 (パリィ反射可！)
    puddles: [],           // 地面の粘液トラップ（踏むと鈍足）
    hitFlash: 0, wobblePhase: 0,

    isDead() { return this.state === 'DEAD'; },
    isDeathDone() { return this.state === 'DEAD' && this.stateTimer > 95; },
    getFocusX() { return this.x; },
    getHudInfo() { return { name: this.name, p2Title: this.phase === 2 ? `【${this.phase2Label}】` : '', hp: this.hp, delayedHp: this.delayedHp, maxHp: this.maxHp, phase: this.phase }; },

    reset() {
      ensureSprites();
      this.x = 660; this.y = GY(); this.jumpY = 0; this.vx = 0; this.vy = 0; this.facing = -1;
      this.hp = this.maxHp; this.delayedHp = this.maxHp;
      this.phase = 1; this.state = 'IDLE'; this.stateTimer = 20;
      this.currentPattern = ''; this.lastPattern = '';
      this.isParryable = false; this.isUnblockable = false;
      this.radiusX = 72; this.radiusY = 82;
      this.squashX = 1; this.squashY = 1;
      this.absorbedBuildings = []; this.absorbAnimItems = [];
      this.slimeBalls = []; this.puddles = [];
      this.hitFlash = 0; this.wobblePhase = 0;
      this.updateCore();
    },

    setupMovie() {
      this.reset();
      this.radiusX = 28; this.radiusY = 26;
      this.jumpY = 240;
      this.updateCore();
    },

    updateMovie(t, flags) {
      const E = TP.Effects, S = TP.Sound;
      this.wobblePhase += 0.08;
      if (t < 65) {
        E.camX = lerp(E.camX, 380, 0.05);
      } else if (t < 95) {
        E.camX = lerp(E.camX, 380, 0.1);
        this.jumpY = Math.max(0, this.jumpY - 12);
        if (this.jumpY === 0 && !flags.landed) {
          flags.landed = true; S.slimeSquish(); S.bossSlam(); E.shakeMag = 6;
          E.addShockwave(this.x, GY(), '#33eeaa', 130, 3);
          E.spawnParticles(this.x, GY() - 10, '#44ffbb', 28, 4.5, 2);
        }
      } else if (t < 175) {
        // 小さな塊から一気に巨大化！
        this.radiusX = lerp(this.radiusX, 72, 0.07);
        this.radiusY = lerp(this.radiusY, 82, 0.07);
        if (t === 150 && !flags.roared) {
          flags.roared = true; S.slimeSquish(); S.bossRoar(); E.shakeMag = 4.5;
          E.addShockwave(this.corePos.x, this.corePos.y, '#33eeaa', 160, 3);
        }
      } else if (t < 245) {
        const targetCam = Math.max(0, Math.min(WW() - TP.Const.PW, (TP.Player.x * 0.65 + this.x * 0.35) - TP.Const.PW / 2));
        E.camX = lerp(E.camX, targetCam, 0.1);
      } else {
        this.radiusX = 72; this.radiusY = 82;
        return true;
      }
      this.updateCore();
      return false;
    },

    updateCore() {
      const curH = this.radiusY * this.squashY;
      this.corePos.x = this.x + Math.sin(this.wobblePhase * 0.7) * 8;
      this.corePos.y = GY() - this.jumpY - curH * 0.56 + Math.cos(this.wobblePhase) * 6;
      this.corePos.r = this.phase === 2 ? 24 : 18;
    },

    getWireTargets() {
      return [
        { x: this.corePos.x, y: this.corePos.y, type: 'BOSS_CORE' },
        { x: this.x, y: GY() - this.jumpY - this.radiusY * this.squashY + 10, type: 'BOSS_HEAD' }
      ];
    },

    getHitTargets() {
      if (this.jumpY > 90) return [];
      const curH = this.radiusY * this.squashY;
      return [
        { id: 'CORE', x: this.corePos.x, y: this.corePos.y, r: this.corePos.r + 5, mult: 1.75, crit: true },
        { id: 'BODY_TOP', x: this.x, y: GY() - this.jumpY - curH * 0.65, r: this.radiusX * 0.65, mult: 0.68, crit: false },
        { id: 'BODY_LOW', x: this.x, y: GY() - this.jumpY - curH * 0.25, r: this.radiusX * 0.72, mult: 0.62, crit: false }
      ];
    },

    onHit(dmg, hitX, hitY, isCrit, label) {
      if (this.state === 'DEAD') return;
      const E = TP.Effects, S = TP.Sound;
      if (this.state === 'STAGGER') dmg = Math.round(dmg * 1.55);
      this.hp = Math.max(0, this.hp - dmg);
      this.hitFlash = 5;
      S.hit(isCrit);
      E.spawnParticles(hitX, hitY, isCrit ? '#ffe066' : '#55ffbb', isCrit ? 16 : 8, 3.8, 2);
      E.spawnFloatingText(hitX + (Math.random() - 0.5) * 14, hitY - 8, label || `${dmg}${isCrit ? '!' : ''}`, isCrit ? '#ffdd44' : '#ffffff', isCrit ? 26 : 18);

      if (this.phase === 1 && this.hp <= this.maxHp * 0.5 && this.hp > 0) {
        this.phase = 2; this.state = 'PHASE_CHANGE'; this.stateTimer = 0;
        this.isParryable = false; this.isUnblockable = false; this.jumpY = 0;
        S.bossRoar(); S.slimeSquish();
        E.triggerHitStop(10, 6); E.triggerFlash(0.45, '#33ffaa');
        E.spawnFloatingText(this.x, this.corePos.y - 45, 'PHASE 2: 周囲の建物を吸収！！', '#55ff88', 30);

        // ステージ各地の柱・建物をスライムへ引き寄せる！
        this.absorbAnimItems = [
          { x: 90, y: 120, rot: 0, type: 'pillar' },
          { x: 250, y: 140, rot: 0.4, type: 'debris' },
          { x: 740, y: 110, rot: -0.3, type: 'pillar' },
          { x: 890, y: 135, rot: 0.6, type: 'debris' },
          { x: 460, y: 95, rot: -0.5, type: 'pillar' }
        ];
      }
      if (this.hp <= 0) {
        this.state = 'DEAD'; this.stateTimer = 0; this.jumpY = 0;
        E.triggerSlowMo(50, 0.25); E.triggerFlash(0.7, '#ffffff');
        E.triggerHitStop(14, 8); S.ultimate(true);
        E.addShockwave(this.corePos.x, this.corePos.y, '#55ffaa', 220, 4);
      }
    },

    onParried(knockDir) {
      this.state = 'STAGGER'; this.stateTimer = 0;
      this.isParryable = false; this.isUnblockable = false;
      this.squashX = 1.25; this.squashY = 0.72;
      this.vx = knockDir * 1.5;
      TP.Effects.spawnFloatingText(this.corePos.x, this.corePos.y - 30, 'GEL BREAK!! コアを狙え！', '#66eeff', 26);
    },

    chooseAttack(player) {
      this.facing = player.x < this.x ? -1 : 1;
      this.hitPlayerThisAttack = false;
      const dist = Math.abs(player.x - this.x), p2 = this.phase === 2;
      let pool = [];
      if (dist < (p2 ? 220 : 175)) {
        pool.push('TENTACLE_WHIP', 'BOUND_PRESS', 'SLIME_VOLLEY', 'PUDDLE_BURST');
        if (p2) pool.push('TSUNAMI_PRESS', 'DEBRIS_STORM', 'PILLAR_CANNON');
      } else {
        pool.push('SLIME_VOLLEY', 'BOUND_PRESS', 'TENTACLE_WHIP');
        if (p2) pool.push('PILLAR_CANNON', 'TSUNAMI_PRESS');
      }
      pool = pool.filter(p => p !== this.lastPattern);
      const pick = pool[Math.floor(Math.random() * pool.length)] || 'SLIME_VOLLEY';
      this.currentPattern = pick; this.lastPattern = pick;
      this.state = 'WINDUP'; this.stateTimer = 0;
      this.isUnblockable = ['BOUND_PRESS', 'TSUNAMI_PRESS', 'PUDDLE_BURST'].includes(pick);
      this.isParryable = !this.isUnblockable;
      TP.Sound.bossWarn(this.isUnblockable);
    },

    update(dt, player) {
      const E = TP.Effects, S = TP.Sound;
      this.wobblePhase += 0.08 * dt;
      if (this.hitFlash > 0) this.hitFlash -= dt;
      if (this.delayedHp > this.hp) this.delayedHp = Math.max(this.hp, this.delayedHp - 5.2 * dt);

      const p2 = this.phase === 2, spd = p2 ? 1.18 : 1.0;

      if (this.state === 'DEAD') {
        this.stateTimer += dt;
        this.squashX = lerp(this.squashX, 1.8, 0.05); this.squashY = lerp(this.squashY, 0.2, 0.05);
        if (Math.random() < 0.6) E.spawnParticles(this.x + (Math.random() - 0.5) * 120, GY() - 30 - Math.random() * 80, '#44ffaa', 5, 3, 2);
        this.updateCore(); return;
      }

      this.stateTimer += dt * spd;

      if (this.state === 'IDLE') {
        this.squashX = lerp(this.squashX, 1 + Math.sin(this.wobblePhase) * 0.04, 0.15);
        this.squashY = lerp(this.squashY, 1 - Math.sin(this.wobblePhase) * 0.04, 0.15);
        this.jumpY *= 0.85;
        if (this.stateTimer > (p2 ? 18 : 26)) {
          if (Math.abs(player.x - this.x) > 250 && Math.random() < 0.4) { this.state = 'MOVE'; this.stateTimer = 0; }
          else this.chooseAttack(player);
        }
      } else if (this.state === 'MOVE') {
        const dir = player.x < this.x ? -1 : 1; this.facing = dir;
        // スライムらしい小ジャンプ移動
        const hop = Math.abs(Math.sin(this.stateTimer * 0.14));
        this.jumpY = hop * 22;
        this.squashY = 0.85 + hop * 0.25; this.squashX = 1.15 - hop * 0.2;
        this.x = Math.max(115, Math.min(WW() - 115, this.x + dir * (p2 ? 2.2 : 1.7) * dt));
        if (Math.abs(player.x - this.x) < 170 || this.stateTimer > 52) { this.jumpY = 0; this.chooseAttack(player); }

      } else if (this.state === 'PHASE_CHANGE') {
        // 建物を吸収して1.55倍に超巨大化！
        E.shakeMag = Math.max(E.shakeMag, 3.5);
        for (let i = this.absorbAnimItems.length - 1; i >= 0; i--) {
          const item = this.absorbAnimItems[i];
          item.x = lerp(item.x, this.x, 0.08 * dt);
          item.y = lerp(item.y, this.corePos.y, 0.08 * dt);
          item.rot += 0.12 * dt;
          if (Math.hypot(item.x - this.x, item.y - this.corePos.y) < 25) {
            this.absorbedBuildings.push({
              ox: (Math.random() - 0.5) * 90,
              oy: -35 - Math.random() * 80,
              rot: item.rot,
              type: item.type,
              phase: Math.random() * 6
            });
            this.absorbAnimItems.splice(i, 1);
            S.slimeSquish();
            this.squashX = 1.2; this.squashY = 0.85;
          }
        }
        this.radiusX = lerp(this.radiusX, 114, 0.05 * dt);
        this.radiusY = lerp(this.radiusY, 134, 0.05 * dt);
        this.squashX = lerp(this.squashX, 1, 0.1); this.squashY = lerp(this.squashY, 1, 0.1);
        if (this.stateTimer > 82) {
          this.radiusX = 114; this.radiusY = 134;
          this.state = 'IDLE'; this.stateTimer = 0;
        }

      } else if (this.state === 'STAGGER') {
        this.squashX = lerp(this.squashX, 1.32, 0.15); this.squashY = lerp(this.squashY, 0.62, 0.15);
        this.vx *= 0.85; this.x = Math.max(110, Math.min(WW() - 110, this.x + this.vx * dt));
        if (this.stateTimer > 110) { this.state = 'IDLE'; this.stateTimer = 0; }

      } else if (this.state === 'WINDUP') {
        const t = this.stateTimer, pat = this.currentPattern;
        this.squashX = lerp(this.squashX, 1.24, 0.12); this.squashY = lerp(this.squashY, 0.78, 0.12);
        if (pat === 'TENTACLE_WHIP') {
          this.tentacleTip = { x: this.x - this.facing * 50, y: GY() - 75 };
          if (t >= 30) { this.state = 'ATTACK'; this.stateTimer = 0; S.slimeSquish(); }
        } else if (pat === 'BOUND_PRESS' || pat === 'TSUNAMI_PRESS') {
          if (t >= 34) {
            this.state = 'ATTACK'; this.stateTimer = 0; S.slimeSquish();
            this.vy = pat === 'TSUNAMI_PRESS' ? 7.8 : 6.4;
            this.vx = (player.x - this.x) * 0.032;
          }
        } else if (pat === 'SLIME_VOLLEY' || pat === 'PILLAR_CANNON') {
          if (t >= 32) {
            this.state = 'ATTACK'; this.stateTimer = 0; S.slimeSquish();
            const count = pat === 'PILLAR_CANNON' ? 2 : 3;
            for (let k = 0; k < count; k++) {
              const ang = Math.atan2((player.y - 14) - this.corePos.y, player.x - this.corePos.x) + (k - 1) * 0.14;
              const spd = pat === 'PILLAR_CANNON' ? 4.4 : 4.0;
              this.slimeBalls.push({
                x: this.corePos.x, y: this.corePos.y,
                vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 0.6,
                isPillar: pat === 'PILLAR_CANNON', reflected: false, life: 150, rot: ang
              });
            }
          }
        } else if (pat === 'PUDDLE_BURST') {
          if (t >= 30) {
            this.state = 'ATTACK'; this.stateTimer = 0; S.bossSlam();
            E.addShockwave(this.x, GY(), '#33ff88', 110, 3);
            for (let k = -1; k <= 1; k++) {
              this.puddles.push({ x: Math.max(40, Math.min(WW() - 40, player.x + k * 75)), life: 240 });
            }
          }
        } else if (pat === 'DEBRIS_STORM') {
          if (t >= 32) { this.state = 'ATTACK'; this.stateTimer = 0; S.swordSwing(); }
        }

      } else if (this.state === 'ATTACK') {
        const t = this.stateTimer, pat = this.currentPattern;
        if (pat === 'TENTACLE_WHIP') {
          const reach = p2 ? 195 : 145;
          const p = Math.min(1, t / 10);
          this.tentacleTip = {
            x: lerp(this.x - this.facing * 40, this.x + this.facing * reach, p),
            y: GY() - 12 - Math.sin(p * Math.PI) * 32
          };
          if (t >= 3 && t <= 14 && !this.hitPlayerThisAttack) {
            if (pointToSeg(player.x, player.y - 9, this.x, GY() - 42, this.tentacleTip.x, this.tentacleTip.y) < 16) {
              this.hitPlayerThisAttack = true;
              player.receiveAttack(30, this.facing, this.tentacleTip.x, this.tentacleTip.y, true, this);
            }
          }
          if (t >= 20) { this.state = 'RECOVER'; this.stateTimer = 0; }

        } else if (pat === 'BOUND_PRESS' || pat === 'TSUNAMI_PRESS') {
          this.x = Math.max(95, Math.min(WW() - 95, this.x + this.vx * dt));
          this.jumpY += this.vy * dt; this.vy -= 0.28 * dt;
          this.squashX = 0.86; this.squashY = 1.18;
          if (this.jumpY <= 0) {
            this.jumpY = 0; this.squashX = 1.38; this.squashY = 0.65;
            S.bossSlam(); E.triggerHitStop(6, 7);
            const hitR = pat === 'TSUNAMI_PRESS' ? 135 : 88;
            E.addShockwave(this.x, GY(), '#44ffaa', hitR, 3);
            E.spawnParticles(this.x, GY() - 5, '#44ffaa', 26, 4.5, 2);
            if (!this.hitPlayerThisAttack && Math.abs(player.x - this.x) < hitR && player.y > GY() - 36) {
              this.hitPlayerThisAttack = true;
              player.receiveAttack(pat === 'TSUNAMI_PRESS' ? 38 : 30, player.x < this.x ? -1 : 1, this.x, GY() - 20, false, this);
            }
            this.state = 'RECOVER'; this.stateTimer = 0;
          }
        } else if (pat === 'DEBRIS_STORM') {
          this.squashX = 1.15; this.squashY = 0.9;
          // 体内の建物が外周を高速回転して周囲をなぎ払う
          if (t >= 4 && t <= 24 && !this.hitPlayerThisAttack) {
            if (Math.abs(player.x - this.x) < this.radiusX + 42 && player.y > GY() - 130) {
              this.hitPlayerThisAttack = true;
              player.receiveAttack(32, player.x < this.x ? -1 : 1, this.x, this.corePos.y, true, this);
            }
          }
          if (t >= 28) { this.state = 'RECOVER'; this.stateTimer = 0; }
        } else {
          this.squashX = lerp(this.squashX, 1, 0.2); this.squashY = lerp(this.squashY, 1, 0.2);
          if (t >= 18) { this.state = 'RECOVER'; this.stateTimer = 0; }
        }
      } else if (this.state === 'RECOVER') {
        this.isParryable = false; this.isUnblockable = false;
        this.squashX = lerp(this.squashX, 1, 0.14); this.squashY = lerp(this.squashY, 1, 0.14);
        if (this.stateTimer > (p2 ? 14 : 20)) { this.state = 'IDLE'; this.stateTimer = 0; }
      }

      // 粘液弾・石柱弾更新
      for (let i = this.slimeBalls.length - 1; i >= 0; i--) {
        const b = this.slimeBalls[i];
        b.x += b.vx * dt; b.y += b.vy * dt; b.vy += (b.isPillar ? 0.04 : 0.05) * dt; b.life -= dt; b.rot += 0.08 * dt;
        const hitR = b.isPillar ? 18 : 11;
        if (!b.reflected) {
          if (Math.hypot(player.x - b.x, (player.y - 10) - b.y) < hitR) {
            player.receiveAttack(b.isPillar ? 30 : 22, b.vx > 0 ? 1 : -1, b.x, b.y, true, this, () => {
              b.reflected = true;
              const dx = this.corePos.x - b.x, dy = this.corePos.y - b.y, d = Math.hypot(dx, dy) || 1;
              b.vx = (dx / d) * 7.5; b.vy = (dy / d) * 7.5;
              E.spawnFloatingText(player.x, player.y - 32, b.isPillar ? 'PILLAR RETURN!!' : 'SLIME REFLECT!!', '#55ffaa', 22);
            });
            if (!b.reflected) { E.spawnParticles(b.x, b.y, '#44ffaa', 10, 3, 2); this.slimeBalls.splice(i, 1); continue; }
          }
        } else if (Math.hypot(b.x - this.corePos.x, b.y - this.corePos.y) < this.corePos.r + 22) {
          const d = b.isPillar ? 280 : 180;
          player.registerHit(d, true);
          this.onHit(d, b.x, b.y, true, `反射 ${d}!!`);
          this.slimeBalls.splice(i, 1); continue;
        }
        if (b.y >= GY() || b.life <= 0) {
          E.spawnParticles(b.x, Math.min(GY(), b.y), '#44ffaa', 8, 2.5, 2);
          this.slimeBalls.splice(i, 1);
        }
      }

      // 粘液プール更新
      for (let i = this.puddles.length - 1; i >= 0; i--) {
        const pd = this.puddles[i]; pd.life -= dt;
        if (Math.abs(player.x - pd.x) < 22 && player.y >= GY() - 4) {
          player.slowTimer = 18;
        }
        if (pd.life <= 0) this.puddles.splice(i, 1);
      }

      this.updateCore();
    },

    draw(ctx) {
      const gy = GY(), E = TP.Effects;
      const rx = this.radiusX * this.squashX;
      const ry = this.radiusY * this.squashY;
      const by = gy - this.jumpY;

      // 粘液プール
      for (const pd of this.puddles) {
        ctx.fillStyle = 'rgba(40, 230, 150, 0.7)';
        ctx.fillRect(Math.round(pd.x - 20), gy - 3, 40, 3);
        ctx.fillStyle = '#aaffdd';
        ctx.fillRect(Math.round(pd.x - 10), gy - 3, 8, 1);
      }

      // 吸収中アニメーション建物
      for (const item of this.absorbAnimItems) {
        ctx.save(); ctx.translate(Math.round(item.x), Math.round(item.y)); ctx.rotate(item.rot);
        ctx.drawImage(item.type === 'pillar' ? pillarSpr : debrisSpr, -12, -25);
        ctx.restore();
      }

      // 触手攻撃
      if (this.state === 'ATTACK' && this.currentPattern === 'TENTACLE_WHIP') {
        ctx.strokeStyle = '#146644'; ctx.lineWidth = 10;
        ctx.beginPath(); ctx.moveTo(this.x, gy - 42); ctx.lineTo(this.tentacleTip.x, this.tentacleTip.y); ctx.stroke();
        ctx.strokeStyle = '#44ffaa'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(this.x, gy - 42); ctx.lineTo(this.tentacleTip.x, this.tentacleTip.y); ctx.stroke();
      }

      // 1. スライム内部のコアと「吸収した建物」を先に描く（透けて見える！）
      for (let i = 0; i < this.absorbedBuildings.length; i++) {
        const ab = this.absorbedBuildings[i];
        const stormBonus = (this.state === 'ATTACK' && this.currentPattern === 'DEBRIS_STORM') ? 1.55 : 1.0;
        const rot = ab.rot + performance.now() * (this.state === 'ATTACK' && this.currentPattern === 'DEBRIS_STORM' ? 0.012 : 0.0012);
        const ax = this.x + ab.ox * stormBonus + Math.sin(performance.now() * 0.002 + ab.phase) * 8;
        const ay = by + ab.oy * stormBonus + Math.cos(performance.now() * 0.0025 + ab.phase) * 6;
        ctx.save(); ctx.translate(Math.round(ax), Math.round(ay)); ctx.rotate(rot);
        ctx.drawImage(ab.type === 'pillar' ? pillarSpr : debrisSpr, -12, -25);
        ctx.restore();
      }

      // コア発光
      ctx.save();
      ctx.fillStyle = this.hitFlash > 0 ? '#ffffff' : '#ff4488';
      ctx.beginPath(); ctx.arc(Math.round(this.corePos.x), Math.round(this.corePos.y), this.corePos.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffddee';
      ctx.beginPath(); ctx.arc(Math.round(this.corePos.x - 4), Math.round(this.corePos.y - 4), this.corePos.r * 0.45, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // 2. 波打つ半透明スライム外皮（ピクセル階段状ドーム）
      ctx.save();
      if (this.hitFlash > 0) ctx.filter = 'brightness(1.8)';
      const bodyCol = this.phase === 2 ? 'rgba(38, 220, 120, 0.56)' : 'rgba(40, 210, 180, 0.54)';
      const rimCol = this.phase === 2 ? '#88ffaa' : '#77ffee';
      const darkRim = '#0a3328';

      const steps = 28;
      ctx.fillStyle = bodyCol;
      ctx.beginPath();
      ctx.moveTo(Math.round(this.x - rx), Math.round(by));
      for (let i = 0; i <= steps; i++) {
        const ang = Math.PI + (i / steps) * Math.PI;
        const wob = Math.sin(this.wobblePhase * 1.4 + i * 0.7) * (this.phase === 2 ? 5 : 3);
        const px = this.x + Math.cos(ang) * (rx + wob);
        const py = by + Math.sin(ang) * (ry + wob);
        ctx.lineTo(Math.round(px), Math.round(py));
      }
      ctx.lineTo(Math.round(this.x + rx), Math.round(by));
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = darkRim; ctx.stroke();
      ctx.lineWidth = 1.5; ctx.strokeStyle = rimCol; ctx.stroke();

      // ハイライト気泡
      ctx.fillStyle = 'rgba(220, 255, 245, 0.65)';
      ctx.fillRect(Math.round(this.x - rx * 0.45), Math.round(by - ry * 0.72), 10, 4);
      ctx.fillRect(Math.round(this.x - rx * 0.52), Math.round(by - ry * 0.62), 4, 4);
      ctx.restore();

      // 予備動作サイン
      if (this.state === 'WINDUP') {
        const tp = this.currentPattern === 'TENTACLE_WHIP' ? this.tentacleTip : this.corePos;
        TP.BossUtil.drawWindupCross(ctx, tp.x, tp.y, this.isUnblockable);
      }

      // 粘液弾 / 石柱弾
      for (const b of this.slimeBalls) {
        if (b.isPillar) {
          ctx.save(); ctx.translate(Math.round(b.x), Math.round(b.y)); ctx.rotate(b.rot);
          ctx.drawImage(pillarSpr, -14, -35);
          ctx.strokeStyle = b.reflected ? '#66ffff' : '#ffe044'; ctx.lineWidth = 1.5; ctx.strokeRect(-14, -35, 28, 70);
          ctx.restore();
        } else {
          ctx.fillStyle = b.reflected ? '#66ffff' : '#ffe044';
          ctx.beginPath(); ctx.arc(Math.round(b.x), Math.round(b.y), 7, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(b.x - 2), Math.round(b.y - 2), 4, 4);
        }
      }
    }
  };
})();
