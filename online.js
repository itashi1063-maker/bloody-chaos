
(() => {
  // ===== تكستشر بكسل للماب =====
  const cv = document.createElement('canvas'); cv.width = cv.height = 32;
  const g = cv.getContext('2d');
  for (let y = 0; y < 32; y += 2) for (let x = 0; x < 32; x += 2) {
    const v = x === 0 || y === 0 ? 175 : 205 + Math.random() * 50 | 0;
    g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 2, 2);
  }
  const cache = {};
  const tex = n => cache[n] || (cache[n] = Object.assign(new THREE.CanvasTexture(cv), {
    wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.NearestFilter,
    repeat: new THREE.Vector2(n, n) }));
  window.addEventListener('load', () => gameScene.traverse(m => {
    if (!m.isMesh || !m.material || Array.isArray(m.material) || m.material.map || m.material.transparent) return;
    m.geometry.computeBoundingSphere();
    const size = m.geometry.boundingSphere.radius * Math.max(m.scale.x, m.scale.y, m.scale.z);
    if (size < 1.5) return;
    m.material = m.material.clone();
    m.material.map = tex(Math.min(96, Math.max(1, Math.round(size / 4))));
  }));

  // ===== ملتي بلير P2P =====
  const others = {}; let peer, conns = [], host = false, wasOnline = false;
  const online = () => gameState === 'playing' && peer;
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;top:80px;right:12px;z-index:31;background:#0f172af0;border-radius:12px;padding:10px;color:#fff;font:700 12px sans-serif;width:180px;text-align:center';
  box.innerHTML = '<input id="room" maxlength="8" placeholder="كود الغرفة" style="width:100%;color:#000;padding:6px;text-align:center;user-select:text"><button id="mk" style="margin:6px">إنشاء غرفة</button><button id="jn">دخول</button><div id="st"></div><div id="sc"></div>';
  document.body.appendChild(box);
  const $ = id => box.querySelector('#' + id);
  box.addEventListener('keydown', e => e.stopPropagation());

  const send = (m, except) => conns.forEach(c => c !== except && c.open && c.send(m));
  const drop = id => { if (others[id]) { gameScene.remove(others[id].mesh); delete others[id]; } };

  function receive(m, from) {
    if (host) send(m, from);
    if (m.t === 'ev') { if (!owner) Object.assign(EV, m.ev); return; }
    if (m.t === 'p') {
      if (m.id === peer.id) return;
      if (others[m.id] && others[m.id].data.c !== m.c) drop(m.id);
      const o = others[m.id] || (others[m.id] = { mesh: createBlockyCharacterMesh(CHARACTERS[m.c] || CHARACTERS[0]) });
      o.data = m; o.seen = Date.now();
    } else if (m.to === peer.id && online()) {
      if (m.t === 'kill') { player.kills++; updateHUD(); if (MODE === '1v1' && player.kills >= 10) { send({ t: 'lost', to: m.from }); endGame(true); } }
      if (m.t === 'lost') endGame(false);
      if (m.t === 'hit' && !player.dead && PL.prot <= 0) {
        player.hp = Math.max(0, player.hp - m.d); flash('rgba(239,68,68,0.4)'); updateHUD();
        if (player.hp <= 0) { killPlayer(null); send({ t: 'kill', to: m.from, from: peer.id }); }
      }
    }
  }
  function wire(c) {
    c.on('open', () => { conns.push(c); $('st').textContent = host ? 'لاعب دخل ✅' : 'متصل ✅ اضغط START'; });
    c.on('data', m => receive(m, c));
    c.on('close', () => { conns = conns.filter(x => x !== c); if (!host) $('st').textContent = 'انقطع الاتصال'; });
  }
  function start(asHost) {
    const code = $('room').value.trim().toLowerCase() || (asHost ? myCode : '');
    if (!/^[a-z0-9]+$/.test(code)) return $('st').textContent = 'اكتب كود بحروف إنجليزية';
    if (peer) peer.destroy();
    conns = []; host = asHost; $('room').value = code; $('st').textContent = 'جاري الاتصال...';
    peer = asHost ? new Peer('bloodychaos-' + code) : new Peer();
    peer.on('open', () => {
      if (asHost) { $('st').textContent = 'الغرفة جاهزة، أرسل الكود'; peer.on('connection', wire); }
      else wire(peer.connect('bloodychaos-' + code));
    });
    peer.on('error', e => $('st').textContent = 'خطأ: ' + e.type);
  }
  $('mk').onclick = () => start(true);
  $('jn').onclick = () => start(false);

  // ===== الأصدقاء =====
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (_) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
  let myCode = read('bc_code', '') || Math.random().toString(36).slice(2, 8);
  write('bc_code', myCode);
  let friends = read('bc_friends', []);
  const panel = document.createElement('div');
  panel.style.cssText = 'margin-top:8px;border-top:1px solid #ffffff33;padding-top:8px;max-height:200px;overflow:auto';
  panel.innerHTML = '<div style="user-select:text">كودك: <b></b></div><input id="fn" maxlength="14" placeholder="اسم صاحبك" style="width:100%;color:#000;margin-top:6px;padding:4px;user-select:text"><input id="fc" maxlength="8" placeholder="كوده" style="width:100%;color:#000;margin-top:4px;padding:4px;user-select:text"><button id="add" style="margin:6px">➕ إضافة صديق</button><div id="list"></div>';
  panel.querySelector('b').textContent = myCode;
  box.appendChild(panel);
  const btn = (text, fn) => Object.assign(document.createElement('button'), { textContent: text, onclick: fn, style: 'margin:0 4px' });
  function renderFriends() {
    const list = $('list'); list.textContent = '';
    for (const f of friends) {
      const row = document.createElement('div'); row.style.margin = '4px 0';
      row.append(f.name, btn('▶ دخول', () => { $('room').value = f.code; start(false); }),
        btn('✕', () => { friends = friends.filter(x => x !== f); write('bc_friends', friends); renderFriends(); }));
      list.appendChild(row);
    }
  }
  $('add').onclick = () => {
    const name = $('fn').value.trim(), code = $('fc').value.trim().toLowerCase();
    if (!name || !/^[a-z0-9]+$/.test(code) || code === myCode) return $('st').textContent = 'تأكد من الاسم والكود';
    friends = friends.filter(f => f.code !== code).concat({ name, code });
    write('bc_friends', friends); $('fn').value = $('fc').value = ''; renderFriends();
  };
  renderFriends();

  setInterval(() => {
    box.style.display = showFriends && gameState === 'lobby' ? 'block' : 'none';
    if (peer) send({ t: 'p', m: gameState === 'lobby' ? 'lobby' : MODE, id: peer.id, n: PL.name || 'Guest', k: player.kills, c: CHARACTERS.indexOf(selectedChar), x: player.pos.x, y: player.pos.y - 2.2, z: player.pos.z, r: player.yaw, dead: player.dead });
    for (const [id, o] of Object.entries(others)) {
      if (Date.now() - o.seen > 4000) { drop(id); continue; }
      const d = o.data;
      if (o.mesh.parent !== gameScene) gameScene.add(o.mesh);
      o.mesh.visible = !d.dead && d.m === MODE;
      o.mesh.position.lerp(new THREE.Vector3(d.x, d.y, d.z), 0.6);
      o.mesh.rotation.y = d.r + Math.PI;
    }
    $('sc').textContent = Object.values(others).map(o => `${o.data.n}: ${o.data.k}`).join(' | ');
  }, 100);

  const blocked = (a, b) => {
    for (let t = 0.05; t < 1; t += 0.02) {
      const p = a.clone().lerp(b, t);
      if (obstacles.some(o => p.x > o.minX && p.x < o.maxX && p.z > o.minZ && p.z < o.maxZ && p.y < (o.h || 12))) return true;
    }
    return false;
  };
  const original = primaryAttack;
  primaryAttack = function () {
    const before = player.fireCd;
    original();
    if (!online() || player.fireCd <= before) return;
    const dir = gameCamera.getWorldDirection(new THREE.Vector3()), from = gameCamera.position;
    let best = null, dist = selectedChar.weaponType === 'sword' ? 7.5 : 120;
    for (const [id, o] of Object.entries(others)) {
      if (MODE === '2v2' || o.data.dead || o.data.m !== MODE) continue;
      const c = o.mesh.position.clone(); c.y += 1.6;
      const v = c.clone().sub(from), along = v.dot(dir);
      if (along > 0 && v.lengthSq() - along * along < 1.7 && along < dist && !blocked(from, c)) { best = id; dist = along; }
    }
    if (best) {
      const m = { t: 'hit', to: best, from: peer.id, d: Math.min(60, selectedChar.projDmg) };
      send(m);
    }
  };

  // ===== البحث عن سيرفر =====
  let hostSlot = 0, showFriends = false, searching = false, isPublic = false, timer = 0, botsOff = false;
  const openFriends = () => { showFriends = !showFriends; };
  ['lobby-friends-btn', 'bottom-friends-btn'].forEach(i => document.getElementById(i).onclick = openFriends);
  const overlay = document.createElement('div');
  overlay.style.cssText = 'position:fixed;inset:0;z-index:60;background:#0b0618f2;display:none;align-items:center;justify-content:center;flex-direction:column;gap:16px;color:#fff;font:900 22px Cairo,sans-serif';
  overlay.innerHTML = '<div dir="ltr">SEARCHING FOR SERVER...</div><div></div><button style="font-size:14px;padding:8px 20px;border-radius:8px;color:#000;background:#fff">إلغاء</button>';
  document.body.appendChild(overlay);
  let realStart = startMatch;
  const leave = () => { if (peer) peer.destroy(); peer = null; conns = []; isPublic = false; Object.keys(others).forEach(drop); };
  const stopSearch = () => { searching = false; clearInterval(timer); overlay.style.display = 'none'; };
  const begin = () => { stopSearch(); realStart(); };
  overlay.querySelector('button').onclick = () => { stopSearch(); leave(); };

  function tryJoin(i) {
    if (!searching) return;
    if (i >= 5) return tryHost(0);
    leave(); host = false; const me = peer = new Peer(); let done = false;
    const next = () => { if (!done && peer === me) { done = true; tryJoin(i + 1); } };
    me.on('error', next);
    me.on('open', () => {
      const c = me.connect('bloodychaos-pub-' + MODE_KEYS[modeIdx] + '-' + i); wire(c);
      c.on('open', () => { if (searching && peer === me) { done = true; isPublic = true; begin(); } });
      setTimeout(next, 3000);
    });
  }
  function tryHost(i) {
    if (!searching) return;
    if (i >= 5) return setTimeout(() => tryJoin(0), 3000);
    leave(); host = true; hostSlot = i; const me = peer = new Peer('bloodychaos-pub-' + MODE_KEYS[modeIdx] + '-' + i);
    me.on('open', () => { isPublic = true; });
    me.on('connection', c => { wire(c); c.on('open', () => { if (searching) begin(); }); });
    me.on('error', e => { if (e.type === 'unavailable-id' && peer === me) tryHost(i + 1); });
  }
  function find() {
    if (searching) return;
    // في غرفة صديق، أو طور غير FFA: ابدأ مباشرة
    if (peer && !isPublic) return realStart();
    leave(); searching = true; showFriends = false; overlay.style.display = 'flex';
    let t = 0; overlay.children[1].textContent = '0';
    timer = setInterval(() => {
      overlay.children[1].textContent = ++t + (t > 20 ? ' · ننتظر لاعب، تقدر تلغي' : '');
      // لو اثنين ينتظرون في غرف مختلفة، نرجع ندور
      if (t % 8 === 0 && host && hostSlot > 0) tryJoin(0);
    }, 1000);
    tryJoin(0);
  }
  startMatch = find;
  document.getElementById('start-btn').onclick = find;
  document.getElementById('play-again-btn').onclick = find;

  // لما يدخل لاعبين حقيقيين تختفي البوتات، ولما يطلعون ترجع
  setInterval(() => {
    if (isPublic && !searching && gameState === 'lobby') leave();
    if (!online()) { botsOff = false; return; }
    const real = (MODE === 'ffa' || MODE === '1v1') && Object.values(others).some(o => o.data.m === MODE);
    if (real) { enemies.forEach(e => { e.alive = false; e.rt = 1e9; e.mesh.visible = false; }); botsOff = true; }
    else if (botsOff) { enemies.forEach(e => { e.rt = 0; }); botsOff = false; }
  }, 300);

  // ===== واقعية وحركة =====
  window.addEventListener('load', () => {
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    gameScene.fog = new THREE.Fog(0x9db4c8, 60, 340);
    gameScene.background = new THREE.Color(0x9db4c8);
    gameScene.add(new THREE.HemisphereLight(0xcfe3ff, 0x4a3b2a, 0.35));
  });
  const flashLight = new THREE.PointLight(0xffb347, 0, 14);
  const attack = primaryAttack;
  primaryAttack = function () {
    const before = player.fireCd; attack();
    if (player.fireCd > before && selectedChar.weaponType !== 'sword') {
      gameScene.add(flashLight); flashLight.position.copy(player.pos); flashLight.intensity = 3;
      player.pitch = Math.min(1.4, player.pitch + 0.006);
      setTimeout(() => { flashLight.intensity = 0; }, 60);
    }
  };
  const anim = animateChar;
  animateChar = function (m, dt, sp, air) {
    anim(m, dt, sp, air);
    const u = m.userData; if (!u.legL || air) return;
    const move = Math.min(1, sp);
    u.torso.position.y = move ? Math.abs(Math.sin(u.ph)) * 0.09 : Math.sin(u.ph) * 0.025;
    u.torso.rotation.y = Math.sin(u.ph) * 0.12 * move;
    u.armL.rotation.z = -0.06 - Math.sin(u.ph) * 0.03;
  };

  // ===== ماب 1 ضد 1 =====
  const canvasTex = (draw, rx, ry) => { const c = document.createElement('canvas'); c.width = c.height = 128; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t; };
  const stone = (base) => g => { g.fillStyle = base; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 900; i++) { g.fillStyle = i % 2 ? '#ffffff12' : '#00000018'; g.fillRect(Math.random() * 128, Math.random() * 128, 3, 3); } g.strokeStyle = '#00000055'; g.lineWidth = 3; g.strokeRect(0, 0, 128, 128); };
  const wood = g => { g.fillStyle = '#a8713d'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#5c3a1c'; g.lineWidth = 12; g.strokeRect(6, 6, 116, 116); g.beginPath(); g.moveTo(8, 8); g.lineTo(120, 120); g.moveTo(120, 8); g.lineTo(8, 120); g.stroke(); };
  let arena, arenaObs, main, mainObs;
  function buildArena() {
    arena = new THREE.Scene(); arenaObs = [];
    arena.background = new THREE.Color(0x9db4c8);
    arena.add(new THREE.HemisphereLight(0xdcebff, 0x3f3a33, 0.8));
    const sun = new THREE.DirectionalLight(0xfff1d6, 0.8); sun.position.set(30, 60, 20); arena.add(sun);
    const mat = (map, color) => new THREE.MeshPhongMaterial({ map, color, shininess: 12 });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(140, 70), mat(canvasTex(stone('#8d8b86'), 14, 7)));
    floor.rotation.x = -Math.PI / 2; arena.add(floor);
    const wallMat = mat(canvasTex(stone('#6f716f'), 4, 1)), crateMat = mat(canvasTex(wood, 1, 1));
    const block = (x, z, w, h, d, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, h / 2, z); arena.add(b); arenaObs.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, h }); };
    block(0, -36, 144, 9, 2, wallMat); block(0, 36, 144, 9, 2, wallMat); block(-71, 0, 2, 9, 70, wallMat); block(71, 0, 2, 9, 70, wallMat);
    block(0, 0, 18, 6, 11, wallMat); block(-12, 0, 5, 4.5, 5, crateMat); block(12, 0, 5, 4.5, 5, crateMat);
    [[-24, 0, 2, 16], [30, -13, 16, 2], [30, 14, 14, 2], [0, 28, 16, 3], [0, -29, 8, 8]].forEach(a => block(a[0], a[1], a[2], 4.5, a[3], wallMat));
    [[-48, -24], [-48, 24], [48, -24], [48, 24]].forEach(([x, z]) => block(x, z, 7, 5, 7, crateMat));
    [[-64, 0x3b82f6], [62, 0xef4444]].forEach(([x, c]) => { const pad = new THREE.Mesh(new THREE.PlaneGeometry(10, 12), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.5 })); pad.rotation.x = -Math.PI / 2; pad.position.set(x, 0.05, 0); arena.add(pad); });
  }
  const beforeArena = realStart;
  realStart = function () {
    if (!main) { main = gameScene; mainObs = obstacles; buildArena(); }
    const duel = MODE_KEYS[modeIdx] === '1v1';
    gameScene = duel ? arena : main; obstacles = duel ? arenaObs : mainObs;
    gameScene.add(gameCamera);
    beforeArena();
    enemies.forEach(e => { if (e.mesh.parent) e.mesh.parent.remove(e.mesh); });
    enemies.length = 0;
    if (duel && peer && !host) { player.pos.set(-62, 2.2, 0); player.yaw = -Math.PI / 2; }
  };
  setInterval(() => {
    if (gameState !== 'playing' || MODE !== '1v1') return;
    const keep = v => { v.x = Math.max(-68, Math.min(68, v.x)); v.z = Math.max(-33, Math.min(33, v.z)); };
    keep(player.pos); enemies.forEach(e => keep(e.mesh.position));
  }, 50);

  // ===== غرفة الصديق مفتوحة للاعبين الثانيين في FFA =====
  let alias = null;
  function openAlias(i) {
    if (i >= 5) return;
    const a = alias = new Peer('bloodychaos-pub-ffa-' + i);
    a.on('connection', wire);
    a.on('error', e => { if (e.type === 'unavailable-id' && alias === a) { a.destroy(); openAlias(i + 1); } });
  }
  setInterval(() => {
    if (host && peer && !isPublic && online() && MODE === 'ffa' && !alias) openAlias(0);
    else if (alias && gameState === 'lobby') { alias.destroy(); alias = null; }
  }, 1000);

  // ===== اللوبي: مكان يوسف صار لأي لاعب يدخل =====
  const label = [...document.querySelectorAll('#lobby-screen div')].find(d => d.textContent.trim() === 'Yousuf');
  const card = label && label.parentElement.parentElement;
  let shown = '';
  setInterval(() => {
    if (!lobbyScene) return;
    const friend = Object.entries(others)[0];
    const key = friend ? friend[0] + friend[1].data.c : 'none';
    if (card) card.style.visibility = friend ? 'visible' : 'hidden';
    if (friend) { label.textContent = friend[1].data.n; label.nextElementSibling.textContent = 'ONLINE'; }
    if (key === shown && !(key === 'none' && lobbyLeftHero && lobbyLeftHero.visible)) return;
    if (!friend) { if (lobbyLeftHero) lobbyLeftHero.visible = false; shown = key; return; }
    if (!lobbyLeftHero) return;
    const m = createBlockyCharacterMesh(CHARACTERS[friend[1].data.c] || CHARACTERS[0]);
    m.position.copy(lobbyLeftHero.position);
    lobbyScene.remove(lobbyLeftHero); lobbyScene.add(m); lobbyLeftHero = m; shown = key;
  }, 300);

  // ===== شخصيات أفخم: لمعان وحواف =====
  const edgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1));
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45 });
  const build = createBlockyCharacterMesh;
  createBlockyCharacterMesh = function (char) {
    const g = build(char), boxes = [];
    g.traverse(m => { if (m.isMesh && m.geometry === CHAR_GEO.box) boxes.push(m); });
    boxes.forEach(m => {
      const o = m.material;
      if (o.isMeshLambertMaterial) m.material = new THREE.MeshPhongMaterial({ color: o.color, map: o.map, shininess: 55, specular: 0x555566, emissive: o.color, emissiveIntensity: 0.06 });
      m.add(new THREE.LineSegments(edgeGeo, edgeMat));
    });
    return g;
  };

  // ===== المتجر =====
  const AURAS = [['gold', 'هالة ذهبية', '#fbbf24', 200], ['blood', 'هالة دموية', '#ef4444', 150], ['frost', 'هالة جليدية', '#38bdf8', 150], ['void', 'هالة الفراغ', '#a855f7', 400]];
  const stored = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (_) { return d; } };
  const keepIt = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
  let owned = stored('bc_owned', []), equipped = stored('bc_aura', '');
  const shop = document.createElement('div');
  shop.style.cssText = 'position:fixed;inset:0;z-index:50;background:#07030ff5;display:none;overflow:auto;padding:24px;color:#fff;font-family:Cairo,sans-serif';
  document.body.appendChild(shop);
  function renderShop() {
    shop.innerHTML = '<div style="max-width:720px;margin:auto"><h2 style="font-size:30px;font-weight:900">🛍️ المتجر <span style="float:left;color:#fbbf24">🪙 ' + (PL.coins | 0) + '</span></h2><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:14px;margin:20px 0"></div><button style="padding:10px 26px;border-radius:10px;background:#fff;color:#000;font-weight:900">رجوع</button></div>';
    const grid = shop.querySelector('div div');
    shop.querySelector('button').onclick = () => { shop.style.display = 'none'; };
    for (const [id, name, color, price] of AURAS) {
      const card = document.createElement('div'); card.className = 'bc-card'; card.style.setProperty('--c', color);
      card.innerHTML = '<div class="bc-orb"></div><b>' + name + '</b><br><button style="margin-top:8px;padding:6px 18px;border-radius:8px;background:' + color + ';color:#000;font-weight:900">' + (equipped === id ? 'مستخدمة ✓' : owned.includes(id) ? 'استخدم' : '🪙 ' + price) + '</button>';
      card.querySelector('button').onclick = () => {
        if (!owned.includes(id)) {
          if ((PL.coins | 0) < price) return alert('عملاتك ما تكفي');
          PL.coins -= price; owned.push(id); keepIt('bc_owned', owned);
          const prog = stored('bc_prog', {}); prog.coins = PL.coins; keepIt('bc_prog', prog);
        }
        equipped = id; keepIt('bc_aura', id); renderShop();
      };
      grid.appendChild(card);
    }
    renderHeroes();
  }
  // ===== شراء الشخصيات =====
  const PRICE = { qais: 2000, yousuf: 1500, null: 1500, ice: 800, thunder: 800, rocks: 600, support: 400, flame: 0, wind: 0 };
  let heroes = stored('bc_heroes', []);
  const owns = id => owner || !PRICE[id] || heroes.includes(id);
  function renderHeroes() {
    const wrap = shop.firstElementChild, title = document.createElement('h3'), grid = document.createElement('div');
    title.textContent = 'الشخصيات'; title.style.cssText = 'font-size:22px;font-weight:900;margin:24px 0 12px';
    grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:14px';
    for (const c of CHARACTERS) {
      const card = document.createElement('div'); card.className = 'bc-card'; card.style.setProperty('--c', c.color);
      const name = document.createElement('b'); name.textContent = c.nameEn;
      const b = document.createElement('button');
      b.style.cssText = 'display:block;margin:8px auto 0;padding:6px 18px;border-radius:8px;background:#fde047;color:#000;font-weight:900';
      b.textContent = selectedChar === c ? 'مختارة ✓' : owns(c.id) ? 'اختر' : '🪙 ' + PRICE[c.id];
      b.onclick = () => {
        if (!owns(c.id)) {
          if ((PL.coins | 0) < PRICE[c.id]) return alert('عملاتك ما تكفي');
          PL.coins -= PRICE[c.id]; heroes.push(c.id); keepIt('bc_heroes', heroes); saveProg();
        }
        selectedChar = c; keepIt('bc_hero', c.id); updateLobbyCenterHero(); renderShop();
      };
      card.append(name, b); grid.appendChild(card);
    }
    wrap.append(title, grid);
  }
  window.bcOwns = owns;
  window.bcShop = () => { document.getElementById('char-drawer').classList.add('hidden'); renderShop(); shop.style.display = 'block'; };
  window.addEventListener('load', () => {
    const saved = stored('bc_hero', '');
    selectedChar = CHARACTERS.find(c => c.id === saved && owns(c.id)) || CHARACTERS.find(c => c.id === 'flame');
    updateLobbyCenterHero();
  });
  document.getElementById('nav-shop').onclick = () => { renderShop(); shop.style.display = 'block'; };

  // ===== شخصيات أسطورية: هالة تدور وكريستالات =====
  const ringGeo = new THREE.RingGeometry(0.85, 1.15, 6, 1), gemGeo = new THREE.OctahedronGeometry(0.16);
  const plain = createBlockyCharacterMesh;
  createBlockyCharacterMesh = function (char) {
    const g = plain(char), mine = char === selectedChar && AURAS.find(a => a[0] === equipped);
    const color = mine ? new THREE.Color(mine[2]) : new THREE.Color(char.colorHex);
    const mat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.75 });
    const ring = new THREE.Mesh(ringGeo, mat); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.08;
    const orbit = new THREE.Group();
    for (let i = 0; i < (mine ? 6 : 3); i++) { const gem = new THREE.Mesh(gemGeo, mat), a = i / (mine ? 6 : 3) * 6.283; gem.position.set(Math.cos(a) * 1.25, 1.4 + (i % 2) * 0.7, Math.sin(a) * 1.25); gem.scale.y = 1.8; orbit.add(gem); }
    ring.onBeforeRender = () => { const t = performance.now() / 1000; ring.rotation.z = t; orbit.rotation.y = -t * 1.3; };
    g.add(ring, orbit);
    return g;
  };

  // ===== ماب أكبر وأماكن جديدة =====
  window.addEventListener('load', () => {
    const K = 1.5, world = new THREE.Group();
    gameScene.children.slice().forEach(o => { if (o !== gameCamera && o !== STORM.mesh && o !== arenaRing && !o.isLight) world.add(o); });
    world.scale.set(K, 1, K); gameScene.add(world);
    obstacles.forEach(o => { o.minX *= K; o.maxX *= K; o.minZ *= K; o.maxZ *= K; });
    POIS.forEach(q => { q.x *= K; q.z *= K; });
    ISLAND_RADIUS = PLAY_R = 450;
    const lam = c => new THREE.MeshLambertMaterial({ color: c }), box = new THREE.BoxGeometry(1, 1, 1);
    const wall = lam(0xd6c3a1), roof = lam(0x9f2d2d), trunk = lam(0x6b4423), leaf = lam(0x2f8f46), dark = lam(0x2b2118), leafGeo = new THREE.ConeGeometry(4, 9, 7);
    const add = (geo, m, x, y, z, sx, sy, sz) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); gameScene.add(o); };
    const solid = (x, z, w, d, h) => obstacles.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, h });
    for (let i = 0; i < 90; i++) {
      const a = i * 2.39996, r = 90 + (i / 90) * 330, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (i % 4 === 0) { add(box, wall, x, 4, z, 14, 8, 11); add(box, roof, x, 8.6, z, 16, 1.4, 13); add(box, roof, x, 10, z, 10, 1.6, 8); add(box, dark, x, 2.2, z + 5.6, 3, 4.4, 0.3); solid(x, z, 14, 11, 10); }
      else { add(box, trunk, x, 3, z, 1.4, 6, 1.4); add(leafGeo, leaf, x, 9, z, 1, 1, 1); solid(x, z, 1.6, 1.6, 12); }
    }
  });
  // إخفاء اللاعبين البعيدين عشان الأجهزة الضعيفة
  setInterval(() => {
    if (gameState !== 'playing') return;
    enemies.forEach(e => { const near = e.mesh.position.distanceTo(player.pos) < 170; e.mesh.children.forEach(c => { c.visible = c === e.chute ? near && e.drop : near; }); });
  }, 250);

  // ===== عملات وانتصارات في اللوبي =====
  const wallet = document.createElement('div');
  wallet.style.cssText = 'position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:32;display:flex;gap:16px;padding:8px 22px;border-radius:999px;background:linear-gradient(180deg,#2b1a52f2,#0f0922f2);border:2px solid #fbbf24;box-shadow:0 0 24px #fbbf2466;color:#fde68a;font:900 18px Cairo,sans-serif;cursor:pointer;white-space:nowrap';
  wallet.onclick = () => document.getElementById('nav-shop').click();
  document.body.appendChild(wallet);
  setInterval(() => {
    wallet.style.display = gameState === 'lobby' && document.getElementById('login-screen').classList.contains('hidden') ? 'flex' : 'none';
    wallet.textContent = '';
    for (const t of ['🪙 ' + (PL.coins | 0).toLocaleString('en'), '🏆 ' + (PL.vic | 0), '➕']) wallet.appendChild(Object.assign(document.createElement('span'), { textContent: t }));
  }, 500);

  // ===== VICTORY =====
  const style = document.createElement('style');
  style.textContent = '#bc-win{position:fixed;inset:0;z-index:80;display:flex;align-items:center;justify-content:center;pointer-events:none;background:radial-gradient(circle,#3b2a0acc,#000e);animation:bcBg 4.2s forwards}#bc-win b{direction:ltr;font:italic 900 clamp(46px,13vw,170px) Teko,Cairo,sans-serif;letter-spacing:.05em;color:#fde047;text-shadow:0 0 30px #f59e0b,0 6px 0 #92400e;animation:bcWord 4.2s forwards}@keyframes bcBg{0%{opacity:0}20%,85%{opacity:1}100%{opacity:0}}@keyframes bcWord{0%{opacity:0;transform:scale(.7)}45%{opacity:1;transform:scale(.85)}58%{opacity:1;transform:scale(.8)}68%{transform:scale(1.25);animation-timing-function:ease-out}76%,88%{opacity:1;transform:scale(1.1)}100%{opacity:0;transform:scale(1.8)}}@media (prefers-reduced-motion:reduce){#bc-win b{animation:bcBg 4.2s forwards}}';
  document.head.appendChild(style);
  function fanfare() {
    SFX.init(); const ac = SFX.ctx; if (!ac || SFX.muted) return;
    ac.resume();
    const note = (freq, at, len, type, vol) => {
      const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + at;
      o.type = type; o.frequency.value = freq;
      v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(vol, t + 0.08); v.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(v); v.connect(ac.destination); o.start(t); o.stop(t + len);
    };
    [[196, 0], [262, 0.35], [330, 0.7], [392, 1.05]].forEach(([f, a]) => { note(f, a, 0.6, 'sawtooth', 0.07); note(f * 2, a, 0.6, 'triangle', 0.08); });
    note(65, 2.6, 1.4, 'sine', 0.35);
    [262, 330, 392, 523, 659, 784].forEach(f => { note(f, 2.6, 1.6, 'sawtooth', 0.045); note(f * 1.004, 2.6, 1.6, 'triangle', 0.05); });
  }
  const finish = endGame;
  endGame = function (win, ...rest) {
    finish(win, ...rest);
    if (!win || document.getElementById('bc-win')) return;
    const el = document.createElement('div'); el.id = 'bc-win'; el.innerHTML = '<b>VICTORY</b>';
    document.body.appendChild(el); fanfare(); setTimeout(() => el.remove(), 4300);
  };

  // ===== أسلحة أسطورية =====
  const unit = new THREE.BoxGeometry(1, 1, 1), crystal = new THREE.OctahedronGeometry(1), halo = new THREE.TorusGeometry(1, 0.12, 6, 18);
  function legendary(group, color, sword, x, y, z) {
    const gold = new THREE.MeshPhongMaterial({ color: 0xf5c542, shininess: 90, emissive: 0x3a2800 }), glow = new THREE.MeshBasicMaterial({ color });
    const add = (geo, mat, dx, dy, dz, sx, sy, sz) => { const m = new THREE.Mesh(geo, mat); m.position.set(x + dx, y + dy, z + dz); m.scale.set(sx, sy, sz); group.add(m); return m; };
    if (sword) {
      add(unit, gold, 0, 0.05, 0, 0.34, 0.06, 0.1); add(crystal, glow, 0, 0.86, 0, 0.07, 0.16, 0.03);
      for (let i = 0; i < 4; i++) add(crystal, glow, (i % 2 ? 1 : -1) * 0.09, 0.2 + i * 0.16, 0, 0.035, 0.08, 0.025);
      add(crystal, glow, 0, -0.18, 0, 0.07, 0.07, 0.07);
    } else {
      add(unit, gold, 0, 0.11, 0, 0.07, 0.05, 0.4); add(unit, gold, 0, -0.02, -0.3, 0.17, 0.2, 0.05); add(unit, gold, 0, 0, 0.22, 0.16, 0.19, 0.04);
      [-1, 1].forEach(k => { add(unit, glow, k * 0.085, 0, 0, 0.015, 0.035, 0.46); add(crystal, gold, k * 0.1, 0.07, -0.2, 0.025, 0.09, 0.14); });
      add(crystal, glow, 0, 0.19, -0.05, 0.045, 0.07, 0.045);
      const ring = add(halo, glow, 0, 0, -0.42, 0.11, 0.11, 0.11); ring.onBeforeRender = () => { ring.rotation.z = performance.now() / 300; };
    }
  }
  const fp = buildFPWeapon;
  buildFPWeapon = function (char) { fp(char); legendary(weaponGroup, char.colorHex, char.weaponType === 'sword', 0, 0, 0); };
  const tpBuild = createBlockyCharacterMesh;
  createBlockyCharacterMesh = function (char) {
    const g = tpBuild(char), w = new THREE.Group();
    w.position.set(0.72, 1.9, 0.9); w.rotation.y = Math.PI; w.scale.setScalar(1.6);
    if (char.weaponType !== 'sword') { legendary(w, char.colorHex, false, 0, 0, 0); g.userData.torso.add(w); }
    return g;
  };

  // ===== بوتات أصعب وتستخدم مهارات =====
  function ring(pos, color, r) {
    const m = new THREE.Mesh(new THREE.RingGeometry(r * 0.75, r, 28), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.8 }));
    m.rotation.x = -Math.PI / 2; m.position.set(pos.x, 0.25, pos.z); gameScene.add(m);
    setTimeout(() => { if (m.parent) m.parent.remove(m); }, 800);
  }
  setInterval(() => {
    if (gameState !== 'playing') return;
    for (const e of enemies) {
      if (!e.alive || e.drop || e.stun > 0) continue;
      e.rk = Math.max(e.rk, MODE === 'br' ? 2 : 4);
      if (e.cool === undefined) e.cool = 4 + Math.random() * 8;
      e.cool -= 0.25;
      if (e.cool > 0) continue;
      const id = e.char.id, at = e.mesh.position, dist = Math.hypot(at.x - player.pos.x, at.z - player.pos.z);
      const max = e.maxHp || e.char.hp;
      if (['support', 'qais', 'yousuf'].includes(id) && e.hp < max * 0.6) { e.hp = Math.min(max, e.hp + max * 0.4); ring(at, 0x4ade80, 3); e.cool = 14; }
      else if (e.team !== 0 && !player.dead && dist < 30) {
        e.cool = 10 + Math.random() * 4;
        if (id === 'wind') { at.x += (player.pos.x - at.x) * 0.5; at.z += (player.pos.z - at.z) * 0.5; resolveCollision(at, 0.9); ring(at, e.char.colorHex, 3); continue; }
        // تحذير على الأرض، وبعدها الضربة: تقدر تهرب منها
        const spot = player.pos.clone(), scene = gameScene;
        ring(spot, e.char.colorHex, 5);
        setTimeout(() => {
          if (gameState !== 'playing' || gameScene !== scene || player.dead || !e.alive || PL.prot > 0) return;
          if (Math.hypot(player.pos.x - spot.x, player.pos.z - spot.z) > 5) return;
          player.hp = Math.max(0, player.hp - (id === 'ice' ? 14 : 22)); flash('rgba(239,68,68,0.45)'); updateHUD();
          if (player.hp <= 0) killPlayer(e);
        }, 750);
      }
    }
  }, 250);
  // ===== شاشة التحميل =====
  const ld = document.createElement('div');
  ld.style.cssText = 'position:fixed;inset:0;z-index:100;background:#05020d url(loading.jpg) center/cover;transition:opacity .6s';
  ld.innerHTML = '<div style="position:absolute;left:24%;right:24%;bottom:4%;height:14px;background:#000c;border:2px solid #fff;border-radius:8px;overflow:hidden"><div style="height:100%;width:0;background:#ef4444;transition:width 2.6s"></div></div>';
  document.body.appendChild(ld);
  setTimeout(() => { ld.firstChild.firstChild.style.width = '100%'; }, 50);
  window.addEventListener('load', () => setTimeout(() => { ld.style.opacity = 0; setTimeout(() => ld.remove(), 700); }, 2800));

  // ===== وجوه وشعر =====
  const faces = {}, faceGeo = new THREE.PlaneGeometry(0.8, 0.8), tuft = new THREE.ConeGeometry(0.14, 0.34, 4);
  const HAIR = { yousuf: [0xff6a00, 0xffa94d], flame: [0xff4d00, 0xffd000], thunder: [0xfacc15, 0xffffff], ice: [0xbfdbfe, 0x38bdf8], support: [0x6b3f1d, 0x4ade80], rocks: [0x3b2314, 0xc2702f] };
  function faceTex(eye, id, shut) {
    const key = id + shut; if (faces[key]) return faces[key];
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const R = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const angry = id === 'flame' || id === 'thunder' || id === 'rocks', narrow = id === 'ice' || id === 'wind';
    [14, 37].forEach((x, i) => {
      if (shut) R('#2a150c', x, 32, 14, 3);
      else { R('#fff', x, narrow ? 29 : 26, 14, narrow ? 8 : 12); R(eye, x + 4, narrow ? 29 : 27, 7, narrow ? 8 : 10); R('#000', x + 6, 30, 3, 5); R('#fff', x + 5, 29, 2, 2); }
      for (let n = 0; n < 5; n++) R('#1b0f08', x - 1 + n * 3, 22 + (angry ? (i ? 4 - n : n) : 0), 4, 3);
    });
    R('#00000033', 30, 37, 4, 7);
    if (id === 'support') { R('#7a2a20', 24, 49, 16, 3); R('#7a2a20', 22, 47, 3, 3); R('#7a2a20', 39, 47, 3, 3); } else R('#5a1f18', 24, 50, 16, 3);
    if (id === 'flame') R('#8b1e0f', 47, 38, 3, 12);
    if (id === 'rocks') R('#3b2314', 17, 45, 30, 3);
    const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; return (faces[key] = t);
  }
  const faceless = createBlockyCharacterMesh;
  createBlockyCharacterMesh = function (char) {
    const g = faceless(char), T = g.userData.torso, id = char.id;
    if (['qais', 'null'].includes(id)) return g;
    const open = faceTex(char.color, id, false), shut = faceTex(char.color, id, true), off = Math.random() * 4000;
    const f = new THREE.Mesh(faceGeo, new THREE.MeshBasicMaterial({ map: open, transparent: true }));
    f.position.set(0, 2.69, 0.448); T.add(f);
    f.onBeforeRender = () => { f.material.map = (performance.now() + off) % 3600 < 150 ? shut : open; };
    if (HAIR[id]) {
      const [c1, c2] = HAIR[id], m1 = new THREE.MeshPhongMaterial({ color: c1, emissive: c1, emissiveIntensity: 0.15, shininess: 60 }), m2 = new THREE.MeshBasicMaterial({ color: c2 });
      const lock = (mat, x, y, z, w, h, rx, rz) => { const l = new THREE.Mesh(tuft, mat); l.position.set(x, y, z); l.scale.set(w, h, w); l.rotation.set(rx, 0, rz); T.add(l); };
      const cap = new THREE.Mesh(CHAR_GEO.box, m1); cap.position.set(0, 3.14, -0.04); cap.scale.set(0.9, 0.14, 0.9); T.add(cap);
      for (let i = 0; i < 20; i++) { const col = i % 5, row = i >> 2 & 3; lock(i % 3 ? m1 : m2, -0.34 + col * 0.17, 3.26 + (col === 2 ? 0.06 : 0), 0.26 - row * 0.19, 1.1, 1.1 + (i % 3) * 0.35, -0.5 - row * 0.25, (2 - col) * 0.28); }
      for (let i = 0; i < 4; i++) lock(m1, -0.27 + i * 0.18, 3.08, 0.43, 0.8, 0.75, Math.PI - 0.15, (i - 1.5) * 0.25);
      [-1, 1].forEach(k => { lock(m1, k * 0.45, 2.85, 0.05, 0.9, 1.6, Math.PI, k * 0.18); lock(m2, k * 0.3, 2.8, -0.45, 1, 2, Math.PI, k * 0.1); });
    }
    return g;
  };

  // ===== كل مهارة تشتغل مثل اسمها =====
  const KIND = { 'flame:E': 'molotov', 'flame:Q': 'trap', 'null:E': 'bomb', 'thunder:E': 'bomb', 'support:R': 'healbomb', 'yousuf:E': 'smoke', 'wind:Q': 'vortex', 'wind:E': 'tornado', 'thunder:Q': 'bolt', 'ice:Q': 'orb', 'qais:E': 'orb', 'ice:E': 'spikes', 'rocks:Q': 'fist', 'rocks:1': 'star' };
  const live = [];
  const shape = (geo, color, pos, opacity = 1) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity })); m.position.copy(pos); gameScene.add(m); return m; };
  const fx = (life, mesh, tick) => live.push({ t: 0, life, mesh, tick, scene: gameScene });
  const area = (p, r, dmg, status) => enemies.forEach(e => { if (e.alive && Math.hypot(e.mesh.position.x - p.x, e.mesh.position.z - p.z) < r) damageEnemy(e, dmg, 'player', status); });
  const burn = (p, color) => { const m = shape(new THREE.ConeGeometry(5, 3, 9, 1, true), color, p, 0.55); m.position.y = 1.5; let n = 0; fx(5, m, (t, dt) => { m.scale.y = 0.8 + Math.random() * 0.5; if ((n += dt) > 0.6) { n = 0; area(p, 5, 9); } }); };
  function cast(kind, c, dir) {
    const from = player.pos.clone().addScaledVector(dir, 1.5), aim = player.pos.clone().addScaledVector(dir, 14); aim.y = 0;
    const col = c.colorHex, up = new THREE.Vector3(0, 1, 0);
    if (['molotov', 'bomb', 'healbomb', 'smoke'].includes(kind)) {
      const m = shape(kind === 'molotov' ? new THREE.CylinderGeometry(0.15, 0.25, 0.8, 8) : new THREE.SphereGeometry(0.4, 10, 8), kind === 'molotov' ? 0x2f855a : col, from);
      const vel = dir.clone().multiplyScalar(24).addScaledVector(up, 9);
      fx(2.5, m, (t, dt) => {
        vel.y -= 30 * dt; m.position.addScaledVector(vel, dt); m.rotation.x += 12 * dt;
        if (m.position.y > 0.3) return;
        const p = m.position.clone(); p.y = 0; SFX.boom();
        if (kind === 'molotov') burn(p, 0xff5a1f);
        else if (kind === 'smoke') for (let i = 0; i < 9; i++) { const s = shape(new THREE.SphereGeometry(2.6, 8, 6), 0x9ca3af, p, 0.8); s.position.x += Math.random() * 6 - 3; s.position.z += Math.random() * 6 - 3; s.position.y = 1 + Math.random() * 3; fx(6, s, (a, d) => { s.position.y += d * 0.2; }); }
        else {
          if (kind === 'healbomb') { if (player.pos.distanceTo(p) < 10) player.hp = Math.min(player.maxHp, player.hp + 40); updateHUD(); }
          else area(p, 7, 40, c.id === 'thunder' ? 'stun' : null);
          const b = shape(new THREE.SphereGeometry(1, 12, 8), col, p, 0.7); fx(0.45, b, a => { b.scale.setScalar(1 + a * 16); b.material.opacity = 0.7 - a; });
        }
        return true;
      });
    } else if (kind === 'trap') burn(aim, 0xff7a1a);
    else if (kind === 'bolt') { for (let i = 0; i < 6; i++) { const s = shape(new THREE.BoxGeometry(0.5, 6, 0.5), 0xfde047, aim); s.position.y = 3 + i * 5; s.position.x += (i % 2 ? 1 : -1) * 0.8; s.rotation.z = (i % 2 ? 1 : -1) * 0.35; fx(0.4, s); } area(aim, 7, 55, 'stun'); }
    else if (kind === 'vortex' || kind === 'tornado') {
      const m = shape(new THREE.CylinderGeometry(4, 0.6, kind === 'tornado' ? 11 : 1.5, 12, 4, true), col, aim, 0.5); m.material.wireframe = true; m.position.y = kind === 'tornado' ? 5.5 : 1;
      const move = dir.clone(); move.y = 0; move.normalize(); let n = 0;
      fx(4, m, (t, dt) => {
        m.rotation.y += 10 * dt; if (kind === 'tornado') m.position.addScaledVector(move, 9 * dt);
        enemies.forEach(e => { const p = e.mesh.position; if (e.alive && Math.hypot(p.x - m.position.x, p.z - m.position.z) < 10) { p.x += (m.position.x - p.x) * dt * 2; p.z += (m.position.z - p.z) * dt * 2; } });
        if ((n += dt) > 0.5) { n = 0; area(m.position, 5, 12); }
      });
    } else if (kind === 'orb' || kind === 'star') {
      const m = shape(kind === 'star' ? new THREE.TorusGeometry(0.6, 0.25, 3, 4) : new THREE.IcosahedronGeometry(0.8, 0), col, from), v = dir.clone(), hit = new Set();
      fx(1.6, m, (t, dt) => {
        m.position.addScaledVector(v, 38 * dt); m.rotation.z += 20 * dt; if (kind === 'star') m.rotation.x = Math.PI / 2;
        for (const e of enemies) if (e.alive && !hit.has(e) && Math.hypot(e.mesh.position.x - m.position.x, e.mesh.position.z - m.position.z) < 2.2 && Math.abs(m.position.y - e.mesh.position.y - 1.6) < 3) { hit.add(e); damageEnemy(e, 45, 'player', c.id === 'ice' ? 'freeze' : null); if (kind === 'orb') return true; }
      });
    } else if (kind === 'spikes' || kind === 'fist') {
      const g = kind === 'fist' ? new THREE.BoxGeometry(4, 4, 4) : new THREE.ConeGeometry(0.8, 4.5, 5);
      for (let i = 0; i < (kind === 'fist' ? 1 : 10); i++) { const s = shape(g, kind === 'fist' ? 0x8b4513 : 0x93c5fd, aim); if (kind !== 'fist') { s.position.x += Math.cos(i * 2.4) * i * 0.5; s.position.z += Math.sin(i * 2.4) * i * 0.5; } fx(1.2, s, t => { s.position.y = -2 + Math.min(1, t * 6) * 4; }); }
      area(aim, 6, kind === 'fist' ? 55 : 42, kind === 'fist' ? 'stun' : 'freeze');
    }
  }
  const skillBase = triggerSkill;
  triggerSkill = function (i) {
    const s = selectedChar.skills[i], kind = s && KIND[selectedChar.id + ':' + s.key];
    if (!kind) return skillBase(i);
    if (player.dead || player.drop || gameState !== 'playing' || player.skillCd[i] > 0) return;
    player.skillCd[i] = s.cd || 3;
    cast(kind, selectedChar, gameCamera.getWorldDirection(new THREE.Vector3()));
    updateHUD();
  };
  let prev = performance.now();
  (function step(now) {
    requestAnimationFrame(step);
    const dt = Math.min(0.05, (now - prev) / 1000 || 0); prev = now;
    for (let i = live.length - 1; i >= 0; i--) {
      const f = live[i], gone = gameState === 'lobby' || f.scene !== gameScene;
      if (!gone && gameState !== 'playing') continue;
      f.t += dt;
      if (gone || (f.tick && f.tick(f.t, dt)) || f.t > f.life) { f.scene.remove(f.mesh); live.splice(i, 1); }
    }
  })(prev);

  // ===== اختيار الطور وشكل القوائم =====
  const css = document.createElement('style');
  css.textContent = '#char-drawer{background:linear-gradient(160deg,#1c0f3df7,#07030ff7)!important;border:2px solid #fbbf24;box-shadow:0 0 50px #a855f766}#char-grid>div{transition:transform .15s;background:linear-gradient(170deg,#2d1b5a,#0d0820);padding:12px 4px}#char-grid>div:hover{transform:translateY(-4px) scale(1.05);border-color:#fbbf24}.bc-card{transition:transform .15s}.bc-card:hover{transform:translateY(-6px)}';
  document.head.appendChild(css);
  const modes = document.createElement('div');
  modes.style.cssText = 'position:fixed;inset:0;z-index:55;background:#07030ff2;display:none;flex-wrap:wrap;gap:16px;align-items:center;justify-content:center;align-content:center;padding:20px';
  document.body.appendChild(modes);
  const cycle = document.getElementById('nav-gamemode').onclick;
  [['⚔️', 'FREE FOR ALL', 'الكل ضد الكل', '#ef4444'], ['🎯', '1 VS 1', 'تحدي صديقك', '#38bdf8'], ['🤝', '2 VS 2', 'قريباً', '#4ade80'], ['👑', 'BATTLE ROYALE', 'آخر واحد يفوز', '#fbbf24']].forEach(([icon, name, sub, color], i) => {
    const b = document.createElement('button'); b.className = 'bc-card'; b.style.setProperty('--c', color); b.style.cssText += ';width:170px;height:210px;color:#fff';
    b.innerHTML = '<div style="font-size:56px">' + icon + '</div><div style="font-weight:900;font-size:18px">' + name + '</div><div style="opacity:.7">' + sub + '</div>';
    if (i === 2) { b.disabled = true; b.style.opacity = 0.4; }
    b.onclick = () => { modeIdx = (i + 3) % 4; cycle(); modes.style.display = 'none'; };
    modes.appendChild(b);
  });
  document.getElementById('nav-gamemode').onclick = () => { modes.style.display = 'flex'; };

  // ===== الحساب: اسم + باسورد + كود لاعب =====
  const DB = { apiKey: '', url: '' }; // من Firebase: apiKey و databaseURL
  let token = '', uid = '';
  setInterval(() => { if (uid) put('users/' + uid + '/save', { coins: PL.coins | 0, owned, heroes }).catch(() => {}); }, 20000);
  const hex = t => [...new TextEncoder().encode(t)].map(b => b.toString(16).padStart(2, '0')).join('');
  const api = async (path, opt) => { const r = await fetch(DB.url.replace(/\/$/, '') + '/' + path + '.json' + (token ? '?auth=' + token : ''), opt); if (!r.ok) throw new Error('db'); return r.json(); };
  const put = (path, v) => api(path, { method: 'PUT', body: JSON.stringify(v) });
  async function account(name, pass, create) {
    const key = hex(name.toLowerCase()), fresh = () => Math.random().toString(36).slice(2, 8);
    if (!DB.apiKey) {
      const all = stored('bc_accounts', {}), h = hex(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key + ':' + pass)))));
      if (create) { if (all[key]) throw new Error('الاسم مستخدم'); all[key] = { h, code: fresh() }; keepIt('bc_accounts', all); }
      if (!all[key] || all[key].h !== h) throw new Error('الاسم أو الباسورد غلط');
      return all[key].code;
    }
    const r = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:' + (create ? 'signUp' : 'signInWithPassword') + '?key=' + DB.apiKey, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: key + '@bloodychaos.local', password: pass, returnSecureToken: true }) });
    const d = await r.json(); if (!r.ok) throw new Error(create ? 'الاسم مستخدم' : 'الاسم أو الباسورد غلط');
    token = d.idToken;
    let u = await api('users/' + d.localId);
    if (!u) { u = { name, code: fresh() }; await put('users/' + d.localId, u); await put('names/' + key, { code: u.code, uid: d.localId }); }
    uid = d.localId;
    if (u.save) { owned = u.save.owned || []; heroes = u.save.heroes || []; PL.coins = u.save.coins | 0; keepIt('bc_owned', owned); keepIt('bc_heroes', heroes); saveProg(); }
    return u.code;
  }
  const nameBox = document.getElementById('login-name'), pass = document.createElement('input'), msg = document.createElement('p');
  pass.type = 'password'; pass.placeholder = 'الباسورد (6 أحرف أو أكثر)'; pass.className = nameBox.className; pass.style.cssText = 'margin-top:8px;user-select:text';
  msg.style.cssText = 'color:#fca5a5;margin-top:6px'; nameBox.after(pass, msg);
  const make = document.createElement('button'); make.textContent = 'إنشاء حساب جديد'; make.className = 'w-full mt-2 py-2 rounded-xl font-black border-2 border-amber-400 text-amber-300';
  window.addEventListener('load', () => {
    const btn = document.getElementById('login-btn'), enter = btn.onclick;
    btn.after(make);
    const run = async create => {
      const name = nameBox.value.trim();
      if (name.length < 3 || pass.value.length < 6) return msg.textContent = 'الاسم 3 أحرف والباسورد 6 على الأقل';
      msg.textContent = '...';
      if (await sha(name.toLowerCase() + ':' + pass.value) === '1773f0c0c46a68e881a4484406ca994ee38f20bc963d8b103a3bdb6e61510d94') { owner = true; owned = AURAS.map(a => a[0]); PL.coins = Math.max(PL.coins | 0, 999999); msg.textContent = ''; return enter(); }
      if (name.toLowerCase() === 'qais_techno') return msg.textContent = 'الباسورد غلط';
      try { myCode = await account(name, pass.value, create); write('bc_code', myCode); panel.querySelector('b').textContent = myCode; msg.textContent = ''; enter(); }
      catch (e) { msg.textContent = e.message; }
    };
    btn.onclick = () => run(false); make.onclick = () => run(true);
  });

  // ===== إضافة بالاسم، وبارتي برابط =====
  const addByCode = $('add').onclick;
  $('add').onclick = async () => {
    const n = $('fn').value.trim();
    if (!$('fc').value.trim() && n && DB.apiKey) { try { const u = await api('names/' + hex(n.toLowerCase())); if (u) $('fc').value = u.code; } catch (_) {} }
    addByCode();
  };
  const party = btn('🎉 بارتي: انسخ الرابط', () => { $('room').value = ''; start(true); const link = location.origin + location.pathname + '?party=' + myCode; if (navigator.clipboard) navigator.clipboard.writeText(link); $('st').textContent = 'أرسل لربعك: ' + link; });
  party.style.cssText = 'display:block;width:100%;margin:6px 0;padding:8px;border-radius:8px;background:#fbbf24;color:#000;font-weight:900';
  panel.prepend(party);
  box.style.cssText += ';width:250px;border:2px solid #fbbf24;box-shadow:0 0 30px #a855f766;user-select:text';
  const invite = new URLSearchParams(location.search).get('party');
  if (invite && /^[a-z0-9]+$/.test(invite)) window.addEventListener('load', () => { showFriends = true; $('room').value = invite; start(false); });
  // ===== حساب الأونر والإيفنتات =====
  let owner = false; const EV = { coins: false, ammo: false, skills: false };
  const sha = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('');
  const evBtn = document.createElement('button'), evBox = document.createElement('div');
  evBtn.textContent = '👑 الإيفنتات';
  evBtn.style.cssText = 'position:fixed;bottom:90px;left:12px;z-index:33;display:none;padding:10px 16px;border-radius:12px;background:#fbbf24;color:#000;font-weight:900';
  evBox.style.cssText = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);z-index:56;display:none;flex-direction:column;gap:10px;width:260px;padding:20px;border-radius:18px;background:#120a26fa;border:2px solid #fbbf24;color:#fff';
  document.body.append(evBtn, evBox);
  evBtn.onclick = () => { evBox.style.display = evBox.style.display === 'flex' ? 'none' : 'flex'; };
  [['coins', '🪙 عملات x2'], ['ammo', '🔫 ذخيرة بلا نهاية'], ['skills', '⚡ مهارات بدون انتظار']].forEach(([k, label]) => {
    const b = btn(label + ': مطفي', () => { EV[k] = !EV[k]; b.textContent = label + (EV[k] ? ': شغال ✅' : ': مطفي'); send({ t: 'ev', ev: { ...EV } }); });
    b.style.cssText = 'padding:10px;border-radius:10px;background:#2d1b5a;font-weight:900'; evBox.appendChild(b);
  });
  setInterval(() => {
    evBtn.style.display = owner && gameState === 'lobby' ? 'block' : 'none';
    if (!evBtn.style.display || gameState !== 'lobby') evBox.style.display = 'none';
    if (owner) send({ t: 'ev', ev: { ...EV } });
    if (gameState !== 'playing') return;
    if (EV.ammo) { player.ammo = player.maxAmmo; updateHUD(); }
    if (EV.skills) player.skillCd.forEach((v, i) => { player.skillCd[i] = 0; });
  }, 700);
  const endBase = endGame;
  endGame = function (...a) { const before = PL.coins | 0; endBase(...a); if (EV.coins && PL.coins > before) { PL.coins += PL.coins - before; saveProg(); } };

  // ===== أصوات الشخصيات (ملف من مجلد sounds، وإلا صوت تجريبي) =====
  const SYNTH = { hurt: [220, 90], jump: [300, 700], idle: [500, 420], shoot: [180, 60] }, last = {};
  function voice(type) {
    const now = Date.now(); if (SFX.muted || now - (last[type] || 0) < (type === 'shoot' ? 1500 : 700)) return; last[type] = now;
    const pitch = 1 + (CHARACTERS.indexOf(selectedChar) - 4) * 0.08, beep = () => SFX.tone(SYNTH[type][0] * pitch, SYNTH[type][1] * pitch, 0.12);
    const a = new Audio('sounds/' + selectedChar.id + '_' + type + '.mp3');
    a.onerror = beep; const p = a.play(); if (p) p.catch(() => {});
  }
  let hp = 0, ground = true, still = 0, lx = 0;
  setInterval(() => {
    if (gameState !== 'playing' || player.dead) { hp = 0; return; }
    if (player.hp < hp) voice('hurt'); hp = player.hp;
    if (ground && !player.grounded && player.vel.y > 0) voice('jump'); ground = player.grounded;
    const x = player.pos.x + player.pos.z; still = Math.abs(x - lx) < 0.05 ? still + 0.1 : 0; lx = x;
    if (still > 8) { still = 0; voice('idle'); }
  }, 100);
  const atk = primaryAttack;
  primaryAttack = function () { const b = player.fireCd; atk(); if (player.fireCd > b) voice('shoot'); };

  // ===== ماب أسطوري =====
  const M = (c, glow) => glow ? new THREE.MeshBasicMaterial({ color: c }) : new THREE.MeshLambertMaterial({ color: c });
  const put3 = (scene, geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); scene.add(m); return m; };
  window.addEventListener('load', () => {
    const S = gameScene, cone = new THREE.ConeGeometry(1, 1, 6), box = new THREE.BoxGeometry(1, 1, 1), ball = new THREE.IcosahedronGeometry(1, 1);
    const P = (geo, mat, x, y, z, sx, sy, sz) => { put3(S, geo, mat, x, y, z).scale.set(sx, sy, sz); };
    const block = (x, z, w, d, h) => obstacles.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, h });
    const zone = (x, z, color) => { const m = put3(S, new THREE.CircleGeometry(60, 40), M(color), x, 0.08, z); m.rotation.x = -Math.PI / 2; };
    // قلعة الجليد
    zone(-240, -230, 0xdbeafe); const ice = M(0x93c5fd);
    for (let i = 0; i < 8; i++) { const a = i * 0.785, x = -240 + Math.cos(a) * 30, z = -230 + Math.sin(a) * 30; P(box, ice, x, 12, z, 8, 24, 8); P(cone, M(0x2563eb), x, 31, z, 7, 14, 7); block(x, z, 8, 8, 24); }
    P(box, ice, -240, 18, -230, 16, 36, 16); P(cone, M(0x38bdf8, 1), -240, 48, -230, 12, 24, 12); block(-240, -230, 16, 16, 36);
    // منطقة الرعد
    zone(240, 230, 0x27212f);
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 12 + i * 5, x = 240 + Math.cos(a) * r, z = 230 + Math.sin(a) * r; P(cone, M(i % 2 ? 0xa855f7 : 0xfde047, 1), x, 9, z, 3, 18, 3); block(x, z, 4, 4, 18); }
    // بيت النار
    zone(0, 270, 0x3b1208); P(box, M(0x2a120c), 0, 10, 270, 36, 20, 26); block(0, 270, 36, 26, 20);
    for (let i = 0; i < 14; i++) { const a = i * 2.4; P(cone, M(i % 2 ? 0xff6a00 : 0xfacc15, 1), Math.cos(a) * 34, 3, 270 + Math.sin(a) * 30, 2, 6, 2); }
    // الصحراء
    zone(-250, 200, 0xe0a85a);
    for (let i = 0; i < 10; i++) { const a = i * 2.4, x = -250 + Math.cos(a) * (15 + i * 4), z = 200 + Math.sin(a) * (15 + i * 4); P(box, M(0xc68642), x, 8, z, 5, 16, 5); block(x, z, 5, 5, 16); }
    // المستشفى
    zone(250, -220, 0x6b7280); P(box, M(0xf1f5f9), 250, 12, -220, 44, 24, 28); block(250, -220, 44, 28, 24);
    P(box, M(0xdc2626, 1), 250, 16, -205.8, 12, 3.5, 0.3); P(box, M(0xdc2626, 1), 250, 16, -205.8, 3.5, 12, 0.3);
    // شجرة الأصل
    P(box, M(0x5b3a1e), 70, 20, -70, 10, 40, 10); block(70, -70, 10, 10, 40);
    [[0, 48, 0, 0x22c55e, 20], [16, 40, 6, 0x2dd4bf, 13], [-15, 41, -5, 0xf59e0b, 12], [3, 60, -8, 0x4ade80, 12]].forEach(a => P(ball, M(a[3]), 70 + a[0], a[1], -70 + a[2], a[4], a[4] * 0.8, a[4]));
  });
  // زينة ماب 1 ضد 1
  const arenaBase = buildArena;
  buildArena = function () {
    arenaBase();
    const bar = new THREE.CylinderGeometry(1.6, 1.6, 4, 12), strip = new THREE.BoxGeometry(68, 0.4, 0.3), torch = new THREE.ConeGeometry(0.9, 2.4, 6);
    [[-34, -30], [-30, -30], [32, 29], [36, 29]].forEach(([x, z]) => { put3(arena, bar, M(0x1f2a44), x, 2, z); arenaObs.push({ minX: x - 1.6, maxX: x + 1.6, minZ: z - 1.6, maxZ: z + 1.6, h: 4 }); });
    [[-35, 0x3b82f6], [35, 0xef4444]].forEach(([x, c]) => [-34.8, 34.8].forEach(z => { put3(arena, strip, M(c, 1), x, 9.2, z); put3(arena, torch, M(c, 1), x, 11, z * 1.03); }));
    arena.background = new THREE.Color(0x1a1035); arena.fog = new THREE.Fog(0x1a1035, 70, 220);
  };

  box.style.cssText += ';top:50%;left:50%;right:auto;transform:translate(-50%,-50%);width:300px;max-height:85vh;overflow:auto;z-index:45';
  const x = btn('✕ إغلاق', () => { showFriends = false; }); x.style.cssText = 'color:#fca5a5;margin-bottom:6px'; box.prepend(x);
  // الباتل رويال: ما تفوز وفيه لاعب حقيقي حي
  const brEnd = endGame;
  endGame = function (win, ...r) { if (win && MODE === 'br' && Object.values(others).some(o => o.data.m === 'br' && !o.data.dead)) return; if (!win && MODE === 'br') r[0] = Object.values(others).filter(o => o.data.m === 'br' && !o.data.dead).length + 1; brEnd(win, ...r); };
  window.bcRival = () => { const o = Object.values(others).find(x => x.data.m === '1v1'); return o && { tk: o.data.k, name: o.data.n }; };
})();
