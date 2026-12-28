(() => {
  const $ = id => document.getElementById(id);
  // ===== لوبي جديد =====
  const css = document.createElement('style');
  css.textContent = `
  #lobby-screen{background:linear-gradient(0deg,#05010df2 0,#05010d00 34%),linear-gradient(180deg,#05010dcc 0,#05010d00 18%)!important}
  .bc-dock{position:fixed!important;left:50%;bottom:14px;top:auto!important;transform:translateX(-50%);display:flex!important;flex-direction:row!important;gap:10px;width:max-content!important;max-width:96vw;overflow-x:auto;direction:ltr;pointer-events:auto}
  .bc-dock>.lobby-btn{flex-direction:column;justify-content:center!important;min-width:104px;height:84px;clip-path:polygon(12% 0,100% 0,88% 100%,0 100%);border:0;border-bottom:4px solid #fbbf24;background:linear-gradient(180deg,#3b1f7add,#12082bee);color:#fff;font-weight:900;transition:transform .15s}
  .bc-dock>.lobby-btn:hover{transform:translateY(-8px)}
  .bc-dock>.lobby-btn.active-gold{background:linear-gradient(180deg,#fde047,#ea580c);color:#1e0a3c}
  #start-btn{position:fixed!important;right:22px;bottom:112px;transform:skew(-10deg);font-size:30px;padding:18px 64px;background:linear-gradient(180deg,#ff5a5f,#b91c1c)!important;color:#fff!important;border:3px solid #fde047;animation:bcPulse 1.6s infinite}
  @keyframes bcPulse{50%{box-shadow:0 0 50px #ef4444}}
  #invite-friend-btn,#bottom-settings-btn,#bottom-friends-btn{display:none!important}`;
  document.head.appendChild(css);
  $('nav-lobby').parentElement.classList.add('bc-dock');

  const spin = [], sparks = [];
  const glow = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false });
  window.addEventListener('load', () => {
    lobbyScene.background = new THREE.Color(0x07030f);
    const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); lobbyScene.add(m); return m; };
    [[2.2, 0xfbbf24, 0.4], [3.4, 0xef4444, -0.25], [5, 0xa855f7, 0.15]].forEach(([r, c, v]) => { const m = add(new THREE.RingGeometry(r, r + 0.09, 6), glow(c), 0, 0.06, 0); m.rotation.x = -Math.PI / 2; spin.push([m, 'z', v]); });
    for (let i = -4; i <= 4; i++) { if (!i) continue; add(new THREE.BoxGeometry(0.35, 9, 0.35), glow(i % 2 ? 0x7c3aed : 0xb91c1c, 0.7), i * 2.1, 3.5, -7 - Math.abs(i) * 0.3); }
    for (let i = 0; i < 40; i++) { const m = add(new THREE.OctahedronGeometry(0.05 + Math.random() * 0.09), glow(i % 2 ? 0xfbbf24 : 0xc084fc), Math.random() * 14 - 7, Math.random() * 6, Math.random() * -5 + 1); spin.push([m, 'rise', 0.3 + Math.random() * 0.6]); }
    const sun = add(new THREE.CircleGeometry(3.6, 40), glow(0xdc2626, 0.55), 0, 4.2, -9); spin.push([sun, 'z', 0.05]);
  });

  // ===== إفكتات أسطورية =====
  const bit = new THREE.OctahedronGeometry(0.22), wave = new THREE.RingGeometry(0.85, 1, 32);
  function burst(pos, color, n = 12, power = 9) {
    for (let i = 0; i < n && sparks.length < 160; i++) {
      const m = new THREE.Mesh(bit, glow(color)); m.position.copy(pos); gameScene.add(m);
      sparks.push({ m, life: 0.7, v: new THREE.Vector3((Math.random() - 0.5) * power, Math.random() * power, (Math.random() - 0.5) * power) });
    }
  }
  function shock(pos, color, size = 9) {
    const m = new THREE.Mesh(wave, glow(color)); m.position.set(pos.x, 0.3, pos.z); m.rotation.x = -Math.PI / 2; gameScene.add(m);
    sparks.push({ m, life: 0.6, grow: size });
  }
  const skill = triggerSkill;
  triggerSkill = function (i) {
    const before = player.skillCd[i] || 0; skill(i);
    if (!(player.skillCd[i] > before)) return;
    const c = selectedChar.colorHex, feet = player.pos.clone(); feet.y = 0.5;
    shock(feet, c); shock(feet, 0xffffff, 5); burst(feet, c, 24, 12); flash(selectedChar.color + '55', 180);
  };

  // ===== نظام لعب: أرقام الضرر، سلسلة القتل، استرجاع الدم، اندفاع =====
  const big = document.createElement('div');
  big.style.cssText = 'position:fixed;top:22%;left:0;right:0;text-align:center;z-index:25;pointer-events:none;font:italic 900 44px Cairo,sans-serif;color:#fde047;text-shadow:0 0 24px #ef4444;transition:opacity .4s;opacity:0';
  document.body.appendChild(big);
  let hide, streak = 0, lastKill = 0;
  const shout = t => { big.textContent = t; big.style.opacity = 1; clearTimeout(hide); hide = setTimeout(() => { big.style.opacity = 0; }, 1300); };
  const dmgBase = damageEnemy;
  damageEnemy = function (e, dmg, owner = 'player', ...rest) {
    const alive = e.alive, hp = e.hp; dmgBase(e, dmg, owner, ...rest);
    if (owner !== 'player' || !alive || e.hp >= hp && e.alive) return;
    const p = e.mesh.position.clone(); p.y += 2; burst(p, e.char.colorHex, 4, 6);
    const n = document.createElement('div'); n.textContent = Math.round(Math.max(0, hp - Math.max(0, e.hp)));
    n.style.cssText = 'position:fixed;z-index:24;pointer-events:none;font:900 22px sans-serif;color:#fff;text-shadow:0 0 6px #000;transition:all .6s;left:' + (48 + Math.random() * 6) + '%;top:44%';
    document.body.appendChild(n); requestAnimationFrame(() => { n.style.top = '36%'; n.style.opacity = 0; }); setTimeout(() => n.remove(), 650);
    if (e.alive) return;
    burst(p, e.char.colorHex, 30, 14); shock(p, 0xef4444, 7);
    streak = performance.now() - lastKill < 6000 ? streak + 1 : 1; lastKill = performance.now();
    player.hp = Math.min(player.maxHp, player.hp + 20); PL.coins += 5; updateHUD();
    shout(['قتلة! +5 🪙', 'دبل كيل!', 'تربل كيل!', 'وحش!', 'أسطوري!!'][Math.min(streak, 5) - 1]);
  };
  let hpWas = 0, safe = 0, dash = 0;
  setInterval(() => {
    if (gameState !== 'playing' || player.dead) { hpWas = 0; return; }
    safe = player.hp < hpWas ? 0 : safe + 0.25; dash -= 0.25;
    if (safe > 5 && player.hp < player.maxHp) { player.hp = Math.min(player.maxHp, player.hp + 3); updateHUD(); }
    hpWas = player.hp;
  }, 250);
  addEventListener('keydown', e => {
    if (e.code !== 'KeyV' || gameState !== 'playing' || player.dead || player.drop || dash > 0) return;
    dash = 3; const d = gameCamera.getWorldDirection(new THREE.Vector3()); d.y = 0; d.normalize();
    burst(player.pos.clone(), selectedChar.colorHex, 14, 7);
    for (let i = 0; i < 10; i++) { player.pos.addScaledVector(d, 0.8); resolveCollision(player.pos, 0.9); }
  });

  // ===== حركة أسطورية + عباية =====
  const capeGeo = new THREE.PlaneGeometry(0.9, 1.4, 1, 4).translate(0, -0.7, 0);
  const make = createBlockyCharacterMesh;
  createBlockyCharacterMesh = function (char) {
    const g = make(char), T = g.userData.torso;
    const trim = new THREE.MeshPhongMaterial({ color: 0xf5c542, shininess: 90 }), box = (x, y, z, sx, sy, sz, p) => { const m = new THREE.Mesh(CHAR_GEO.box, trim); m.position.set(x, y, z); m.scale.set(sx, sy, sz); p.add(m); };
    [-1, 1].forEach(k => { box(k * 0.72, 2.34, 0, 0.46, 0.07, 0.52, T); box(k * 0.26, 0.58, 0.25, 0.3, 0.2, 0.06, g); });
    box(0, 2.22, 0.3, 0.7, 0.06, 0.03, T);
    const cape = new THREE.Mesh(capeGeo, new THREE.MeshLambertMaterial({ color: char.colorHex, side: THREE.DoubleSide }));
    cape.position.set(0, 2.2, -0.52); cape.rotation.x = 0.18; T.add(cape); g.userData.cape = cape;
    cape.onBeforeRender = () => { cape.rotation.x = 0.18 + (g.userData.run || 0) * 0.7 + Math.sin(performance.now() / 220) * 0.08; };
    return g;
  };
  const anim = animateChar;
  animateChar = function (g, dt, sp, air) {
    anim(g, dt, sp, air);
    const u = g.userData; if (!u.legL) return;
    u.run = (u.run || 0) + (Math.min(1, sp) - (u.run || 0)) * 0.15;
    if (!air) { u.torso.rotation.x = u.run * 0.22; u.legL.rotation.x *= 1 + u.run * 0.3; u.legR.rotation.x *= 1 + u.run * 0.3; u.armL.rotation.x *= 1 + u.run * 0.5; }
  };

  // شكل اللوبي: بطاقات على اليسار بإضاءة نيون
  const look = document.createElement('style');
  look.textContent = `
  .bc-dock{left:18px!important;bottom:auto!important;top:50%!important;transform:translateY(-50%);flex-direction:column!important;direction:ltr;max-height:70vh;overflow-y:auto}
  .bc-dock>.lobby-btn{flex-direction:row;justify-content:flex-start!important;width:230px;height:62px;flex-shrink:0;font-size:15px;clip-path:polygon(0 0,100% 0,90% 100%,0 100%);border-bottom:0;border-left:6px solid #22d3ee;background:linear-gradient(90deg,#0f1b3df2,#3b1f7a66)}
  .bc-dock>.lobby-btn:hover{transform:translateX(12px)}
  .bc-dock>.lobby-btn.active-gold{background:linear-gradient(90deg,#22d3ee,#a855f7);color:#fff;border-left-color:#fde047}
  #start-btn{right:50%!important;transform:translateX(50%) skew(-10deg);bottom:26px}
  @media(max-width:700px){.bc-dock>.lobby-btn{width:150px;height:48px;font-size:12px}}`;
  document.head.appendChild(look);

  // ===== مشي وقفز أنعم =====
  const walk = animateChar;
  animateChar = function (g, dt, sp, air) {
    const u = g.userData, was = u.inAir; walk(g, dt, sp, air);
    if (!u.legL) return;
    u.inAir = air;
    if (air) {
      u.jt = was ? u.jt + dt : 0;
      const k = Math.min(1, u.jt * 5);
      u.legL.rotation.x = -1.2 * k; u.legR.rotation.x = 0.5 * k; u.armL.rotation.x = -2.6 * k; u.armR.rotation.x = -2.2 * k;
      u.armL.rotation.z = -0.5 * k; u.armR.rotation.z = 0.5 * k; u.torso.rotation.x = -0.2 + Math.min(0.45, u.jt * 0.5);
      return;
    }
    if (was) u.land = 0.25;
    u.land = Math.max(0, (u.land || 0) - dt);
    const s = Math.sin(u.ph), m = u.run || 0, squash = Math.sin(u.land / 0.25 * Math.PI);
    g.scale.y = (g.scale.x || 1) * (1 - squash * 0.14);
    u.legL.rotation.x = s * 0.95 * m; u.legR.rotation.x = -s * 0.95 * m;
    u.armL.rotation.x = -s * 0.8 * m; if (m > 0.2) u.armR.rotation.x = -1.3 + s * 0.15;
    u.armL.rotation.z = -0.08 - squash * 0.6; u.armR.rotation.z = 0.08 + squash * 0.6;
    u.torso.position.y = Math.abs(Math.cos(u.ph)) * 0.12 * m - squash * 0.12;
    u.torso.rotation.z = s * 0.07 * m;
  };

  let prev = performance.now();
  (function step(now) {
    requestAnimationFrame(step);
    const dt = Math.min(0.05, (now - prev) / 1000 || 0); prev = now;
    if (gameState === 'lobby') {
      spin.forEach(([m, mode, v]) => { if (mode === 'z') m.rotation.z += v * dt; else { m.position.y = (m.position.y + v * dt) % 6; m.rotation.y += dt; } });
      if (lobbyScene) lobbyScene.children.forEach((o, i) => { const u = o.userData; if (!u.torso) return; const t = now / 1000 + i; u.torso.position.y = Math.sin(t * 2) * 0.04; u.armL.rotation.z = -0.08 - Math.sin(t * 2) * 0.05; u.armR.rotation.z = 0.08 + Math.sin(t * 2) * 0.05; u.torso.rotation.y = Math.sin(t * 0.7) * 0.15; });
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i]; s.life -= dt;
      if (s.grow) s.m.scale.setScalar(1 + (0.6 - s.life) / 0.6 * s.grow); else { s.v.y -= 18 * dt; s.m.position.addScaledVector(s.v, dt); s.m.rotation.x += 8 * dt; }
      s.m.material.opacity = Math.max(0, s.life * 1.6);
      if (s.life <= 0) { if (s.m.parent) s.m.parent.remove(s.m); s.m.material.dispose(); sparks.splice(i, 1); }
    }
  })(prev);
})();
