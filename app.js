// WAKU 30 — Minimal One-Screen Tamagotchi + Real-Date Routine Engine
(function () {
  'use strict';

  const DATA = window.PocketData;
  const SFX = window.PocketSFX;
  const STORAGE_KEY = 'waku_stride30_save_v3';

  function toDateKey(dateObj) {
    const d = dateObj || new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  function addDays(key, delta) {
    const [y, m, d] = key.split('-').map(Number);
    return toDateKey(new Date(y, m - 1, d + delta));
  }
  function diffDays(a, b) {
    const [y1, m1, d1] = a.split('-').map(Number);
    const [y2, m2, d2] = b.split('-').map(Number);
    return Math.floor((new Date(y2, m2 - 1, d2) - new Date(y1, m1 - 1, d1)) / 86400000);
  }
  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function createDefaultState() {
    const today = toDateKey();
    return {
      startDate: today,
      lastVisitDate: today,
      demoDayOffset: 0,
      coins: 150,
      tickets: 2,
      pity: 0,
      corruption: 0,
      poops: 0,
      sick: false,
      resting: false,
      restPasses: 3,
      stats: { fire: 0, water: 0, nature: 0, career: 0 },
      lastGrowthLv: 1,
      claimedRewardLevels: [1],
      routines: [
        { id: 'r_fire',   title: '운동 20분',   axis: 'fire' },
        { id: 'r_water',  title: '독서 15p',    axis: 'water' },
        { id: 'r_nature', title: '물 1.5L·숙면', axis: 'nature' },
        { id: 'r_career', title: '핵심 할일 3개', axis: 'career' },
      ],
      dailyLogs: {},
      discovered: ['blank_ball'],
      trainerName: 'STRIDER 30',
      petNickname: '',
      cardMemo: '',
      cardFrame: 'y2k',
      shell: 'clear_pink',
      keyring: 'pastel_beads',
      wallpaper: 'pastel_cloud',
      placedStickers: [
        { uid: 'st1', id: 'sparkle', x: 15, y: 15, rot: -12 },
        { uid: 'st2', id: 'heart', x: 84, y: 16, rot: 14 },
      ],
      owned: {
        shells: ['clear_pink', 'clear_mint'],
        keyrings: ['none', 'pastel_beads'],
        wallpapers: ['pastel_cloud', 'classic_gb'],
        stickers: ['heart', 'star', 'sparkle'],
      },
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const p = JSON.parse(raw);
      const def = createDefaultState();
      return {
        ...def, ...p,
        stats: { ...def.stats, ...(p.stats || {}) },
        owned: {
          shells: p.owned?.shells || def.owned.shells,
          keyrings: p.owned?.keyrings || def.owned.keyrings,
          wallpapers: p.owned?.wallpapers || def.owned.wallpapers,
          stickers: p.owned?.stickers || def.owned.stickers,
        },
      };
    } catch (_) {
      return createDefaultState();
    }
  }

  let state = loadState();
  let undoSnap = null;
  let activeTab = 'care';
  let activeDecoTab = 'shells';
  let selectedStickerUid = null;
  let cachedPersona = null;
  let isTabVisible = !document.hidden;
  let rafId = null;

  const $ = (id) => document.getElementById(id);
  const lcdCtx = $('lcd-canvas').getContext('2d');
  const anim = { x: 120, dir: 1, lastMove: 0, particles: [], eating: null, cleaning: 0, jump: 0, happyTicks: 0 };

  function save() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {} }
  function activeDate() { return addDays(toDateKey(), state.demoDayOffset || 0); }
  function dayNum() { return Math.max(1, Math.min(30, diffDays(state.startDate, activeDate()) + 1)); }
  function todayLog() {
    const k = activeDate();
    if (!state.dailyLogs[k]) state.dailyLogs[k] = { completedIds: [], sloth: false, stamp: null };
    return state.dailyLogs[k];
  }
  function getPersona() {
    if (!cachedPersona) cachedPersona = DATA.analyzePersonality(state.stats, state.corruption, dayNum());
    return cachedPersona;
  }

  let toastTimer = null;
  function toast(msg) {
    const el = $('lcd-toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 1800);
  }
  function shakeKeyring() {
    const el = $('keyring-chain');
    el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
  }

  function copyReliable(text, okCb) {
    const fallback = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.top = '-9999px';
        document.body.appendChild(ta); ta.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        return ok;
      } catch (_) { return false; }
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(() => { SFX.confirm(); okCb(); }).catch(() => { if (fallback()) { SFX.confirm(); okCb(); } });
    } else if (fallback()) { SFX.confirm(); okCb(); }
  }

  function syncCalendar() {
    const k = activeDate();
    if (state.lastVisitDate !== k) {
      const gap = diffDays(state.lastVisitDate, k);
      if (gap > 0) {
        const prev = state.dailyLogs[state.lastVisitDate];
        if (state.resting) {
          // Rest mode protects completely from poop & sickness!
          state.resting = false;
        } else if (!prev || prev.completedIds.length === 0) {
          state.poops = Math.min(3, state.poops + 1);
          state.corruption = Math.min(100, state.corruption + Math.min(24, gap * 12));
          if (gap >= 2 || state.poops >= 2) {
            state.sick = true;
          }
        }
      }
      state.lastVisitDate = k;
      save();
    }
  }

  // ============================================================================
  // UI RENDER
  // ============================================================================
  function updateUI(skipInputs) {
    cachedPersona = DATA.analyzePersonality(state.stats, state.corruption, dayNum());
    const p = cachedPersona;
    const log = todayLog();

    if (!state.discovered.includes(p.archetype.id)) state.discovered.push(p.archetype.id);

    $('hud-day').textContent = `D-${dayNum()}`;
    $('hud-coins').textContent = state.coins;
    $('chip-stage').textContent = `Lv.${p.growth.current.lv}`;
    $('status-monster-name').textContent = state.petNickname || p.archetype.name;
    $('stat-fire').textContent = state.stats.fire;
    $('stat-water').textContent = state.stats.water;
    $('stat-nature').textContent = state.stats.nature;
    $('stat-career').textContent = state.stats.career;

    const curDate = activeDate();
    const [, mm, dd] = curDate.split('-');
    const isDemo = (state.demoDayOffset || 0) > 0;
    $('today-date-chip').textContent = state.resting ? '🏖️ 휴식 중' : state.sick ? '🤒 감기 걸림!' : `${Number(mm)}월 ${Number(dd)}일${isDemo ? ' (체험)' : ' (오늘)'}`;
    if ($('rest-left')) $('rest-left').textContent = state.restPasses;
    if ($('btn-rest-toggle')) $('btn-rest-toggle').classList.toggle('active', !!state.resting);
    const validIds = new Set(state.routines.map((r) => r.id));
    const completedCount = log.completedIds.filter((id) => validIds.has(id)).length;
    $('today-progress-badge').textContent = `${completedCount} / ${state.routines.length}`;
    $('btn-undo-last').hidden = !undoSnap;
    $('gacha-cost').textContent = state.tickets > 0 ? `🎟️${state.tickets}` : '40🪙';

    const shellEl = $('tama-shell');
    Object.values(DATA.SHELLS).forEach((s) => shellEl.classList.remove(s.cssClass));
    const curShell = DATA.SHELLS[state.shell] || DATA.SHELLS.clear_pink;
    shellEl.classList.add(curShell.cssClass);

    const wingsWrap = $('shell-wings');
    if (curShell.wings) {
      wingsWrap.hidden = false;
      const wEmoji = curShell.wings === 'angel' ? '🪽' : '🦇';
      $('wing-left').textContent = wEmoji; $('wing-right').textContent = wEmoji;
    } else wingsWrap.hidden = true;

    const kr = DATA.KEYRINGS[state.keyring];
    $('keyring-chain').innerHTML = (!kr || kr.id === 'none') ? '' :
      kr.beads.map((c) => `<span class="bead" style="background:${c}"></span>`).join('') + `<span class="keyring-charm">${kr.charm}</span>`;

    renderChecklist();
    renderStamps();
    $('dex-count-badge').textContent = `${state.discovered.length} / ${Object.keys(DATA.ARCHETYPES).length}`;

    if (!skipInputs) {
      $('card-trainer-name').value = state.trainerName || '';
      $('card-pet-name').value = state.petNickname || '';
      $('card-memo').value = state.cardMemo || '';
    }
    if (activeTab === 'card') { renderDex(); scheduleCard(); }
    save();
  }

  const AXIS_ICON = { fire: '🔥', water: '💧', nature: '🌿', career: '☕' };
  const AXIS_FOOD = { fire: '🥩', water: '🫐', nature: '🥗', career: '🧋' };

  function renderChecklist() {
    const wrap = $('routine-checklist');
    const log = todayLog();
    wrap.innerHTML = '';
    if (state.routines.length === 0) {
      wrap.innerHTML = '<div class="checklist-empty">아래 입력창에서 나만의 루틴을 추가해 보세요! (갯수 제한 없음)</div>';
      return;
    }
    state.routines.forEach((rt) => {
      const done = log.completedIds.includes(rt.id);
      const row = document.createElement('div');
      row.className = `routine-item${done ? ' checked' : ''}`;
      row.innerHTML = `
        <button type="button" class="ri-check-btn">${done ? '✓' : ''}</button>
        <span class="ri-title">${esc(rt.title)}</span>
        <span class="ri-axis">${AXIS_ICON[rt.axis] || '✨'}</span>
        <button type="button" class="ri-del" title="루틴 삭제">×</button>
      `;
      const toggle = () => toggleRoutine(rt);
      row.querySelector('.ri-check-btn').onclick = toggle;
      row.querySelector('.ri-title').onclick = toggle;
      row.querySelector('.ri-del').onclick = () => {
        state.routines = state.routines.filter((x) => x.id !== rt.id);
        log.completedIds = log.completedIds.filter((id) => id !== rt.id);
        recomputeStamp(log);
        SFX.cancel(); updateUI();
      };
      wrap.appendChild(row);
    });
  }

  function snapshot() {
    undoSnap = JSON.stringify({
      stats: state.stats, coins: state.coins, corruption: state.corruption,
      poops: state.poops, dailyLogs: state.dailyLogs,
    });
  }

  function recomputeStamp(log) {
    if (log.sloth && log.completedIds.length === 0) { log.stamp = 'dark'; return; }
    if (!log.completedIds.length) { log.stamp = null; return; }
    const last = state.routines.find((r) => r.id === log.completedIds[log.completedIds.length - 1]);
    log.stamp = last ? last.axis : 'fire';
  }

  function toggleRoutine(rt) {
    snapshot();
    const log = todayLog();
    const idx = log.completedIds.indexOf(rt.id);
    if (idx >= 0) {
      log.completedIds.splice(idx, 1);
      state.stats[rt.axis] = Math.max(0, state.stats[rt.axis] - 15);
      state.coins = Math.max(0, state.coins - 20);
      recomputeStamp(log);
      SFX.cancel();
    } else {
      log.completedIds.push(rt.id);
      log.sloth = false;
      state.resting = false;
      state.sick = false;
      state.stats[rt.axis] += 15;
      state.coins += 20;
      state.corruption = Math.max(0, state.corruption - 12);
      recomputeStamp(log);
      anim.happyTicks = 75;
      anim.eating = { emoji: AXIS_FOOD[rt.axis] || '✨', timer: 0 };
      shakeKeyring(); SFX.eat();
      toast(`${AXIS_ICON[rt.axis]} +15 · +20🪙`);
    }
    updateUI();
    checkLevelUp();
  }

  function renderStamps() {
    let done = 0, html = '';
    const cur = dayNum();
    const totalRoutines = Math.max(1, state.routines.length);
    for (let d = 1; d <= 30; d++) {
      const log = state.dailyLogs[addDays(state.startDate, d - 1)];
      let cls = 'stamp-cell', icon = d;
      if (log && log.completedIds && log.completedIds.length >= totalRoutines) {
        done++;
        cls += ' done-all';
        icon = '✦';
      } else if (log && log.completedIds && log.completedIds.length > 0) {
        done++;
        cls += ' done-part';
        icon = '✓';
      } else if (log && log.stamp === 'rest') {
        done++;
        cls += ' done-rest';
        icon = '☁';
      } else if (log && log.sloth) {
        cls += ' done-dark';
        icon = '·';
      } else if (d === cur) {
        cls += ' current';
      }
      html += `<div class="${cls}">${icon}</div>`;
    }
    $('stamp-grid').innerHTML = html;
    $('stamp-summary').textContent = `${done} / 30`;
  }

  function checkLevelUp() {
    const p = getPersona();
    const lv = p.growth.current.lv;
    if (lv > state.lastGrowthLv) {
      state.lastGrowthLv = lv;
      if (!state.claimedRewardLevels.includes(lv)) {
        state.claimedRewardLevels.push(lv);
        state.coins += 30;
        if (lv % 3 === 0) state.tickets += 1;
      }
      const ctx = $('evo-canvas').getContext('2d');
      ctx.clearRect(0, 0, 140, 140);
      DATA.drawWakuBall(ctx, 70, 76, { persona: p, stats: state.stats, corruption: state.corruption, day: dayNum(), tick: 12, happy: true, radius: 30 });
      $('evo-tag').textContent = `Lv.${lv} / 12`;
      $('evo-title').textContent = p.archetype.name;
      $('evo-sub').textContent = p.growth.current.unlock;
      $('evo-modal').hidden = false;
      SFX.evolveFanfare();
      updateUI();
    }
  }

  // ============================================================================
  // STICKERS (DRAG + TAP TO DELETE)
  // ============================================================================
  function renderStickers() {
    const layer = $('sticker-layer');
    layer.innerHTML = '';
    state.placedStickers.forEach((item) => {
      const def = DATA.STICKERS[item.id];
      if (!def) return;
      const el = document.createElement('div');
      el.className = `placed-sticker${selectedStickerUid === item.uid ? ' selected-sticker' : ''}`;
      el.style.left = `${item.x}%`; el.style.top = `${item.y}%`;
      el.style.transform = `translate(-50%,-50%) rotate(${item.rot || 0}deg)`;
      el.innerHTML = (def.badge
        ? `<span class="placed-sticker-badge" style="background:${def.bg}">${esc(def.badge)}</span>`
        : `<span class="placed-sticker-emoji">${def.text}</span>`) + `<button type="button" class="sticker-del-x">✕</button>`;

      const delX = el.querySelector('.sticker-del-x');
      delX.onpointerdown = (e) => e.stopPropagation();
      delX.onclick = (e) => {
        e.stopPropagation();
        state.placedStickers = state.placedStickers.filter((s) => s.uid !== item.uid);
        selectedStickerUid = null; SFX.cancel(); renderStickers(); save();
      };

      let sx = 0, sy = 0, ox = item.x, oy = item.y, moved = false;
      el.onpointerdown = (e) => {
        if (e.target === delX) return;
        e.stopPropagation(); el.setPointerCapture(e.pointerId); el.classList.add('dragging');
        sx = e.clientX; sy = e.clientY; ox = item.x; oy = item.y; moved = false;
      };
      el.onpointermove = (e) => {
        if (!el.classList.contains('dragging')) return;
        const r = $('tama-shell').getBoundingClientRect();
        const dx = ((e.clientX - sx) / r.width) * 100, dy = ((e.clientY - sy) / r.height) * 100;
        if (Math.abs(dx) > 1.2 || Math.abs(dy) > 1.2) moved = true;
        item.x = Math.max(6, Math.min(94, ox + dx)); item.y = Math.max(6, Math.min(94, oy + dy));
        el.style.left = `${item.x}%`; el.style.top = `${item.y}%`;
      };
      el.onpointerup = (e) => {
        if (!el.classList.contains('dragging')) return;
        el.classList.remove('dragging');
        try { el.releasePointerCapture(e.pointerId); } catch (_) {}
        if (moved) { SFX.sticker(); save(); }
        else { selectedStickerUid = selectedStickerUid === item.uid ? null : item.uid; SFX.beep(); renderStickers(); }
      };
      layer.appendChild(el);
    });
  }

  // ============================================================================
  // DECO & 1-CLICK GACHA
  // ============================================================================
  function renderDeco() {
    $('sticker-toolbar').hidden = activeDecoTab !== 'stickers';
    const map = {
      shells: [DATA.SHELLS, state.owned.shells, state.shell],
      stickers: [DATA.STICKERS, state.owned.stickers, null],
      keyrings: [DATA.KEYRINGS, state.owned.keyrings, state.keyring],
      wallpapers: [DATA.WALLPAPERS, state.owned.wallpapers, state.wallpaper],
    };
    const [cat, owned, eq] = map[activeDecoTab];
    const grid = $('deco-grid');
    grid.innerHTML = '';

    Object.values(cat).forEach((item) => {
      const has = owned.includes(item.id);
      const on = activeDecoTab !== 'stickers' && eq === item.id;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `item-card${on ? ' equipped' : ''}`;

      const prev = activeDecoTab === 'shells'
        ? `<div class="item-preview" style="background:${item.swatch};border-radius:50%">${item.wings === 'angel' ? '🪽' : item.wings === 'devil' ? '🦇' : ''}</div>`
        : activeDecoTab === 'wallpapers'
          ? `<div class="item-preview" style="background:linear-gradient(180deg,${item.sky1},${item.floor})">${item.icon}</div>`
          : `<div class="item-preview">${item.icon || item.text || '✨'}</div>`;

      const st = has ? (on ? '✓' : (activeDecoTab === 'stickers' ? '+' : '장착')) : (item.gachaOnly ? '🎰' : `${item.price}🪙`);
      btn.innerHTML = `${prev}<span class="item-name">${esc(item.name)}</span><span class="item-status">${st}</span>`;

      btn.onclick = () => {
        if (!has) {
          if (item.gachaOnly) { SFX.beep(); toast('🎰 뽑기 전용!'); return; }
          if (state.coins < item.price) { SFX.fail(); toast('코인 부족'); return; }
          state.coins -= item.price; owned.push(item.id); SFX.coin();
        }
        if (activeDecoTab === 'shells') { state.shell = item.id; SFX.confirm(); shakeKeyring(); }
        else if (activeDecoTab === 'keyrings') { state.keyring = item.id; SFX.confirm(); shakeKeyring(); }
        else if (activeDecoTab === 'wallpapers') { state.wallpaper = item.id; SFX.confirm(); }
        else {
          if (state.placedStickers.length >= 12) return;
          const spots = [[14,16,-12],[85,16,12],[10,45,-8],[90,45,8],[16,84,-10],[84,84,10]];
          const sp = spots[state.placedStickers.length % spots.length];
          state.placedStickers.push({ uid: 's' + Date.now(), id: item.id, x: sp[0], y: sp[1], rot: sp[2] });
          SFX.sticker(); renderStickers();
        }
        updateUI(); renderDeco();
      };
      grid.appendChild(btn);
    });
  }

  function pullGacha() {
    if (state.tickets > 0) state.tickets--;
    else if (state.coins >= 40) state.coins -= 40;
    else { SFX.fail(); toast('40🪙 필요'); return; }

    const pool = [];
    [['shells', DATA.SHELLS], ['stickers', DATA.STICKERS], ['keyrings', DATA.KEYRINGS], ['wallpapers', DATA.WALLPAPERS]]
      .forEach(([c, obj]) => Object.values(obj).forEach((it) => { if (it.id !== 'none') pool.push({ c, it }); }));
    const unowned = pool.filter((x) => !state.owned[x.c].includes(x.it.id));
    const list = (unowned.length && Math.random() < 0.78) ? unowned : pool;
    const pick = list[Math.floor(Math.random() * list.length)];
    const isNew = !state.owned[pick.c].includes(pick.it.id);
    if (isNew) state.owned[pick.c].push(pick.it.id); else state.coins += 20;
    SFX.gachaWin(pick.it.rarity);
    toast(isNew ? `🎰 NEW! ${pick.it.name}` : `🎰 중복 +20🪙`);
    updateUI(); renderDeco();
  }

  // ============================================================================
  // MINI DEX & PHOTO CARD
  // ============================================================================
  function renderDex() {
    const grid = $('dex-grid');
    const curId = getPersona().archetype.id;
    grid.innerHTML = '';
    Object.values(DATA.ARCHETYPES).forEach((arch) => {
      const ok = state.discovered.includes(arch.id);
      const cell = document.createElement('div');
      cell.className = `dex-mini${curId === arch.id ? ' current-mon' : ''}`;
      cell.title = ok ? `${arch.name} (${arch.type})` : `??? (${arch.hint})`;
      cell.innerHTML = `<img src="${DATA.renderArchetypeThumbnail(arch.id, 64, !ok)}" alt="" />`;
      grid.appendChild(cell);
    });
  }

  let cardTimer = null;
  function scheduleCard() { clearTimeout(cardTimer); cardTimer = setTimeout(renderCard, 120); }

  function renderCard() {
    const ctx = $('photocard-canvas').getContext('2d');
    const W = 540, H = 720, frame = state.cardFrame || 'y2k';
    const p = getPersona(), shell = DATA.SHELLS[state.shell] || DATA.SHELLS.clear_pink;
    const wp = DATA.WALLPAPERS[state.wallpaper] || DATA.WALLPAPERS.pastel_cloud;

    const bg = ctx.createLinearGradient(0, 0, W, H);
    if (frame === 'y2k') { bg.addColorStop(0, '#FFD6EE'); bg.addColorStop(0.5, '#D8F2FF'); bg.addColorStop(1, '#E9DBFF'); }
    else if (frame === 'retro') { bg.addColorStop(0, '#FFF8E3'); bg.addColorStop(1, '#E6DCC0'); }
    else { bg.addColorStop(0, '#1B1536'); bg.addColorStop(1, '#121024'); }
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    ctx.beginPath(); ctx.roundRect(18, 18, W - 36, H - 36, 28);
    ctx.strokeStyle = frame === 'dark' ? '#9A7BFF' : '#FFF'; ctx.lineWidth = 5; ctx.stroke();

    const fg = frame === 'dark' ? '#FFF' : '#241C35';
    ctx.fillStyle = fg; ctx.font = '900 22px -apple-system, sans-serif'; ctx.fillText('WAKU 30', 40, 62);
    ctx.fillStyle = frame === 'dark' ? '#FFE047' : '#FF4F9D'; ctx.font = '900 16px monospace';
    ctx.fillText(`LV.${p.growth.current.lv} · D-${dayNum()}`, 376, 62);

    const cx = 270, cy = 285, rx = 148, ry = 172;
    const sg = ctx.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
    sg.addColorStop(0, shell.cardColor1); sg.addColorStop(1, shell.cardColor2);
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fillStyle = sg; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.88)'; ctx.lineWidth = 4; ctx.stroke();

    ctx.beginPath(); ctx.roundRect(cx - 102, cy - 84, 204, 152, 20); ctx.fillStyle = shell.bezel; ctx.fill();
    const lx = cx - 90, ly = cy - 72, lw = 180, lh = 128;
    ctx.save(); ctx.beginPath(); ctx.roundRect(lx, ly, lw, lh, 12); ctx.clip();
    ctx.fillStyle = wp.sky1; ctx.fillRect(lx, ly, lw, lh);
    ctx.fillStyle = wp.floor; ctx.fillRect(lx, ly + lh - 30, lw, 30);
    DATA.drawWakuBall(ctx, lx + lw / 2, ly + 78, { persona: p, stats: state.stats, corruption: state.corruption, day: dayNum(), tick: 12, radius: 22 });
    ctx.restore();
    ctx.beginPath(); ctx.roundRect(lx, ly, lw, lh, 12); ctx.strokeStyle = '#322848'; ctx.lineWidth = 3; ctx.stroke();

    ctx.beginPath(); ctx.roundRect(36, 488, W - 72, 186, 22);
    ctx.fillStyle = frame === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.88)'; ctx.fill();
    ctx.fillStyle = fg; ctx.font = '900 22px -apple-system, sans-serif';
    ctx.fillText(state.petNickname || p.archetype.name, 56, 530);
    ctx.fillStyle = frame === 'dark' ? '#FFE047' : '#7A42E8'; ctx.font = '800 13px -apple-system, sans-serif';
    ctx.fillText(`${state.trainerName || 'STRIDER 30'}  ·  ${p.archetype.type}`, 56, 558);
    ctx.fillStyle = fg; ctx.font = '700 14px -apple-system, sans-serif';
    ctx.fillText(`🔥${state.stats.fire}  💧${state.stats.water}  🌿${state.stats.nature}  ☕${state.stats.career}`, 56, 594);
    if (state.cardMemo) { ctx.font = '600 14px -apple-system, sans-serif'; ctx.fillText(`"${state.cardMemo}"`, 56, 636); }
  }

  // ============================================================================
  // LCD LOOP (BATTERY-FRIENDLY)
  // ============================================================================
  let tick = 0;
  function lcdLoop(ts) {
    if (!isTabVisible) { rafId = null; return; }
    tick++;
    const wp = DATA.WALLPAPERS[state.wallpaper] || DATA.WALLPAPERS.pastel_cloud;
    const p = getPersona();

    const grad = lcdCtx.createLinearGradient(0, 0, 0, 134);
    grad.addColorStop(0, wp.sky1); grad.addColorStop(1, wp.sky2);
    lcdCtx.fillStyle = grad; lcdCtx.fillRect(0, 0, 240, 134);
    lcdCtx.fillStyle = wp.floor; lcdCtx.fillRect(0, 134, 240, 42);
    lcdCtx.fillStyle = wp.accent; lcdCtx.fillRect(0, 134, 240, 3);

    if (!anim.eating && ts - anim.lastMove > 1100) {
      anim.lastMove = ts;
      if (Math.random() < 0.65) {
        const step = (Math.random() < 0.5 ? -1 : 1) * 14;
        const nx = anim.x + step;
        if (nx >= 64 && nx <= 176) { anim.dir = step >= 0 ? 1 : -1; anim.x = nx; }
      }
    }

    let jumpY = 0;
    if (anim.jump > 0) { jumpY = -Math.sin((anim.jump / 18) * Math.PI) * 18; anim.jump--; }
    if (anim.happyTicks > 0) anim.happyTicks--;

    DATA.drawWakuBall(lcdCtx, anim.x, 108 + jumpY, {
      persona: p, stats: state.stats, corruption: state.corruption, day: dayNum(),
      tick, happy: anim.happyTicks > 0, sick: state.sick, resting: state.resting, radius: 28, flipX: anim.dir < 0,
    });

    if (state.resting && tick % 50 === 0) {
      anim.particles.push({ emoji: '🌴', x: anim.x + 22, y: 74, life: 45 });
    } else if (state.sick && tick % 55 === 0) {
      anim.particles.push({ emoji: '💧', x: anim.x - 24, y: 78, life: 40 });
    }

    for (let i = 0; i < Math.min(3, state.poops); i++) {
      lcdCtx.font = '18px sans-serif'; lcdCtx.fillText('💩', 180 - i * 18, 144);
    }
    if (anim.eating) {
      anim.eating.timer++;
      if (anim.eating.timer < 48) {
        lcdCtx.font = '20px sans-serif';
        lcdCtx.fillText(anim.eating.emoji, anim.x + (anim.dir >= 0 ? 34 : -46), 124);
      }
      if (anim.eating.timer === 18 || anim.eating.timer === 36) anim.jump = 12;
      if (anim.eating.timer > 54) anim.eating = null;
    }
    if (anim.cleaning > 0) {
      anim.cleaning += 9;
      lcdCtx.fillStyle = 'rgba(130,235,255,0.72)'; lcdCtx.fillRect(anim.cleaning - 16, 0, 16, 176);
      if (anim.cleaning > 260) anim.cleaning = 0;
    }
    for (let i = anim.particles.length - 1; i >= 0; i--) {
      const pt = anim.particles[i];
      pt.y -= 0.7; pt.life--;
      lcdCtx.font = '13px sans-serif'; lcdCtx.fillText(pt.emoji, pt.x, pt.y);
      if (pt.life <= 0) anim.particles.splice(i, 1);
    }

    rafId = requestAnimationFrame(lcdLoop);
  }

  function petOrClean() {
    shakeKeyring();
    if (state.poops > 0) {
      state.poops = 0; state.corruption = Math.max(0, state.corruption - 12);
      anim.cleaning = 1; SFX.clean(); toast('✨ 싹 청소!'); updateUI(); return;
    }
    SFX.pet(); anim.jump = 18; anim.happyTicks = 65;
    for (let i = 0; i < 3; i++) anim.particles.push({ emoji: '💖', x: anim.x + (Math.random() - 0.5) * 40, y: 80, life: 42 });
  }

  // ============================================================================
  // EVENTS & INIT
  // ============================================================================
  function wire() {
    document.addEventListener('visibilitychange', () => {
      isTabVisible = !document.hidden;
      if (isTabVisible && !rafId) { syncCalendar(); rafId = requestAnimationFrame(lcdLoop); }
    });

    document.querySelectorAll('.tab-btn').forEach((b) => b.onclick = () => {
      activeTab = b.dataset.tab;
      document.querySelectorAll('.tab-btn').forEach((x) => x.classList.toggle('active', x === b));
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === `tab-${activeTab}`));
      SFX.beep();
      if (activeTab === 'deco') renderDeco();
      if (activeTab === 'card') { renderDex(); renderCard(); }
    });

    $('btn-sound').onclick = () => { const n = !SFX.isEnabled(); SFX.setEnabled(n); $('btn-sound').textContent = n ? '🔊' : '🔇'; };
    $('keyring-anchor').onclick = () => { SFX.sticker(); shakeKeyring(); };
    $('lcd-screen-wrap').onclick = petOrClean;
    function toggleRestMode() {
      if (state.resting) {
        state.resting = false;
        SFX.confirm(); toast('☀️ 휴식 해제!'); updateUI(); return;
      }
      if (state.restPasses <= 0) {
        SFX.fail(); toast('휴식권을 다 썼어요'); return;
      }
      state.restPasses--;
      state.resting = true;
      state.sick = false;
      const log = todayLog();
      if (!log.stamp) log.stamp = 'rest';
      SFX.clean(); shakeKeyring();
      toast(`🏖️ 휴식 신청! (남은 ${state.restPasses}회)`);
      updateUI();
    }

    function cureAndClean() {
      state.poops = 0; state.sick = false; state.corruption = Math.max(0, state.corruption - 22);
      anim.cleaning = 1; SFX.clean(); toast('💊 청소 · 치료 완료!'); updateUI();
    }

    $('hw-a').onclick = petOrClean;
    $('hw-b').onclick = cureAndClean;
    $('hw-c').onclick = toggleRestMode;
    $('btn-rest-toggle').onclick = toggleRestMode;

    $('tama-shell').onclick = () => { if (selectedStickerUid) { selectedStickerUid = null; renderStickers(); } };

    $('add-routine-form').onsubmit = (e) => {
      e.preventDefault();
      const t = $('new-routine-title').value.trim();
      if (!t) return;
      state.routines.push({
        id: 'r_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        title: t,
        axis: $('new-routine-axis').value,
      });
      $('new-routine-title').value = '';
      SFX.confirm();
      toast(`✅ 루틴 추가 (${state.routines.length}개)`);
      updateUI();
      const wrap = $('routine-checklist');
      if (wrap) wrap.scrollTop = wrap.scrollHeight;
    };

    $('btn-sloth-today').onclick = () => {
      snapshot();
      const log = todayLog(); log.sloth = true; recomputeStamp(log);
      state.resting = false;
      state.poops = Math.min(3, state.poops + 1);
      state.corruption = Math.min(100, state.corruption + 24);
      if (state.poops >= 2 || state.corruption >= 45) state.sick = true;
      SFX.poop(); toast(state.sick ? '🤒 방치해서 병 걸림!' : '💩 농땡이 💩 생성'); updateUI();
    };

    $('btn-undo-last').onclick = () => {
      if (!undoSnap) return;
      Object.assign(state, JSON.parse(undoSnap)); undoSnap = null;
      SFX.cancel(); toast('↩ 취소됨'); updateUI();
    };

    $('btn-next-day').onclick = () => {
      state.demoDayOffset = Math.min(29, (state.demoDayOffset || 0) + 1);
      state.lastVisitDate = activeDate(); undoSnap = null;
      SFX.confirm(); toast(`D-${dayNum()}`); updateUI(); checkLevelUp();
    };
    $('btn-sim-levelup').onclick = () => {
      const p = getPersona();
      if (!p.growth.next) return;
      const axis = p.primary === 'blank' ? 'fire' : p.primary;
      state.stats[axis] += Math.max(15, p.growth.next.xp - p.growth.xp + 2);
      updateUI(); checkLevelUp();
    };
    $('btn-reset-ball').onclick = () => {
      if (!confirm('새 블랭크 볼로 리셋할까요?')) return;
      const today = toDateKey();
      state.startDate = today; state.lastVisitDate = today; state.demoDayOffset = 0;
      state.corruption = 0; state.poops = 0; state.lastGrowthLv = 1;
      state.stats = { fire: 0, water: 0, nature: 0, career: 0 }; state.dailyLogs = {}; undoSnap = null;
      SFX.confirm(); updateUI();
    };

    document.querySelectorAll('.subtab').forEach((b) => b.onclick = () => {
      activeDecoTab = b.dataset.deco;
      document.querySelectorAll('.subtab').forEach((x) => x.classList.toggle('active', x === b));
      SFX.beep(); renderDeco();
    });
    $('btn-gacha-pull').onclick = pullGacha;
    $('btn-sticker-tidy').onclick = () => {
      const sp = [[14,16,-12],[85,16,12],[10,45,-8],[90,45,8],[16,84,-10],[84,84,10]];
      state.placedStickers.forEach((s, i) => { s.x = sp[i % sp.length][0]; s.y = sp[i % sp.length][1]; s.rot = sp[i % sp.length][2]; });
      selectedStickerUid = null; SFX.clean(); renderStickers(); save();
    };
    $('btn-sticker-clear').onclick = () => { state.placedStickers = []; selectedStickerUid = null; SFX.cancel(); renderStickers(); save(); };

    $('card-trainer-name').oninput = (e) => { state.trainerName = e.target.value; save(); scheduleCard(); };
    $('card-pet-name').oninput = (e) => { state.petNickname = e.target.value; updateUI(true); scheduleCard(); };
    $('card-memo').oninput = (e) => { state.cardMemo = e.target.value; save(); scheduleCard(); };
    document.querySelectorAll('.frame-row .tiny-btn').forEach((b) => b.onclick = () => {
      state.cardFrame = b.dataset.frame;
      document.querySelectorAll('.frame-row .tiny-btn').forEach((x) => x.classList.toggle('active', x === b));
      SFX.beep(); save(); renderCard();
    });
    $('btn-download-card').onclick = () => {
      renderCard();
      const a = document.createElement('a');
      a.download = `waku30-d${dayNum()}.png`; a.href = $('photocard-canvas').toDataURL('image/png'); a.click();
      SFX.coin(); $('copy-feedback').textContent = 'PNG 저장 완료';
    };
    $('btn-copy-summary').onclick = () => {
      const p = getPersona();
      const txt = `[WAKU 30 · D-${dayNum()} · Lv.${p.growth.current.lv}] ${state.petNickname || p.archetype.name} (🔥${state.stats.fire} 💧${state.stats.water} 🌿${state.stats.nature} ☕${state.stats.career})`;
      copyReliable(txt, () => { $('copy-feedback').textContent = '복사 완료'; });
    };

    $('btn-evo-close').onclick = () => { $('evo-modal').hidden = true; SFX.confirm(); };
    $('btn-backup').onclick = () => { $('backup-textarea').value = JSON.stringify(state); $('backup-modal').hidden = false; };
    $('btn-backup-close').onclick = () => { $('backup-modal').hidden = true; };
    $('btn-backup-copy').onclick = () => copyReliable($('backup-textarea').value, () => toast('복사 완료'));
    $('btn-backup-import').onclick = () => {
      try {
        const p = JSON.parse($('backup-textarea').value);
        if (!p || !p.stats) throw 0;
        state = { ...createDefaultState(), ...p };
        save(); renderStickers(); updateUI(); $('backup-modal').hidden = true; SFX.evolveFanfare();
      } catch (_) { SFX.fail(); alert('잘못된 JSON'); }
    };
  }

  syncCalendar();
  wire();
  renderStickers();
  updateUI();
  rafId = requestAnimationFrame(lcdLoop);
})();
