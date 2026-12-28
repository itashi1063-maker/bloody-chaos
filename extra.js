(() => {
  const playing = () => gameState === 'playing' && !player.dead;
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (_) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
  const el = (css, text, tag = 'div') => { const e = document.createElement(tag); e.style.cssText = css; e.textContent = text || ''; document.body.appendChild(e); return e; };

  // ===== أصوات الأسلحة والخطوات وموسيقى اللوبي =====
  function noise(len, freq, vol) {
    const ac = SFX.ctx; if (!ac || SFX.muted) return;
    const b = ac.createBuffer(1, ac.sampleRate * len | 0, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = b; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol; s.connect(f); f.connect(g); g.connect(ac.destination); s.start();
  }
  const GUN = { shotgun: [0.35, 900, 0.5], uzi: [0.06, 3500, 0.2], rifle: [0.12, 2200, 0.3], pistol: [0.1, 1600, 0.3], sniper: [0.6, 1200, 0.55], sword: [0.18, 5000, 0.15] };
  const attack = primaryAttack;
  primaryAttack = function () {
    const before = player.fireCd; attack();
    if (player.fireCd <= before) return;
    const w = selectedChar.weaponType, a = new Audio('sounds/weapon_' + w + '.mp3');
    a.onerror = () => noise(...GUN[w]); const p = a.play(); if (p) p.catch(() => {});
  };
  let px = 0, pz = 0, note = 0;
  setInterval(() => {
    if (playing() && player.grounded && Math.hypot(player.pos.x - px, player.pos.z - pz) > 2) noise(0.07, 500, 0.25);
    px = player.pos.x; pz = player.pos.z;
  }, 330);
  const song = new Audio('sounds/lobby.mp3'); song.loop = true; song.volume = 0.4; let noSong = false; song.onerror = () => { noSong = true; };
  setInterval(() => {
    const on = gameState === 'lobby' && !SFX.muted && SFX.ctx;
    if (!on) return song.pause();
    if (!noSong) { const p = song.play(); if (p) p.catch(() => {}); return; }
    const f = [110, 131, 165, 196, 165, 131, 98, 147][note++ % 8]; SFX.tone(f, f, 0.35);
  }, 420);

  // ===== تحكم الجوال =====
  let device = load('bc_device', '') || (matchMedia('(pointer:coarse)').matches ? 'phone' : 'pc');
  {
    const wrap = el('position:fixed;inset:0;z-index:20;display:none;touch-action:none;user-select:none');
    const mk = (css, text) => { const b = el('position:absolute;width:66px;height:66px;border-radius:50%;background:#0009;border:2px solid #fff8;color:#fff;font-size:26px;display:flex;align-items:center;justify-content:center;' + css, text); wrap.appendChild(b); return b; };
    const stick = mk('left:30px;bottom:30px;width:130px;height:130px', ''), knob = mk('left:62px;bottom:62px', '');
    const hold = (b, down, up) => { b.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); down(); }, { passive: false }); if (up) b.addEventListener('touchend', up); };
    hold(mk('right:26px;bottom:90px;width:88px;height:88px', '🔥'), () => { keys.MouseLeft = true; primaryAttack(); }, () => { keys.MouseLeft = false; });
    hold(mk('right:128px;bottom:36px', '⤒'), () => { keys.Space = true; }, () => { keys.Space = false; });
    [1, 2, 3].forEach(i => hold(mk('right:' + (24 + (i - 1) * 76) + 'px;bottom:194px', ['✦', 'Q', 'E'][i - 1]), () => triggerSkill(i)));
    hold(mk('left:12px;top:90px;width:46px;height:46px', '✕'), () => returnToLobby());
    let move = null, look = null, lx = 0, ly = 0;
    wrap.addEventListener('touchstart', e => { e.preventDefault(); for (const t of e.changedTouches) { if (t.clientX < innerWidth / 2) move = { id: t.identifier, x: t.clientX, y: t.clientY }; else { look = t.identifier; lx = t.clientX; ly = t.clientY; } } }, { passive: false });
    wrap.addEventListener('touchmove', e => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (move && t.identifier === move.id) { const dx = t.clientX - move.x, dy = t.clientY - move.y; keys.KeyW = dy < -18; keys.KeyS = dy > 18; keys.KeyA = dx < -18; keys.KeyD = dx > 18; keys.ShiftLeft = dy < -70; knob.style.transform = 'translate(' + Math.max(-45, Math.min(45, dx)) + 'px,' + Math.max(-45, Math.min(45, dy)) + 'px)'; }
        else if (t.identifier === look) { player.yaw -= (t.clientX - lx) * 0.006; player.pitch = Math.max(-1.4, Math.min(1.4, player.pitch - (t.clientY - ly) * 0.006)); lx = t.clientX; ly = t.clientY; }
      }
    }, { passive: false });
    const lift = e => { for (const t of e.changedTouches) if (move && t.identifier === move.id) { move = null; keys.KeyW = keys.KeyS = keys.KeyA = keys.KeyD = keys.ShiftLeft = false; knob.style.transform = ''; } };
    wrap.addEventListener('touchend', lift); wrap.addEventListener('touchcancel', lift);
    setInterval(() => { wrap.style.display = device === 'phone' && gameState === 'playing' ? 'block' : 'none'; }, 200);
  }

  // ===== الإعدادات: كمبيوتر أو تليفون =====
  const menu = el('position:fixed;inset:0;z-index:57;background:#07030ff5;display:none;flex-direction:column;align-items:center;justify-content:center;gap:18px;color:#fff;font-family:Cairo,sans-serif');
  menu.innerHTML = '<h2 style="font-size:28px;font-weight:900">على أي جهاز تلعب؟</h2><div style="display:flex;gap:18px;flex-wrap:wrap;justify-content:center"></div>';
  const ART = {
    pc: '<svg viewBox="0 0 120 90" width="130"><rect x="12" y="6" width="96" height="60" rx="6" fill="#1e293b" stroke="#22d3ee" stroke-width="4"/><path d="M50 68h20l4 14H46z" fill="#22d3ee"/><circle cx="60" cy="36" r="12" fill="none" stroke="#ef4444" stroke-width="3"/><path d="M60 18v36M42 36h36" stroke="#ef4444" stroke-width="3"/></svg>',
    phone: '<svg viewBox="0 0 120 90" width="130"><rect x="8" y="18" width="104" height="56" rx="10" fill="#1e293b" stroke="#a855f7" stroke-width="4"/><circle cx="30" cy="56" r="11" fill="none" stroke="#fff" stroke-width="3"/><circle cx="30" cy="56" r="4" fill="#fff"/><circle cx="92" cy="54" r="9" fill="#ef4444"/><circle cx="76" cy="62" r="5" fill="#fde047"/></svg>'
  };
  const cards = {};
  const mark = () => { for (const k in cards) cards[k].style.borderColor = k === device ? '#fde047' : '#ffffff33'; };
  for (const [k, name] of [['pc', '💻 PC'], ['phone', '📱 تليفون']]) {
    const b = document.createElement('button');
    b.style.cssText = 'padding:18px;border-radius:18px;border:4px solid;background:#1c0f3d;color:#fff;font-weight:900;font-size:20px';
    b.innerHTML = ART[k] + '<div>' + name + '</div>';
    b.onclick = () => { device = k; save('bc_device', k); mark(); };
    cards[k] = b; menu.querySelector('div').appendChild(b);
  }
  const settings = document.getElementById('lobby-settings-btn'), original = () => settings.bcOld;
  const action = (text, fn) => { const b = document.createElement('button'); b.textContent = text; b.style.cssText = 'padding:10px 30px;border-radius:10px;background:#fff;color:#000;font-weight:900'; b.onclick = fn; menu.appendChild(b); };
  action('🎨 إعدادات الرسومات', () => { menu.style.display = 'none'; if (settings.bcOld) settings.bcOld(); });
  action('تم', () => { menu.style.display = 'none'; });
  window.addEventListener('load', () => { settings.bcOld = settings.onclick; settings.onclick = () => { mark(); menu.style.display = 'flex'; }; });

  // ===== ماب أغنى: بيوت تدخلها، سيارات، صناديق =====
  const geo = new THREE.BoxGeometry(1, 1, 1), mats = {};
  const M = c => mats[c] || (mats[c] = new THREE.MeshLambertMaterial({ color: c }));
  const box = (c, x, y, z, sx, sy, sz, solid) => {
    const m = new THREE.Mesh(geo, M(c)); m.position.set(x, y, z); m.scale.set(sx, sy, sz); gameScene.add(m);
    if (solid) obstacles.push({ minX: x - sx / 2, maxX: x + sx / 2, minZ: z - sz / 2, maxZ: z + sz / 2, h: y + sy / 2 });
    return m;
  };
  const crates = [];
  window.addEventListener('load', () => {
    [[60, 90], [-90, 50], [120, -20], [-40, -120], [30, 160], [-160, -40], [180, 80], [-100, 130]].forEach(([x, z]) => {
      box(0x8b7355, x, 0.1, z, 18, 0.2, 16);
      box(0xd9c7a3, x, 4, z - 8, 18, 8, 1, true); box(0xd9c7a3, x - 9, 4, z, 1, 8, 16, true); box(0xd9c7a3, x + 9, 4, z, 1, 8, 16, true);
      box(0xd9c7a3, x - 6, 4, z + 8, 6, 8, 1, true); box(0xd9c7a3, x + 6, 4, z + 8, 6, 8, 1, true);
      box(0x8f2d2d, x, 8.5, z, 20, 1, 18);
      crates.push({ m: box(0xc8892f, x, 1.2, z - 4, 2.4, 2.4, 2.4), at: 0 });
    });
    [[20, 60, 0xdc2626], [-60, -30, 0x2563eb], [90, -90, 0xfacc15], [-130, 90, 0x16a34a], [150, 150, 0xf8fafc], [-30, 200, 0x9333ea]].forEach(([x, z, c]) => {
      box(c, x, 1.6, z, 9, 1.8, 4.6, true); box(0x1e293b, x - 0.5, 3.2, z, 4.8, 1.5, 4.2);
      [-3, 3].forEach(a => [-2.4, 2.4].forEach(b => box(0x0a0a0a, x + a, 0.8, z + b, 1.6, 1.6, 0.6)));
    });
  });
  setInterval(() => {
    const now = Date.now();
    for (const c of crates) {
      if (!c.m.visible) { if (now > c.at) c.m.visible = true; continue; }
      c.m.rotation.y += 0.05;
      if (!playing() || c.m.parent !== gameScene || Math.hypot(player.pos.x - c.m.position.x, player.pos.z - c.m.position.z) > 3) continue;
      c.m.visible = false; c.at = now + 30000; SFX.heal();
      player.ammo = player.maxAmmo; player.hp = Math.min(player.maxHp, player.hp + 40); PL.coins += 10; player.skillCd.forEach((v, i) => { player.skillCd[i] = 0; }); updateHUD(); flash('rgba(250,204,21,0.4)');
    }
  }, 100);

  // ===== مهمات يومية =====
  const today = new Date().toDateString(); let q = load('bc_daily', {});
  if (q.day !== today) q = { day: today, kill: 0, play: 0, win: 0, done: {} };
  const TASKS = [['kill', 'اقتل 10', 10, 100], ['play', 'العب 3 مباريات', 3, 80], ['win', 'فز مرة', 1, 150]];
  const panel = el('position:fixed;right:12px;top:110px;z-index:31;padding:12px 16px;border-radius:14px;background:#120a26ee;border:2px solid #22d3ee;color:#fff;font:700 13px Cairo,sans-serif;white-space:pre-line;display:none');
  const bump = k => {
    q[k]++; for (const [id, , goal, coins] of TASKS) if (q[id] >= goal && !q.done[id]) { q.done[id] = true; PL.coins += coins; saveProg(); }
    save('bc_daily', q);
  };
  let was = 'lobby';
  setInterval(() => {
    if (was === 'lobby' && gameState === 'playing') bump('play'); was = gameState;
    panel.style.display = gameState === 'lobby' && document.getElementById('login-screen').classList.contains('hidden') ? 'block' : 'none';
    panel.textContent = '📅 مهمات اليوم\n' + TASKS.map(([id, n, goal, c]) => (q.done[id] ? '✅ ' : '▫️ ') + n + ' (' + Math.min(q[id], goal) + '/' + goal + ') 🪙' + c).join('\n');
  }, 300);
  const dmg = damageEnemy;
  damageEnemy = function (e, d, owner = 'player', ...r) { const alive = e.alive; dmg(e, d, owner, ...r); if (alive && !e.alive && owner === 'player') bump('kill'); };
  const end = endGame;
  endGame = function (win, ...r) { end(win, ...r); if (win) bump('win'); };

  // ===== مجسمات حقيقية: حط ملفاتك في مجلد models =====
  const found = {};
  const has = url => found[url] || (found[url] = fetch(url, { method: 'HEAD' }).then(r => r.ok).catch(() => false));
  function swap(group, url, height) {
    has(url).then(ok => {
      if (!ok || !THREE.GLTFLoader) return;
      new THREE.GLTFLoader().load(url, gltf => {
        const m = gltf.scene, size = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3());
        m.scale.setScalar(height / (Math.max(size.x, size.y, size.z) || 1));
        group.children.forEach(c => { c.visible = false; }); group.add(m);
      });
    });
  }
  const make = createBlockyCharacterMesh;
  createBlockyCharacterMesh = function (char) { const g = make(char); swap(g, 'models/' + char.id + '.glb', 3.3); return g; };
  const fp = buildFPWeapon;
  buildFPWeapon = function (char) { fp(char); swap(weaponGroup, 'models/weapon_' + char.weaponType + '.glb', 0.9); };
})();
