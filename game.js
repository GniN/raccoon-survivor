/* Trash Panda vs. The Legged Tide
   A static Vampire-Survivors-like.
   Player: a raccoon. Enemies: leggy fish in evolving forms. */

'use strict';

// ============================================================
// Utilities
// ============================================================
const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const randInt = (a, b) => Math.floor(rand(a, b + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, lo, hi) => v < lo ? lo : v > hi ? hi : v;
const lerp = (a, b, t) => a + (b - a) * t;
const dist2 = (ax, ay, bx, by) => { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; };
const dist = (ax, ay, bx, by) => Math.sqrt(dist2(ax, ay, bx, by));
const fmtTime = sec => {
  const m = Math.floor(sec / 60).toString().padStart(2, '0');
  const s = Math.floor(sec % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
};

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

// ============================================================
// Input
// ============================================================
const Input = { keys: new Set(), pressed: new Set() };
window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (!Input.keys.has(k)) Input.pressed.add(k);
  Input.keys.add(k);
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
});
window.addEventListener('keyup', e => Input.keys.delete(e.key.toLowerCase()));
window.addEventListener('blur', () => Input.keys.clear());

// ============================================================
// Sprite drawing — characters are drawn procedurally
// ============================================================
const Sprites = {

  raccoon(ctx, x, y, t, vx, vy, facing) {
    const moving = (vx * vx + vy * vy) > 4;
    const bob = moving ? Math.sin(t * 14) * 1.6 : Math.sin(t * 3) * 1.0;
    const tilt = moving ? Math.sin(t * 14) * 0.06 : 0;
    ctx.save();
    ctx.translate(x, y + bob);
    if (facing < 0) ctx.scale(-1, 1);
    ctx.rotate(tilt);

    // Shadow
    ctx.save();
    ctx.translate(0, 16);
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 18, 5, 0, 0, TAU);
    ctx.fill();
    ctx.restore();

    // Tail (behind body)
    const tailWag = Math.sin(t * 10) * 0.25;
    ctx.save();
    ctx.translate(-12, 2);
    ctx.rotate(-0.4 + tailWag);
    // tail with rings
    const tailLen = 22;
    for (let i = 5; i >= 0; i--) {
      const r = 7 - i * 0.55;
      const ty = -i * 3.5;
      ctx.fillStyle = i % 2 === 0 ? '#3b3530' : '#a59c8c';
      ctx.beginPath();
      ctx.ellipse(0, ty, r, r * 0.95, 0, 0, TAU);
      ctx.fill();
    }
    // tail tip (black)
    ctx.fillStyle = '#1a1714';
    ctx.beginPath();
    ctx.ellipse(0, -tailLen, 4.5, 5, 0, 0, TAU);
    ctx.fill();
    ctx.restore();

    // Legs (animated when moving)
    const legSwing = moving ? Math.sin(t * 18) * 4 : 0;
    ctx.fillStyle = '#5a544c';
    ctx.beginPath(); ctx.ellipse(-5, 12 + Math.max(0, legSwing), 3.5, 4, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(6, 12 + Math.max(0, -legSwing), 3.5, 4, 0, 0, TAU); ctx.fill();

    // Body
    const grad = ctx.createLinearGradient(0, -8, 0, 16);
    grad.addColorStop(0, '#b9b3a3');
    grad.addColorStop(1, '#7e7869');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 4, 13, 12, 0, 0, TAU);
    ctx.fill();

    // Belly (lighter)
    ctx.fillStyle = '#dad4c4';
    ctx.beginPath();
    ctx.ellipse(0, 8, 7, 6, 0, 0, TAU);
    ctx.fill();

    // Head
    ctx.fillStyle = '#a8a293';
    ctx.beginPath();
    ctx.ellipse(0, -8, 11, 10, 0, 0, TAU);
    ctx.fill();

    // Ears
    ctx.fillStyle = '#5a544c';
    ctx.beginPath(); ctx.ellipse(-8, -16, 3.5, 4, -0.3, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(8, -16, 3.5, 4, 0.3, 0, TAU); ctx.fill();
    ctx.fillStyle = '#f0c8b4';
    ctx.beginPath(); ctx.ellipse(-8, -15, 1.6, 2, -0.3, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(8, -15, 1.6, 2, 0.3, 0, TAU); ctx.fill();

    // White muzzle
    ctx.fillStyle = '#f3efe3';
    ctx.beginPath();
    ctx.ellipse(0, -5, 8, 6, 0, 0, TAU);
    ctx.fill();

    // Black mask band
    ctx.fillStyle = '#1a1714';
    ctx.beginPath();
    ctx.ellipse(0, -9, 10, 4.2, 0, 0, TAU);
    ctx.fill();
    // Mask cutouts (eye whites)
    ctx.fillStyle = '#f3efe3';
    ctx.beginPath(); ctx.ellipse(-4.2, -9, 2.2, 2.2, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(4.2, -9, 2.2, 2.2, 0, 0, TAU); ctx.fill();
    // Pupils — track motion direction slightly
    const pupX = clamp(vx * 0.005, -0.8, 0.8);
    const pupY = clamp(vy * 0.005, -0.6, 0.6);
    ctx.fillStyle = '#0d0c0a';
    ctx.beginPath(); ctx.ellipse(-4.2 + pupX, -9 + pupY, 1.1, 1.3, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(4.2 + pupX, -9 + pupY, 1.1, 1.3, 0, 0, TAU); ctx.fill();
    // Eye shine
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.ellipse(-4.6, -9.5, 0.4, 0.4, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(3.8, -9.5, 0.4, 0.4, 0, 0, TAU); ctx.fill();

    // Nose
    ctx.fillStyle = '#1a1714';
    ctx.beginPath();
    ctx.ellipse(0, -3.5, 1.6, 1.2, 0, 0, TAU);
    ctx.fill();
    // Mouth
    ctx.strokeStyle = '#1a1714';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(0, -2.2);
    ctx.quadraticCurveTo(-1.6, -1, -2.5, -1.6);
    ctx.moveTo(0, -2.2);
    ctx.quadraticCurveTo(1.6, -1, 2.5, -1.6);
    ctx.stroke();

    ctx.restore();
  },

  // Generic legged fish renderer; form changes appearance
  fish(ctx, e, t) {
    const x = e.x, y = e.y;
    const f = FISH_FORMS[e.form];
    const r = f.size;
    const facing = e.vx < 0 ? -1 : 1;
    const moving = (e.vx * e.vx + e.vy * e.vy) > 1;
    const bob = moving ? Math.sin(t * f.bobSpeed + e.phase) * f.bob : 0;
    const swing = moving ? Math.sin(t * f.legSpeed + e.phase) * f.legSwing : 0;

    ctx.save();
    ctx.translate(x, y + bob);
    if (facing < 0) ctx.scale(-1, 1);

    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.95, r * 0.95, r * 0.3, 0, 0, TAU);
    ctx.fill();

    // Tail fin
    ctx.save();
    const tailWag = Math.sin(t * 8 + e.phase) * 0.3;
    ctx.translate(-r * 0.95, -r * 0.05);
    ctx.rotate(tailWag);
    ctx.fillStyle = f.fin;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-r * 0.55, -r * 0.55);
    ctx.lineTo(-r * 0.45, 0);
    ctx.lineTo(-r * 0.55, r * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Legs (count based on form)
    ctx.fillStyle = f.leg;
    const legCount = f.legs;
    for (let i = 0; i < legCount; i++) {
      const offX = ((legCount === 1) ? 0 : (i / (legCount - 1) - 0.5) * r * 1.2);
      const phaseShift = (i % 2 === 0) ? swing : -swing;
      const ly = r * 0.7 + Math.max(0, phaseShift);
      // leg line
      ctx.lineWidth = f.legWidth;
      ctx.strokeStyle = f.leg;
      ctx.beginPath();
      ctx.moveTo(offX, r * 0.4);
      ctx.lineTo(offX, ly);
      ctx.stroke();
      // foot
      ctx.beginPath();
      ctx.ellipse(offX + 1.5, ly + 1, f.footW, f.footH, 0, 0, TAU);
      ctx.fill();
    }

    // Body (oval)
    const bodyGrad = ctx.createLinearGradient(0, -r, 0, r);
    bodyGrad.addColorStop(0, f.bodyTop);
    bodyGrad.addColorStop(1, f.bodyBot);
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.78, 0, 0, TAU);
    ctx.fill();

    // Side fin
    ctx.fillStyle = f.fin;
    ctx.beginPath();
    ctx.moveTo(r * 0.05, r * 0.3);
    ctx.lineTo(-r * 0.25, r * 0.65);
    ctx.lineTo(r * 0.2, r * 0.55);
    ctx.closePath();
    ctx.fill();

    // Belly
    ctx.fillStyle = f.belly;
    ctx.beginPath();
    ctx.ellipse(0.1 * r, r * 0.15, r * 0.55, r * 0.32, 0, 0, TAU);
    ctx.fill();

    // Form-specific extras
    if (f.armor) {
      // helmet/shell on back
      ctx.fillStyle = f.armor;
      ctx.beginPath();
      ctx.ellipse(r * 0.05, -r * 0.25, r * 0.85, r * 0.45, 0, Math.PI, TAU);
      ctx.fill();
      // rivets
      ctx.fillStyle = '#7c8b8e';
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.ellipse(i * r * 0.35, -r * 0.45, 1.6, 1.6, 0, 0, TAU);
        ctx.fill();
      }
    }
    if (f.crown) {
      // boss crown
      ctx.fillStyle = '#ffce5c';
      const cw = r * 0.7;
      ctx.beginPath();
      ctx.moveTo(-cw / 2, -r * 0.7);
      ctx.lineTo(-cw / 2, -r * 0.95);
      ctx.lineTo(-cw / 4, -r * 0.75);
      ctx.lineTo(0, -r * 1.05);
      ctx.lineTo(cw / 4, -r * 0.75);
      ctx.lineTo(cw / 2, -r * 0.95);
      ctx.lineTo(cw / 2, -r * 0.7);
      ctx.closePath();
      ctx.fill();
      // gems
      ctx.fillStyle = '#ff5c6c';
      ctx.beginPath(); ctx.ellipse(-cw / 4, -r * 0.78, 2, 2, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#6ddcff';
      ctx.beginPath(); ctx.ellipse(cw / 4, -r * 0.78, 2, 2, 0, 0, TAU); ctx.fill();
    }
    if (f.fangs) {
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo(r * 0.45, r * 0.05);
      ctx.lineTo(r * 0.42, r * 0.18);
      ctx.lineTo(r * 0.5, r * 0.1);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(r * 0.6, r * 0.1);
      ctx.lineTo(r * 0.58, r * 0.22);
      ctx.lineTo(r * 0.65, r * 0.13);
      ctx.closePath(); ctx.fill();
    }

    // Eyes (always two big cute eyes)
    const eyeOffX = r * 0.4, eyeOffY = -r * 0.05, eyeR = r * 0.22;
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.ellipse(eyeOffX, eyeOffY, eyeR, eyeR, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(eyeOffX - r * 0.45, eyeOffY, eyeR * 0.85, eyeR * 0.85, 0, 0, TAU); ctx.fill();
    // pupils (look at player)
    const px = Game.player ? Game.player.x : 0;
    const py = Game.player ? Game.player.y : 0;
    let dx = px - x, dy = py - y;
    const dl = Math.hypot(dx, dy) || 1;
    dx /= dl; dy /= dl;
    if (facing < 0) dx = -dx;
    ctx.fillStyle = '#0c0c0c';
    ctx.beginPath(); ctx.ellipse(eyeOffX + dx * eyeR * 0.45, eyeOffY + dy * eyeR * 0.45, eyeR * 0.5, eyeR * 0.55, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(eyeOffX - r * 0.45 + dx * eyeR * 0.4, eyeOffY + dy * eyeR * 0.4, eyeR * 0.42, eyeR * 0.46, 0, 0, TAU); ctx.fill();
    // shine
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.ellipse(eyeOffX + eyeR * 0.2, eyeOffY - eyeR * 0.3, eyeR * 0.18, eyeR * 0.18, 0, 0, TAU); ctx.fill();

    // Hit flash overlay
    if (e.hitFlash > 0) {
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = `rgba(255,255,255,${clamp(e.hitFlash, 0, 0.65)})`;
      ctx.fillRect(-r * 1.4, -r * 1.4, r * 2.8, r * 2.8);
      ctx.globalCompositeOperation = 'source-over';
    }

    ctx.restore();
  },
};

// ============================================================
// Fish form definitions
// ============================================================
const FISH_FORMS = {
  tadpole: {
    label: 'Tadpole',
    size: 11,
    hp: 6,
    speed: 70,
    damage: 6,
    xp: 1,
    legs: 0, legWidth: 2, footW: 2, footH: 1.6,
    bodyTop: '#9be0ff', bodyBot: '#3aa0d6',
    belly: '#e8f7ff', fin: '#5fb5e0', leg: '#3aa0d6',
    legSpeed: 16, legSwing: 1.5, bobSpeed: 8, bob: 1.2,
    armor: null, crown: null, fangs: false,
  },
  walker: {
    label: 'Two-Legged Fish',
    size: 16,
    hp: 18,
    speed: 95,
    damage: 9,
    xp: 2,
    legs: 2, legWidth: 2.4, footW: 3, footH: 2,
    bodyTop: '#7ad0ff', bodyBot: '#2c87bd',
    belly: '#eaf7ff', fin: '#ff9b6a', leg: '#2c87bd',
    legSpeed: 14, legSwing: 4.2, bobSpeed: 7, bob: 1.6,
  },
  armored: {
    label: 'Armored Fish',
    size: 21,
    hp: 70,
    speed: 70,
    damage: 14,
    xp: 4,
    legs: 4, legWidth: 3, footW: 4, footH: 2.4,
    bodyTop: '#7fb389', bodyBot: '#3a6b48',
    belly: '#cfe6c5', fin: '#5d8e6d', leg: '#3a4a36',
    legSpeed: 10, legSwing: 3, bobSpeed: 5, bob: 1.0,
    armor: '#5b6c70',
  },
  sprinter: {
    label: 'Sprinter Fish',
    size: 14,
    hp: 22,
    speed: 175,
    damage: 11,
    xp: 3,
    legs: 2, legWidth: 1.8, footW: 2.4, footH: 1.5,
    bodyTop: '#ffaad6', bodyBot: '#c0488a',
    belly: '#ffe2ee', fin: '#ff6cc4', leg: '#a83770',
    legSpeed: 22, legSwing: 6, bobSpeed: 12, bob: 2,
  },
  fanged: {
    label: 'Fanged Fish',
    size: 19,
    hp: 50,
    speed: 110,
    damage: 16,
    xp: 4,
    legs: 4, legWidth: 2.4, footW: 3, footH: 2,
    bodyTop: '#bfa0ff', bodyBot: '#6438b1',
    belly: '#e9dcff', fin: '#8a55e0', leg: '#3d226a',
    legSpeed: 16, legSwing: 4, bobSpeed: 8, bob: 1.4,
    fangs: true,
  },
  brute: {
    label: 'Brute Fish',
    size: 28,
    hp: 180,
    speed: 80,
    damage: 22,
    xp: 8,
    legs: 4, legWidth: 4, footW: 5, footH: 3,
    bodyTop: '#ff8a5b', bodyBot: '#a8421b',
    belly: '#ffd9c2', fin: '#c44d22', leg: '#5a230f',
    legSpeed: 8, legSwing: 3, bobSpeed: 4, bob: 1.2,
    armor: '#7a3a20',
    fangs: true,
  },
  miniBoss: {
    label: 'Lieutenant Bass',
    size: 44,
    hp: 900,
    speed: 80,
    damage: 28,
    xp: 30,
    isBoss: true,
    legs: 6, legWidth: 4.5, footW: 6, footH: 3.5,
    bodyTop: '#b9d666', bodyBot: '#587422',
    belly: '#eef7c7', fin: '#7a9430', leg: '#36460e',
    legSpeed: 9, legSwing: 4, bobSpeed: 4, bob: 1.6,
    armor: '#46571c',
    fangs: true,
  },
  megaBoss: {
    label: 'King Carpula',
    size: 70,
    hp: 4500,
    speed: 75,
    damage: 38,
    xp: 100,
    isBoss: true,
    legs: 8, legWidth: 5, footW: 7, footH: 4,
    bodyTop: '#ffb04c', bodyBot: '#7a3500',
    belly: '#ffe6b6', fin: '#c4621f', leg: '#3b1804',
    legSpeed: 7, legSwing: 4, bobSpeed: 3, bob: 2,
    fangs: true, crown: true,
  },
};

// ============================================================
// Player class
// ============================================================
class Player {
  constructor(x, y) {
    this.x = x; this.y = y;
    this.r = 14;
    this.vx = 0; this.vy = 0;
    this.facing = 1;
    this.maxHP = 100; this.hp = 100;
    this.speed = 220;
    this.level = 1; this.xp = 0;
    this.iframes = 0;
    this.regen = 0;
    this.regenAcc = 0;
    this.magnetRange = 80;

    this.damageMult = 1;
    this.cooldownMult = 1;
    this.areaMult = 1;
    this.projAdd = 0;
    this.xpMult = 1;
    this.speedMult = 1;
  }

  xpToNext() {
    return Math.floor(5 + this.level * 4 + Math.pow(this.level, 1.5));
  }

  update(dt) {
    let dx = 0, dy = 0;
    const k = Input.keys;
    if (k.has('w') || k.has('arrowup')) dy -= 1;
    if (k.has('s') || k.has('arrowdown')) dy += 1;
    if (k.has('a') || k.has('arrowleft')) dx -= 1;
    if (k.has('d') || k.has('arrowright')) dx += 1;
    if (dx || dy) {
      const m = Math.hypot(dx, dy);
      dx /= m; dy /= m;
      this.facing = dx === 0 ? this.facing : (dx > 0 ? 1 : -1);
    }
    const sp = this.speed * this.speedMult;
    this.vx = dx * sp;
    this.vy = dy * sp;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.iframes = Math.max(0, this.iframes - dt);

    if (this.regen > 0 && this.hp < this.maxHP) {
      this.regenAcc += this.regen * dt;
      if (this.regenAcc >= 1) {
        const heal = Math.floor(this.regenAcc);
        this.hp = Math.min(this.maxHP, this.hp + heal);
        this.regenAcc -= heal;
      }
    }
  }

  takeHit(dmg) {
    if (this.iframes > 0) return;
    this.hp -= dmg;
    this.iframes = 0.6;
    Game.shake = Math.min(14, Game.shake + 6);
    spawnHitParticles(this.x, this.y, '#ff8590', 12);
    if (this.hp <= 0) {
      this.hp = 0;
      Game.over();
    }
  }

  gainXP(amount) {
    this.xp += amount * this.xpMult;
    while (this.xp >= this.xpToNext()) {
      this.xp -= this.xpToNext();
      this.level++;
      Game.requestLevelUp();
    }
  }

  draw(ctx) {
    const flash = this.iframes > 0 && (Math.floor(Game.time * 24) % 2 === 0);
    if (flash) ctx.globalAlpha = 0.55;
    Sprites.raccoon(ctx, this.x, this.y, Game.time, this.vx, this.vy, this.facing);
    ctx.globalAlpha = 1;
  }
}

// ============================================================
// Enemy class
// ============================================================
class Enemy {
  constructor(form, x, y, scale = 1) {
    const f = FISH_FORMS[form];
    this.form = form;
    this.x = x; this.y = y;
    this.r = f.size;
    this.hp = f.hp * scale;
    this.maxHP = this.hp;
    this.speed = f.speed * (0.85 + Math.random() * 0.3);
    this.damage = f.damage;
    this.xp = f.xp;
    this.vx = 0; this.vy = 0;
    this.phase = Math.random() * 10;
    this.hitFlash = 0;
    this.dead = false;
    this.contactCD = 0;
    this.knockX = 0; this.knockY = 0;
    this.isBoss = !!f.isBoss;
  }

  update(dt) {
    const p = Game.player;
    let dx = p.x - this.x, dy = p.y - this.y;
    const d = Math.hypot(dx, dy) || 1;
    dx /= d; dy /= d;
    this.vx = dx * this.speed + this.knockX;
    this.vy = dy * this.speed + this.knockY;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.knockX *= Math.pow(0.001, dt);
    this.knockY *= Math.pow(0.001, dt);

    this.hitFlash = Math.max(0, this.hitFlash - dt * 4);
    this.contactCD = Math.max(0, this.contactCD - dt);

    if (d < this.r + p.r * 0.7 && this.contactCD <= 0) {
      p.takeHit(this.damage);
      this.contactCD = 0.5;
    }
  }

  hurt(dmg, kx = 0, ky = 0) {
    this.hp -= dmg;
    this.hitFlash = 1;
    if (kx || ky) {
      const m = Math.hypot(kx, ky) || 1;
      const force = this.isBoss ? 8 : 60;
      this.knockX += (kx / m) * force;
      this.knockY += (ky / m) * force;
    }
    spawnFloatingText(this.x, this.y - this.r, Math.round(dmg).toString(), '#fff');
    if (this.hp <= 0 && !this.dead) {
      this.dead = true;
      Game.killCount++;
      spawnDeathPoof(this.x, this.y, FISH_FORMS[this.form].bodyBot);
      const gemCount = this.isBoss ? 6 : 1;
      for (let i = 0; i < gemCount; i++) {
        const a = Math.random() * TAU;
        const sp = rand(40, 90);
        Game.gems.push(new Gem(
          this.x + Math.cos(a) * 4, this.y + Math.sin(a) * 4,
          this.xp / gemCount,
          Math.cos(a) * sp, Math.sin(a) * sp
        ));
      }
      if (!this.isBoss && Math.random() < 0.012) {
        Game.gems.push(new HealthDrop(this.x, this.y));
      } else if (this.isBoss) {
        Game.gems.push(new HealthDrop(this.x, this.y));
        Game.gems.push(new MagnetDrop(this.x, this.y));
      }
    }
  }

  draw(ctx) {
    Sprites.fish(ctx, this, Game.time);
    if (this.isBoss) {
      const w = this.r * 2.4, h = 5;
      const x = this.x - w / 2, y = this.y - this.r - 14;
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
      ctx.fillStyle = '#3a0d12';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#ff5c6c';
      ctx.fillRect(x, y, w * (this.hp / this.maxHP), h);
    }
  }
}

// ============================================================
// Projectiles & weapon-spawned effects
// ============================================================
class Projectile {
  constructor(opts) {
    Object.assign(this, {
      x: 0, y: 0, vx: 0, vy: 0,
      r: 6, damage: 10, life: 1.5,
      pierce: 0, hitSet: null,
      kind: 'acorn', spin: 0, spinRate: rand(-6, 6),
      areaMult: 1,
    }, opts);
    if (!this.hitSet) this.hitSet = new Set();
  }
  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.spin += this.spinRate * dt;
    this.life -= dt;
    if (this.life <= 0) return false;
    for (const e of Game.enemies) {
      if (e.dead || this.hitSet.has(e)) continue;
      if (dist2(this.x, this.y, e.x, e.y) < (this.r + e.r) ** 2) {
        e.hurt(this.damage, this.vx, this.vy);
        this.hitSet.add(e);
        if (this.pierce-- <= 0) return false;
      }
    }
    return true;
  }
  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.spin);
    if (this.kind === 'acorn') {
      ctx.fillStyle = '#8a5a2a';
      ctx.beginPath(); ctx.ellipse(0, 0, this.r, this.r * 1.1, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#3d2410';
      ctx.beginPath(); ctx.ellipse(0, -this.r * 0.4, this.r * 0.95, this.r * 0.6, 0, Math.PI, TAU); ctx.fill();
      ctx.fillStyle = '#1a1006';
      ctx.fillRect(-0.6, -this.r * 1.1, 1.2, this.r * 0.4);
    } else if (this.kind === 'boomerang') {
      ctx.fillStyle = '#cfa86b';
      ctx.fillRect(-this.r, -2, this.r * 2, 4);
      ctx.fillRect(-2, -this.r, 4, this.r * 2);
      ctx.fillStyle = '#7a5a30';
      ctx.fillRect(-this.r * 0.95, -1.5, this.r * 1.9, 3);
    } else if (this.kind === 'berry') {
      const grad = ctx.createRadialGradient(-this.r * 0.3, -this.r * 0.3, 1, 0, 0, this.r);
      grad.addColorStop(0, '#ffb6d2');
      grad.addColorStop(1, '#c81e57');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.ellipse(0, 0, this.r, this.r, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#4a8a2a';
      ctx.fillRect(-1, -this.r - 2, 2, 3);
    }
    ctx.restore();
  }
}

class Orbiter {
  constructor(angle, radius, opts) {
    this.angle = angle;
    this.radius = radius;
    this.r = opts.r || 12;
    this.damage = opts.damage || 14;
    this.hits = new Map();
    this.kind = opts.kind || 'lid';
    this.speed = opts.speed || 2.6;
    this.x = 0; this.y = 0;
  }
  update(dt) {
    this.angle += this.speed * dt;
    this.x = Game.player.x + Math.cos(this.angle) * this.radius;
    this.y = Game.player.y + Math.sin(this.angle) * this.radius;
    for (const e of Game.enemies) {
      if (e.dead) continue;
      const cd = this.hits.get(e) || 0;
      if (cd > 0) { this.hits.set(e, cd - dt); continue; }
      if (dist2(this.x, this.y, e.x, e.y) < (this.r + e.r) ** 2) {
        e.hurt(this.damage, this.x - e.x, this.y - e.y);
        this.hits.set(e, 0.45);
      }
    }
    if (Math.random() < 0.02) {
      for (const [k, v] of this.hits) {
        if (k.dead || v <= 0) this.hits.delete(k);
      }
    }
  }
  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle * 3);
    if (this.kind === 'lid') {
      const grad = ctx.createRadialGradient(-this.r * 0.3, -this.r * 0.3, 1, 0, 0, this.r);
      grad.addColorStop(0, '#d8dde0');
      grad.addColorStop(1, '#5b6770');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.ellipse(0, 0, this.r, this.r * 0.95, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#2c343b';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 0, this.r * 0.65, this.r * 0.55, 0, 0, TAU); ctx.stroke();
      ctx.fillStyle = '#2c343b';
      ctx.fillRect(-2, -2, 4, 4);
    }
    ctx.restore();
  }
}

class StinkCloud {
  constructor(x, y, opts) {
    this.x = x; this.y = y;
    this.r = opts.r || 70;
    this.maxR = this.r;
    this.life = opts.life || 3.5;
    this.maxLife = this.life;
    this.dps = opts.dps || 14;
    this.tickAcc = 0;
  }
  update(dt) {
    this.life -= dt;
    if (this.life <= 0) return false;
    this.tickAcc += dt;
    if (this.tickAcc >= 0.25) {
      const dmg = this.dps * 0.25;
      for (const e of Game.enemies) {
        if (e.dead) continue;
        if (dist2(this.x, this.y, e.x, e.y) < (this.r + e.r) ** 2) {
          e.hurt(dmg, 0, 0);
        }
      }
      this.tickAcc = 0;
    }
    return true;
  }
  draw(ctx) {
    const a = clamp(this.life / this.maxLife, 0, 1);
    const r = this.r * (1 - 0.05 * Math.sin(Game.time * 4 + this.x));
    ctx.save();
    const grad = ctx.createRadialGradient(this.x, this.y, r * 0.2, this.x, this.y, r);
    grad.addColorStop(0, `rgba(155, 220, 90, ${0.45 * a})`);
    grad.addColorStop(0.7, `rgba(120, 180, 70, ${0.25 * a})`);
    grad.addColorStop(1, `rgba(120, 180, 70, 0)`);
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.ellipse(this.x, this.y, r, r, 0, 0, TAU); ctx.fill();
    ctx.globalAlpha = 0.5 * a;
    ctx.fillStyle = '#a8d860';
    for (let i = 0; i < 6; i++) {
      const ang = (Game.time * 1.4 + i * 1.04 + this.x) % TAU;
      const rr = r * (0.4 + 0.3 * Math.sin(Game.time * 2 + i));
      ctx.beginPath();
      ctx.ellipse(this.x + Math.cos(ang) * rr, this.y + Math.sin(ang) * rr, 5, 3.5, ang, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }
}

// ============================================================
// Pickups
// ============================================================
class Gem {
  constructor(x, y, value, vx = 0, vy = 0) {
    this.x = x; this.y = y;
    this.vx = vx; this.vy = vy;
    this.value = value;
    this.r = 5 + Math.min(6, Math.log2(1 + value));
    this.attracted = false;
    this.life = 0;
  }
  update(dt) {
    this.life += dt;
    const p = Game.player;
    const d = dist(this.x, this.y, p.x, p.y);
    if (this.attracted || d < p.magnetRange) {
      this.attracted = true;
      const dx = p.x - this.x, dy = p.y - this.y;
      const dl = Math.hypot(dx, dy) || 1;
      const sp = lerp(140, 520, clamp(this.life / 2, 0, 1));
      this.vx = (dx / dl) * sp;
      this.vy = (dy / dl) * sp;
    } else {
      this.vx *= Math.pow(0.0006, dt);
      this.vy *= Math.pow(0.0006, dt);
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (d < p.r + this.r) {
      p.gainXP(this.value);
      spawnPickupSparkle(this.x, this.y, '#6ddcff');
      return false;
    }
    return true;
  }
  draw(ctx) {
    const t = Game.time;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(t * 1.5);
    const r = this.r;
    const grad = ctx.createRadialGradient(0, 0, 1, 0, 0, r);
    grad.addColorStop(0, '#e6faff');
    grad.addColorStop(1, '#0d9bd6');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.4, -r * 0.2);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

class HealthDrop {
  constructor(x, y) {
    this.x = x; this.y = y;
    this.r = 8;
    this.life = 0;
  }
  update(dt) {
    this.life += dt;
    const p = Game.player;
    if (dist(this.x, this.y, p.x, p.y) < p.r + this.r) {
      p.hp = Math.min(p.maxHP, p.hp + Math.floor(p.maxHP * 0.3));
      spawnPickupSparkle(this.x, this.y, '#ff6c8a');
      Game.showBanner('+30% HP');
      return false;
    }
    return true;
  }
  draw(ctx) {
    const r = this.r + Math.sin(Game.time * 4) * 0.6;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.fillStyle = '#ff5c6c';
    ctx.beginPath();
    ctx.moveTo(0, r * 0.8);
    ctx.bezierCurveTo(r * 1.4, 0, r * 0.6, -r * 1.2, 0, -r * 0.4);
    ctx.bezierCurveTo(-r * 0.6, -r * 1.2, -r * 1.4, 0, 0, r * 0.8);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.4, -r * 0.4, r * 0.25, r * 0.18, -0.5, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}

class MagnetDrop {
  constructor(x, y) {
    this.x = x; this.y = y;
    this.r = 9;
    this.life = 0;
  }
  update(dt) {
    this.life += dt;
    const p = Game.player;
    if (dist(this.x, this.y, p.x, p.y) < p.r + this.r) {
      for (const g of Game.gems) {
        if (g instanceof Gem) g.attracted = true;
      }
      Game.showBanner('Magnet!');
      spawnPickupSparkle(this.x, this.y, '#b3f06d');
      return false;
    }
    return true;
  }
  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    const r = this.r;
    ctx.fillStyle = '#d83a3a';
    ctx.beginPath();
    ctx.arc(0, 0, r, Math.PI, 0, false);
    ctx.lineTo(r, r * 0.4);
    ctx.arc(0, r * 0.4, r * 0.55, 0, Math.PI, true);
    ctx.lineTo(-r, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#cfd5da';
    ctx.fillRect(-r, -r * 0.05, r * 0.4, r * 0.4);
    ctx.fillRect(r * 0.6, -r * 0.05, r * 0.4, r * 0.4);
    ctx.restore();
  }
}

// ============================================================
// Particles & FX
// ============================================================
class Particle {
  constructor(x, y, vx, vy, life, color, size = 2) {
    this.x = x; this.y = y;
    this.vx = vx; this.vy = vy;
    this.life = life; this.maxLife = life;
    this.color = color; this.size = size;
  }
  update(dt) {
    this.life -= dt;
    if (this.life <= 0) return false;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vx *= Math.pow(0.001, dt);
    this.vy *= Math.pow(0.001, dt);
    return true;
  }
  draw(ctx) {
    const a = clamp(this.life / this.maxLife, 0, 1);
    ctx.fillStyle = this.color;
    ctx.globalAlpha = a;
    const s = this.size * (0.4 + a * 0.6);
    ctx.fillRect(this.x - s / 2, this.y - s / 2, s, s);
    ctx.globalAlpha = 1;
  }
}

function spawnHitParticles(x, y, color, n = 6) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU;
    const sp = rand(60, 220);
    Game.particles.push(new Particle(x, y, Math.cos(a) * sp, Math.sin(a) * sp, rand(0.2, 0.5), color, rand(1.5, 3.5)));
  }
}
function spawnDeathPoof(x, y, color) {
  for (let i = 0; i < 10; i++) {
    const a = Math.random() * TAU;
    const sp = rand(40, 160);
    Game.particles.push(new Particle(x, y, Math.cos(a) * sp, Math.sin(a) * sp, rand(0.4, 0.8), color, rand(2, 4)));
  }
}
function spawnPickupSparkle(x, y, color) {
  for (let i = 0; i < 8; i++) {
    const a = Math.random() * TAU;
    const sp = rand(40, 130);
    Game.particles.push(new Particle(x, y, Math.cos(a) * sp, Math.sin(a) * sp, rand(0.3, 0.6), color, rand(1.5, 2.8)));
  }
}

class FloatingText {
  constructor(x, y, text, color = '#fff') {
    this.x = x + rand(-4, 4); this.y = y;
    this.text = text;
    this.color = color;
    this.vy = -50;
    this.life = 0.7; this.maxLife = 0.7;
  }
  update(dt) {
    this.life -= dt;
    if (this.life <= 0) return false;
    this.y += this.vy * dt;
    this.vy *= 0.97;
    return true;
  }
  draw(ctx) {
    const a = clamp(this.life / this.maxLife, 0, 1);
    ctx.globalAlpha = a;
    ctx.fillStyle = this.color;
    ctx.font = 'bold 12px -apple-system, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(this.text, this.x, this.y);
    ctx.globalAlpha = 1;
  }
}
function spawnFloatingText(x, y, text, color) {
  Game.floatingTexts.push(new FloatingText(x, y, text, color));
}

// ============================================================
// Weapons
// ============================================================
const WEAPONS = {
  acorn: {
    name: 'Acorn Volley', icon: '🌰',
    maxLevel: 6,
    descs: [
      'Hurl an acorn at the nearest fish.',
      '+1 acorn per volley.',
      '+30% damage.',
      '+1 acorn, faster cooldown.',
      'Acorns pierce 1 enemy.',
      '+50% damage. Pierce 2.',
    ],
    init() { return { cd: 0 }; },
    fire(s, p, level) {
      const baseDmg = 8 + level * 4;
      const count = 1 + Math.floor((level - 1) / 1.5) + p.projAdd;
      const speed = 480;
      const target = findNearestEnemy(p.x, p.y, 900);
      let baseAng;
      if (target) baseAng = Math.atan2(target.y - p.y, target.x - p.x);
      else baseAng = p.facing > 0 ? 0 : Math.PI;
      const spread = count > 1 ? 0.18 : 0;
      for (let i = 0; i < count; i++) {
        const ang = baseAng + (count > 1 ? lerp(-spread, spread, i / (count - 1)) : 0);
        Game.projectiles.push(new Projectile({
          x: p.x, y: p.y - 6,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          r: 5 * p.areaMult,
          damage: baseDmg * p.damageMult,
          life: 1.0,
          pierce: level >= 5 ? (level >= 6 ? 2 : 1) : 0,
          kind: 'acorn',
        }));
      }
    },
    cooldown(level, p) {
      const base = 1.05 - level * 0.06;
      return Math.max(0.35, base) * p.cooldownMult;
    },
  },

  lid: {
    name: 'Garbage Lid', icon: '🛡️',
    maxLevel: 5,
    descs: [
      'A trash-can lid orbits you, bonking fish.',
      '+1 orbiting lid.',
      '+30% damage and area.',
      '+1 lid, larger orbit.',
      '+50% damage, faster spin.',
    ],
    init() { return { lids: [] }; },
    onLevel(s, level, p) {
      for (const o of s.lids) {
        const i = Game.orbiters.indexOf(o);
        if (i >= 0) Game.orbiters.splice(i, 1);
      }
      s.lids = [];
      const count = 1 + Math.floor((level - 1) / 1.5) + p.projAdd;
      const radius = (54 + level * 4) * p.areaMult;
      const speed = 2.4 + level * 0.18;
      const damage = (10 + level * 4) * p.damageMult;
      const r = (11 + level * 1.2) * p.areaMult;
      for (let i = 0; i < count; i++) {
        const o = new Orbiter(i / count * TAU, radius, { kind: 'lid', damage, r, speed });
        s.lids.push(o);
        Game.orbiters.push(o);
      }
    },
    fire() {},
    cooldown() { return 9999; },
    passive: true,
  },

  stink: {
    name: 'Funky Aura', icon: '☣️',
    maxLevel: 5,
    descs: [
      'Drop a pungent cloud at your feet.',
      '+25% damage and radius.',
      'Lasts longer.',
      '+25% damage, larger area.',
      'Devastating reek.',
    ],
    init() { return { cd: 0 }; },
    fire(s, p, level) {
      const r = (55 + level * 8) * p.areaMult;
      const dps = (10 + level * 6) * p.damageMult;
      const life = 2.4 + level * 0.4;
      Game.stinks.push(new StinkCloud(p.x, p.y, { r, dps, life }));
    },
    cooldown(level, p) {
      const base = 4.8 - level * 0.25;
      return Math.max(2.5, base) * p.cooldownMult;
    },
  },

  boomerang: {
    name: 'Trash Boomerang', icon: '🪃',
    maxLevel: 5,
    descs: [
      'Hurl a boomerang that returns.',
      '+1 boomerang.',
      'Travels further, more damage.',
      '+1 boomerang.',
      '+50% damage.',
    ],
    init() { return { cd: 0 }; },
    fire(s, p, level) {
      const count = 1 + Math.floor((level - 1) / 2) + p.projAdd;
      const damage = (12 + level * 4) * p.damageMult;
      const range = (220 + level * 30) * p.areaMult;
      for (let i = 0; i < count; i++) {
        const baseAng = Math.random() * TAU;
        const ang = baseAng + i * (TAU / count);
        spawnBoomerang(p, ang, range, damage);
      }
    },
    cooldown(level, p) {
      const base = 2.6 - level * 0.15;
      return Math.max(1.4, base) * p.cooldownMult;
    },
  },

  berry: {
    name: 'Boom Berry', icon: '🫐',
    maxLevel: 5,
    descs: [
      'Lob a berry that bursts on impact.',
      '+1 berry.',
      '+30% damage and explosion size.',
      '+1 berry.',
      '+60% damage.',
    ],
    init() { return { cd: 0 }; },
    fire(s, p, level) {
      const count = 1 + Math.floor((level - 1) / 2) + p.projAdd;
      for (let i = 0; i < count; i++) {
        const target = findRandomEnemyInRange(p.x, p.y, 360 * p.areaMult, 60);
        const targetX = target ? target.x : p.x + rand(-200, 200);
        const targetY = target ? target.y : p.y + rand(-200, 200);
        spawnBerry(p, targetX, targetY, level);
      }
    },
    cooldown(level, p) {
      const base = 3.2 - level * 0.18;
      return Math.max(1.6, base) * p.cooldownMult;
    },
  },
};

function spawnBoomerang(p, angle, range, damage) {
  const speed = 360;
  const proj = new Projectile({
    x: p.x, y: p.y - 4,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    r: 11 * p.areaMult,
    damage,
    life: 2.5,
    pierce: 99,
    kind: 'boomerang',
  });
  proj.startX = p.x; proj.startY = p.y;
  proj.maxRange = range;
  proj.phase = 'out';
  proj.hitCD = new Map();
  proj.update = function (dt) {
    this.spin += this.spinRate * dt;
    if (this.phase === 'out') {
      const d = dist(this.x, this.y, this.startX, this.startY);
      if (d > this.maxRange) this.phase = 'back';
      this.x += this.vx * dt; this.y += this.vy * dt;
    } else {
      const dx = Game.player.x - this.x, dy = Game.player.y - this.y;
      const dl = Math.hypot(dx, dy) || 1;
      this.vx = (dx / dl) * speed * 1.1;
      this.vy = (dy / dl) * speed * 1.1;
      this.x += this.vx * dt; this.y += this.vy * dt;
      if (dl < 16) return false;
    }
    this.life -= dt;
    if (this.life <= 0) return false;
    for (const e of Game.enemies) {
      if (e.dead) continue;
      const cd = this.hitCD.get(e) || 0;
      if (cd > 0) { this.hitCD.set(e, cd - dt); continue; }
      if (dist2(this.x, this.y, e.x, e.y) < (this.r + e.r) ** 2) {
        e.hurt(this.damage, this.vx, this.vy);
        this.hitCD.set(e, 0.4);
      }
    }
    return true;
  };
  Game.projectiles.push(proj);
}

function spawnBerry(p, tx, ty, level) {
  const startX = p.x, startY = p.y - 4;
  const dx = tx - startX, dy = ty - startY;
  const flightTime = 0.55;
  const proj = new Projectile({
    x: startX, y: startY,
    vx: dx / flightTime,
    vy: dy / flightTime,
    r: 6,
    damage: 0,
    life: flightTime,
    pierce: 999,
    kind: 'berry',
  });
  proj.spinRate = rand(-12, 12);
  proj.berryDmg = (28 + level * 14) * p.damageMult;
  proj.berryRadius = (60 + level * 12) * p.areaMult;
  proj.update = function (dt) {
    this.spin += this.spinRate * dt;
    this.life -= dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.life <= 0) {
      const r = this.berryRadius;
      for (const e of Game.enemies) {
        if (e.dead) continue;
        if (dist2(this.x, this.y, e.x, e.y) < (r + e.r) ** 2) {
          e.hurt(this.berryDmg, e.x - this.x, e.y - this.y);
        }
      }
      Game.shake = Math.min(8, Game.shake + 3);
      for (let i = 0; i < 18; i++) {
        const a = Math.random() * TAU;
        const sp = rand(80, 280);
        Game.particles.push(new Particle(this.x, this.y, Math.cos(a) * sp, Math.sin(a) * sp, rand(0.3, 0.7), pick(['#ffb6d2', '#ff5c6c', '#ffce5c']), rand(2, 4)));
      }
      Game.effects.push({
        x: this.x, y: this.y, r: 0, maxR: r, life: 0.3, maxLife: 0.3, color: '#ffce5c',
        update(dt) { this.life -= dt; this.r = lerp(this.maxR * 0.2, this.maxR, 1 - this.life / this.maxLife); return this.life > 0; },
        draw(ctx) {
          const a = clamp(this.life / this.maxLife, 0, 1);
          ctx.save();
          ctx.globalAlpha = a;
          ctx.strokeStyle = this.color;
          ctx.lineWidth = 4;
          ctx.beginPath(); ctx.arc(this.x, this.y, this.r, 0, TAU); ctx.stroke();
          ctx.restore();
        }
      });
      return false;
    }
    return true;
  };
  Game.projectiles.push(proj);
}

// ============================================================
// Passive upgrades
// ============================================================
const PASSIVES = [
  {
    id: 'maxhp', name: 'Tougher Tummy', icon: '❤️', maxLevel: 5,
    descs: ['+25 max HP. Heal +25.', '+25 max HP.', '+25 max HP.', '+25 max HP.', '+25 max HP.'],
    apply(p) { p.maxHP += 25; p.hp = Math.min(p.maxHP, p.hp + 25); },
  },
  {
    id: 'speed', name: 'Quick Paws', icon: '👣', maxLevel: 4,
    descs: ['+10% speed.', '+10% speed.', '+10% speed.', '+10% speed.'],
    apply(p) { p.speedMult *= 1.1; },
  },
  {
    id: 'damage', name: 'Sharper Bite', icon: '🦷', maxLevel: 5,
    descs: ['+12% damage.', '+12% damage.', '+12% damage.', '+12% damage.', '+12% damage.'],
    apply(p) { p.damageMult *= 1.12; },
  },
  {
    id: 'cooldown', name: 'Caffeinated', icon: '☕', maxLevel: 4,
    descs: ['-10% weapon cooldown.', '-10% cooldown.', '-10% cooldown.', '-10% cooldown.'],
    apply(p) { p.cooldownMult *= 0.9; },
  },
  {
    id: 'area', name: 'Wider Bash', icon: '💥', maxLevel: 4,
    descs: ['+12% area.', '+12% area.', '+12% area.', '+12% area.'],
    apply(p) { p.areaMult *= 1.12; },
  },
  {
    id: 'magnet', name: 'Shiny Whiskers', icon: '🧲', maxLevel: 3,
    descs: ['+30 magnet range.', '+30 magnet range.', '+30 magnet range.'],
    apply(p) { p.magnetRange += 30; },
  },
  {
    id: 'projectile', name: 'Extra Hand', icon: '✨', maxLevel: 2,
    descs: ['+1 projectile to most weapons.', '+1 projectile to most weapons.'],
    apply(p) { p.projAdd += 1; },
  },
  {
    id: 'regen', name: 'Snack Stash', icon: '🥖', maxLevel: 3,
    descs: ['+0.5 HP/sec regen.', '+0.5 HP/sec regen.', '+1 HP/sec regen.'],
    apply(p, level) { p.regen += level === 3 ? 1 : 0.5; },
  },
  {
    id: 'xp', name: 'Greedy', icon: '💎', maxLevel: 3,
    descs: ['+15% XP gain.', '+15% XP gain.', '+15% XP gain.'],
    apply(p) { p.xpMult *= 1.15; },
  },
];

// ============================================================
// Helpers
// ============================================================
function findNearestEnemy(x, y, maxR) {
  let best = null, bestD = maxR * maxR;
  for (const e of Game.enemies) {
    if (e.dead) continue;
    const d = dist2(x, y, e.x, e.y);
    if (d < bestD) { bestD = d; best = e; }
  }
  return best;
}
function findRandomEnemyInRange(x, y, maxR, minR = 0) {
  const candidates = [];
  for (const e of Game.enemies) {
    if (e.dead) continue;
    const d = dist2(x, y, e.x, e.y);
    if (d < maxR * maxR && d > minR * minR) candidates.push(e);
  }
  return candidates.length ? pick(candidates) : null;
}

// ============================================================
// Spawner — waves of fish forms
// ============================================================
const SPAWN_TABLE = [
  { t: 0,    forms: ['tadpole'],                                   rate: 1.2, cap: 28 },
  { t: 25,   forms: ['tadpole', 'tadpole', 'walker'],              rate: 1.6, cap: 38 },
  { t: 60,   forms: ['tadpole', 'walker', 'walker'],               rate: 2.0, cap: 50 },
  { t: 90,   forms: ['walker', 'walker', 'sprinter'],              rate: 2.4, cap: 65 },
  { t: 130,  forms: ['walker', 'sprinter', 'armored'],             rate: 2.8, cap: 80 },
  { t: 180,  forms: ['walker', 'sprinter', 'armored', 'fanged'],   rate: 3.2, cap: 100 },
  { t: 240,  forms: ['sprinter', 'armored', 'fanged', 'fanged'],   rate: 3.6, cap: 120 },
  { t: 300,  forms: ['armored', 'fanged', 'sprinter', 'brute'],    rate: 4.0, cap: 150 },
  { t: 380,  forms: ['fanged', 'brute', 'sprinter', 'armored'],    rate: 4.6, cap: 175 },
  { t: 480,  forms: ['brute', 'fanged', 'armored', 'sprinter'],    rate: 5.4, cap: 200 },
];

const FORM_UNLOCKS = [
  { t: 0,   form: 'tadpole', text: 'A tide of tadpoles approaches…' },
  { t: 25,  form: 'walker',  text: 'The fish have grown legs.' },
  { t: 90,  form: 'sprinter', text: 'They are running now. Why are they running.' },
  { t: 130, form: 'armored', text: 'Plate-fish on patrol.' },
  { t: 180, form: 'fanged',  text: 'Fanged fish — hide your snacks.' },
  { t: 300, form: 'brute',   text: 'Brute squad incoming.' },
];

const BOSS_TABLE = [
  { t: 150, form: 'miniBoss', text: 'Lieutenant Bass joins the fray!', scale: 1.0 },
  { t: 330, form: 'miniBoss', text: 'Two Lieutenants this time…',      scale: 1.4, count: 2 },
  { t: 540, form: 'megaBoss', text: 'KING CARPULA WAKES.',             scale: 1.0 },
];

function spawnEnemyOffscreen(form, scale = 1) {
  const p = Game.player;
  const ang = Math.random() * TAU;
  const dst = Math.max(Game.width, Game.height) * 0.6 + rand(40, 120);
  const x = p.x + Math.cos(ang) * dst;
  const y = p.y + Math.sin(ang) * dst;
  Game.enemies.push(new Enemy(form, x, y, scale));
}

function spawnerUpdate(dt) {
  if (Game.state !== 'playing') return;

  let band = SPAWN_TABLE[0];
  for (const b of SPAWN_TABLE) if (Game.time >= b.t) band = b;

  for (const u of FORM_UNLOCKS) {
    if (!Game.unlocksDone.has(u.form) && Game.time >= u.t) {
      Game.unlocksDone.add(u.form);
      Game.showBanner(u.text);
    }
  }

  for (const b of BOSS_TABLE) {
    if (!Game.bossesSpawned.has(b.t) && Game.time >= b.t) {
      Game.bossesSpawned.add(b.t);
      Game.showBanner(b.text);
      const count = b.count || 1;
      for (let i = 0; i < count; i++) spawnEnemyOffscreen(b.form, b.scale);
    }
  }

  const minutes = Game.time / 60;
  const scale = 1 + minutes * 0.18;

  Game.spawnAcc += dt;
  const interval = 1 / band.rate;
  while (Game.spawnAcc >= interval && Game.enemies.length < band.cap) {
    Game.spawnAcc -= interval;
    spawnEnemyOffscreen(pick(band.forms), scale);
  }

  Game.clusterTimer = (Game.clusterTimer || 0) + dt;
  const clusterEvery = Math.max(8, 18 - minutes * 1.5);
  if (Game.clusterTimer > clusterEvery) {
    Game.clusterTimer = 0;
    const n = randInt(6, 12) + Math.floor(minutes);
    const ang = Math.random() * TAU;
    const dst = Math.max(Game.width, Game.height) * 0.55;
    const cx = Game.player.x + Math.cos(ang) * dst;
    const cy = Game.player.y + Math.sin(ang) * dst;
    for (let i = 0; i < n; i++) {
      const a = ang + rand(-0.3, 0.3);
      const r = rand(0, 60);
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      Game.enemies.push(new Enemy(pick(band.forms), x, y, scale));
    }
  }
}

// ============================================================
// World / background
// ============================================================
const BG_TILE = 96;
function drawWorld(ctx) {
  const cam = Game.camera;
  const sx = -((cam.x % BG_TILE) + BG_TILE) % BG_TILE - BG_TILE;
  const sy = -((cam.y % BG_TILE) + BG_TILE) % BG_TILE - BG_TILE;
  ctx.fillStyle = '#1a2725';
  ctx.fillRect(0, 0, Game.width, Game.height);
  for (let y = sy; y < Game.height + BG_TILE; y += BG_TILE) {
    for (let x = sx; x < Game.width + BG_TILE; x += BG_TILE) {
      const wx = Math.round(cam.x + x), wy = Math.round(cam.y + y);
      const checker = ((Math.floor(wx / BG_TILE) + Math.floor(wy / BG_TILE)) & 1) === 0;
      ctx.fillStyle = checker ? '#1f2c2a' : '#1a2725';
      ctx.fillRect(x, y, BG_TILE, BG_TILE);
      const seed = (Math.floor(wx / BG_TILE) * 73856093) ^ (Math.floor(wy / BG_TILE) * 19349663);
      const rng = mulberry32(seed >>> 0);
      const tufts = 4;
      for (let i = 0; i < tufts; i++) {
        const tx = x + rng() * BG_TILE;
        const ty = y + rng() * BG_TILE;
        const sz = 2 + rng() * 3;
        ctx.fillStyle = checker ? '#243733' : '#1d2d2a';
        ctx.beginPath();
        ctx.ellipse(tx, ty, sz, sz * 0.6, 0, 0, TAU);
        ctx.fill();
      }
    }
  }
  const grad = ctx.createRadialGradient(Game.width / 2, Game.height / 2, Math.min(Game.width, Game.height) * 0.35,
    Game.width / 2, Game.height / 2, Math.max(Game.width, Game.height) * 0.7);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, Game.width, Game.height);
}
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = a;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// ============================================================
// Game
// ============================================================
const Game = {
  canvas: null, ctx: null,
  width: 0, height: 0,
  state: 'menu',
  player: null,
  enemies: [], projectiles: [], gems: [], particles: [], floatingTexts: [], orbiters: [], stinks: [], effects: [],
  weapons: [],
  passivesById: {},
  time: 0,
  killCount: 0,
  shake: 0,
  spawnAcc: 0,
  unlocksDone: new Set(),
  bossesSpawned: new Set(),
  bannerText: '',
  bannerTime: 0,
  camera: { x: 0, y: 0 },
  pendingLevelUps: 0,
  _currentChoices: null,

  init() {
    this.canvas = document.getElementById('game');
    this.ctx = this.canvas.getContext('2d');
    this.resize();
    window.addEventListener('resize', () => this.resize());

    document.getElementById('startBtn').addEventListener('click', () => this.start());
    document.getElementById('resumeBtn').addEventListener('click', () => this.resume());
    document.getElementById('quitBtn').addEventListener('click', () => this.quitToMenu());
    document.getElementById('restartBtn').addEventListener('click', () => this.start());

    let last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      this.tick(dt);
      this.render();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  },

  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.canvas.style.width = this.width + 'px';
    this.canvas.style.height = this.height + 'px';
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  },

  start() {
    this.player = new Player(0, 0);
    this.enemies = []; this.projectiles = []; this.gems = []; this.particles = [];
    this.floatingTexts = []; this.orbiters = []; this.stinks = []; this.effects = [];
    this.weapons = [];
    this.passivesById = {};
    this.time = 0; this.killCount = 0; this.shake = 0; this.spawnAcc = 0;
    this.unlocksDone = new Set(); this.bossesSpawned = new Set();
    this.bannerText = ''; this.bannerTime = 0;
    this.pendingLevelUps = 0;
    this.camera.x = 0; this.camera.y = 0;

    this.addWeapon('acorn');

    document.getElementById('menu').classList.add('hidden');
    document.getElementById('gameover').classList.add('hidden');
    document.getElementById('pause').classList.add('hidden');
    document.getElementById('levelup').classList.add('hidden');
    document.getElementById('hud').classList.remove('hidden');
    this.refreshWeaponList();
    this.state = 'playing';
  },

  quitToMenu() {
    this.state = 'menu';
    document.getElementById('hud').classList.add('hidden');
    document.getElementById('pause').classList.add('hidden');
    document.getElementById('levelup').classList.add('hidden');
    document.getElementById('gameover').classList.add('hidden');
    document.getElementById('menu').classList.remove('hidden');
  },

  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    document.getElementById('pause').classList.remove('hidden');
  },
  resume() {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    document.getElementById('pause').classList.add('hidden');
  },

  over() {
    if (this.state === 'gameover') return;
    this.state = 'gameover';
    document.getElementById('overTime').textContent = fmtTime(this.time);
    document.getElementById('overLevel').textContent = 'LV ' + this.player.level;
    document.getElementById('overKills').textContent = this.killCount;
    document.getElementById('gameover').classList.remove('hidden');
  },

  showBanner(text, time = 2.4) {
    this.bannerText = text;
    this.bannerTime = time;
    const root = document.getElementById('banner');
    const txt = document.getElementById('bannerText');
    txt.textContent = text;
    root.classList.remove('hidden');
    root.style.animation = 'none';
    void root.offsetHeight;
    root.style.animation = '';
  },

  addWeapon(id) {
    const def = WEAPONS[id];
    const w = { id, level: 1, def, state: def.init() };
    this.weapons.push(w);
    if (def.onLevel) def.onLevel(w.state, 1, this.player);
    this.refreshWeaponList();
  },

  upgradeWeapon(id) {
    const w = this.weapons.find(w => w.id === id);
    if (!w) return;
    w.level++;
    if (w.def.onLevel) w.def.onLevel(w.state, w.level, this.player);
    this.refreshWeaponList();
  },

  applyPassive(id) {
    const def = PASSIVES.find(p => p.id === id);
    const lvl = (this.passivesById[id] || 0) + 1;
    this.passivesById[id] = lvl;
    def.apply(this.player, lvl);
    this.refreshWeaponList();
  },

  refreshWeaponList() {
    const list = document.getElementById('weaponList');
    list.replaceChildren();
    for (const w of this.weapons) {
      const pill = el('div', 'weapon-pill');
      pill.appendChild(el('div', 'icon', w.def.icon));
      pill.appendChild(el('span', null, w.def.name));
      pill.appendChild(el('span', 'lvl', `Lv ${w.level}`));
      list.appendChild(pill);
    }
    for (const id of Object.keys(this.passivesById)) {
      const def = PASSIVES.find(p => p.id === id);
      const lvl = this.passivesById[id];
      const pill = el('div', 'weapon-pill');
      pill.appendChild(el('div', 'icon', def.icon));
      pill.appendChild(el('span', null, def.name));
      pill.appendChild(el('span', 'lvl', `Lv ${lvl}`));
      list.appendChild(pill);
    }
  },

  requestLevelUp() {
    this.pendingLevelUps++;
    if (this.state === 'playing') this.openLevelUp();
  },

  openLevelUp() {
    this.state = 'levelup';
    const choices = this.rollChoices();
    const root = document.getElementById('choices');
    root.replaceChildren();
    choices.forEach((c, i) => {
      const card = el('div', 'choice');
      card.appendChild(el('div', 'key', String(i + 1)));
      card.appendChild(el('div', 'icon', c.icon));
      card.appendChild(el('div', 'lvltag', c.tag));
      card.appendChild(el('div', 'name', c.name));
      card.appendChild(el('div', 'desc', c.desc));
      card.addEventListener('click', () => this.applyChoice(c));
      root.appendChild(card);
    });
    this._currentChoices = choices;
    document.getElementById('levelup').classList.remove('hidden');
  },

  applyChoice(c) {
    if (c.kind === 'newWeapon') this.addWeapon(c.id);
    else if (c.kind === 'upWeapon') this.upgradeWeapon(c.id);
    else if (c.kind === 'passive') this.applyPassive(c.id);
    else if (c.kind === 'heal') {
      this.player.hp = Math.min(this.player.maxHP, this.player.hp + 20);
    }
    document.getElementById('levelup').classList.add('hidden');
    this.pendingLevelUps--;
    if (this.pendingLevelUps > 0) {
      setTimeout(() => this.openLevelUp(), 80);
    } else {
      this.state = 'playing';
    }
  },

  rollChoices() {
    const pool = [];
    for (const w of this.weapons) {
      if (w.level < w.def.maxLevel) {
        pool.push({
          kind: 'upWeapon', id: w.id, name: w.def.name,
          icon: w.def.icon,
          tag: `Lv ${w.level + 1}`,
          desc: w.def.descs[w.level] || '+power',
          weight: 10,
        });
      }
    }
    if (this.weapons.length < 5) {
      for (const id of Object.keys(WEAPONS)) {
        if (!this.weapons.find(w => w.id === id)) {
          pool.push({
            kind: 'newWeapon', id,
            name: WEAPONS[id].name,
            icon: WEAPONS[id].icon,
            tag: 'NEW WEAPON',
            desc: WEAPONS[id].descs[0],
            weight: 8,
          });
        }
      }
    }
    for (const def of PASSIVES) {
      const cur = this.passivesById[def.id] || 0;
      if (cur < def.maxLevel) {
        pool.push({
          kind: 'passive', id: def.id,
          name: def.name, icon: def.icon,
          tag: `Lv ${cur + 1}`,
          desc: def.descs[cur],
          weight: 6,
        });
      }
    }
    const picks = [];
    while (picks.length < 3 && pool.length) {
      const total = pool.reduce((s, c) => s + c.weight, 0);
      let r = Math.random() * total;
      let idx = 0;
      for (let i = 0; i < pool.length; i++) {
        r -= pool[i].weight;
        if (r <= 0) { idx = i; break; }
      }
      picks.push(pool[idx]);
      pool.splice(idx, 1);
    }
    while (picks.length < 3) {
      picks.push({
        kind: 'heal', name: 'Snack Time', icon: '🍕',
        tag: 'BONUS', desc: 'Heal 20 HP.',
      });
    }
    return picks;
  },

  tick(dt) {
    if (Input.pressed.has('p') || Input.pressed.has('escape')) {
      if (this.state === 'playing') this.pause();
      else if (this.state === 'paused') this.resume();
    }
    if (this.state === 'levelup') {
      for (let i = 0; i < 3; i++) {
        if (Input.pressed.has(String(i + 1))) {
          if (this._currentChoices && this._currentChoices[i]) {
            this.applyChoice(this._currentChoices[i]);
          }
        }
      }
    }
    Input.pressed.clear();

    if (this.state !== 'playing') return;

    this.time += dt;

    this.player.update(dt);

    this.camera.x = this.player.x - this.width / 2;
    this.camera.y = this.player.y - this.height / 2;
    this.shake = Math.max(0, this.shake - dt * 24);

    if (this.bannerTime > 0) {
      this.bannerTime -= dt;
      if (this.bannerTime <= 0) {
        document.getElementById('banner').classList.add('hidden');
      }
    }

    for (const w of this.weapons) {
      if (w.def.passive) continue;
      if (w.state.cd === undefined) w.state.cd = 0;
      w.state.cd -= dt;
      if (w.state.cd <= 0) {
        w.def.fire(w.state, this.player, w.level);
        w.state.cd = w.def.cooldown(w.level, this.player);
      }
    }

    spawnerUpdate(dt);

    for (const e of this.enemies) e.update(dt);
    this.enemies = this.enemies.filter(e => !e.dead);

    this.projectiles = this.projectiles.filter(p => p.update(dt));
    for (const o of this.orbiters) o.update(dt);
    this.stinks = this.stinks.filter(s => s.update(dt));
    this.effects = this.effects.filter(s => s.update(dt));

    this.gems = this.gems.filter(g => g.update(dt));
    this.particles = this.particles.filter(p => p.update(dt));
    this.floatingTexts = this.floatingTexts.filter(t => t.update(dt));

    this.updateHUD();
  },

  updateHUD() {
    const p = this.player;
    document.getElementById('timeDisplay').textContent = fmtTime(this.time);
    document.getElementById('killDisplay').textContent = this.killCount;
    document.getElementById('levelDisplay').textContent = p.level;
    const hpPct = Math.max(0, p.hp) / p.maxHP * 100;
    document.getElementById('hpFill').style.width = hpPct + '%';
    document.getElementById('hpText').textContent = `${Math.max(0, Math.ceil(p.hp))} / ${p.maxHP}`;
    const xpPct = (p.xp / p.xpToNext()) * 100;
    document.getElementById('xpFill').style.width = xpPct + '%';
  },

  render() {
    const ctx = this.ctx;
    ctx.save();
    let shx = 0, shy = 0;
    if (this.shake > 0) {
      shx = rand(-this.shake, this.shake);
      shy = rand(-this.shake, this.shake);
    }
    drawWorld(ctx);

    if (!this.player) { ctx.restore(); return; }

    ctx.translate(-this.camera.x + shx, -this.camera.y + shy);

    for (const s of this.stinks) s.draw(ctx);

    const drawables = [];
    for (const g of this.gems) drawables.push({ y: g.y, fn: () => g.draw(ctx) });
    for (const e of this.enemies) drawables.push({ y: e.y, fn: () => e.draw(ctx) });
    drawables.push({ y: this.player.y, fn: () => this.player.draw(ctx) });
    for (const p of this.projectiles) drawables.push({ y: p.y, fn: () => p.draw(ctx) });
    for (const o of this.orbiters) drawables.push({ y: o.y, fn: () => o.draw(ctx) });
    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.fn();

    for (const e of this.effects) e.draw(ctx);
    for (const p of this.particles) p.draw(ctx);
    for (const t of this.floatingTexts) t.draw(ctx);

    ctx.restore();
  },
};

window.addEventListener('load', () => Game.init());
