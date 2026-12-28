
    // =========================================================================
    // 1. WEB AUDIO SYNTH
    // =========================================================================
    const SFX = {
        ctx: null, muted: false,
        init() { if (!this.ctx) { const A = window.AudioContext || window.webkitAudioContext; if (A) this.ctx = new A(); } if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },
        tone(f, e, d, t = 'sine', v = 0.12) {
            if (this.muted) return; this.init(); if (!this.ctx) return;
            const n = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain();
            o.type = t; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(Math.max(25, e), n + d);
            g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(0.001, n + d);
            o.connect(g); g.connect(this.ctx.destination); o.start(n); o.stop(n + d);
        },
        shoot(p = 420) { this.tone(p, 85, 0.1, 'sawtooth', 0.11); },
        hit() { this.tone(860, 420, 0.06, 'square', 0.08); },
        kill() { this.tone(520, 1040, 0.2, 'triangle', 0.14); },
        headshot() { this.tone(1500, 2200, 0.1, 'square', 0.1); this.tone(700, 350, 0.12, 'triangle', 0.1); },
        heal() { this.tone(440, 880, 0.25, 'sine', 0.12); },
        boom() { this.tone(120, 32, 0.35, 'sawtooth', 0.18); },
        jump() { this.tone(190, 420, 0.1, 'sine', 0.07); }
    };

    // =========================================================================
    // 2. LUX-LITE TEXTURE CACHE (128x128 FAST + DETAILED)
    // =========================================================================
    const TEX_CACHE = new Map();

    function makeTex(key, drawFn, repeat = 1, size = 128) {
        if (TEX_CACHE.has(key)) return TEX_CACHE.get(key);
        const c = document.createElement('canvas');
        c.width = size; c.height = size;
        const ctx = c.getContext('2d');
        ctx.scale(size / 128, size / 128);
        drawFn(ctx);
        const tex = new THREE.CanvasTexture(c);
        tex.magFilter = THREE.LinearFilter;
        tex.minFilter = THREE.LinearMipmapNearestFilter; // cheaper than trilinear, good for weak GPUs
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        if (repeat > 1) tex.repeat.set(repeat, repeat);
        TEX_CACHE.set(key, tex);
        return tex;
    }
    // seeded RNG + seamless tiling (draw 9 shifted copies so edges match)
    function rngS(seed) { let a = seed; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }
    function tiled(ctx, seed, fn) { for (const dx of [-128, 0, 128]) for (const dy of [-128, 0, 128]) { ctx.save(); ctx.translate(dx, dy); fn(rngS(seed)); ctx.restore(); } }
    function addGrain(ctx, alpha = 0.045, count = 340) {
        const r = rngS(count * 7 + 3);
        for (let i = 0; i < count; i++) { ctx.fillStyle = (i % 2 === 0) ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`; ctx.fillRect(r() * 127, r() * 127, 1.6, 1.6); }
    }
    function uvBox(w, h, d, tile) {
        const g = new THREE.BoxGeometry(1, 1, 1), uv = g.attributes.uv, f = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
        for (let k = 0; k < 24; k++) { const q = f[(k / 4) | 0]; uv.setXY(k, uv.getX(k) * q[0] / tile, uv.getY(k) * q[1] / tile); }
        return g;
    }

    function createSkinTexture(id) {
        return makeTex('skin_' + id, ctx => {
            if (id === 'qais') {
                // Luxury obsidian suit + gold/purple trim + white shirt + neon purple tie
                ctx.fillStyle = '#090714'; ctx.fillRect(0, 0, 128, 128);
                const grad = ctx.createLinearGradient(0, 0, 128, 128);
                grad.addColorStop(0, '#1e1338'); grad.addColorStop(0.5, '#090714'); grad.addColorStop(1, '#120b24');
                ctx.fillStyle = grad; ctx.fillRect(0, 0, 128, 128);
                ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.moveTo(40, 0); ctx.lineTo(88, 0); ctx.lineTo(64, 62); ctx.fill();
                ctx.fillStyle = '#3b0764'; ctx.fillRect(56, 0, 16, 82);
                ctx.fillStyle = '#c084fc';
                for (let y = 6; y < 78; y += 12) ctx.fillRect(56, y, 16, 5);
                ctx.fillStyle = '#facc15'; ctx.fillRect(0, 0, 128, 3);
                ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 3; ctx.strokeRect(3, 3, 122, 122);
            } else if (id === 'yousuf') { P(body, 0, 2.2, -0.42, 0.8, 0.45, 0.3); sides(k => P(white, k * 0.13, 2.05, 0.31, 0.05, 0.36, 0.03)); }
    else if (id === 'flame') {
                ctx.fillStyle = '#1c1917'; ctx.fillRect(0, 0, 128, 128);
                ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 14;
                ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(128, 128); ctx.moveTo(128, 0); ctx.lineTo(0, 128); ctx.stroke();
                ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(128, 128); ctx.moveTo(128, 0); ctx.lineTo(0, 128); ctx.stroke();
                for (let i = 0; i < 16; i++) {
                    ctx.fillStyle = i % 2 === 0 ? '#ef4444' : '#fb923c';
                    ctx.fillRect((i * 19) % 120, 96 + (i % 3) * 9, 8, 22);
                }
            } else if (id === 'wind') {
                ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 128, 128);
                ctx.fillStyle = '#e2e8f0'; ctx.fillRect(50, 0, 28, 54);
                ctx.strokeStyle = '#6366f1'; ctx.lineWidth = 6;
                ctx.beginPath(); ctx.arc(64, 72, 40, 0.2, Math.PI * 1.4); ctx.stroke();
                ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4;
                ctx.beginPath(); ctx.arc(64, 72, 26, Math.PI, Math.PI * 2.2); ctx.stroke();
            } else if (id === 'thunder') {
                ctx.fillStyle = '#111115'; ctx.fillRect(0, 0, 128, 128);
                ctx.strokeStyle = '#eab308'; ctx.lineWidth = 3; ctx.strokeRect(6, 6, 116, 116);
                ctx.fillStyle = '#facc15';
                ctx.beginPath(); ctx.moveTo(76, 10); ctx.lineTo(36, 66); ctx.lineTo(62, 66); ctx.lineTo(48, 118); ctx.lineTo(94, 54); ctx.lineTo(66, 54); ctx.fill();
            } else if (id === 'support') {
                ctx.fillStyle = '#3b1212'; ctx.fillRect(0, 0, 128, 128);
                ctx.fillStyle = '#22c55e';
                ctx.fillRect(52, 28, 24, 72); ctx.fillRect(28, 52, 72, 24);
                ctx.fillStyle = '#dcfce7';
                ctx.fillRect(58, 36, 12, 56); ctx.fillRect(36, 58, 56, 12);
            } else if (id === 'rocks') {
                ctx.fillStyle = '#3b1c0c'; ctx.fillRect(0, 0, 128, 128);
                for (let i = 0; i < 32; i++) {
                    ctx.fillStyle = i % 3 === 0 ? '#92400e' : i % 3 === 1 ? '#b45309' : '#572811';
                    ctx.fillRect((i * 23) % 108, (i * 31) % 108, 20, 16);
                }
                ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2; ctx.strokeRect(4, 4, 120, 120);
            } else if (id === 'ice') {
                const g = ctx.createLinearGradient(0, 0, 0, 128);
                g.addColorStop(0, '#0284c7'); g.addColorStop(0.5, '#0f172a'); g.addColorStop(1, '#1d4ed8');
                ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
                ctx.fillStyle = '#7dd3fc'; ctx.fillRect(42, 22, 44, 78);
                ctx.fillStyle = '#e0f2fe'; ctx.fillRect(54, 30, 20, 44);
            } else {
                ctx.fillStyle = '#050508'; ctx.fillRect(0, 0, 128, 128);
                const cols = ['#a855f7', '#22d3ee', '#e879f9'];
                for (let y = 0; y < 128; y += 8) for (let x = 0; x < 128; x += 8) {
                    if (((x * 13 + y * 7) % 19) > 11) {
                        ctx.fillStyle = cols[(x + y) % cols.length];
                        ctx.fillRect(x, y, 10, 6);
                    }
                }
            }
            addGrain(ctx, 0.04, 240);
        });
    }

    const bricks = (ctx, seed, cols, rows, pal, mortar, mw) => {
        const r = rngS(seed), bw = 128 / cols, bh = 128 / rows;
        ctx.fillStyle = mortar; ctx.fillRect(0, 0, 128, 128);
        for (let y = 0; y < rows; y++) for (let x = -1; x < cols; x++) {
            const ox = (y & 1) ? bw / 2 : 0; ctx.fillStyle = pal[(r() * pal.length) | 0];
            ctx.fillRect(x * bw + ox + mw / 2, y * bh + mw / 2, bw - mw, bh - mw);
            ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fillRect(x * bw + ox + mw / 2, y * bh + mw / 2, bw - mw, 2);
        }
    };
    const WORLD_TEX = {
        grass: makeTex('grass', ctx => {
            ctx.fillStyle = '#2e7d4f'; ctx.fillRect(0, 0, 128, 128);
            tiled(ctx, 11, r => {
                for (let i = 0; i < 26; i++) { ctx.globalAlpha = 0.5; ctx.fillStyle = ['#37935d', '#276b43', '#3fa56b', '#2b7a49'][i & 3]; ctx.beginPath(); ctx.arc(r() * 128, r() * 128, 7 + r() * 12, 0, 6.3); ctx.fill(); }
                ctx.globalAlpha = 1;
                for (let i = 0; i < 140; i++) { const x = r() * 128, y = r() * 128; ctx.strokeStyle = i % 3 ? '#4cbf7b' : '#1d5a38'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (r() - 0.5) * 3, y - 3 - r() * 4); ctx.stroke(); }
                for (let i = 0; i < 4; i++) { ctx.fillStyle = ['#fde68a', '#ffffff', '#f9a8d4', '#fde047'][i]; ctx.fillRect(r() * 126, r() * 126, 2, 2); }
            });
        }, 47),
        sand: makeTex('sand', ctx => {
            ctx.fillStyle = '#e0b86a'; ctx.fillRect(0, 0, 128, 128);
            for (let y = 0; y < 128; y += 11) { ctx.strokeStyle = (y / 11) & 1 ? '#cfa05a' : '#ebca86'; ctx.lineWidth = 2.4; ctx.beginPath(); for (let x = -4; x <= 132; x += 4) { const yy = y + Math.sin(x / 128 * 12.566 + y) * 3; x < 0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy); } ctx.stroke(); }
            addGrain(ctx, 0.07, 300);
        }, 20),
        snow: makeTex('snow', ctx => {
            ctx.fillStyle = '#ecf6ff'; ctx.fillRect(0, 0, 128, 128);
            tiled(ctx, 5, r => { for (let i = 0; i < 20; i++) { ctx.fillStyle = 'rgba(160,200,235,0.28)'; ctx.beginPath(); ctx.arc(r() * 128, r() * 128, 8 + r() * 12, 0, 6.3); ctx.fill(); } for (let i = 0; i < 40; i++) { ctx.fillStyle = i % 4 ? '#ffffff' : '#bfe3ff'; ctx.fillRect(r() * 126, r() * 126, 1.5, 1.5); } });
        }, 19),
        lava: makeTex('lava', ctx => {
            ctx.fillStyle = '#1a1311'; ctx.fillRect(0, 0, 128, 128);
            tiled(ctx, 9, r => {
                for (let i = 0; i < 24; i++) { ctx.fillStyle = '#2b201c'; ctx.beginPath(); ctx.arc(r() * 128, r() * 128, 6 + r() * 12, 0, 6.3); ctx.fill(); }
                for (let k = 0; k < 4; k++) { let x = r() * 128, y = r() * 128; const pts = [[x, y]]; for (let j = 0; j < 7; j++) { x += (r() - 0.5) * 36; y += (r() - 0.2) * 24; pts.push([x, y]); }
                    ctx.shadowColor = '#f97316'; ctx.shadowBlur = 8; ctx.strokeStyle = '#ea580c'; ctx.lineWidth = 4.5; ctx.beginPath(); pts.forEach((p, j) => j ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke();
                    ctx.shadowBlur = 0; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.5; ctx.stroke(); }
            });
        }, 12),
        hospital: makeTex('hospital', ctx => {
            for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { ctx.fillStyle = (x + y) & 1 ? '#d6e5ec' : '#e9f2f6'; ctx.fillRect(x * 32, y * 32, 32, 32); }
            ctx.strokeStyle = '#9fb4bf'; ctx.lineWidth = 1.6; for (let i = 0; i <= 128; i += 32) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 128); ctx.moveTo(0, i); ctx.lineTo(128, i); ctx.stroke(); }
            addGrain(ctx, 0.04, 160);
        }, 15, 64),
        stone: makeTex('stone', ctx => { bricks(ctx, 21, 2, 4, ['#4b5563', '#475569', '#52525b', '#3f4a5a'], '#1e293b', 3); addGrain(ctx, 0.05, 200); }, 2, 64),
        wood: makeTex('wood', ctx => {
            const r = rngS(7); ctx.fillStyle = '#6b3f17'; ctx.fillRect(0, 0, 128, 128);
            for (let i = 0; i < 8; i++) { ctx.fillStyle = ['#8a5524', '#7a481d', '#6f4119', '#865221'][(r() * 4) | 0]; ctx.fillRect(0, i * 16 + 1, 128, 14);
                for (let g = 0; g < 4; g++) { ctx.strokeStyle = 'rgba(40,20,5,0.33)'; ctx.lineWidth = 1; ctx.beginPath(); const y = i * 16 + 3 + g * 3.2; for (let x = 0; x <= 128; x += 8) { const yy = y + Math.sin(x / 128 * 6.283 + g + i) * 1.2; x ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy); } ctx.stroke(); }
                ctx.fillStyle = '#2b1606'; ctx.fillRect(4, i * 16 + 6, 2, 2); ctx.fillRect(122, i * 16 + 6, 2, 2); }
        }, 1, 64),
        roof: makeTex('roof', ctx => {
            const r = rngS(3); ctx.fillStyle = '#7f2a1d'; ctx.fillRect(0, 0, 128, 128);
            for (let y = 0; y < 8; y++) for (let x = -1; x < 8; x++) { const px = x * 16 + (y & 1 ? 8 : 0), py = y * 16; ctx.fillStyle = ['#b4402d', '#a73a28', '#bf4a35'][(r() * 3) | 0]; ctx.beginPath(); ctx.arc(px + 8, py + 4, 9, 0, Math.PI); ctx.lineTo(px - 1, py); ctx.lineTo(px + 17, py); ctx.fill(); }
        }, 1, 64),
        dstone: makeTex('dstone', ctx => {
            bricks(ctx, 5, 2, 4, ['#2a2220', '#312725', '#241d1b', '#2e2421'], '#120d0c', 3);
            const r = rngS(8); ctx.strokeStyle = '#ea580c'; ctx.lineWidth = 1.6; ctx.shadowColor = '#f97316'; ctx.shadowBlur = 5;
            for (let i = 0; i < 4; i++) { const y = ((r() * 4) | 0) * 32; ctx.beginPath(); ctx.moveTo(r() * 60, y); ctx.lineTo(60 + r() * 60, y); ctx.stroke(); }
        }, 1, 64),
        sstone: makeTex('sstone', ctx => { bricks(ctx, 13, 2, 4, ['#d8b574', '#d0ab68', '#dcbc7e', '#cba35f'], '#a9824a', 3); addGrain(ctx, 0.07, 240); }, 1, 64),
        ice: makeTex('ice', ctx => {
            const g = ctx.createLinearGradient(0, 0, 128, 128); g.addColorStop(0, '#c8ecfd'); g.addColorStop(1, '#9fd3f2'); ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
            const r = rngS(17); ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.3;
            for (let k = 0; k < 7; k++) { let x = r() * 128, y = r() * 128; ctx.beginPath(); ctx.moveTo(x, y); for (let j = 0; j < 5; j++) { x += (r() - 0.5) * 40; y += (r() - 0.5) * 40; ctx.lineTo(x, y); } ctx.stroke(); }
            addGrain(ctx, 0.06, 120);
        }, 1, 64),
        wall: makeTex('wall', ctx => { ctx.fillStyle = '#f1f5f9'; ctx.fillRect(0, 0, 128, 128); ctx.fillStyle = '#cbd5e1'; for (let y = 0; y < 128; y += 32) ctx.fillRect(0, y, 128, 2); ctx.fillRect(0, 0, 2, 128); ctx.fillRect(64, 0, 1.5, 128); addGrain(ctx, 0.035, 120); }, 1, 64),
        asphalt: makeTex('asphalt', ctx => { ctx.fillStyle = '#2f3540'; ctx.fillRect(0, 0, 128, 128); addGrain(ctx, 0.12, 420); ctx.fillStyle = 'rgba(250,204,21,0.45)'; ctx.fillRect(0, 62, 44, 4); }, 1, 64),
        metal: makeTex('metal', ctx => {
            ctx.fillStyle = '#2a2a30'; ctx.fillRect(0, 0, 128, 128); ctx.strokeStyle = '#3f3f46'; ctx.lineWidth = 3; ctx.strokeRect(2, 2, 124, 124); ctx.beginPath(); ctx.moveTo(64, 0); ctx.lineTo(64, 128); ctx.stroke();
            ctx.fillStyle = '#71717a'; [[8, 8], [120, 8], [8, 100], [120, 100], [60, 8], [68, 8]].forEach(p => ctx.fillRect(p[0], p[1], 3, 3));
            ctx.fillStyle = '#facc15'; for (let x = -16; x < 128; x += 24) { ctx.beginPath(); ctx.moveTo(x, 118); ctx.lineTo(x + 12, 118); ctx.lineTo(x + 20, 128); ctx.lineTo(x + 8, 128); ctx.fill(); }
            addGrain(ctx, 0.06, 140);
        }, 1, 64)
    };

    // =========================================================================
    // 3. 9 CHARACTERS & EXPANDED 6 POIs
    // =========================================================================
    const CHARACTERS = [
        { id: 'qais', nameAr: 'قيس تيكنو 👑', nameEn: 'QaisTechno', roleAr: 'المالك • OWNER', color: '#a855f7', colorHex: 0xa855f7, bodyHex: 0x0f0c1d, headHex: 0x09090b, hp: 130, speed: 15.8, weaponType: 'shotgun', ammo: 12, fireRate: 0.44, projColor: 0xc084fc, projDmg: 14, projSpeed: 74, skills: [{ key: 'LMB', name: 'شوتغن أسود', icon: '💥', cd: 0 }, { key: 'Q', name: 'دفع هوائي', icon: '🚀', cd: 8 }, { key: 'E', name: 'كرة غليتش', icon: '🟣', cd: 10 }, { key: 'R', name: 'شفاء كامل', icon: '💜', cd: 18 }] },
        { id: 'yousuf', nameAr: 'يوسف', nameEn: 'Yousuf', roleAr: 'يوتيوبر حصري', color: '#22c55e', colorHex: 0x22c55e, bodyHex: 0x16a34a, headHex: 0xf1c27d, hp: 110, speed: 15.2, weaponType: 'uzi', ammo: 45, fireRate: 0.09, projColor: 0x4ade80, projDmg: 11, projSpeed: 82, skills: [{ key: 'LMB', name: 'يوزي حصري', icon: '🔫', cd: 0 }, { key: '1', name: 'مطرقة x2', icon: '🔨', cd: 0.7 }, { key: 'Q', name: 'شفاء 3ث', icon: '💚', cd: 15 }, { key: 'E', name: 'دخان', icon: '☁️', cd: 12 }] },
        { id: 'flame', nameAr: 'نار', nameEn: 'FLAME', roleAr: 'هجومي • ناري', color: '#f97316', colorHex: 0xf97316, bodyHex: 0x292524, headHex: 0xfdba74, hp: 100, speed: 14.5, weaponType: 'rifle', ammo: 30, fireRate: 0.13, projColor: 0xff6b00, projDmg: 16, projSpeed: 78, skills: [{ key: 'LMB', name: 'بندقية النار', icon: '🔫', cd: 0 }, { key: '1', name: 'فأس النار', icon: '🪓', cd: 0.6 }, { key: 'Q', name: 'فخ النار', icon: '🔥', cd: 10 }, { key: 'E', name: 'مولوتوف', icon: '🍾', cd: 12 }] },
        { id: 'wind', nameAr: 'رياح', nameEn: 'WIND', roleAr: 'سريع • تحرك', color: '#6366f1', colorHex: 0x6366f1, bodyHex: 0x111827, headHex: 0xfed7aa, hp: 95, speed: 17.5, weaponType: 'pistol', ammo: 24, fireRate: 0.15, projColor: 0x818cf8, projDmg: 15, projSpeed: 84, skills: [{ key: 'LMB', name: 'مسدس رياح', icon: '💨', cd: 0 }, { key: '1', name: 'خنجر رياح', icon: '🗡️', cd: 0.45 }, { key: 'Q', name: 'دوامة', icon: '🌀', cd: 9 }, { key: 'E', name: 'إعصار', icon: '🌪️', cd: 14 }] },
        { id: 'thunder', nameAr: 'رعد', nameEn: 'THUNDER', roleAr: 'كهربائي • صاعق', color: '#eab308', colorHex: 0xeab308, bodyHex: 0x18181b, headHex: 0xfdba74, hp: 100, speed: 15.0, weaponType: 'pistol', ammo: 20, fireRate: 0.18, projColor: 0xfde047, projDmg: 20, projSpeed: 92, skills: [{ key: 'LMB', name: 'مسدس برق', icon: '⚡', cd: 0 }, { key: '1', name: 'سيف رعد', icon: '⚔️', cd: 0.55 }, { key: 'Q', name: 'صاعقة', icon: '🌩️', cd: 10 }, { key: 'E', name: 'صعق', icon: '💣', cd: 12 }] },
        { id: 'support', nameAr: 'دعم', nameEn: 'SUPPORT', roleAr: 'معالج • خط أمامي', color: '#4ade80', colorHex: 0x4ade80, bodyHex: 0x451a1a, headHex: 0xfdba74, hp: 115, speed: 13.8, weaponType: 'pistol', ammo: 22, fireRate: 0.2, projColor: 0x4ade80, projDmg: 16, projSpeed: 74, skills: [{ key: 'LMB', name: 'مسدس دعم', icon: '🔫', cd: 0 }, { key: 'Q', name: 'شفاء +40', icon: '➕', cd: 8 }, { key: 'E', name: 'شفاء كامل', icon: '💚', cd: 15 }, { key: 'R', name: 'قنبلة شفاء', icon: '🧪', cd: 15 }] },
        { id: 'rocks', nameAr: 'صخور', nameEn: 'ROCKS', roleAr: 'تانك • قناص', color: '#d97706', colorHex: 0xd97706, bodyHex: 0x451a03, headHex: 0xa16207, hp: 160, speed: 12.6, weaponType: 'sniper', ammo: 12, fireRate: 0.38, projColor: 0xd97706, projDmg: 32, projSpeed: 105, skills: [{ key: 'LMB', name: 'قناصة صخر', icon: '🎯', cd: 0 }, { key: '1', name: 'شوريكين', icon: '🪨', cd: 0.9 }, { key: 'Q', name: 'قبضة صخر', icon: '✊', cd: 15 }, { key: 'E', name: 'قلب صخر', icon: '🤎', cd: 15 }] },
        { id: 'ice', nameAr: 'جليد', nameEn: 'ICE', roleAr: 'قناص • تجميد', color: '#38bdf8', colorHex: 0x38bdf8, bodyHex: 0x0f172a, headHex: 0xfdba74, hp: 100, speed: 14.2, weaponType: 'sniper', ammo: 8, fireRate: 0.52, projColor: 0x38bdf8, projDmg: 48, projSpeed: 128, skills: [{ key: 'LMB', name: 'قناصة جليد', icon: '❄️', cd: 0 }, { key: '1', name: 'خنجر جليد', icon: '🗡️', cd: 0.5 }, { key: 'Q', name: 'تجميد', icon: '🔮', cd: 11 }, { key: 'E', name: 'أشواك', icon: '🧊', cd: 15 }] },
        { id: 'null', nameAr: 'نل (غليتش)', nameEn: 'NULL', roleAr: 'خطأ برمجي', color: '#c084fc', colorHex: 0xc084fc, bodyHex: 0x09090b, headHex: 0x050507, hp: 100, speed: 15.8, weaponType: 'sword', ammo: 99, fireRate: 0.4, projColor: 0xc084fc, projDmg: 75, projSpeed: 65, skills: [{ key: 'LMB', name: 'سيف النهاية', icon: '👾', cd: 0 }, { key: 'Q', name: 'شفاء 1ث', icon: '💔', cd: 30 }, { key: 'E', name: 'قنبلة غليتش', icon: '🟪', cd: 12 }, { key: 'R', name: 'مطرقة', icon: '🔨', cd: 18 }] }
    ];

    let ISLAND_RADIUS = 300; let PLAY_R = 300;
    const POIS = [
        { nameAr: 'شجرة الأصل', nameEn: 'Origin Tree', x: 0, z: 0, color: '#22c55e' },
        { nameAr: 'قلعة الجليد', nameEn: 'Ice Castle', x: -165, z: -150, color: '#38bdf8' },
        { nameAr: 'المستشفى', nameEn: 'Hospital', x: 165, z: -140, color: '#ef4444' },
        { nameAr: 'الصحراء', nameEn: 'Desert', x: -170, z: 135, color: '#f59e0b' },
        { nameAr: 'بيت النار', nameEn: 'Flame House', x: 5, z: 185, color: '#f97316' },
        { nameAr: 'منطقة الرعد', nameEn: 'Thunder Zone', x: 172, z: 130, color: '#a855f7' }
    ];

    const GAME_MODES = ['FREE FOR ALL', '1 VS 1', '2 VS 2', 'BATTLE ROYALE'], MODE_KEYS = ['ffa', '1v1', '2v2', 'br'];
    let modeIdx = 0;
    let selectedChar = CHARACTERS[0];
    let gfxLevel = 'low';
    let gameState = 'lobby';
    let isScoped = false;

    // =========================================================================
    // 4. THREE.JS DUAL-SCENE SETUP & LUX-LITE CHARACTERS
    // =========================================================================
    let renderer, lobbyScene, lobbyCamera, gameScene, gameCamera;
    let lobbyCenterHero = null, lobbyLeftHero = null, lobbyRightHero = null;
    let weaponGroup = null, enemies = [], projectiles = [], effects = [], obstacles = [];
    let clock = new THREE.Clock();
    const SHARED_BOX = new THREE.BoxGeometry(1, 1, 1);

    const player = {
        pos: new THREE.Vector3(0, 2.2, 22), vel: new THREE.Vector3(),
        yaw: 0, pitch: 0, hp: 130, maxHp: 130, ammo: 12, maxAmmo: 12,
        reloading: false, grounded: true, kills: 0, fireCd: 0,
        skillCd: [0, 0, 0, 0], recoil: 0, swing: 0, bob: 0
    };
    const keys = {};

    // Adaptive resolution: each level has a min/max render scale; the game lowers it on slow
    // devices and raises it back slowly when FPS is stable. No shadows, no antialias.
    const GFX = { low: { min: 0.5, max: 0.85, start: 0.7 }, med: { min: 0.6, max: 1.0, start: 0.85 }, high: { min: 0.75, max: 1.5, start: 1.0 } };
    let resScale = 0.85, upStreak = 0, fpsSamples = 0;
    function applyRes() {
        renderer.setPixelRatio(resScale);
        renderer.setSize(window.innerWidth, window.innerHeight, false);
    }
    function autoScale(fps) {
        if (++fpsSamples < 5) return;
        const g = GFX[gfxLevel];
        const mx = gfxLevel === 'high' ? Math.min(g.max, window.devicePixelRatio || 1) : g.max;
        if (fps < 45) {
            upStreak = 0;
            if (resScale > g.min + 0.01) { resScale = Math.max(g.min, +(resScale - 0.1).toFixed(2)); applyRes(); }
        } else if (fps >= 58) {
            if (++upStreak >= 8 && resScale < mx - 0.01) { resScale = Math.min(mx, +(resScale + 0.05).toFixed(2)); applyRes(); upStreak = 0; }
        } else upStreak = 0;
    }
    function applyGraphics(level) {
        gfxLevel = level;
        resScale = GFX[level].start; fpsSamples = 0; upStreak = 0;
        applyRes();
        renderer.shadowMap.enabled = false;
        document.getElementById('lobby-gfx-badge').textContent = level === 'low' ? 'LOW • AUTO' : level === 'med' ? 'MEDIUM • AUTO' : 'HIGH • AUTO';
        document.querySelectorAll('.gfx-btn').forEach(b => {
            b.className = b.dataset.gfx === level ? 'gfx-btn py-2.5 rounded-xl font-black text-xs bg-emerald-500 text-slate-950' : 'gfx-btn py-2.5 rounded-xl font-black text-xs bg-slate-800 text-white';
        });
    }

    const CG = { head: new THREE.SphereGeometry(0.5, 10, 8), torso: new THREE.CylinderGeometry(0.58, 0.44, 1.35, 10), limb: new THREE.CylinderGeometry(0.17, 0.13, 1, 7).translate(0, -0.5, 0), ball: new THREE.SphereGeometry(1, 8, 6), cone: new THREE.ConeGeometry(1, 1, 6).translate(0, 0.5, 0), box: new THREE.BoxGeometry(1, 1, 1), ring: new THREE.RingGeometry(0.5, 0.65, 20), cape: new THREE.CylinderGeometry(0.5, 0.95, 1.9, 10, 1, true), plate: new THREE.CylinderGeometry(0.595, 0.46, 1.25, 10, 1, true, -0.85, 1.7) };
    const PLATE = {}; const plateMat = id => PLATE[id] || (PLATE[id] = new THREE.MeshLambertMaterial({ map: createSkinTexture(id) }));
    const SKIN_CACHE = {};
function outfitTex(id, base) {
    if (SKIN_CACHE[id]) return SKIN_CACHE[id];
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const g = cv.getContext('2d');
    const R = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    const poly = (c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.fill(); };
    R('#' + base.toString(16).padStart(6, '0'), 0, 0, 64, 64);
    for (let i = 0; i < 110; i++) R(i % 2 ? '#ffffff0d' : '#00000026', (Math.random() * 16 | 0) * 4, (Math.random() * 16 | 0) * 4, 4, 4);
    if (id === 'flame') { g.strokeStyle = '#ef2b12'; g.lineWidth = 8; g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 64); g.moveTo(64, 0); g.lineTo(0, 64); g.stroke(); }
    else if (id === 'qais') { poly('#fff', [[20, 0], [44, 0], [32, 34]]); poly('#111', [[29, 2], [35, 2], [38, 30], [32, 40], [26, 30]]); R('#a855f7', 8, 48, 6, 3); }
    else if (id === 'wind' || id === 'ice') { R(id === 'ice' ? '#6b7280' : '#f1f5f9', 23, 0, 18, 46); poly('#05060a', [[16, 0], [26, 0], [26, 64], [16, 64]]); poly('#05060a', [[38, 0], [48, 0], [48, 64], [38, 64]]); R('#1f2937', 0, 50, 64, 6); }
    else if (id === 'thunder') poly('#fde047', [[36, 4], [16, 36], [30, 36], [24, 60], [50, 24], [36, 24], [46, 4]]);
    else if (id === 'support') [[12, 10], [40, 10], [26, 28], [12, 46], [40, 46]].forEach(([x, y]) => { R('#dc2626', x + 4, y, 5, 13); R('#dc2626', x, y + 4, 13, 5); });
    else if (id === 'yousuf') { g.fillStyle = '#fff'; [[32, 42, 13], [32, 22, 9]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }); R('#111', 27, 19, 3, 3); R('#111', 34, 19, 3, 3); poly('#f97316', [[32, 23], [41, 26], [32, 26]]); R('#111', 23, 29, 18, 4); [37, 44, 50].forEach(y => R('#111', 30, y, 4, 4)); }
    else if (id === 'null') for (let i = 0; i < 26; i++) R(i % 2 ? '#22d3ee' : '#c026d3', Math.random() * 60 | 0, Math.random() * 60 | 0, 4 + Math.random() * 10 | 0, 4);
    else if (id === 'rocks') for (let i = 0; i < 22; i++) R(i % 2 ? '#b45309' : '#451a03', (Math.random() * 7 | 0) * 9, (Math.random() * 7 | 0) * 9, 9, 8);
    const t = new THREE.CanvasTexture(cv); t.magFilter = THREE.NearestFilter;
    return (SKIN_CACHE[id] = t);
}
const CHAR_GEO = { box: new THREE.BoxGeometry(1, 1, 1), spike: new THREE.ConeGeometry(0.5, 1, 4).translate(0, 0.5, 0), disc: new THREE.CircleGeometry(0.85, 16).rotateX(-Math.PI / 2) };
function createBlockyCharacterMesh(char) {
    const id = char.id, g = new THREE.Group(), T = new THREE.Group(); g.add(T);
    const M = c => new THREE.MeshLambertMaterial({ color: c }), B = c => new THREE.MeshBasicMaterial({ color: c });
    const skin = M(char.headHex), body = M(char.bodyHex), glow = B(char.colorHex), dark = M(0x111318), white = M(0xf1f5f9);
    const outfit = new THREE.MeshLambertMaterial({ map: outfitTex(id, char.bodyHex) });
    const P = (mat, x, y, z, sx, sy, sz, p = T, geo = CHAR_GEO.box) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); p.add(m); return m; };
    const spike = (mat, x, y, z, w, h, tilt, p = T) => { const m = P(mat, x, y, z, w, h, w, p, CHAR_GEO.spike); m.rotation.z = tilt; return m; };
    P(new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35 }), 0, 0.03, 0, 1, 1, 1, g, CHAR_GEO.disc);
    P(outfit, 0, 1.62, 0, 1.02, 1.22, 0.56);
    P(dark, 0, 1.04, 0, 1.06, 0.14, 0.6); P(glow, 0, 1.04, 0.31, 0.2, 0.12, 0.03);
    P(skin, 0, 2.7, 0, 0.82, 0.82, 0.82);
    const arm = x => { const q = new THREE.Group(); q.position.set(x, 2.14, 0); T.add(q); P(outfit, 0, -0.32, 0, 0.36, 0.72, 0.4, q); P(dark, 0, -0.72, 0, 0.39, 0.12, 0.43, q); P(id === 'yousuf' ? white : skin, 0, -0.96, 0, 0.32, 0.34, 0.36, q); return q; };
    const leg = x => { const q = new THREE.Group(); q.position.set(x, 1.0, 0); g.add(q); P(id === 'flame' || id === 'thunder' ? outfit : dark, 0, -0.4, 0, 0.44, 0.8, 0.46, q); P(id === 'yousuf' ? M(0x16a34a) : body, 0, -0.86, 0.05, 0.48, 0.26, 0.58, q); P(glow, 0, -0.98, 0.05, 0.5, 0.05, 0.6, q); return q; };
    const armL = arm(-0.72), armR = arm(0.72), legL = leg(-0.26), legR = leg(0.26);
    if (!['qais', 'yousuf', 'null'].includes(id)) [-0.18, 0.18].forEach(x => { P(white, x, 2.74, 0.415, 0.16, 0.11, 0.02); P(dark, x, 2.74, 0.43, 0.08, 0.11, 0.02); });
    const sides = f => [-1, 1].forEach(f);
    const coat = c => { P(c, 0, 0.98, -0.31, 1.04, 0.9, 0.08); sides(k => P(c, k * 0.5, 0.98, -0.04, 0.08, 0.9, 0.54)); };
    const hair = c => { P(c, 0, 3.14, -0.02, 0.9, 0.16, 0.9); P(c, 0, 2.82, -0.43, 0.9, 0.6, 0.08); for (let i = 0; i < 7; i++) spike(c, -0.36 + i * 0.12, 3.18, (i % 3 - 1) * 0.2, 0.24, 0.3, (3 - i) * 0.18); };
    const pads = (mat, n, h) => sides(k => { P(dark, k * 0.72, 2.26, 0, 0.52, 0.2, 0.56); for (let i = 0; i < n; i++) spike(mat, k * (0.6 + i * 0.13), 2.32, (i % 2 - 0.5) * 0.24, 0.24, h - i * 0.08, -k * (0.2 + i * 0.3)); });
    if (id === 'qais') { sides(k => spike(dark, k * 0.45, 2.15, -0.15, 0.32, 0.85, -k * 0.45)); P(glow, 0, 3.55, 0, 0.5, 0.1, 0.1); sides(k => spike(glow, k * 0.2, 3.55, 0, 0.18, 0.3, 0)); spike(glow, 0, 3.6, 0, 0.18, 0.36, 0); }
    else if (id === 'yousuf') { P(body, 0, 2.75, -0.45, 0.98, 0.98, 0.14); P(body, 0, 3.17, -0.06, 0.98, 0.12, 0.8); sides(k => { P(body, k * 0.47, 2.72, -0.06, 0.1, 0.92, 0.8); P(white, k * 0.13, 2.05, 0.31, 0.05, 0.36, 0.03); }); }
    else if (id === 'flame') { pads(B(0xff5a1f), 3, 0.7); sides(k => [0, 1, 2].forEach(i => spike(B(i % 2 ? 0xfacc15 : 0xef4444), k * 0.3, -0.95 + i * 0.05, (i - 1) * 0.2, 0.2, 0.45, 0, k < 0 ? legL : legR))); }
    else if (id === 'wind') { hair(dark); coat(dark); [1.1, 1.9].forEach((y, i) => { const r = P(glow, 0, y, 0, 1, 1, 1, T, new THREE.TorusGeometry(0.85, 0.045, 4, 20, 4.6)); r.rotation.set(Math.PI / 2 + 0.25, 0, i * 3); }); }
    else if (id === 'thunder') { pads(B(0xfde047), 3, 0.75); sides(k => P(B(0xfde047), 0, -0.55, 0, 0.4, 0.1, 0.44, k < 0 ? armL : armR)); }
    else if (id === 'ice') { coat(body); pads(B(0x60a5fa), 4, 0.8); spike(B(0xbae6fd), 0, 3.12, 0, 0.2, 0.4, 0); }
    else if (id === 'support') { const green = B(0x4ade80); P(green, 0, 3.55, 0, 0.42, 0.13, 0.13); P(green, 0, 3.55, 0, 0.13, 0.42, 0.13); P(dark, 0, 1.7, -0.45, 0.7, 0.8, 0.34); P(green, 0, 1.7, -0.63, 0.12, 0.4, 0.02); P(green, 0, 1.7, -0.63, 0.4, 0.12, 0.02); }
    else if (id === 'rocks') { g.scale.setScalar(1.12); const a = M(0x92400e), b = M(0x57290a); sides(k => { P(a, k * 0.82, 2.3, 0, 0.66, 0.52, 0.7).rotation.z = k * 0.3; P(b, 0, -0.98, 0, 0.62, 0.56, 0.66, k < 0 ? armL : armR); }); P(b, 0, 1.9, 0.3, 0.6, 0.45, 0.12); }
    else if (id === 'null') [[-0.9, 3.0, 0.3, 0x22d3ee], [0.95, 2.4, -0.3, 0xc084fc], [0.5, 3.4, 0.4, 0x22d3ee], [-0.8, 1.4, -0.2, 0xc084fc], [0.85, 1.0, 0.3, 0x22d3ee], [-0.55, 0.5, 0.4, 0xc084fc]].forEach(a => P(B(a[3]), a[0], a[1], a[2], 0.18, 0.18, 0.18));
    const W = char.weaponType, len = W === 'sniper' ? 1.6 : W === 'sword' ? 1.3 : 1.0;
    if (W === 'sword') { P(white, 0.72, 1.9, 1.15, 0.07, 0.2, len); P(dark, 0.72, 1.9, 0.48, 0.34, 0.34, 0.1); }
    else { P(dark, 0.72, 1.9, 0.35 + len / 2, 0.2, 0.26, len); P(glow, 0.72, 2.05, 0.35 + len / 2, 0.22, 0.05, len * 0.7); P(dark, 0.72, 1.68, 0.55, 0.14, 0.3, 0.18); if (W === 'sniper') P(glow, 0.72, 2.16, 0.85, 0.12, 0.12, 0.4); }
    g.userData = { legL, legR, armL, armR, torso: T, ph: 0, air: false, lt: 0 };
    return g;
}
    function animateChar(g, dt, sp, air) {
        const u = g.userData; if (!u.legL) return;
        if (air) {
            u.air = true; u.legL.rotation.x = -0.9; u.legR.rotation.x = 0.35; u.armL.rotation.x = -2.5; u.armR.rotation.x = -1.9; u.torso.rotation.x = -0.12; g.scale.y = 1.04;
        } else {
            if (u.air) { u.air = false; u.lt = 0.14; }
            const mv = sp > 0; u.ph += dt * (mv ? 5 + sp * 6 : 1.5);
            const sw = Math.sin(u.ph) * 0.8 * Math.min(1, sp);
            u.legL.rotation.x = sw; u.legR.rotation.x = -sw; u.armL.rotation.x = -sw * 0.8; u.armR.rotation.x = -1.3 + Math.sin(u.ph * 2) * 0.03;
            u.torso.rotation.x = mv ? 0.08 : 0; u.torso.position.y = mv ? Math.abs(Math.sin(u.ph)) * 0.09 : Math.sin(u.ph) * 0.02;
            if (u.lt > 0) { u.lt -= dt; g.scale.y = 0.88 + (0.14 - u.lt) / 0.14 * 0.12; } else g.scale.y = 1;
        }
    }
    let bolts = [], tw = 0, tp = false, playerBody = null;
    // Hit zones: 2 = head (x2), 1 = torso (x1), 3 = arm (x0.8, hurts aim), 4 = leg (x0.7, slows)
    const ZM = { 2: 2, 1: 1, 3: 0.8, 4: 0.7 }, ZP = { 0: 0, 4: 1, 3: 2, 1: 3, 2: 4 };
    function zoneAt(e, x, y, z) {
        const f = e.mesh.position, dx = x - f.x, dz = z - f.z, dy = y - f.y;
        if (dx * dx + (dy - 2.85) * (dy - 2.85) + dz * dz < 0.72) return 2;
        if (dx * dx + dz * dz < 1.3 && dy > -0.3 && dy < 2.4) {
            if (dy < 1.0) return 4;
            const r = e.mesh.rotation.y, lx = dx * Math.cos(r) - dz * Math.sin(r);
            return Math.abs(lx) > 0.62 ? 3 : 1;
        }
        return 0;
    }
    function hitZone(e, p, dt) {
        let best = 0;
        for (const t of [0, 0.5, 1]) { const q = p.mesh.position, k = zoneAt(e, q.x - p.vel.x * dt * t, q.y - p.vel.y * dt * t, q.z - p.vel.z * dt * t); if (ZP[k] > ZP[best]) best = k; if (best === 2) break; }
        return best;
    }
    let hsT = 0;
    function showHS(zone) { const h = $id('bc-hs'); h.textContent = zone === 2 ? '🎯 HEADSHOT' : zone === 3 ? '💪 ARM SHOT' : '🦵 LEG SHOT'; h.style.color = zone === 2 ? '#f87171' : zone === 3 ? '#fb923c' : '#facc15'; h.classList.remove('hidden'); clearTimeout(hsT); hsT = setTimeout(() => h.classList.add('hidden'), 650); }

    // =========================================================================
    // GAME MODES: FFA / 1v1 / 2v2 / Battle Royale (drop + storm), login
    // =========================================================================
    let MODE = 'ffa', bountyOn = true, teamScore = [0, 0], matchT = 0, arenaRing = null;
    const STORM = { on: false, t: 0, R: 300, mesh: null }, ZERO = new THREE.Vector3();
    const teamOf = o => (o === 'player' || (o && o.isPlayer)) ? 0 : (o && o.team !== undefined ? o.team : -1);
    function setupMode() {
        PLAY_R = (MODE === '1v1' || MODE === '2v2') ? 95 : ISLAND_RADIUS;
        if (arenaRing) arenaRing.visible = PLAY_R < ISLAND_RADIUS;
        STORM.on = MODE === 'br'; STORM.t = 0; STORM.R = 450; if (STORM.mesh) { STORM.mesh.visible = STORM.on; STORM.mesh.scale.set(1, 1, 1); }
        teamScore = [0, 0]; matchT = 0; bountyOn = MODE === 'ffa'; player.drop = false;
        const R = Math.random;
        if (MODE === '1v1' || MODE === '2v2') {
            player.pos.set(60, 2.2, 0);
            let ai = 0, ei = 0;
            enemies.forEach(e => { if (e.team === 0) { e.mesh.position.set(55, 0, 8 + ai++ * 6); } else { e.mesh.position.set(-62, 0, -6 + ei++ * 12); } e.drop = false; resolveCollision(e.mesh.position, 0.9); });
            resolveCollision(player.pos, 0.9); player.yaw = Math.PI / 2;
        } else if (MODE === 'br') {
            player.drop = true; player.dropY = 260; player.pos.set((R() - 0.5) * 160, 260, (R() - 0.5) * 160); player.pitch = -0.7; player.vel.set(0, 0, 0);
            enemies.forEach(e => { const a = R() * 6.283, r = 40 + R() * 200; e.drop = true; e.y = 150 + R() * 110; e.mesh.position.set(Math.cos(a) * r, e.y, Math.sin(a) * r); e.chute.visible = true; });
        } else enemies.forEach(e => { e.drop = false; });
    }
    function tickMode(dt) {
        if (gameState !== 'playing') return;
        matchT += dt;
        if (MODE === 'br') {
            if (player.drop) {
                const fall = player.pos.y > 90 ? 40 : 11;
                player.dropY -= fall * dt; player.pos.y = player.dropY; player.vel.y = 0;
                if (player.dropY <= 2.2) { player.drop = false; player.pos.y = 2.2; banner('هبطت! 🪂', '#22c55e', 'ابحث عن خصم'); }
            }
            STORM.t += dt;
            const R = Math.max(30, 450 - Math.max(0, STORM.t - 30) * 3.6); STORM.R = R;
            if (STORM.mesh) STORM.mesh.scale.set(R / 300, 1, R / 300);
            const dps = 2.5 + STORM.t / 50;
            if (!player.drop && !player.dead && Math.hypot(player.pos.x, player.pos.z) > R) { player.hp = Math.max(0, player.hp - dps * dt); if (player.hp <= 0) killPlayer(null); }
            enemies.forEach(e => {
                if (!e.alive || e.drop) return;
                if (Math.hypot(e.mesh.position.x, e.mesh.position.z) > R) { e.hp -= dps * dt; updateHPBarSprite(e.hpObj, Math.max(0, e.hp / e.maxHp), e.char.color); if (e.hp <= 0) { e.alive = false; e.mesh.visible = false; e.rt = 3; onKill(e, null); updateHUD(); } }
            });
            if (!player.drop && matchT > 5 && enemies.every(e => !e.alive) && !player.dead) endGame(true);
        }
    }
    function modeHUD() {
        if (MODE === 'ffa') return;
        let t = '', b = 0;
        const alive = enemies.filter(e => e.alive).length + (player.dead ? 0 : 1);
        if (MODE === '1v1') { const en = enemies[0] || (window.bcRival && window.bcRival()) || { tk: 0, name: 'الخصم' }; t = 'أنت ' + player.kills + ' — ' + en.tk + ' ' + (en.name || en.char.nameEn) + '  (أول إلى 10)'; b = Math.max(player.kills, en.tk) * 10; }
        else if (MODE === '2v2') { t = 'فريقك ' + teamScore[0] + ' — ' + teamScore[1] + ' الخصم  (أول إلى 12)'; b = Math.max(teamScore[0], teamScore[1]) / 12 * 100; }
        else { t = player.drop ? '🪂 اهبط! WASD للتوجيه • ارتفاع ' + Math.round(player.pos.y) : '🪂 أحياء: ' + alive + ' • العاصفة: ' + Math.round(STORM.R) + 'م'; b = (1 - STORM.R / 300) * 100; }
        $id('bc-bounty-txt').textContent = t; $id('bc-bounty-bar').style.width = Math.min(100, b) + '%'; $id('bc-bounty').style.borderColor = '#a855f7'; $id('hud-alive').textContent = alive;
    }
    function initLogin() {
        const inp = $id('login-name'); try { inp.value = localStorage.getItem('bc_name') || ''; } catch (_) {}
        const go = n => {
            PL.name = (n || '').trim().slice(0, 14) || ('Guest' + (100 + Math.floor(Math.random() * 900)));
            try { localStorage.setItem('bc_name', PL.name); } catch (_) {}
            $id('lobby-player-name').textContent = PL.name; $id('login-screen').classList.add('hidden'); SFX.tone(600, 900, 0.08);
        };
        $id('login-btn').onclick = () => go(inp.value); $id('guest-btn').onclick = () => go('');
        inp.addEventListener('keydown', ev => { if (ev.key === 'Enter') go(inp.value); ev.stopPropagation(); });
    }
    function tickWorld(dt) { tw -= dt; if (tw <= 0) { tw = 0.12 + Math.random() * 0.4; bolts.forEach(b => b.visible = Math.random() < 0.35); } }

    function createHPBarSprite() {
        const canvas = document.createElement('canvas');
        canvas.width = 128; canvas.height = 18;
        const tex = new THREE.CanvasTexture(canvas);
        const mat = new THREE.SpriteMaterial({ map: tex, transparent: true });
        const sprite = new THREE.Sprite(mat);
        sprite.scale.set(2.4, 0.34, 1);
        sprite.position.y = 3.85;
        return { sprite, canvas, tex };
    }

    function updateHPBarSprite(hpObj, ratio, color = '#22c55e') {
        const ctx = hpObj.canvas.getContext('2d');
        ctx.clearRect(0, 0, 128, 18);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.fillRect(0, 0, 128, 18);
        ctx.fillStyle = ratio > 0.5 ? color : ratio > 0.25 ? '#f59e0b' : '#ef4444';
        ctx.fillRect(3, 3, Math.max(0, Math.round(122 * ratio)), 12);
        ctx.strokeStyle = 'rgba(255,255,255,0.5)';
        ctx.lineWidth = 2;
        ctx.strokeRect(1, 1, 126, 16);
        hpObj.tex.needsUpdate = true;
    }

    function buildCrystalCaveLobby() {
        lobbyScene = new THREE.Scene();
        lobbyScene.background = new THREE.Color(0x1a0b2e);
        lobbyScene.fog = new THREE.FogExp2(0x2e1065, 0.03);

        lobbyCamera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 100);
        lobbyCamera.position.set(0, 2.8, 9.2);
        lobbyCamera.lookAt(0, 1.7, 0);

        lobbyScene.add(new THREE.HemisphereLight(0xd8b4fe, 0x1e1b4b, 1.2));
        const pLight = new THREE.PointLight(0xc084fc, 1.6, 28);
        pLight.position.set(0, 6, 4);
        lobbyScene.add(pLight);

        const floor = new THREE.Mesh(new THREE.CircleGeometry(22, 24), new THREE.MeshLambertMaterial({ color: 0x3b1e6d }));
        floor.rotation.x = -Math.PI / 2;
        lobbyScene.add(floor);

        const pedMat = new THREE.MeshLambertMaterial({ color: 0x2e1065 });
        const ringMat = new THREE.MeshBasicMaterial({ color: 0xc084fc });
        [[0, 0, 1.8], [-3.4, -1.2, 1.45], [3.4, -1.2, 1.45]].forEach(([x, z, r]) => {
            const base = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.15, 0.35, 20), pedMat);
            base.position.set(x, 0.17, z);
            const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.06, 6, 24), ringMat);
            ring.rotation.x = Math.PI / 2; ring.position.set(x, 0.35, z);
            lobbyScene.add(base, ring);
        });

        const crysGeo = new THREE.OctahedronGeometry(1, 0);
        const crysMats = [
            new THREE.MeshLambertMaterial({ color: 0xa855f7, emissive: 0x6b21a8, emissiveIntensity: 0.65 }),
            new THREE.MeshLambertMaterial({ color: 0xc084fc, emissive: 0x7e22ce, emissiveIntensity: 0.55 })
        ];
        [[-7, 1, -4, 3.2], [-5.5, 0.5, -5.5, 2.4], [7, 1, -4, 3.2], [5.5, 0.5, -5.5, 2.4], [-3, 3.5, -8, 3.8], [3, 3.5, -8, 3.8], [0, 4.5, -9, 4.2]].forEach(([x, y, z, s], i) => {
            const c = new THREE.Mesh(crysGeo, crysMats[i % 2]);
            c.position.set(x, y, z); c.scale.set(s * 0.45, s, s * 0.45);
            c.rotation.z = (i % 2 === 0 ? 0.2 : -0.2);
            lobbyScene.add(c);
        });

        lobbyLeftHero = createBlockyCharacterMesh(CHARACTERS[1]);
        lobbyLeftHero.position.set(-3.4, 0.35, -1.2); lobbyLeftHero.rotation.y = 0.28;
        lobbyScene.add(lobbyLeftHero);
        updateLobbyCenterHero();
    }

    function updateLobbyCenterHero() {
        if (lobbyCenterHero) lobbyScene.remove(lobbyCenterHero);
        lobbyCenterHero = createBlockyCharacterMesh(selectedChar);
        lobbyCenterHero.position.set(0, 0.35, 0);
        lobbyScene.add(lobbyCenterHero);
        document.getElementById('lobby-center-name').textContent = selectedChar.nameEn;
        document.getElementById('lobby-center-badge').textContent = selectedChar.id === 'qais' ? 'OWNER • LVL 20' : `${selectedChar.nameAr} • LVL 20`;
    }

    function buildBattleMap() {
        obstacles = [];
        gameScene = new THREE.Scene();
        {
            const c = document.createElement('canvas'); c.width = 4; c.height = 128;
            const x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 128);
            gr.addColorStop(0, '#0a1330'); gr.addColorStop(0.55, '#1f4272'); gr.addColorStop(1, '#3b6a9a');
            x.fillStyle = gr; x.fillRect(0, 0, 4, 128);
            gameScene.background = new THREE.CanvasTexture(c);
        }
        gameScene.fog = new THREE.FogExp2(0x2a4f7c, 0.0042);

        gameCamera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.3, 430);
        gameScene.add(gameCamera);

        gameScene.add(new THREE.HemisphereLight(0xcbe8ff, 0x1e293b, 1.08));
        const sun = new THREE.DirectionalLight(0xfff4d6, 0.95);
        sun.position.set(80, 140, 60);
        gameScene.add(sun);

        const ocean = new THREE.Mesh(new THREE.CircleGeometry(520, 28), new THREE.MeshLambertMaterial({ color: 0x0b7fa8 }));
        ocean.rotation.x = -Math.PI / 2; ocean.position.y = -1.2;
        gameScene.add(ocean);

        const island = new THREE.Mesh(new THREE.CylinderGeometry(ISLAND_RADIUS, ISLAND_RADIUS + 6, 2.4, 48), new THREE.MeshLambertMaterial({ map: WORLD_TEX.grass }));
        island.position.y = -1.2;
        gameScene.add(island);

        const foam = new THREE.Mesh(new THREE.RingGeometry(ISLAND_RADIUS + 5, ISLAND_RADIUS + 16, 40), new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.28 }));
        foam.rotation.x = -Math.PI / 2; foam.position.y = -1.1; gameScene.add(foam);
        // Glowing island border ring (luxury visual cue, zero FPS cost)
        const borderRing = new THREE.Mesh(new THREE.RingGeometry(ISLAND_RADIUS - 1.2, ISLAND_RADIUS, 48), new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.45 }));
        borderRing.rotation.x = -Math.PI / 2; borderRing.position.y = 0.08;
        gameScene.add(borderRing);

        const addDisc = (x, z, r, mat, ringColor) => {
            const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 1.5, 0.2, 20), mat);
            m.position.set(x, 0.05, z); gameScene.add(m);
            if (ringColor) {
                const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.6, r + 0.2, 28), new THREE.MeshBasicMaterial({ color: ringColor, side: THREE.DoubleSide, transparent: true, opacity: 0.4 }));
                ring.rotation.x = -Math.PI / 2; ring.position.set(x, 0.16, z); gameScene.add(ring);
            }
        };
        addDisc(-165, -150, 66, new THREE.MeshLambertMaterial({ map: WORLD_TEX.snow }), 0x38bdf8);
        addDisc(165, -140, 62, new THREE.MeshLambertMaterial({ map: WORLD_TEX.hospital }), 0xef4444);
        addDisc(-170, 135, 70, new THREE.MeshLambertMaterial({ map: WORLD_TEX.sand }), 0xf59e0b);
        addDisc(5, 185, 58, new THREE.MeshLambertMaterial({ map: WORLD_TEX.lava }), 0xf97316);
        addDisc(172, 130, 60, new THREE.MeshLambertMaterial({ color: 0x2e1065 }), 0xa855f7);

        const MAT_CACHE = {};
        const crownGeo = new THREE.ConeGeometry(4.2, 10, 6), crownMat = new THREE.MeshLambertMaterial({ color: 0x166534 });
        const addBox = (x, y, z, w, h, d, matOrColor, collide = true) => {
            const mat = matOrColor instanceof THREE.Material ? matOrColor : (MAT_CACHE[matOrColor] || (MAT_CACHE[matOrColor] = new THREE.MeshLambertMaterial({ color: matOrColor })));
            const m = new THREE.Mesh(mat.userData && mat.userData.tile ? uvBox(w, h, d, mat.userData.tile) : SHARED_BOX, mat);
            m.scale.set(w, h, d); m.position.set(x, y, z); m.updateMatrix(); m.matrixAutoUpdate = false; gameScene.add(m);
            if (collide) obstacles.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, h: y + h / 2 });
        };

        const stoneMat = new THREE.MeshLambertMaterial({ map: WORLD_TEX.stone });
        const woodMat = new THREE.MeshLambertMaterial({ map: WORLD_TEX.wood });
        const Mt = c => MAT_CACHE[c] || (MAT_CACHE[c] = new THREE.MeshLambertMaterial({ color: c }));
        const Bs = c => new THREE.MeshBasicMaterial({ color: c });
        const rnd = Math.random;
        const TM = (map, tile) => { const m = new THREE.MeshLambertMaterial({ map }); m.userData.tile = tile; return m; };
        const MW = { wood: TM(WORLD_TEX.wood, 5), roof: TM(WORLD_TEX.roof, 4), dark: TM(WORLD_TEX.dstone, 8), sand: TM(WORLD_TEX.sstone, 7), ice: TM(WORLD_TEX.ice, 8), snowF: TM(WORLD_TEX.snow, 10), white: TM(WORLD_TEX.wall, 8), tile: TM(WORLD_TEX.hospital, 6), asphalt: TM(WORLD_TEX.asphalt, 8), metal: TM(WORLD_TEX.metal, 6), lava: TM(WORLD_TEX.lava, 10) };
        const cone = (x, y, z, r, h, c, seg = 6, ry = 0) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), typeof c === 'number' ? Mt(c) : c); m.position.set(x, y, z); m.rotation.y = ry; m.updateMatrix(); m.matrixAutoUpdate = false; gameScene.add(m); return m; };
        const solid = (x, z, w, d, h) => obstacles.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, h });
        // hollow room with a door gap (door: any of n s e w); n = -z, s = +z
        const room = (cx, cz, w, d, h, mat, door, gw = 8) => {
            const t = 1.3;
            [['n', cz - d / 2], ['s', cz + d / 2]].forEach(([k, z]) => {
                if (door.includes(k)) { const sw = (w - gw) / 2; addBox(cx - gw / 2 - sw / 2, h / 2, z, sw, h, t, mat); addBox(cx + gw / 2 + sw / 2, h / 2, z, sw, h, t, mat); addBox(cx, h - 1.5, z, gw, 3, t, mat, false); }
                else addBox(cx, h / 2, z, w, h, t, mat);
            });
            [['w', cx - w / 2], ['e', cx + w / 2]].forEach(([k, x]) => {
                if (door.includes(k)) { const sd = (d - gw) / 2; addBox(x, h / 2, cz - gw / 2 - sd / 2, t, h, sd, mat); addBox(x, h / 2, cz + gw / 2 + sd / 2, t, h, sd, mat); addBox(x, h - 1.5, cz, t, 3, gw, mat, false); }
                else addBox(x, h / 2, cz, t, h, d, mat);
            });
        };
        const bld = (cx, cz, w, d, h, wall, roof, door, floor, gw = 8, flat = false) => {
            room(cx, cz, w, d, h, wall, door, gw);
            addBox(cx, 0.14, cz, w - 1, 0.28, d - 1, floor, false);
            addBox(cx, h + 0.4, cz, w + 1.6, 0.8, d + 1.6, roof, false);
            if (!flat) cone(cx, h + 3.8, cz, Math.max(w, d) * 0.72, 6, roof, 4, Math.PI / 4);
        };
        const doorToward = (x, z) => Math.abs(x) > Math.abs(z) ? (x > 0 ? 'w' : 'e') : (z > 0 ? 'n' : 's');

        // Origin Tree
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 7.5, 28, 8), woodMat); trunk.position.set(0, 14, 0); gameScene.add(trunk);
        solid(0, 0, 14, 14, 30);
        [[0, 33, 0, 16, 0x22c55e], [-11, 28, -6, 10, 0x16a34a], [11, 29, 7, 10, 0x4ade80], [2, 40, 3, 9, 0xfacc15]].forEach(([x, y, z, r, c]) => { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), Mt(c)); m.position.set(x, y, z); gameScene.add(m); });
        // Village houses
        [[72, 46], [-72, 44], [58, -60], [-62, -64], [118, -14], [-118, -10], [40, 105], [-48, 100]].forEach(([x, z]) => bld(x, z, 13, 11, 5.5, MW.wood, MW.roof, doorToward(x, z), MW.wood, 5));

        // FLAME HOUSE (enterable)
        bld(5, 185, 44, 36, 13, MW.dark, MW.roof, 'n', MW.lava, 10);
        cone(5, 3, 185, 3, 6, Bs(0xf97316), 7); cone(5, 3, 185, 1.6, 8, Bs(0xfacc15), 7);
        [[-12, 192], [14, 194], [-14, 176]].forEach(([dx, z]) => addBox(5 + dx, 1.8, z, 4, 3.6, 4, 0x57534e));
        addBox(18, 17, 198, 5, 8, 5, 0x1c1917, false);
        for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.CircleGeometry(3 + rnd() * 4, 10), Bs(0xea580c)); m.rotation.x = -Math.PI / 2; m.position.set(5 + (rnd() - 0.5) * 100, 0.2, 185 + (rnd() - 0.5) * 100); gameScene.add(m); }
        [[-24, 160], [32, 160], [-30, 205], [38, 205]].forEach(([x, z]) => { addBox(x, 3.5, z, 1.2, 7, 1.2, 0x292524); cone(x, 8, z, 1.1, 3, Bs(0xf97316), 6); });

        // DESERT: pyramid + old houses
        const px = -170, pz = 135;
        bld(px, pz, 36, 36, 9, MW.sand, MW.sand, 's', MW.sand, 9, true);
        [[30, 9.8], [23, 13.8], [16, 17.8], [9, 21.8]].forEach(([w, y]) => addBox(px, y, pz, w, 4, w, MW.sand, false));
        cone(px, 26.5, pz, 3.2, 5, Bs(0xfacc15), 4, Math.PI / 4);
        addBox(px, 1.5, pz - 6, 6, 3, 3, 0x78716c); addBox(px - 9, 1.2, pz + 4, 3, 2.4, 3, Bs(0xfacc15)); addBox(px + 9, 1.2, pz + 4, 3, 2.4, 3, Bs(0xfacc15));
        bld(-122, 150, 15, 13, 6.5, MW.sand, MW.wood, 'w', MW.sand, 5); bld(-218, 120, 15, 13, 6.5, MW.sand, MW.wood, 'e', MW.sand, 5); bld(-170, 190, 15, 13, 6.5, MW.sand, MW.wood, 'n', MW.sand, 5);
        for (let i = 0; i < 6; i++) addBox(px + (rnd() - 0.5) * 120, 1.6, pz + (rnd() - 0.5) * 120, 5 + rnd() * 5, 3.2, 1.3, MW.sand);
        for (let i = 0; i < 9; i++) { const x = px + (rnd() - 0.5) * 130, z = pz + (rnd() - 0.5) * 130; if (Math.hypot(x - px, z - pz) < 28) continue; if (i % 2) addBox(x, 2.2, z, 0.9, 4.4, 0.9, 0x15803d); else { addBox(x, 4, z, 0.8, 8, 0.8, 0x8b5a2b); cone(x, 9.3, z, 3.6, 2, 0x16a34a, 6); } }

        // ICE CASTLE (enterable)
        const cx = -165, cz = -150;
        room(cx, cz, 66, 62, 13, MW.ice, 's', 12); addBox(cx, 0.14, cz, 65, 0.28, 61, MW.snowF, false);
        [[-33, -31], [33, -31], [-33, 31], [33, 31]].forEach(([dx, dz]) => { addBox(cx + dx, 13, cz + dz, 9, 26, 9, MW.ice); cone(cx + dx, 32, cz + dz, 7, 12, 0x3b82f6, 8); });
        bld(cx, cz - 8, 30, 24, 17, MW.ice, 0x2563eb, 's', MW.snowF, 9);
        addBox(cx, 2, cz - 16, 6, 4, 3, 0x38bdf8); addBox(cx, 5.5, cz - 17.5, 6, 6, 1, 0x38bdf8); [-9, 9].forEach(dx => addBox(cx + dx, 7, cz - 6, 2, 14, 2, 0x7dd3fc));
        for (let i = 0; i < 14; i++) { const a = rnd() * 6.283, r = 40 + rnd() * 25; cone(cx + Math.cos(a) * r, 3, cz + Math.sin(a) * r, 1.3 + rnd(), 5 + rnd() * 6, Bs(0x7dd3fc), 5); }

        // HOSPITAL (enterable)
        const hx = 165, hz = -140;
        bld(hx, hz, 54, 32, 14, MW.white, MW.white, 's', MW.tile, 10, true);
        addBox(hx, 9, hz + 16.7, 2, 7, 0.4, 0xef4444, false); addBox(hx, 9, hz + 16.7, 7, 2, 0.4, 0xef4444, false); addBox(hx, 14.9, hz, 14, 0.2, 14, 0xfacc15, false);
        [-13, 13].forEach(dx => { addBox(hx + dx, 6, hz - 7, 1, 12, 14, MW.white); addBox(hx + dx, 6, hz + 9, 1, 12, 8, MW.white); });
        [[-20, -10], [-20, 6], [20, -10], [20, 6], [0, -10]].forEach(([dx, dz]) => { addBox(hx + dx, 1.1, hz + dz, 4.2, 2.2, 2, 0xffffff); addBox(hx + dx, 1.3, hz + dz, 3, 2.4, 1.6, 0x38bdf8, false); });
        bld(hx + 44, hz + 22, 16, 14, 8, MW.white, MW.roof, 'w', MW.tile, 6);
        addBox(hx - 22, 0.1, hz + 32, 34, 0.2, 14, MW.asphalt, false); addBox(hx - 26, 2, hz + 32, 6, 3.6, 2.8, 0xffffff); addBox(hx - 26, 2.4, hz + 32, 6.1, 0.8, 2.9, 0xef4444, false);

        // THUNDER ZONE (enterable generator hall)
        const tx = 172, tz = 130;
        bld(tx, tz, 36, 28, 12, MW.metal, MW.metal, 'w', MW.metal, 9);
        addBox(tx, 3, tz, 6, 6, 6, 0x4c1d95); addBox(tx, 6.4, tz, 3, 1, 3, Bs(0xfde047), false); addBox(tx - 9, 2, tz - 8, 3, 4, 3, 0x52525b); addBox(tx + 9, 2, tz + 8, 3, 4, 3, 0x52525b);
        [[130, 100], [215, 98], [130, 165], [218, 165], [172, 86]].forEach(([x, z]) => { addBox(x, 14, z, 2, 28, 2, 0x52525b); addBox(x, 24, z, 12, 0.8, 0.8, 0x71717a, false); addBox(x, 28.5, z, 2.4, 1.2, 2.4, Bs(0xfde047), false);
            const b = new THREE.Mesh(CG.box, Bs(0xfde047)); b.scale.set(0.5, 24, 0.5); b.position.set(x + 1, 12, z + 1); gameScene.add(b); bolts.push(b); });
        for (let i = 0; i < 9; i++) { const a = rnd() * 6.283, r = 30 + rnd() * 20, x = tx + Math.cos(a) * r, z = tz + Math.sin(a) * r, hh = 7 + rnd() * 9; cone(x, hh / 2, z, 2 + rnd() * 2, hh, Bs(0xa855f7), 5); solid(x, z, 3, 3, hh); }

        // Forest (instanced: 3 draw calls) and rocks
        const NF = 190, trunkIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.6, 0.9, 6, 6), woodMat, NF);
        const tm = new THREE.MeshLambertMaterial({ color: 0xffffff });
        const pineIM = new THREE.InstancedMesh(new THREE.ConeGeometry(4.2, 11, 7), tm, NF), roundIM = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(4.4, 0), tm, NF);
        const D = new THREE.Object3D(), col = new THREE.Color();
        let n = 0, np = 0, nr = 0;
        for (let i = 0; i < 1400 && n < NF; i++) {
            const a = rnd() * 6.283, r = 26 + rnd() * (ISLAND_RADIUS - 40), x = Math.cos(a) * r, z = Math.sin(a) * r;
            if (POIS.some((p, k) => k && Math.hypot(x - p.x, z - p.z) < 78)) continue;
            if (obstacles.some(o => x > o.minX - 4 && x < o.maxX + 4 && z > o.minZ - 4 && z < o.maxZ + 4)) continue;
            const sc = 0.8 + rnd() * 0.7, snowy = Math.hypot(x - POIS[1].x, z - POIS[1].z) < 140, pine = snowy || rnd() < 0.55;
            D.rotation.set(0, rnd() * 6, 0); D.scale.setScalar(sc); D.position.set(x, 3 * sc, z); D.updateMatrix(); trunkIM.setMatrixAt(n++, D.matrix);
            D.position.set(x, pine ? 11 * sc : 8.4 * sc, z); D.updateMatrix();
            col.setHSL(snowy ? 0.55 : 0.28 + rnd() * 0.08, snowy ? 0.4 : 0.55, snowy ? 0.82 : 0.22 + rnd() * 0.12);
            if (pine) { pineIM.setMatrixAt(np, D.matrix); pineIM.setColorAt(np++, col); } else { roundIM.setMatrixAt(nr, D.matrix); roundIM.setColorAt(nr++, col); }
            solid(x, z, 2, 2, 12);
        }
        [[trunkIM, n], [pineIM, np], [roundIM, nr]].forEach(([im, c]) => { im.count = c; im.frustumCulled = false; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; gameScene.add(im); });
        const rockIM = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(2.6, 0), Mt(0x6b7280), 46); let nk = 0;
        for (let i = 0; i < 300 && nk < 46; i++) {
            const a = rnd() * 6.283, r = 36 + rnd() * (ISLAND_RADIUS - 50), x = Math.cos(a) * r, z = Math.sin(a) * r;
            if (POIS.some((p, k) => k && Math.hypot(x - p.x, z - p.z) < 75) || obstacles.some(o => x > o.minX - 3 && x < o.maxX + 3 && z > o.minZ - 3 && z < o.maxZ + 3)) continue;
            const sc = 0.7 + rnd() * 1.1; D.rotation.set(rnd() * 3, rnd() * 3, 0); D.scale.set(sc, sc * 0.8, sc); D.position.set(x, sc, z); D.updateMatrix(); rockIM.setMatrixAt(nk++, D.matrix); solid(x, z, 4.2 * sc, 4.2 * sc, 4);
        }
        rockIM.count = nk; rockIM.frustumCulled = false; gameScene.add(rockIM);
        arenaRing = new THREE.Mesh(new THREE.RingGeometry(93, 96, 64), new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.5, side: THREE.DoubleSide }));
        arenaRing.rotation.x = -Math.PI / 2; arenaRing.position.y = 0.4; arenaRing.visible = false; gameScene.add(arenaRing);
        STORM.mesh = new THREE.Mesh(new THREE.CylinderGeometry(300, 300, 140, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0x8b5cf6, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }));
        STORM.mesh.position.y = 70; STORM.mesh.visible = false; gameScene.add(STORM.mesh);
    }

    function resolveCollision(pos, radius = 0.85) {
        for (const o of obstacles) {
            if (pos.x + radius > o.minX && pos.x - radius < o.maxX && pos.z + radius > o.minZ && pos.z - radius < o.maxZ) {
                const dx1 = Math.abs((pos.x + radius) - o.minX);
                const dx2 = Math.abs(o.maxX - (pos.x - radius));
                const dz1 = Math.abs((pos.z + radius) - o.minZ);
                const dz2 = Math.abs(o.maxZ - (pos.z - radius));
                const minPen = Math.min(dx1, dx2, dz1, dz2);
                if (minPen === dx1) pos.x = o.minX - radius;
                else if (minPen === dx2) pos.x = o.maxX + radius;
                else if (minPen === dz1) pos.z = o.minZ - radius;
                else pos.z = o.maxZ + radius;
            }
        }
        const d = Math.hypot(pos.x, pos.z);
        if (d > PLAY_R - 3) {
            pos.x *= (PLAY_R - 3) / d;
            pos.z *= (PLAY_R - 3) / d;
        }
    }

    function buildFPWeapon(char) {
        if (weaponGroup) gameCamera.remove(weaponGroup);
        weaponGroup = new THREE.Group();
        const body = new THREE.Mesh(SHARED_BOX, new THREE.MeshLambertMaterial({ color: 0x1e293b }));
        const glow = new THREE.Mesh(SHARED_BOX, new THREE.MeshBasicMaterial({ color: char.colorHex }));
        if (char.weaponType === 'sword') {
            body.scale.set(0.08, 0.22, 0.08); glow.scale.set(0.09, 0.72, 0.04); glow.position.y = 0.44;
            weaponGroup.position.set(0.45, -0.42, -0.7); weaponGroup.rotation.set(-0.35, 0.1, -0.15);
        } else {
            const len = char.weaponType === 'sniper' ? 0.96 : char.weaponType === 'rifle' ? 0.74 : 0.56;
            body.scale.set(0.13, 0.16, len); glow.scale.set(0.14, 0.05, len * 0.75); glow.position.y = 0.05;
            weaponGroup.position.set(0.36, -0.32, -0.62);
        }
        weaponGroup.add(body, glow);
        gameCamera.add(weaponGroup);
    }

    // =========================================================================
    // 5. TRUE FREE-FOR-ALL (FFA) ENEMY AI & COMBAT
    // =========================================================================
    function spawnEnemies() {
        enemies.forEach(e => gameScene.remove(e.mesh));
        enemies = [];
        const pool = CHARACTERS.filter(c => c.id !== selectedChar.id);
        let roster = pool;
        if (MODE === '1v1') roster = [pool[Math.floor(Math.random() * pool.length)]];
        else if (MODE === '2v2') roster = pool.slice().sort(() => Math.random() - 0.5).slice(0, 3);
        else if (MODE === 'br') { roster = []; for (let i = 0; i < 49; i++) roster.push(pool[i % pool.length]); }
        roster.forEach((char, i) => {
            const poi = POIS[i % POIS.length];
            const mesh = createBlockyCharacterMesh(char);
            const hpObj = createHPBarSprite();
            updateHPBarSprite(hpObj, 1, char.color);
            mesh.add(hpObj.sprite);
            const a = (i / 8) * Math.PI * 2;
            mesh.position.set(
                Math.max(-255, Math.min(255, poi.x + Math.cos(a) * 20)),
                0,
                Math.max(-255, Math.min(255, poi.z + Math.sin(a) * 20))
            );
            gameScene.add(mesh);
            enemies.push({
                char, mesh, hpObj, hp: char.hp, maxHp: char.hp, alive: true,
                shootTimer: 1.2 + Math.random() * 1.8, strafeDir: Math.random() > 0.5 ? 1 : -1,
                walkPhase: Math.random() * 10, stun: 0, slow: 0,
                team: MODE === '2v2' ? (i === 0 ? 0 : 1) : MODE === '1v1' ? 1 : 100 + i, name: (MODE === '2v2' && i === 0 ? 'ALLY ' : '') + char.nameEn + (MODE === 'br' && i >= pool.length ? '_' + i : ''), aimPen: 0, drop: false,
                y: 0, vy: 0, jt: 1 + Math.random() * 3, wall: 0, prot: 0, rt: 0, streak: 0, tk: 0, vic: 0, dd: 0, coins: 0, deaths: 0, lc: 0, lv: null, rk: 0
            });
        });
        enemies.forEach(attachMeta);
    }

    const PROJ_GEO = new THREE.SphereGeometry(1, 6, 5), PROJ_MATS = {};
    function spawnProj(pos, dir, speed, color, dmg, owner, radius = 0.18) {
        const mesh = new THREE.Mesh(PROJ_GEO, PROJ_MATS[color] || (PROJ_MATS[color] = new THREE.MeshBasicMaterial({ color })));
        mesh.scale.setScalar(radius);
        mesh.position.copy(pos);
        gameScene.add(mesh);
        projectiles.push({ mesh, vel: dir.clone().normalize().multiplyScalar(speed), dmg, owner, life: 2.6 });
    }

    function flash(color, ms = 140) {
        const el = document.getElementById('screen-flash');
        el.style.background = color; el.style.opacity = '0.32';
        setTimeout(() => el.style.opacity = '0', ms);
    }


    // =========================================================================
    // FFA META: 12 ranks, bounty, killstreaks, respawn, progress saving
    // =========================================================================
    const RN = ['NOT RANKED','BRONZE','SILVER','GOLD','PLATINUM','DIAMOND','MYTHIC','LEGENDARY','MASTER','BLOODY PLAYER','BLOODY KING','CHAOS PRO HUNTER'];
    const RT = ['WHO AM I ?','FIRST STEP IN THE DARK','I CAN FEEL IT',"DON'T BLINK","I DON'T FALL TWICE",'SHARP ENOUGH TO CUT FEAR','THEY TOLD STORIES ABOUT ME','MY NAME IS THE STORY','I CONTROL THE STORM','MY HANDS REMEMBER EVERY FIGHT','EVERYONE KNEELS WHEN I ENTER','am i a prooooo hunter ?'];
    const RC = ['#8a8498','#cd7f32','#c0c8d0','#f2c230','#e8f4ff','#4aa8ff','#a45cff','#ff9a2e','#ffffff','#e0283f','#f5c542','#ff2040'];
    const TH = [0,5,15,30,50,80,120,170,230,300,400,520], CK = [10,15,18,22,26,30,35,42,48,60,75,100];
    const PL = { isPlayer: true, hs: 0, tk: 0, vic: 0, dd: 0, coins: 0, streak: 0, deaths: 0, prot: 0, rt: 0, lc: 0, lv: null, rk: 0 };
    const rnd2 = Math.random;
    const BNT = { h: null, base: 0, t: 0, cd: 3 }, BNT_T = [45, 90, 150], BNT_MIN = 5;
    const $id = id => document.getElementById(id);
    const scoreOf = e => e.tk + e.vic * 15 + e.dd / 50;
    const rankOf = e => { let r = 0; for (let i = 0; i < TH.length; i++) if (scoreOf(e) >= TH[i]) r = i; return r; };
    const nameOf = e => e.isPlayer ? (PL.name || 'YOU') : (e.name || e.char.nameEn);
    const bMult = () => BNT.t >= BNT_T[1] ? 5 : BNT.t >= BNT_T[0] ? 2 : 1;
    function loadProg() { try { const o = JSON.parse(localStorage.getItem('bc_prog') || '{}'); PL.tk = o.tk | 0; PL.vic = o.vic | 0; PL.dd = +o.dd || 0; PL.coins = o.coins | 0; } catch (_) {} PL.rk = rankOf(PL); }
    function saveProg() { try { localStorage.setItem('bc_prog', JSON.stringify({ tk: PL.tk, vic: PL.vic, dd: Math.round(PL.dd), coins: PL.coins })); } catch (_) {} }
    function refreshLobbyRank() {
        const r = rankOf(PL), lo = TH[r], hi = TH[r + 1] === undefined ? lo : TH[r + 1];
        $id('lobby-lvl').textContent = RN[r]; $id('lobby-rank-letter').textContent = r;
        $id('lobby-bar').style.width = (r >= 11 ? 100 : Math.max(4, (scoreOf(PL) - lo) / (hi - lo) * 100)) + '%';
    }
    let bnT = 0;
    function banner(t, c, sub) {
        const b = $id('bc-banner');
        b.innerHTML = `<div style="color:${c}">${t}</div>` + (sub ? `<div class="text-sm opacity-80 tracking-widest">${sub}</div>` : '');
        b.classList.remove('hidden'); clearTimeout(bnT); bnT = setTimeout(() => b.classList.add('hidden'), 1800);
    }
    function addFeedText(t, c) {
        const d = document.createElement('div');
        d.className = 'glass px-3 py-1 rounded-full text-xs font-bold'; d.style.color = c; d.textContent = t;
        $id('kill-feed').prepend(d); setTimeout(() => d.remove(), 3500);
    }
    const AURA_GEO = new THREE.RingGeometry(1.1, 1.6, 20), AURA_MATS = {};
    const CHUTE_GEO = new THREE.SphereGeometry(3.2, 10, 6, 0, 6.283, 0, 1.5708), CHUTE_MAT = new THREE.MeshBasicMaterial({ color: 0xf97316, side: THREE.DoubleSide });
    const BEAM_GEO = new THREE.CylinderGeometry(0.22, 0.22, 70, 6, 1, true);
    const BEAM_RED = new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.28, depthWrite: false });
    const BEAM_GOLD = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.32, depthWrite: false });
    const CROWN_TEX = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(6, 50); x.lineTo(6, 18); x.lineTo(20, 32); x.lineTo(32, 10); x.lineTo(44, 32); x.lineTo(58, 18); x.lineTo(58, 50); x.closePath(); x.fill(); return new THREE.CanvasTexture(c); })();
    const CROWN_RED = new THREE.SpriteMaterial({ map: CROWN_TEX, color: 0xef4444, depthTest: false }), CROWN_GOLD = new THREE.SpriteMaterial({ map: CROWN_TEX, color: 0xfacc15, depthTest: false });
    function setAura(e) {
        const r = rankOf(e); e.rk = r; if (!e.ring) return;
        e.ring.visible = r > 0;
        if (r > 0) { e.ring.material = AURA_MATS[r] || (AURA_MATS[r] = new THREE.MeshBasicMaterial({ color: RC[r], transparent: true, opacity: 0.6, side: THREE.DoubleSide })); e.ring.scale.setScalar(1 + r * 0.1); }
    }
    function attachMeta(e) {
        e.ring = new THREE.Mesh(AURA_GEO, new THREE.MeshBasicMaterial({ color: 0xffffff }));
        e.ring.rotation.x = -Math.PI / 2; e.ring.position.y = 0.12; e.ring.visible = false; e.mesh.add(e.ring);
        e.crown = new THREE.Sprite(CROWN_RED); e.crown.scale.set(2.2, 2.2, 1); e.crown.position.y = 5.1; e.crown.renderOrder = 10; e.crown.visible = false; e.mesh.add(e.crown);
        e.chute = new THREE.Mesh(CHUTE_GEO, CHUTE_MAT); e.chute.position.y = 7; e.chute.visible = false; e.mesh.add(e.chute);
        e.beam = new THREE.Mesh(BEAM_GEO, BEAM_RED); e.beam.position.y = 35; e.beam.visible = false; e.mesh.add(e.beam);
    }
    function farSpot() {
        let best = [0, 0], bd = -1;
        for (let i = 0; i < 8; i++) {
            const arena = PLAY_R < ISLAND_RADIUS, p = arena ? { x: 0, z: 0 } : POIS[Math.floor(Math.random() * POIS.length)], a = Math.random() * 6.283, rr = arena ? 20 + Math.random() * (PLAY_R - 40) : 18;
            const x = Math.max(-255, Math.min(255, p.x + Math.cos(a) * rr)), z = Math.max(-255, Math.min(255, p.z + Math.sin(a) * rr));
            let m = player.dead ? 1e9 : Math.hypot(x - player.pos.x, z - player.pos.z);
            for (const e of enemies) if (e.alive) m = Math.min(m, Math.hypot(x - e.mesh.position.x, z - e.mesh.position.z));
            if (m > bd) { bd = m; best = [x, z]; }
        }
        return best;
    }
    function respawnEnemy(e) {
        const s = farSpot(); e.mesh.position.set(s[0], 0, s[1]); resolveCollision(e.mesh.position, 0.9);
        e.maxHp = Math.round(e.char.hp * (1 + Math.min(1, (e.rk + Math.floor(rankOf(PL) / 2)) * 0.04))); e.hp = e.maxHp; e.alive = true; e.y = 0; e.vy = 0; e.stun = 0; e.slow = 0; e.prot = 2; e.mesh.visible = true;
        updateHPBarSprite(e.hpObj, 1, e.char.color);
    }
    function killPlayer(k) {
        if (player.dead) return;
        if (MODE === 'br') { player.dead = true; player.hp = 0; onKill(PL, k && k.char ? k : null); endGame(false, enemies.filter(e => e.alive).length + 1); return; }
        player.dead = true; player.hp = 0; PL.rt = 3; isScoped = false; keys['MouseLeft'] = false;
        $id('bc-death').classList.remove('hidden'); $id('bc-killer').textContent = k && k.char ? k.char.nameEn : '';
        onKill(PL, k && k.char ? k : null); updateHUD();
    }
    function respawnPlayer() {
        const s = farSpot(); player.pos.set(s[0], 2.2, s[1]); resolveCollision(player.pos, 0.9); player.vel.set(0, 0, 0);
        player.hp = player.maxHp; player.ammo = player.maxAmmo; player.reloading = false; player.dead = false; PL.prot = 2;
        $id('bc-death').classList.add('hidden'); flash('rgba(56,189,248,0.25)', 350); updateHUD();
    }
    function tickPlayer(dt) {
        if (PL.prot > 0) PL.prot -= dt;
        if (player.dead) { PL.rt -= dt; $id('bc-dn').textContent = Math.max(1, Math.ceil(PL.rt)); if (PL.rt <= 0) respawnPlayer(); }
    }
    function onKill(v, k, hs) {
        v.deaths++; v.streak = 0;
        if (!k || k === v) { if (BNT.h === v) { BNT.h = null; BNT.cd = 8; } return; }
        k.tk++; k.streak++; k.coins += CK[rankOf(k)];
        k.lc = k.lv === v ? k.lc + 1 : 1; k.lv = v;
        if (hs) { k.hs = (k.hs || 0) + 1; k.coins += 10; }
        if (k.isPlayer) { player.kills++; SFX.kill(); player.hp = Math.min(player.maxHp, player.hp + 20); }
        else { k.hp = Math.min(k.maxHp, k.hp + 20); updateHPBarSprite(k.hpObj, k.hp / k.maxHp, k.char.color); }
        addKillFeed(nameOf(k) + (hs ? ' 🎯' : ''), nameOf(v), k.isPlayer ? '#4ade80' : v.isPlayer ? '#f87171' : '#cbd5e1');
        const n = k.streak, lab = n === 3 ? 'RAMPAGE' : n === 5 ? 'BLOODY' : n === 10 ? 'CHAOS MODE' : null;
        if (lab) { addFeedText(nameOf(k) + ' • ' + lab, '#facc15'); if (k.isPlayer) banner(lab, n === 10 ? '#facc15' : '#ef4444'); }
        if (BNT.h === v) {
            if (k.lc >= 3) { BNT.h = null; BNT.cd = 8; addFeedText('Bounty cancelled: same killer x3', '#94a3b8'); }
            else {
                v.coins += BNT.base; const g = Math.floor(BNT.base * 1.25); k.coins += g;
                BNT.h = k; BNT.base = Math.max(BNT.base, k.streak * 10); BNT.t = 0;
                addFeedText(nameOf(k) + ' took the bounty +' + g, '#facc15'); if (k.isPlayer) banner('BOUNTY TAKEN 👑', '#facc15', '+' + g);
            }
        }
        if (gameState === 'playing') {
            if (MODE === '1v1' && (k.isPlayer ? player.kills : k.tk) >= 10) endGame(k.isPlayer);
            else if (MODE === '2v2') { const tm = teamOf(k); teamScore[tm]++; if (teamScore[tm] >= 12) endGame(tm === 0); }
        }
        const r = rankOf(k), up = r > k.rk; k.rk = r; setAura(k);
        if (up && k.isPlayer) banner(RN[r], RC[r], RT[r]);
        if (k.isPlayer) saveProg();
    }
    function tickBounty(dt) {
        if (!bountyOn) { BNT.h = null; return; }
        if (BNT.h) {
            BNT.t += dt;
            if (BNT.t >= BNT_T[2]) {
                const h = BNT.h, g = BNT.base * 5; h.coins += g; h.vic++; setAura(h);
                if (h.isPlayer) { banner('BOUNTY VICTORY 👑', '#facc15', '+' + g); SFX.kill(); saveProg(); } else addFeedText('BOUNTY VICTORY: ' + nameOf(h) + ' +' + g, '#facc15');
                BNT.h = null; BNT.cd = 30;
            }
        } else {
            BNT.cd -= dt;
            if (BNT.cd <= 0) {
                let t = player.dead ? null : PL; if (t && PL.streak < BNT_MIN) t = null;
                for (const e of enemies) if (e.alive && e.streak >= BNT_MIN && (!t || e.streak > t.streak)) t = e;
                if (t) { BNT.h = t; BNT.base = t.streak * 10; BNT.t = 0; addFeedText('Bounty on ' + nameOf(t) + ': ' + BNT.base, '#ef4444'); if (t.isPlayer) banner('عليك باونتي!', '#ef4444', '⚠'); }
            }
        }
        const gold = BNT.t >= BNT_T[1];
        enemies.forEach(e => { if (!e.crown) return; const on = BNT.h === e; e.crown.visible = on; e.beam.visible = on; if (on) { e.crown.material = gold ? CROWN_GOLD : CROWN_RED; e.beam.material = gold ? BEAM_GOLD : BEAM_RED; } });
    }
    function updateMeta() {
        const r = rankOf(PL), lo = TH[r], hi = TH[r + 1] === undefined ? lo : TH[r + 1];
        $id('hud-rank').textContent = RN[r]; $id('hud-rank').style.color = RC[r]; $id('hud-title').textContent = RT[r];
        $id('hud-rank-bar').style.width = (r >= 11 ? 100 : Math.min(100, (scoreOf(PL) - lo) / (hi - lo) * 100)) + '%';
        $id('hud-coins').textContent = PL.coins; $id('hud-streak').textContent = PL.streak; $id('hud-hs').textContent = PL.hs;
        const all = [PL, ...enemies].sort((a, b) => b.streak - a.streak || b.tk - a.tk).slice(0, 5);
        $id('hud-lb').innerHTML = all.map(e => `<div class="flex justify-between ${e.isPlayer ? 'text-emerald-300' : ''}"><span>${BNT.h === e ? '👑 ' : ''}${nameOf(e)}</span><span>${e.streak}</span></div>`).join('');
        const bb = $id('bc-bounty');
        if (BNT.h) {
            const m = bMult(); bb.style.borderColor = BNT.t >= BNT_T[1] ? '#facc15' : '#ef4444';
            $id('bc-bounty-txt').textContent = (BNT.h === PL ? '⚠ عليك باونتي! ' : '👑 ' + nameOf(BNT.h) + ' • ') + BNT.base * m + ' 🪙 ×' + m;
            $id('bc-bounty-bar').style.width = Math.min(100, BNT.t / BNT_T[2] * 100) + '%';
        } else { bb.style.borderColor = '#475569'; $id('bc-bounty-txt').textContent = 'باونتي: ' + BNT_MIN + ' كيلات متتالية'; $id('bc-bounty-bar').style.width = '0'; }
        modeHUD();
    }

    function addKillFeed(killerName, victimName, color) {
        const feed = document.getElementById('kill-feed');
        const div = document.createElement('div');
        div.className = 'glass px-3 py-1 rounded-full text-xs font-bold';
        div.style.color = color;
        div.textContent = `${killerName} ⚔️ ${victimName}`;
        feed.prepend(div);
        setTimeout(() => div.remove(), 3500);
    }

    function damageEnemy(target, dmg, owner = 'player', status = null, zone = 0) {
        if (!target.alive || target.prot > 0) return;
        const head = zone === 2; if (zone) dmg *= ZM[zone]; if (zone === 4) target.slow = Math.max(target.slow, 1.2); if (zone === 3) target.aimPen = 1.5;
        const ko = owner === 'player' ? PL : owner;
        target.hp -= dmg; if (ko && ko !== target) ko.dd = (ko.dd || 0) + dmg;
        updateHPBarSprite(target.hpObj, Math.max(0, target.hp / target.maxHp), target.char.color);
        if (owner === 'player') {
            if (head) SFX.headshot(); else SFX.hit();
            const hm = document.getElementById('hit-marker');
            hm.classList.toggle('head', head); if (zone > 1) showHS(zone);
            hm.classList.add('active'); setTimeout(() => hm.classList.remove('active'), head ? 160 : 100);
        }
        if (status === 'stun') target.stun = 2.0;
        if (status === 'freeze') target.slow = 3.0;
        if (target.hp <= 0) {
            target.alive = false; target.mesh.visible = false; target.rt = 3;
            onKill(target, ko && ko.char !== undefined || (ko && ko.isPlayer) ? ko : null, head);
            updateHUD();
        }
    }

    function primaryAttack() {
        if (player.dead || player.drop) return;
        if (player.fireCd > 0 || player.reloading) return;
        const c = selectedChar;
        if (c.weaponType === 'sword') {
            player.fireCd = c.fireRate; player.swing = 1.0; SFX.shoot(260);
            enemies.forEach(e => { if (e.alive && e.mesh.position.distanceTo(player.pos) < 7.5) damageEnemy(e, c.projDmg, 'player'); });
            return;
        }
        if (player.ammo <= 0) { reloadWeapon(); return; }
        player.ammo--; player.fireCd = c.fireRate; player.recoil = 1.0;
        const dir = new THREE.Vector3(); gameCamera.getWorldDirection(dir);
        const orig = gameCamera.position.clone().addScaledVector(dir, 0.9);
        if (c.weaponType === 'shotgun') {
            SFX.boom();
            for (let i = 0; i < 6; i++) {
                const s = dir.clone();
                const spread = isScoped ? 0.08 : 0.14;
                s.x += (Math.random() - 0.5) * spread; s.y += (Math.random() - 0.5) * spread; s.z += (Math.random() - 0.5) * spread;
                spawnProj(orig, s, c.projSpeed, c.projColor, c.projDmg, 'player', 0.15);
            }
        } else {
            SFX.shoot(c.weaponType === 'sniper' ? 240 : 480);
            spawnProj(orig, dir, c.projSpeed, c.projColor, c.projDmg, 'player', c.weaponType === 'sniper' ? 0.22 : 0.15);
        }
        if (player.ammo <= 0) reloadWeapon();
        updateHUD();
    }

    function reloadWeapon() {
        if (player.dead || player.drop) return;
        if (player.reloading || selectedChar.weaponType === 'sword') return;
        player.reloading = true;
        document.getElementById('hud-status-effect').textContent = 'إعادة تعبئة...';
        setTimeout(() => { player.ammo = player.maxAmmo; player.reloading = false; document.getElementById('hud-status-effect').textContent = ''; updateHUD(); }, 1100);
    }

    function triggerSkill(idx) {
        if (player.dead || player.drop) return;
        if (gameState !== 'playing') return;
        const s = selectedChar.skills[idx];
        if (!s || player.skillCd[idx] > 0) return;
        player.skillCd[idx] = s.cd;
        const c = selectedChar;
        const dir = new THREE.Vector3(); gameCamera.getWorldDirection(dir);
        const aim = player.pos.clone().addScaledVector(dir, 14); aim.y = 0;

        if (s.name.includes('شفاء') || s.name.includes('قلب')) {
            SFX.heal(); player.hp = Math.min(player.maxHp, player.hp + 65); flash('rgba(74,222,128,0.4)');
        } else if (c.id === 'qais' && s.key === 'Q') {
            SFX.jump(); player.vel.y = 24; player.grounded = false; flash('rgba(168,85,247,0.35)');
        } else if (s.key === '1') {
            SFX.shoot(280); player.swing = 1.0;
            enemies.forEach(e => { if (e.alive && e.mesh.position.distanceTo(player.pos) < 7) damageEnemy(e, c.id === 'yousuf' ? 62 : 40, 'player'); });
        } else {
            SFX.boom();
            const zone = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.5, 0.4, 14), new THREE.MeshBasicMaterial({ color: c.colorHex, transparent: true, opacity: 0.45 }));
            zone.position.set(aim.x, 0.2, aim.z); gameScene.add(zone);
            effects.push({ mesh: zone, pos: aim, life: 3.0, radius: 7.0, dmg: 24 });
            enemies.forEach(e => { if (e.alive && e.mesh.position.distanceTo(aim) < 8) damageEnemy(e, 36, 'player', c.id === 'thunder' ? 'stun' : c.id === 'ice' ? 'freeze' : null); });
        }
        updateHUD();
    }

    // =========================================================================
    // 6. UI RENDERING, HUD & MINIMAP
    // =========================================================================
    function renderCharDrawer() {
        const grid = document.getElementById('char-grid'); grid.innerHTML = '';
        CHARACTERS.forEach(c => {
            const card = document.createElement('div');
            card.className = 'rounded-xl p-2 cursor-pointer border-2 text-center ' + (c.id === selectedChar.id ? 'bg-purple-900/60 border-purple-400' : 'bg-slate-900/70 border-white/10');
            card.innerHTML = `<div class="w-8 h-8 rounded-full mx-auto mb-1" style="background:${c.color};box-shadow:0 0 10px ${c.color}"></div><div class="text-[11px] font-black font-['Inter'] text-white">${c.nameEn}</div>`;
            card.onclick = () => { if (window.bcOwns && !window.bcOwns(c.id)) return window.bcShop(); selectedChar = c; SFX.tone(540, 720, 0.06); updateLobbyCenterHero(); renderCharDrawer(); };
            grid.appendChild(card);
        });
        const c = selectedChar, bar = (v, m) => `<div class="h-2 bg-slate-800 rounded-full overflow-hidden"><div class="h-full" style="width:${Math.min(100, v / m * 100)}%;background:${c.color}"></div></div>`;
        const sk = (c.skills || []).map(k => `<div class="flex items-center gap-2 bg-black/30 rounded-lg px-2 py-1.5 text-xs"><span class="font-black font-['Inter'] text-amber-300 w-7">${k.key}</span><span>${k.icon}</span><span class="flex-1 text-white">${k.name}</span><span class="text-slate-400 font-['Inter']">${k.cd ? k.cd + 's' : '—'}</span></div>`).join('');
        document.getElementById('char-detail').innerHTML = `
            <div class="flex items-baseline justify-between"><span class="text-xl font-black text-white">${c.nameAr}</span><span class="font-black font-['Inter']" style="color:${c.color}">${c.nameEn}</span></div>
            <div class="text-xs text-slate-300 mb-3">${c.roleAr}</div>
            <div class="space-y-2 text-[11px] font-['Inter'] text-slate-300 mb-3">
                <div>HP ${c.hp}${bar(c.hp, 170)}</div><div>SPEED ${Math.round(c.speed)}${bar(c.speed, 18)}</div><div>AMMO ${c.ammo} • ${String(c.weaponType).toUpperCase()}${bar(c.ammo, 99)}</div>
            </div>
            <div class="space-y-1.5">${sk}</div>`;
    }

    function renderHUDSkills() {
        document.getElementById('hud-skills').innerHTML = selectedChar.skills.map((s, i) => `
            <div class="glass rounded-xl w-16 h-16 sm:w-20 sm:h-20 p-1.5 flex flex-col items-center justify-center relative border" style="border-color:${selectedChar.color}77">
                <span class="absolute top-0.5 left-1 text-[9px] font-black font-['Inter'] text-slate-300">${s.key}</span>
                <span class="text-xl sm:text-2xl">${s.icon}</span>
                <span class="text-[9px] font-bold text-white text-center leading-tight">${s.name}</span>
                <div id="skill-cd-${i}" class="skill-cd-overlay hidden">0</div>
            </div>
        `).join('');
    }

    function updateHUD() {
        updateMeta();
        document.getElementById('hud-hp').textContent = Math.ceil(player.hp);
        document.getElementById('hud-max-hp').textContent = player.maxHp;
        document.getElementById('hud-hp-bar').style.width = Math.max(0, (player.hp / player.maxHp) * 100) + '%';
        document.getElementById('hud-ammo').textContent = selectedChar.weaponType === 'sword' ? '∞' : player.ammo;
        document.getElementById('hud-kills').textContent = player.kills;
        document.getElementById('hud-alive').textContent = 1 + enemies.filter(e => e.alive).length;
        document.getElementById('hud-hero-name').textContent = selectedChar.nameEn;

        selectedChar.skills.forEach((s, i) => {
            const el = document.getElementById(`skill-cd-${i}`);
            if (!el) return;
            if (player.skillCd[i] > 0.05) { el.classList.remove('hidden'); el.textContent = Math.ceil(player.skillCd[i]); }
            else el.classList.add('hidden');
        });

        let near = POIS[0], minD = 1e9;
        POIS.forEach(p => { const d = Math.hypot(player.pos.x - p.x, player.pos.z - p.z); if (d < minD) { minD = d; near = p; } });
        document.getElementById('hud-poi-name').textContent = near.nameAr;
        document.getElementById('hud-poi-en').textContent = near.nameEn;
        document.getElementById('hud-poi-dot').style.background = near.color;
    }

    function drawMiniMap() {
        const ctx = document.getElementById('minimap-canvas').getContext('2d');
        const c = 72;
        ctx.fillStyle = '#0c4a6e'; ctx.fillRect(0, 0, 144, 144);
        ctx.beginPath(); ctx.arc(c, c, 60, 0, Math.PI * 2); ctx.fillStyle = '#1e5631'; ctx.fill();
        const sc = 60 / ISLAND_RADIUS;
        POIS.forEach(p => { ctx.beginPath(); ctx.arc(c + p.x * sc, c + p.z * sc, 3.8, 0, Math.PI * 2); ctx.fillStyle = p.color; ctx.fill(); });
        enemies.forEach(e => { if (!e.alive) return; ctx.beginPath(); ctx.arc(c + e.mesh.position.x * sc, c + e.mesh.position.z * sc, 2.8, 0, Math.PI * 2); ctx.fillStyle = e === BNT.h ? '#facc15' : '#ef4444'; ctx.fill(); });
        ctx.save(); ctx.translate(c + player.pos.x * sc, c + player.pos.z * sc); ctx.rotate(-player.yaw);
        ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(4, 4); ctx.lineTo(-4, 4); ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore();
    }

    // =========================================================================
    // 7. MAIN LOOP
    // =========================================================================
    function startMatch() {
        gameState = 'playing'; isScoped = false;
        player.hp = player.maxHp = selectedChar.hp;
        player.ammo = player.maxAmmo = selectedChar.ammo;
        player.kills = 0; player.dead = false; PL.streak = 0; PL.hs = 0; PL.prot = 2; PL.rt = 0; PL.lc = 0; PL.lv = null; PL.rk = rankOf(PL); BNT.h = null; BNT.base = 0; BNT.t = 0; BNT.cd = 3; $id('bc-death').classList.add('hidden'); player.pos.set(0, 2.2, 22); player.vel.set(0, 0, 0);
        player.yaw = 0; player.pitch = 0; player.skillCd = [0, 0, 0, 0];
        projectiles.forEach(p => gameScene.remove(p.mesh)); projectiles = [];
        effects.forEach(ef => gameScene.remove(ef.mesh)); effects = [];
        buildFPWeapon(selectedChar); if (playerBody) gameScene.remove(playerBody); playerBody = createBlockyCharacterMesh(selectedChar); playerBody.visible = false; gameScene.add(playerBody); MODE = MODE_KEYS[modeIdx]; spawnEnemies(); setupMode(); renderHUDSkills(); updateHUD();

        document.getElementById('lobby-screen').classList.add('hidden');
        document.getElementById('end-screen').classList.add('hidden');
        document.getElementById('pause-overlay').classList.add('hidden');
        document.getElementById('sniper-scope').classList.add('hidden');
        document.getElementById('hud').classList.remove('hidden');
        document.getElementById('crosshair').classList.remove('hidden');
        const canvas = document.getElementById('game-canvas');
        if (canvas.requestPointerLock) canvas.requestPointerLock();
    }

    function returnToLobby() {
        gameState = 'lobby'; isScoped = false; refreshLobbyRank();
        if (document.pointerLockElement) document.exitPointerLock();
        document.getElementById('hud').classList.add('hidden');
        document.getElementById('crosshair').classList.add('hidden');
        document.getElementById('sniper-scope').classList.add('hidden');
        document.getElementById('pause-overlay').classList.add('hidden');
        document.getElementById('end-screen').classList.add('hidden');
        document.getElementById('lobby-screen').classList.remove('hidden');
    }

    function endGame(win, place) {
        gameState = win ? 'victory' : 'defeat'; isScoped = false;
        if (document.pointerLockElement) document.exitPointerLock();
        document.getElementById('hud').classList.add('hidden');
        document.getElementById('crosshair').classList.add('hidden');
        document.getElementById('sniper-scope').classList.add('hidden');
        document.getElementById('end-screen').classList.remove('hidden');
        document.getElementById('end-icon').textContent = win ? '🏆' : '💀';
        document.getElementById('end-title').textContent = win ? 'نصر أسطوري!' : 'انتهت المعركة';
        document.getElementById('end-subtitle').textContent = win ? 'VICTORY ROYALE' : (place ? 'PLACE #' + place : 'DEFEAT');
        document.getElementById('end-kills').textContent = player.kills;
        document.getElementById('end-hero').textContent = selectedChar.nameEn;
    }

    let fpsFrames = 0, fpsTimer = 0, hudTimer = 0;
    function animate() {
        requestAnimationFrame(animate);
        const dt = Math.min(clock.getDelta(), 0.05);
        fpsFrames++; fpsTimer += dt;
        if (fpsTimer >= 0.5) {
            const fps = Math.round(fpsFrames / fpsTimer);
            const el = document.getElementById('hud-fps');
            if (el) el.textContent = fps;
            autoScale(fps);
            fpsFrames = 0; fpsTimer = 0;
        }

        if (gameState === 'lobby') {
            if (lobbyCenterHero) lobbyCenterHero.rotation.y = Math.sin(clock.elapsedTime * 0.7) * 0.25;
            if (lobbyLeftHero) lobbyLeftHero.rotation.y = 0.28 + Math.sin(clock.elapsedTime * 0.6 + 1) * 0.12;
            if (lobbyRightHero) lobbyRightHero.rotation.y = -0.28 + Math.sin(clock.elapsedTime * 0.6 + 2) * 0.12;
            renderer.render(lobbyScene, lobbyCamera);
            return;
        }

        if (gameState === 'playing') {
            tickPlayer(dt);
            if (player.fireCd > 0) player.fireCd -= dt;
            for (let i = 0; i < 4; i++) if (player.skillCd[i] > 0) player.skillCd[i] = Math.max(0, player.skillCd[i] - dt);

            const isSniper = selectedChar.weaponType === 'sniper';
            const targetFov = isScoped ? (isSniper ? 24 : 42) : 75;
            gameCamera.fov += (targetFov - gameCamera.fov) * Math.min(1, dt * 14);
            gameCamera.updateProjectionMatrix();

            const scopeEl = document.getElementById('sniper-scope');
            const crossEl = document.getElementById('crosshair');
            if (isScoped && isSniper) {
                scopeEl.classList.remove('hidden');
                crossEl.classList.add('hidden');
            } else {
                scopeEl.classList.add('hidden');
                crossEl.classList.remove('hidden');
                crossEl.classList.toggle('ads', isScoped);
            }

            const fwd = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
            const rgt = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
            const mv = new THREE.Vector3();
            if (!player.dead && keys['KeyW']) mv.add(fwd); if (!player.dead && keys['KeyS']) mv.sub(fwd);
            if (!player.dead && keys['KeyD']) mv.add(rgt); if (!player.dead && keys['KeyA']) mv.sub(rgt);
            const moving = mv.lengthSq() > 0;
            if (moving) {
                const spdMult = isScoped ? 0.62 : (keys['ShiftLeft'] ? 1.42 : 1);
                mv.normalize().multiplyScalar(selectedChar.speed * spdMult * dt);
                player.pos.x += mv.x; player.pos.z += mv.z;
                if (!player.drop) resolveCollision(player.pos, 0.9);
                player.bob += dt * 10;
            }
            if (!player.dead && keys['Space'] && player.grounded) { player.vel.y = 11.2; player.grounded = false; SFX.jump(); }
            player.vel.y -= 26 * dt; player.pos.y += player.vel.y * dt;
            if (player.pos.y <= 2.2) { player.pos.y = 2.2; player.vel.y = 0; player.grounded = true; }

            gameCamera.position.copy(player.pos);
            gameCamera.rotation.order = 'YXZ'; gameCamera.rotation.y = player.yaw; gameCamera.rotation.x = player.pitch;
            if (playerBody) {
                playerBody.visible = tp;
                if (tp) {
                    gameCamera.position.set(player.pos.x + Math.sin(player.yaw) * 5.5, player.pos.y + 1.4, player.pos.z + Math.cos(player.yaw) * 5.5);
                    playerBody.position.set(player.pos.x, player.pos.y - 2.2, player.pos.z); playerBody.rotation.y = player.yaw + Math.PI;
                    animateChar(playerBody, dt, player.dead ? 0 : (moving ? (keys['ShiftLeft'] ? 1.4 : 1) : 0), !player.grounded);
                }
            }

            if (weaponGroup) {
                weaponGroup.visible = !player.dead && !tp && !(isScoped && isSniper);
                player.recoil = Math.max(0, player.recoil - dt * 7);
                player.swing = Math.max(0, player.swing - dt * 4.5);
                const bobY = moving ? Math.sin(player.bob) * 0.025 : 0;
                const targetX = isScoped ? 0.0 : (selectedChar.weaponType === 'sword' ? 0.45 : 0.36);
                weaponGroup.position.x += (targetX - weaponGroup.position.x) * Math.min(1, dt * 12);
                weaponGroup.position.y = (selectedChar.weaponType === 'sword' ? -0.42 : -0.32) + bobY;
                weaponGroup.position.z = (selectedChar.weaponType === 'sword' ? -0.7 : -0.62) + player.recoil * 0.14;
                if (selectedChar.weaponType === 'sword') {
                    weaponGroup.rotation.x = -0.35 - Math.sin(player.swing * Math.PI) * 1.1;
                }
            }
            if (keys['MouseLeft']) primaryAttack();

            enemies.forEach(e => {
                if (!e.alive) { e.rt -= dt; if (e.rt <= 0 && MODE !== 'br') respawnEnemy(e); return; }
                if (e.drop) { e.y -= (e.y > 55 ? 40 : 11) * dt; e.mesh.position.y = e.y; animateChar(e.mesh, dt, 0, true); e.chute.visible = e.y > 0; if (e.y <= 0) { e.y = 0; e.drop = false; e.chute.visible = false; } return; }
                if (e.aimPen > 0) e.aimPen -= dt;
                if (e.prot > 0) { e.prot -= dt; e.mesh.visible = Math.floor(e.prot * 10) % 2 === 0 || e.prot <= 0; } else e.mesh.visible = true;
                if (e.stun > 0) { e.stun -= dt; return; }
                const spd = e.slow > 0 ? 0.45 : 1; if (e.slow > 0) e.slow -= dt;

                const L = e.rk + Math.floor(rankOf(PL) / 2);
                let targetPos = player.pos;
                let targetObj = 'player';
                let minDist = (player.dead || e.team === 0) ? 1e9 : e.mesh.position.distanceTo(player.pos) * (BNT.h === PL ? 0.55 : 1);

                for (const other of enemies) {
                    if (!other.alive || other === e || other.team === e.team) continue;
                    const d = e.mesh.position.distanceTo(other.mesh.position) * (BNT.h === other ? 0.55 : 1);
                    if (d < minDist) { minDist = d; targetPos = other.mesh.position; targetObj = other; }
                }

                if (MODE === 'br' && Math.hypot(e.mesh.position.x, e.mesh.position.z) > STORM.R - 8) { targetPos = ZERO; targetObj = 'zone'; }
                const toT = new THREE.Vector3().subVectors(targetPos, e.mesh.position); toT.y = 0;
                const dist = toT.length();
                e.mesh.lookAt(targetPos.x, e.mesh.position.y, targetPos.z);

                const sp = (6.5 + L * 0.25) * spd * dt;
                if (e.wall > 0) { e.wall -= dt; const sd = new THREE.Vector3(-toT.z, 0, toT.x).normalize(); e.mesh.position.add(sd.multiplyScalar(sp * e.strafeDir)); }
                else if (dist > 16) e.mesh.position.add(toT.normalize().multiplyScalar(sp));
                else { const side = new THREE.Vector3(-toT.z, 0, toT.x).normalize(); e.mesh.position.add(side.multiplyScalar(3.2 * e.strafeDir * spd * dt)); }
                const bx = e.mesh.position.x, bz = e.mesh.position.z;
                resolveCollision(e.mesh.position, 0.9);
                if (Math.abs(bx - e.mesh.position.x) + Math.abs(bz - e.mesh.position.z) > 0.05) { e.wall = 0.9; if (rnd2() < 0.5) e.strafeDir *= -1; }
                e.jt -= dt; if (e.jt <= 0 && e.y === 0) { e.vy = 9; e.jt = 2 + rnd2() * 3; }
                e.vy -= 26 * dt; e.y += e.vy * dt; if (e.y <= 0) { e.y = 0; e.vy = 0; } e.mesh.position.y = e.y;
                animateChar(e.mesh, dt, spd, e.y > 0.05);

                e.shootTimer -= dt;
                if (e.shootTimer <= 0 && dist < 85 + L * 4 && targetObj !== 'zone' && !(e.team === 0 && targetObj === 'player')) {
                    e.shootTimer = Math.max(0.32, 1.0 - L * 0.055) + Math.random() * Math.max(0.25, 1.0 - L * 0.06);
                    const orig = e.mesh.position.clone().add(new THREE.Vector3(0, 1.8, 0));
                    const aimPos = targetObj === 'player' ? targetPos : targetPos.clone().add(new THREE.Vector3(0, 1.6, 0));
                    const dir = new THREE.Vector3().subVectors(aimPos, orig);
                    const acc = (1 - Math.min(0.85, L * 0.06)) * (e.aimPen > 0 ? 2.8 : 1);
                    dir.x += (Math.random() - 0.5) * 0.08 * dist * 0.06 * acc;
                    dir.z += (Math.random() - 0.5) * 0.08 * dist * 0.06 * acc;
                    spawnProj(orig, dir, 44 + L * 2, e.char.projColor, 8 + L * 0.9, e);
                }
            });

            for (let i = projectiles.length - 1; i >= 0; i--) {
                const p = projectiles[i]; p.life -= dt; p.mesh.position.addScaledVector(p.vel, dt);
                let hit = false;
                for (const e of enemies) {
                    if (!e.alive || e === p.owner || (p.owner && teamOf(p.owner) === e.team)) continue;
                    const zn = hitZone(e, p, dt);
                    if (zn) { damageEnemy(e, p.dmg, p.owner, null, zn); hit = true; break; }
                }
                const pdx = p.mesh.position.x - player.pos.x, pdz = p.mesh.position.z - player.pos.z, pdy = p.mesh.position.y - player.pos.y;
                if (!hit && !player.dead && teamOf(p.owner) !== 0 && pdx * pdx + pdz * pdz < 1.3 && pdy > -2.4 && pdy < 0.8) {
                    hit = true;
                    if (PL.prot <= 0) {
                        const ph = pdy > -0.55; if (ph) SFX.headshot();
                        player.hp = Math.max(0, player.hp - p.dmg * (ph ? 1.3 : pdy < -1.5 ? 0.8 : 1)); flash(ph ? 'rgba(239,68,68,0.65)' : 'rgba(239,68,68,0.4)');
                        if (p.owner && p.owner.dd !== undefined) p.owner.dd += p.dmg;
                        if (player.hp <= 0) killPlayer(p.owner);
                    }
                }
                if (!hit) { const pp = p.mesh.position; for (const o of obstacles) if (pp.x > o.minX && pp.x < o.maxX && pp.z > o.minZ && pp.z < o.maxZ && pp.y < (o.h || 12)) { hit = true; break; } }
                if (hit || p.life <= 0) { gameScene.remove(p.mesh); projectiles.splice(i, 1); }
            }

            for (let i = effects.length - 1; i >= 0; i--) {
                const ef = effects[i]; ef.life -= dt;
                enemies.forEach(e => { if (e.alive && e.mesh.position.distanceTo(ef.pos) < ef.radius) damageEnemy(e, ef.dmg * dt, 'player'); });
                if (ef.life <= 0) { gameScene.remove(ef.mesh); effects.splice(i, 1); }
            }

            tickBounty(dt); tickWorld(dt); tickMode(dt);
            hudTimer += dt;
            if (hudTimer >= 0.1) { hudTimer = 0; updateHUD(); drawMiniMap(); }
        }
        renderer.render(gameScene, gameCamera);
    }

    // =========================================================================
    // 8. EVENTS & BOOT
    // =========================================================================
    window.addEventListener('resize', () => {
        applyRes();
        if (lobbyCamera) { lobbyCamera.aspect = window.innerWidth / window.innerHeight; lobbyCamera.updateProjectionMatrix(); }
        if (gameCamera) { gameCamera.aspect = window.innerWidth / window.innerHeight; gameCamera.updateProjectionMatrix(); }
    });
    window.addEventListener('keydown', e => {
        keys[e.code] = true;
        if (e.code === 'Enter' && gameState === 'lobby') startMatch();
        if (e.code === 'KeyT' && !document.activeElement.matches('input')) {
            e.preventDefault(); document.getElementById('chat-box').classList.toggle('hidden');
            document.getElementById('chat-input').focus();
        }
        if (e.code === 'KeyV' && gameState === 'playing') tp = !tp;
        if (gameState !== 'playing') return;
        if (e.code === 'KeyQ') triggerSkill(selectedChar.skills.findIndex(s => s.key === 'Q'));
        if (e.code === 'KeyE') triggerSkill(selectedChar.skills.findIndex(s => s.key === 'E'));
        if (e.code === 'KeyR') {
            const ri = selectedChar.skills.findIndex(s => s.key === 'R');
            if (ri !== -1) triggerSkill(ri); else reloadWeapon();
        }
        if (e.code === 'Digit1' || e.code === 'KeyF') triggerSkill(1);
    });
    window.addEventListener('keyup', e => keys[e.code] = false);
    window.addEventListener('mousemove', e => {
        if (gameState !== 'playing' || document.pointerLockElement !== document.getElementById('game-canvas')) return;
        const sens = isScoped ? 0.00105 : 0.0022;
        player.yaw -= e.movementX * sens;
        player.pitch = Math.max(-1.4, Math.min(1.4, player.pitch - e.movementY * sens));
    });
    window.addEventListener('mousedown', e => {
        if (gameState !== 'playing') return;
        if (document.pointerLockElement !== document.getElementById('game-canvas')) { document.getElementById('game-canvas').requestPointerLock(); return; }
        if (e.button === 0) { keys['MouseLeft'] = true; primaryAttack(); }
        if (e.button === 2) { isScoped = true; }
    });
    window.addEventListener('mouseup', e => {
        if (e.button === 0) keys['MouseLeft'] = false;
        if (e.button === 2) isScoped = false;
    });
    window.addEventListener('contextmenu', e => { if (gameState === 'playing') e.preventDefault(); });
    document.addEventListener('pointerlockchange', () => {
        if (document.pointerLockElement !== document.getElementById('game-canvas') && gameState === 'playing') {
            isScoped = false; gameState = 'paused'; document.getElementById('pause-overlay').classList.remove('hidden');
        }
    });

    document.getElementById('start-btn').onclick = startMatch;
    document.getElementById('play-again-btn').onclick = startMatch;
    document.getElementById('resume-btn').onclick = () => { gameState = 'playing'; document.getElementById('pause-overlay').classList.add('hidden'); document.getElementById('game-canvas').requestPointerLock(); };
    document.getElementById('pause-lobby-btn').onclick = returnToLobby;
    document.getElementById('end-lobby-btn').onclick = returnToLobby;
    document.getElementById('nav-gamemode').onclick = () => { modeIdx = (modeIdx + 1) % GAME_MODES.length; document.getElementById('mode-label').textContent = GAME_MODES[modeIdx]; SFX.tone(600, 750, 0.05); };
    document.getElementById('nav-chars').onclick = () => { renderCharDrawer(); document.getElementById('char-drawer').classList.remove('hidden'); };
    document.getElementById('close-char-drawer').onclick = () => document.getElementById('char-drawer').classList.add('hidden');
    document.getElementById('invite-friend-btn').onclick = () => {
        const ally = CHARACTERS[2 + Math.floor(Math.random() * 6)];
        if (lobbyRightHero) lobbyScene.remove(lobbyRightHero);
        lobbyRightHero = createBlockyCharacterMesh(ally);
        lobbyRightHero.position.set(3.4, 0.35, -1.2); lobbyRightHero.rotation.y = -0.28;
        lobbyScene.add(lobbyRightHero);
        document.getElementById('right-slot-sub').textContent = 'BOT ALLY';
        document.getElementById('right-slot-name').textContent = ally.nameEn;
        SFX.heal();
    };
    const openSettings = () => document.getElementById('settings-modal').classList.remove('hidden');
    document.getElementById('lobby-settings-btn').onclick = openSettings;
    document.getElementById('bottom-settings-btn').onclick = openSettings;
    document.getElementById('close-settings').onclick = () => document.getElementById('settings-modal').classList.add('hidden');
    document.querySelectorAll('.gfx-btn').forEach(b => b.onclick = () => applyGraphics(b.dataset.gfx));

    const openInfo = (t, body) => { document.getElementById('info-title').textContent = t; document.getElementById('info-body').textContent = body; document.getElementById('info-modal').classList.remove('hidden'); };
  
  document.getElementById('nav-shop').onclick = () => openInfo('🛍️ SHOP / المتجر', 'جميع الشخصيات الـ 9 مفتوحة مجاناً في الموسم الأول (SEASON 01)!');
    document.getElementById('nav-events').onclick = () => openInfo('📅 EVENTS / المهام', 'مهمة اليوم: ابقَ آخر ناجٍ في وضع الكل ضد الكل (FFA)!');
    document.getElementById('bottom-help-btn').onclick = () => openInfo('❓ HELP / المساعدة', 'WASD للحركة، Space للقفز، LMB لإطلاق النار، RMB للسكوب والتصويب، 1/F للسلاح القريب، و Q/E/R للمهارات.');
    document.getElementById('lobby-friends-btn').onclick = () => openInfo('👥 FRIENDS', 'اضغط على الدائرة الفارغة (+) على يمين اللوبي لدعوة صديق بوت.');
    document.getElementById('bottom-friends-btn').onclick = () => openInfo('👥 FRIENDS', 'اضغط على الدائرة الفارغة (+) على يمين اللوبي لدعوة صديق بوت.');
    document.getElementById('close-info').onclick = () => document.getElementById('info-modal').classList.add('hidden');

    document.getElementById('lobby-mute-btn').onclick = () => { SFX.muted = !SFX.muted; document.getElementById('lobby-mute-icon').textContent = SFX.muted ? '🔇' : '🔊'; };
    document.getElementById('lobby-chat-trigger').onclick = () => { document.getElementById('chat-box').classList.toggle('hidden'); document.getElementById('chat-input').focus(); };
    document.getElementById('chat-send').onclick = () => {
        const inp = document.getElementById('chat-input');
        if (!inp.value.trim()) return;
        const m = document.createElement('div');
        m.innerHTML = `<strong class="text-amber-300">[PLAYER]</strong> ${inp.value}`;
        document.getElementById('chat-messages').appendChild(m);
        inp.value = '';
    };

    window.onload = function () {
        const canvas = document.getElementById('game-canvas');
        renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, powerPreference: 'high-performance' });
        applyGraphics('med');
        buildCrystalCaveLobby();
        buildBattleMap();
        loadProg(); refreshLobbyRank(); initLogin();
        animate();
    };
    