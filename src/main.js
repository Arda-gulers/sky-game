(() => {
  "use strict";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const VIEW_W = 960;
  const VIEW_H = 540;
  const WORLD_W = 20600;
  const WORLD_H = 1800;
  const SAVE_KEY = "sky_ruins_expedition_save_v1";

  ctx.imageSmoothingEnabled = false;

  const dom = {
    shell: document.querySelector(".game-shell"),
    hearts: document.getElementById("hearts"),
    shards: document.getElementById("shards"),
    cores: document.getElementById("cores"),
    timer: document.getElementById("timer"),
    questChip: document.getElementById("questChip"),
    abilityStack: document.getElementById("abilityStack"),
    toast: document.getElementById("toast"),
    startPanel: document.getElementById("startPanel"),
    startBtn: document.getElementById("startBtn"),
    continueBtn: document.getElementById("continueBtn"),
    resetBtn: document.getElementById("resetBtn"),
    journalPanel: document.getElementById("journalPanel"),
    closeJournalBtn: document.getElementById("closeJournalBtn"),
    journalObjective: document.getElementById("journalObjective"),
    journalAbilities: document.getElementById("journalAbilities"),
    mapLine: document.getElementById("mapLine"),
  };

  const regions = [
    { name: "晨曦拱门", start: 0, end: 2800, sky: "#17b7ef", distant: "#69c8e8" },
    { name: "雾花庭园", start: 2800, end: 5600, sky: "#36cde2", distant: "#78d7c2" },
    { name: "瀑布阶梯", start: 5600, end: 8600, sky: "#20b3ea", distant: "#70c6f4" },
    { name: "晶矿回廊", start: 8600, end: 11600, sky: "#1aa5db", distant: "#7fa5ee" },
    { name: "风眠遗迹", start: 11600, end: 14600, sky: "#48c6dc", distant: "#9ad59d" },
    { name: "金羽高台", start: 14600, end: 17600, sky: "#27b4f0", distant: "#e4c47a" },
    { name: "晶风圣所", start: 17600, end: WORLD_W, sky: "#1398df", distant: "#91bdf7" },
  ];

  const input = {
    left: false,
    right: false,
    up: false,
    down: false,
    jump: false,
    jumpPressed: false,
    attack: false,
    attackPressed: false,
    dash: false,
    dashPressed: false,
    journalPressed: false,
    pausePressed: false,
  };

  const pressed = new Set();
  const touchHeld = new Set();
  let audioCtx = null;

  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function pad2(n) {
    return String(Math.floor(n)).padStart(2, "0");
  }

  function makeId(prefix, index) {
    return `${prefix}-${index}`;
  }

  function buildLevel() {
    const platforms = [];
    const crystals = [];
    const cores = [];
    const enemies = [];
    const checkpoints = [];
    const gates = [];
    const fountains = [];
    const decor = [];
    const signs = [];
    const relics = [];
    const hazards = [];

    const addIsland = (x, y, w, h = 62, style = "grass") => {
      platforms.push({ x, y, w, h, style });
      decor.push({ type: "island", x, y, w, h, style });
    };
    const addStep = (x, y, w = 160) => addIsland(x, y, w, 48, "moss");
    const addShard = (x, y, tone = "pink") => crystals.push({ id: makeId("shard", crystals.length), x, y, tone });
    const addCore = (x, y, tone = "amber") => cores.push({ id: makeId("core", cores.length), x, y, tone });
    const addEnemy = (x, y, type = "beetle") => enemies.push({ id: makeId("enemy", enemies.length), x, y, baseX: x, baseY: y, w: 36, h: 30, type, hp: type === "sentinel" ? 3 : 2, alive: true, t: 0 });
    const addCheck = (x, y, name) => checkpoints.push({ id: makeId("check", checkpoints.length), x, y, name });
    const addFountain = (x, y, h, strength = 980) => fountains.push({ x, y, w: 70, h, strength });
    const addHazard = (x, y, w, h, type = "spikes") => hazards.push({ x, y, w, h, type });
    const addGate = (x, y, h, requirement, label) => gates.push({ id: makeId("gate", gates.length), x, y, w: 42, h, requirement, label, open: false });
    const addRelic = (x, y, ability, label) => relics.push({ id: `relic-${ability}`, x, y, ability, label, taken: false });

    addIsland(-240, 470, 880, 96, "start");
    addIsland(760, 445, 300);
    addIsland(1180, 390, 340);
    addIsland(1640, 470, 460);
    addStep(2160, 410, 190);
    addStep(2460, 330, 220);
    addIsland(2760, 450, 360);
    addCheck(190, 412, "晨曦树冠");
    addShard(650, 400);
    addShard(1010, 370, "blue");
    addShard(1390, 320);
    addCore(2670, 270, "pink");
    addEnemy(1730, 430);
    addEnemy(2250, 370, "hopper");
    signs.push({ x: 330, y: 405, text: "云海裂开了旧路。星核能开启遗迹封印。" });

    addGate(3140, 330, 180, { cores: 1 }, "需要 1 枚星核");
    addIsland(3300, 455, 420);
    addIsland(3840, 388, 240);
    addIsland(4240, 330, 260);
    addIsland(4700, 438, 520);
    addIsland(5360, 360, 260);
    addRelic(5480, 304, "doubleJump", "回声二段跳");
    addCheck(4840, 380, "雾花亭");
    addShard(3460, 402, "green");
    addShard(3920, 334);
    addShard(4350, 276, "blue");
    addShard(5060, 382);
    addCore(5260, 304, "blue");
    addEnemy(3660, 414, "hopper");
    addEnemy(4770, 398);
    addEnemy(5150, 398);
    addHazard(4495, 370, 100, 30);

    addGate(5820, 270, 240, { ability: "doubleJump" }, "需要二段跳");
    addIsland(5960, 465, 340);
    addFountain(6400, 500, 320);
    addIsland(6580, 300, 260);
    addStep(7040, 385, 200);
    addStep(7380, 315, 180);
    addIsland(7700, 440, 420);
    addIsland(8260, 356, 360);
    addCore(8000, 382, "amber");
    addCheck(7600, 382, "瀑布阶梯");
    addShard(6220, 408, "blue");
    addShard(6660, 244);
    addShard(7160, 330);
    addShard(7440, 260, "green");
    addShard(8370, 298);
    addEnemy(6100, 425, "beetle");
    addEnemy(7820, 400, "shell");
    addFountain(8180, 420, 260, 1050);

    addGate(8720, 260, 250, { cores: 3 }, "需要 3 枚星核");
    addIsland(8900, 452, 360, 70, "crystal");
    addStep(9360, 390, 210);
    addStep(9720, 320, 220);
    addIsland(10100, 435, 520, 70, "crystal");
    addIsland(10780, 354, 280, 62, "crystal");
    addRelic(11040, 300, "dash", "晶风冲刺");
    addCheck(10210, 378, "晶矿回廊");
    addCore(9680, 264, "pink");
    addCore(10880, 298, "blue");
    addShard(9000, 396);
    addShard(9450, 335, "blue");
    addShard(9820, 266);
    addShard(10380, 382, "green");
    addShard(11140, 286, "amber");
    addHazard(10010, 476, 130, 28, "spikes");
    addEnemy(9100, 412, "shell");
    addEnemy(10320, 394, "sentinel");

    addGate(11680, 220, 300, { ability: "dash" }, "需要冲刺");
    addIsland(11900, 460, 370, 72, "ruin");
    addIsland(12420, 360, 240, 60, "ruin");
    addIsland(12820, 285, 250, 60, "ruin");
    addFountain(13180, 510, 360, 1020);
    addIsland(13380, 335, 360, 64, "ruin");
    addIsland(14020, 445, 500, 72, "ruin");
    addRelic(13620, 280, "glide", "羽落滑翔");
    addCheck(14090, 390, "风眠遗迹");
    addCore(12720, 228, "green");
    addCore(14280, 388, "amber");
    addShard(12020, 408, "blue");
    addShard(12500, 306);
    addShard(12960, 230, "green");
    addShard(13500, 280, "blue");
    addShard(14480, 388);
    addEnemy(12120, 420, "hopper");
    addEnemy(13460, 296, "sentinel");
    addHazard(13810, 470, 150, 28);

    addGate(14760, 230, 300, { ability: "glide" }, "需要滑翔");
    addIsland(15000, 450, 360, 70, "gold");
    addStep(15480, 350, 220);
    addStep(15820, 285, 210);
    addIsland(16200, 405, 380, 72, "gold");
    addIsland(16820, 326, 360, 64, "gold");
    addIsland(17380, 455, 430, 72, "gold");
    addCheck(16950, 270, "金羽高台");
    addCore(16010, 230, "amber");
    addCore(17480, 398, "pink");
    addShard(15160, 394, "amber");
    addShard(15550, 295);
    addShard(15910, 230, "blue");
    addShard(16340, 350, "green");
    addShard(17020, 270, "amber");
    addEnemy(15120, 410, "shell");
    addEnemy(16480, 365, "sentinel");
    addEnemy(17550, 415, "hopper");

    addGate(17980, 190, 350, { cores: 9 }, "需要 9 枚星核");
    addIsland(18180, 465, 480, 76, "sanctum");
    addStep(18800, 365, 220);
    addStep(19160, 290, 220);
    addIsland(19520, 420, 600, 80, "sanctum");
    addCheck(18420, 408, "晶风圣所");
    addShard(18320, 410, "blue");
    addShard(18880, 310);
    addShard(19240, 234, "green");
    addShard(19740, 365, "amber");
    addCore(19940, 356, "blue");
    signs.push({ x: 18620, y: 392, text: "晶风之心醒来前，守门者会试探每一位远征者。" });

    return { platforms, crystals, cores, enemies, checkpoints, gates, fountains, decor, signs, relics, hazards };
  }

  const level = buildLevel();
  const totalShards = level.crystals.length;
  const totalCores = level.cores.length;

  const state = {
    running: false,
    paused: false,
    won: false,
    elapsed: 0,
    camera: { x: 0, y: 0 },
    lastRegion: "",
    collectedShards: new Set(),
    collectedCores: new Set(),
    defeatedEnemies: new Set(),
    activatedChecks: new Set(),
    checkpoint: { x: 100, y: 360, name: "晨曦树冠" },
    abilities: { doubleJump: false, dash: false, glide: false },
    player: {
      x: 110,
      y: 360,
      w: 30,
      h: 46,
      vx: 0,
      vy: 0,
      facing: 1,
      hp: 5,
      maxHp: 5,
      grounded: false,
      jumpsUsed: 0,
      dashTimer: 0,
      dashCooldown: 0,
      attackTimer: 0,
      hurtTimer: 0,
      invuln: 0,
    },
    boss: {
      active: false,
      defeated: false,
      x: 19820,
      y: 322,
      w: 96,
      h: 92,
      hp: 18,
      maxHp: 18,
      vx: -80,
      attackTimer: 0,
      hurtTimer: 0,
    },
  };

  function newGame() {
    localStorage.removeItem(SAVE_KEY);
    state.running = true;
    state.paused = false;
    state.won = false;
    state.elapsed = 0;
    state.collectedShards = new Set();
    state.collectedCores = new Set();
    state.defeatedEnemies = new Set();
    state.activatedChecks = new Set();
    state.checkpoint = { x: 100, y: 360, name: "晨曦树冠" };
    state.abilities = { doubleJump: false, dash: false, glide: false };
    Object.assign(state.player, {
      x: 110, y: 360, vx: 0, vy: 0, hp: 5, maxHp: 5, grounded: false, jumpsUsed: 0,
      dashTimer: 0, dashCooldown: 0, attackTimer: 0, hurtTimer: 0, invuln: 0,
    });
    state.boss = { active: false, defeated: false, x: 19820, y: 322, w: 96, h: 92, hp: 18, maxHp: 18, vx: -80, attackTimer: 0, hurtTimer: 0 };
    for (const enemy of level.enemies) {
      enemy.alive = true;
      enemy.hp = enemy.type === "sentinel" ? 3 : 2;
    }
    for (const relic of level.relics) relic.taken = false;
    dom.startPanel.hidden = true;
    dom.shell.classList.add("is-playing");
    showToast("远征开始：向右穿越七片浮空群岛。");
    saveGame();
  }

  function saveGame() {
    const payload = {
      elapsed: state.elapsed,
      player: { x: state.player.x, y: state.player.y, hp: state.player.hp, maxHp: state.player.maxHp },
      checkpoint: state.checkpoint,
      abilities: state.abilities,
      collectedShards: [...state.collectedShards],
      collectedCores: [...state.collectedCores],
      defeatedEnemies: [...state.defeatedEnemies],
      activatedChecks: [...state.activatedChecks],
      boss: { defeated: state.boss.defeated, hp: state.boss.hp },
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
  }

  function loadGame() {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    try {
      const payload = JSON.parse(raw);
      state.running = true;
      state.paused = false;
      state.won = false;
      state.elapsed = payload.elapsed || 0;
      state.abilities = { doubleJump: false, dash: false, glide: false, ...(payload.abilities || {}) };
      state.collectedShards = new Set(payload.collectedShards || []);
      state.collectedCores = new Set(payload.collectedCores || []);
      state.defeatedEnemies = new Set(payload.defeatedEnemies || []);
      state.activatedChecks = new Set(payload.activatedChecks || []);
      state.checkpoint = payload.checkpoint || { x: 100, y: 360, name: "晨曦树冠" };
      Object.assign(state.player, { x: state.checkpoint.x, y: state.checkpoint.y - 52, vx: 0, vy: 0, hp: 5 });
      if (payload.player && payload.player.maxHp) state.player.maxHp = payload.player.maxHp;
      for (const enemy of level.enemies) {
        enemy.alive = !state.defeatedEnemies.has(enemy.id);
        enemy.hp = enemy.type === "sentinel" ? 3 : 2;
      }
      for (const relic of level.relics) relic.taken = !!state.abilities[relic.ability];
      state.boss.defeated = !!payload.boss?.defeated;
      state.boss.hp = payload.boss?.hp || state.boss.maxHp;
      dom.startPanel.hidden = true;
      dom.shell.classList.add("is-playing");
      showToast(`继续远征：${state.checkpoint.name}`);
      return true;
    } catch {
      return false;
    }
  }

  function currentRegion() {
    return regions.find((r) => state.player.x >= r.start && state.player.x < r.end) || regions[regions.length - 1];
  }

  function objectiveText() {
    const cores = state.collectedCores.size;
    if (state.won) return "晶风之心已重新点亮。";
    if (!state.abilities.doubleJump) return "回收雾花庭园前的星核，开启第一道封印。";
    if (cores < 3) return "利用二段跳穿过瀑布阶梯，收集 3 枚星核。";
    if (!state.abilities.dash) return "深入晶矿回廊，取得晶风冲刺。";
    if (!state.abilities.glide) return "冲过风眠遗迹，找到羽落滑翔。";
    if (cores < 9) return "带着滑翔能力探索金羽高台，集齐 9 枚星核。";
    if (!state.boss.defeated) return "进入晶风圣所，击败守门者。";
    return "收集余下晶片，完成 45 分钟远征清单。";
  }

  function abilityText() {
    const names = [];
    if (state.abilities.doubleJump) names.push("二段跳");
    if (state.abilities.dash) names.push("冲刺");
    if (state.abilities.glide) names.push("滑翔");
    return names.length ? names.join("、") : "尚未获得古代能力。";
  }

  function showToast(text) {
    dom.toast.textContent = text;
    dom.toast.hidden = false;
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => {
      dom.toast.hidden = true;
    }, 2600);
  }

  function playTone(freq, duration = 0.08, type = "square", volume = 0.035) {
    try {
      audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.value = volume;
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
      osc.stop(audioCtx.currentTime + duration);
    } catch {
      // Audio is optional.
    }
  }

  function updateInput() {
    const held = (code) => pressed.has(code) || touchHeld.has(code);
    input.left = held("ArrowLeft") || held("KeyA") || held("left");
    input.right = held("ArrowRight") || held("KeyD") || held("right");
    input.up = held("ArrowUp") || held("KeyW");
    input.down = held("ArrowDown") || held("KeyS");
    input.jump = held("Space") || held("ArrowUp") || held("KeyW") || held("jump");
    input.attack = held("KeyJ") || held("KeyX") || held("attack");
    input.dash = held("ShiftLeft") || held("ShiftRight") || held("KeyK") || held("dash");
  }

  function resolveCollision(entity, platforms, axis) {
    for (const p of platforms) {
      if (!rectsOverlap(entity, p)) continue;
      if (axis === "x") {
        if (entity.vx > 0) entity.x = p.x - entity.w;
        if (entity.vx < 0) entity.x = p.x + p.w;
        entity.vx = 0;
      } else {
        if (entity.vy > 0) {
          entity.y = p.y - entity.h;
          entity.grounded = true;
          entity.jumpsUsed = 0;
        } else if (entity.vy < 0) {
          entity.y = p.y + p.h;
        }
        entity.vy = 0;
      }
    }
  }

  function openGate(gate) {
    if (gate.requirement.cores && state.collectedCores.size < gate.requirement.cores) return false;
    if (gate.requirement.ability && !state.abilities[gate.requirement.ability]) return false;
    return true;
  }

  function damagePlayer(amount, knockX = 0, knockY = -360) {
    const p = state.player;
    if (p.invuln > 0) return;
    p.hp -= amount;
    p.invuln = 1.1;
    p.hurtTimer = 0.22;
    p.vx = knockX;
    p.vy = knockY;
    playTone(130, 0.12, "sawtooth", 0.04);
    if (p.hp <= 0) respawnPlayer();
  }

  function respawnPlayer() {
    const p = state.player;
    p.x = state.checkpoint.x;
    p.y = state.checkpoint.y - p.h;
    p.vx = 0;
    p.vy = 0;
    p.hp = p.maxHp;
    p.invuln = 1.5;
    showToast(`从 ${state.checkpoint.name} 重新出发。`);
  }

  function collectAroundPlayer() {
    const p = state.player;
    const playerBox = { x: p.x - 8, y: p.y - 8, w: p.w + 16, h: p.h + 16 };
    for (const shard of level.crystals) {
      if (state.collectedShards.has(shard.id)) continue;
      if (rectsOverlap(playerBox, { x: shard.x - 12, y: shard.y - 22, w: 24, h: 34 })) {
        state.collectedShards.add(shard.id);
        playTone(660, 0.08, "triangle", 0.035);
        if (state.collectedShards.size % 6 === 0) {
          p.maxHp = Math.min(8, p.maxHp + 1);
          p.hp = p.maxHp;
          showToast("晶片共鸣：生命上限提升。");
        }
      }
    }
    for (const core of level.cores) {
      if (state.collectedCores.has(core.id)) continue;
      if (rectsOverlap(playerBox, { x: core.x - 16, y: core.y - 28, w: 32, h: 42 })) {
        state.collectedCores.add(core.id);
        playTone(880, 0.13, "triangle", 0.05);
        showToast(`取得星核 ${state.collectedCores.size}/${totalCores}`);
        saveGame();
      }
    }
    for (const relic of level.relics) {
      if (relic.taken) continue;
      if (rectsOverlap(playerBox, { x: relic.x - 18, y: relic.y - 30, w: 36, h: 42 })) {
        relic.taken = true;
        state.abilities[relic.ability] = true;
        playTone(990, 0.18, "sine", 0.06);
        showToast(`获得能力：${relic.label}`);
        saveGame();
      }
    }
    for (const check of level.checkpoints) {
      if (Math.abs(p.x - check.x) < 55 && Math.abs(p.y + p.h - check.y) < 90) {
        if (!state.activatedChecks.has(check.id)) {
          showToast(`点亮营地：${check.name}`);
          playTone(520, 0.12, "sine", 0.035);
        }
        state.activatedChecks.add(check.id);
        state.checkpoint = { x: check.x, y: check.y, name: check.name };
        if (p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + 0.006);
      }
    }
    for (const sign of level.signs) {
      if (Math.abs(p.x - sign.x) < 72 && Math.abs(p.y - sign.y) < 80) showToast(sign.text);
    }
  }

  function updatePlayer(dt) {
    const p = state.player;
    const platforms = level.platforms.concat(level.gates.filter((g) => !openGate(g)).map((g) => ({ ...g, style: "gate" })));
    const speed = 285;
    const accel = p.grounded ? 2400 : 1550;
    const drag = p.grounded ? 1900 : 480;
    const gravity = input.jump && state.abilities.glide && p.vy > 80 && !p.grounded ? 760 : 1740;

    p.invuln = Math.max(0, p.invuln - dt);
    p.hurtTimer = Math.max(0, p.hurtTimer - dt);
    p.attackTimer = Math.max(0, p.attackTimer - dt);
    p.dashCooldown = Math.max(0, p.dashCooldown - dt);
    p.grounded = false;

    const axis = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (axis) {
      p.vx += axis * accel * dt;
      p.facing = axis;
    } else {
      const d = Math.min(Math.abs(p.vx), drag * dt);
      p.vx -= Math.sign(p.vx) * d;
    }
    p.vx = clamp(p.vx, -speed, speed);

    if (input.jumpPressed) {
      if (p.grounded || p.jumpsUsed === 0) {
        p.vy = -675;
        p.jumpsUsed = 1;
        playTone(340, 0.07);
      } else if (state.abilities.doubleJump && p.jumpsUsed < 2) {
        p.vy = -630;
        p.jumpsUsed = 2;
        playTone(510, 0.08);
      }
    }

    if (input.dashPressed && state.abilities.dash && p.dashCooldown <= 0) {
      p.dashTimer = 0.16;
      p.dashCooldown = 0.62;
      p.vx = p.facing * 760;
      p.vy = Math.min(p.vy, 20);
      playTone(240, 0.06, "square", 0.045);
    }
    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
    } else {
      p.vy += gravity * dt;
    }

    if (input.attackPressed) {
      p.attackTimer = 0.17;
      playTone(290, 0.05, "square", 0.03);
    }

    for (const f of level.fountains) {
      if (rectsOverlap(p, { x: f.x, y: f.y - f.h, w: f.w, h: f.h })) {
        p.vy = Math.min(p.vy, -f.strength * dt * 8);
        if (input.jump) p.vy -= 18;
      }
    }

    p.x += p.vx * dt;
    resolveCollision(p, platforms, "x");
    p.y += p.vy * dt;
    resolveCollision(p, platforms, "y");

    p.x = clamp(p.x, 0, WORLD_W - p.w);
    if (p.y > WORLD_H || p.y > 920) respawnPlayer();

    for (const hazard of level.hazards) {
      if (rectsOverlap(p, hazard)) damagePlayer(1, -p.facing * 260);
    }

    collectAroundPlayer();
  }

  function updateEnemies(dt) {
    const p = state.player;
    const attackBox = {
      x: p.facing > 0 ? p.x + p.w - 4 : p.x - 30,
      y: p.y + 8,
      w: 34,
      h: 28,
    };

    for (const enemy of level.enemies) {
      if (!enemy.alive) continue;
      enemy.t += dt;
      if (enemy.type === "hopper") {
        enemy.x = enemy.baseX + Math.sin(enemy.t * 1.4) * 70;
        enemy.y = enemy.baseY - Math.max(0, Math.sin(enemy.t * 3.2)) * 38;
      } else if (enemy.type === "sentinel") {
        enemy.x = enemy.baseX + Math.sin(enemy.t * 0.9) * 120;
      } else {
        enemy.x = enemy.baseX + Math.sin(enemy.t * 1.2) * 84;
      }

      const enemyBox = { x: enemy.x, y: enemy.y, w: enemy.w, h: enemy.h };
      if (p.attackTimer > 0 && rectsOverlap(attackBox, enemyBox)) {
        enemy.hp -= 1;
        enemy.x += p.facing * 12;
        playTone(180, 0.05, "sawtooth", 0.035);
        if (enemy.hp <= 0) {
          enemy.alive = false;
          state.defeatedEnemies.add(enemy.id);
          showToast("守晶兽退散。");
        }
      } else if (rectsOverlap(p, enemyBox)) {
        if (p.vy > 120 && p.y + p.h - enemy.y < 24) {
          enemy.hp -= 2;
          p.vy = -460;
          playTone(410, 0.07, "triangle", 0.04);
          if (enemy.hp <= 0) {
            enemy.alive = false;
            state.defeatedEnemies.add(enemy.id);
          }
        } else {
          damagePlayer(1, Math.sign(p.x - enemy.x) * 360);
        }
      }
    }
  }

  function updateBoss(dt) {
    const boss = state.boss;
    const p = state.player;
    if (boss.defeated) return;
    if (!boss.active && p.x > 19480) {
      boss.active = true;
      showToast("守门者苏醒。");
    }
    if (!boss.active) return;
    boss.hurtTimer = Math.max(0, boss.hurtTimer - dt);
    boss.attackTimer -= dt;
    boss.x += boss.vx * dt;
    if (boss.x < 19540 || boss.x > 20000) boss.vx *= -1;
    if (boss.attackTimer <= 0) {
      boss.attackTimer = 2.2;
      boss.vx = (p.x < boss.x ? -1 : 1) * 170;
      showToast("守门者正在蓄力冲撞。");
    }
    boss.vx = lerp(boss.vx, Math.sign(p.x - boss.x) * 70, dt * 0.65);

    const bossBox = { x: boss.x, y: boss.y, w: boss.w, h: boss.h };
    const attackBox = {
      x: p.facing > 0 ? p.x + p.w - 4 : p.x - 34,
      y: p.y + 5,
      w: 38,
      h: 34,
    };
    if (p.attackTimer > 0 && rectsOverlap(attackBox, bossBox)) {
      boss.hp -= 1;
      boss.hurtTimer = 0.14;
      p.attackTimer = 0;
      playTone(120, 0.08, "sawtooth", 0.05);
      if (boss.hp <= 0) {
        boss.defeated = true;
        state.won = true;
        showToast("晶风之心重新点亮。远征完成。");
        saveGame();
      }
    }
    if (rectsOverlap(p, bossBox)) damagePlayer(1, Math.sign(p.x - boss.x) * 520, -430);
  }

  function updateCamera(dt) {
    const p = state.player;
    const targetX = clamp(p.x + p.w / 2 - VIEW_W * 0.42, 0, WORLD_W - VIEW_W);
    const targetY = clamp(p.y + p.h / 2 - VIEW_H * 0.58, 0, 520);
    state.camera.x = lerp(state.camera.x, targetX, 1 - Math.pow(0.001, dt));
    state.camera.y = lerp(state.camera.y, targetY, 1 - Math.pow(0.001, dt));
  }

  function update(dt) {
    updateInput();
    if (!state.running || state.paused) return;
    state.elapsed += dt;
    updatePlayer(dt);
    updateEnemies(dt);
    updateBoss(dt);
    updateCamera(dt);

    const region = currentRegion();
    if (region.name !== state.lastRegion) {
      state.lastRegion = region.name;
      showToast(region.name);
      saveGame();
    }
  }

  function setCanvasScale() {
    const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    const w = Math.floor(window.innerWidth * dpr);
    const h = Math.floor(window.innerHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      ctx.imageSmoothingEnabled = false;
    }
  }

  function withWorldTransform(draw) {
    const scale = Math.min(canvas.width / VIEW_W, canvas.height / VIEW_H);
    const offX = (canvas.width - VIEW_W * scale) / 2;
    const offY = (canvas.height - VIEW_H * scale) / 2;
    ctx.save();
    ctx.translate(offX, offY);
    ctx.scale(scale, scale);
    draw(scale);
    ctx.restore();
  }

  function px(x) {
    return Math.round(x);
  }

  function drawRect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(px(x), px(y), px(w), px(h));
  }

  function drawGem(x, y, tone, big = false) {
    const colors = {
      pink: ["#fff0ff", "#ff58d0", "#a90fa0"],
      blue: ["#e8fbff", "#3da7ff", "#1551d8"],
      green: ["#efffde", "#89ee40", "#2b9b31"],
      amber: ["#fff9cb", "#ffc13c", "#d06a0d"],
    }[tone] || ["#fff", "#7ef", "#159"];
    const s = big ? 20 : 13;
    ctx.fillStyle = colors[1];
    ctx.beginPath();
    ctx.moveTo(x, y - s);
    ctx.lineTo(x + s * 0.72, y - s * 0.1);
    ctx.lineTo(x + s * 0.38, y + s);
    ctx.lineTo(x - s * 0.38, y + s);
    ctx.lineTo(x - s * 0.72, y - s * 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = colors[0];
    ctx.fillRect(px(x - s * 0.18), px(y - s * 0.78), px(s * 0.28), px(s * 0.75));
    ctx.fillStyle = colors[2];
    ctx.fillRect(px(x + s * 0.18), px(y - s * 0.05), px(s * 0.25), px(s * 0.55));
  }

  function drawCloud(x, y, s, alpha = 0.85) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "#ffffff";
    for (let i = 0; i < 5; i++) {
      const ox = [0, 24, 52, 78, 108][i] * s;
      const oy = [12, -4, 2, -10, 15][i] * s;
      ctx.fillRect(px(x + ox), px(y + oy), px(38 * s), px(20 * s));
      ctx.fillRect(px(x + ox + 8 * s), px(y + oy - 10 * s), px(20 * s), px(12 * s));
    }
    ctx.globalAlpha = 1;
  }

  function drawDistantIsland(x, y, s, color) {
    ctx.globalAlpha = 0.48;
    drawRect(x, y, 130 * s, 22 * s, color);
    drawRect(x + 22 * s, y - 44 * s, 42 * s, 46 * s, "#b5987b");
    drawRect(x + 72 * s, y - 68 * s, 28 * s, 70 * s, "#9b7c6d");
    ctx.fillStyle = "#6ac04e";
    ctx.fillRect(px(x + 2 * s), px(y - 10 * s), px(128 * s), px(16 * s));
    ctx.fillStyle = "rgba(68, 46, 57, 0.65)";
    ctx.beginPath();
    ctx.moveTo(x + 16 * s, y + 20 * s);
    ctx.lineTo(x + 118 * s, y + 20 * s);
    ctx.lineTo(x + 68 * s, y + 110 * s);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  function drawBackground(camX, camY) {
    const region = currentRegion();
    const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    sky.addColorStop(0, region.sky);
    sky.addColorStop(0.62, "#9fe9ff");
    sky.addColorStop(1, "#e2fbff");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    for (let i = 0; i < 14; i++) {
      const x = ((i * 420 - camX * 0.12) % 1700) - 260;
      const y = 42 + ((i * 61) % 210) - camY * 0.02;
      drawCloud(x, y, 0.7 + (i % 3) * 0.22, 0.45 + (i % 4) * 0.08);
    }

    for (let i = 0; i < 13; i++) {
      const x = ((i * 860 + 220 - camX * 0.24) % 5200) - 680;
      const y = 145 + ((i * 83) % 260) - camY * 0.08;
      drawDistantIsland(x, y, 0.7 + (i % 4) * 0.18, region.distant);
    }

    ctx.globalAlpha = 0.28;
    ctx.fillStyle = "#0b91cd";
    for (let y = 410; y < VIEW_H; y += 22) {
      ctx.fillRect(0, y, VIEW_W, 2);
    }
    ctx.globalAlpha = 1;
  }

  function drawIsland(platform, cam) {
    const x = platform.x - cam.x;
    const y = platform.y - cam.y;
    const style = platform.style;
    const grass = style === "gold" ? "#d7d948" : style === "crystal" ? "#79e0a7" : "#73d63c";
    const grass2 = style === "sanctum" ? "#b7f061" : "#c8f247";
    const soil = style === "ruin" ? "#6e5f62" : style === "crystal" ? "#5c4b6d" : "#7b4931";
    const dark = style === "crystal" ? "#2d2d59" : "#3d2c31";

    drawRect(x, y + 14, platform.w, platform.h - 14, soil);
    for (let i = 0; i < platform.w; i += 24) {
      drawRect(x + i, y + 22 + ((i / 24) % 3) * 6, 18, 18, i % 48 ? "#925a38" : dark);
    }
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(x + 20, y + platform.h - 4);
    ctx.lineTo(x + platform.w - 20, y + platform.h - 4);
    ctx.lineTo(x + platform.w * 0.56, y + platform.h + 68);
    ctx.lineTo(x + platform.w * 0.42, y + platform.h + 42);
    ctx.closePath();
    ctx.fill();
    drawRect(x, y, platform.w, 18, grass);
    drawRect(x + 2, y - 7, platform.w - 4, 12, grass2);
    for (let i = 12; i < platform.w; i += 36) {
      drawRect(x + i, y + 14, 9, 20 + (i % 72), "#3d9b39");
    }
  }

  function drawFountain(f, cam) {
    const x = f.x - cam.x;
    const y = f.y - f.h - cam.y;
    ctx.globalAlpha = 0.76;
    drawRect(x + 8, y, f.w - 16, f.h, "#68e4ff");
    drawRect(x + 22, y, 10, f.h, "#e9ffff");
    drawRect(x + 44, y + 16, 8, f.h - 20, "#2ab4f2");
    ctx.globalAlpha = 1;
  }

  function drawRuins(cam) {
    for (let x = -120; x < WORLD_W; x += 1680) {
      const sx = x - cam.x;
      const baseY = 418 - cam.y + ((x / 1680) % 3) * 16;
      drawRect(sx, baseY - 120, 36, 120, "#8f8779");
      drawRect(sx + 10, baseY - 132, 56, 18, "#b6aa94");
      drawRect(sx + 78, baseY - 86, 34, 86, "#7d7569");
      for (let b = 0; b < 4; b++) drawRect(sx + 4, baseY - 104 + b * 26, 28, 5, "#5c5754");
    }
  }

  function drawPlayer(cam) {
    const p = state.player;
    const x = p.x - cam.x;
    const y = p.y - cam.y;
    if (p.invuln > 0 && Math.floor(p.invuln * 18) % 2 === 0) ctx.globalAlpha = 0.55;
    const flip = p.facing;
    drawRect(x + 9, y + 36, 8, 13, "#38271d");
    drawRect(x + 21, y + 36, 8, 13, "#38271d");
    drawRect(x + 8, y + 18, 22, 24, "#1c77c9");
    drawRect(x + 2, y + 21, 12, 8, "#f0b27a");
    drawRect(x + 25, y + 21, 12, 8, "#f0b27a");
    drawRect(x + (flip > 0 ? 2 : -6), y + 15, 17, 10, "#f36b13");
    drawRect(x + 8, y + 3, 22, 19, "#f3b37b");
    drawRect(x + 5, y - 3, 27, 13, "#703219");
    drawRect(x + 15, y - 8, 10, 9, "#6b2e16");
    drawRect(x + (flip > 0 ? 24 : 9), y + 10, 4, 4, "#143");
    if (p.attackTimer > 0) {
      ctx.globalAlpha = 0.85;
      drawRect(x + (flip > 0 ? 30 : -24), y + 10, 30, 8, "#fff2a8");
      drawRect(x + (flip > 0 ? 44 : -32), y + 18, 18, 6, "#53e2ff");
      ctx.globalAlpha = 1;
    }
    if (p.dashTimer > 0) {
      ctx.globalAlpha = 0.45;
      drawRect(x - flip * 26, y + 17, 26, 12, "#eaffff");
      ctx.globalAlpha = 1;
    }
    ctx.globalAlpha = 1;
  }

  function drawEnemy(enemy, cam) {
    const x = enemy.x - cam.x;
    const y = enemy.y - cam.y;
    const body = enemy.type === "sentinel" ? "#bc4cff" : enemy.type === "shell" ? "#e84b56" : "#f05a70";
    drawRect(x + 4, y + 10, enemy.w - 8, enemy.h - 8, body);
    drawRect(x + 1, y + 18, enemy.w - 2, 10, "#b4244c");
    drawRect(x + 10, y + 4, 8, 9, "#42223e");
    drawRect(x + 24, y + 4, 8, 9, "#42223e");
    drawRect(x + 11, y + 14, 6, 6, "#e7fbff");
    drawRect(x + 23, y + 14, 6, 6, "#18334a");
  }

  function drawBoss(cam) {
    const b = state.boss;
    if (b.defeated || !b.active) return;
    const x = b.x - cam.x;
    const y = b.y - cam.y;
    ctx.globalAlpha = b.hurtTimer > 0 ? 0.65 : 1;
    drawRect(x + 8, y + 16, 80, 62, "#d13b69");
    drawRect(x + 18, y, 16, 25, "#58294a");
    drawRect(x + 62, y, 16, 25, "#58294a");
    drawRect(x + 14, y + 30, 20, 16, "#e7fbff");
    drawRect(x + 54, y + 30, 20, 16, "#15324d");
    drawRect(x + 24, y + 72, 18, 20, "#6b253c");
    drawRect(x + 54, y + 72, 18, 20, "#6b253c");
    ctx.globalAlpha = 1;
    drawRect(x + 4, y - 20, 88, 8, "#331b35");
    drawRect(x + 6, y - 18, 84 * (b.hp / b.maxHp), 4, "#ffdf4e");
  }

  function drawCheckpoint(check, cam) {
    const x = check.x - cam.x;
    const y = check.y - cam.y;
    drawRect(x - 6, y - 44, 12, 44, "#76533a");
    drawRect(x - 20, y - 48, 40, 13, state.activatedChecks.has(check.id) ? "#ffe261" : "#d9efe8");
    if (state.activatedChecks.has(check.id)) drawGem(x, y - 60, "amber", false);
  }

  function drawGate(gate, cam) {
    if (openGate(gate)) return;
    const x = gate.x - cam.x;
    const y = gate.y - cam.y;
    drawRect(x, y, gate.w, gate.h, "rgba(79, 216, 255, 0.42)");
    drawRect(x + 6, y + 8, gate.w - 12, gate.h - 16, "rgba(240, 255, 255, 0.28)");
    drawGem(x + gate.w / 2, y + 30, "blue", false);
    if (Math.abs(state.player.x - gate.x) < 90) showToast(gate.label);
  }

  function drawRelic(relic, cam) {
    if (relic.taken) return;
    drawGem(relic.x - cam.x, relic.y - cam.y, relic.ability === "dash" ? "blue" : relic.ability === "glide" ? "amber" : "green", true);
    drawRect(relic.x - 18 - cam.x, relic.y + 24 - cam.y, 36, 10, "#897568");
  }

  function render() {
    setCanvasScale();
    withWorldTransform(() => {
      const cam = state.camera;
      drawBackground(cam.x, cam.y);
      drawRuins(cam);
      for (const f of level.fountains) drawFountain(f, cam);
      for (const platform of level.platforms) {
        if (platform.x + platform.w < cam.x - 80 || platform.x > cam.x + VIEW_W + 80) continue;
        drawIsland(platform, cam);
      }
      for (const hazard of level.hazards) {
        const x = hazard.x - cam.x;
        const y = hazard.y - cam.y;
        for (let i = 0; i < hazard.w; i += 18) {
          ctx.fillStyle = "#e9f5ff";
          ctx.beginPath();
          ctx.moveTo(x + i, y + hazard.h);
          ctx.lineTo(x + i + 9, y);
          ctx.lineTo(x + i + 18, y + hazard.h);
          ctx.closePath();
          ctx.fill();
        }
      }
      for (const gate of level.gates) drawGate(gate, cam);
      for (const check of level.checkpoints) drawCheckpoint(check, cam);
      for (const shard of level.crystals) {
        if (!state.collectedShards.has(shard.id)) drawGem(shard.x - cam.x, shard.y - cam.y, shard.tone, false);
      }
      for (const core of level.cores) {
        if (!state.collectedCores.has(core.id)) drawGem(core.x - cam.x, core.y - cam.y, core.tone, true);
      }
      for (const relic of level.relics) drawRelic(relic, cam);
      for (const enemy of level.enemies) {
        if (enemy.alive && enemy.x > cam.x - 90 && enemy.x < cam.x + VIEW_W + 90) drawEnemy(enemy, cam);
      }
      drawBoss(cam);
      drawPlayer(cam);
    });
  }

  function updateHud() {
    dom.hearts.innerHTML = "";
    for (let i = 0; i < state.player.maxHp; i++) {
      const h = document.createElement("span");
      h.className = `heart${i >= Math.ceil(state.player.hp) ? " empty" : ""}`;
      dom.hearts.appendChild(h);
    }
    dom.shards.textContent = `${state.collectedShards.size}/${totalShards}`;
    dom.cores.textContent = `${state.collectedCores.size}/${totalCores}`;
    const minutes = Math.floor(state.elapsed / 60);
    const seconds = state.elapsed % 60;
    dom.timer.textContent = `${pad2(minutes)}:${pad2(seconds)}`;
    dom.questChip.textContent = `${currentRegion().name} · ${objectiveText()}`;

    dom.abilityStack.innerHTML = "";
    [
      ["doubleJump", "Ⅱ", "二段跳"],
      ["dash", "»", "冲刺"],
      ["glide", "⌁", "滑翔"],
    ].forEach(([key, mark, title]) => {
      const el = document.createElement("div");
      el.className = `ability${state.abilities[key] ? "" : " off"}`;
      el.textContent = mark;
      el.title = title;
      dom.abilityStack.appendChild(el);
    });

    dom.journalObjective.textContent = objectiveText();
    dom.journalAbilities.textContent = abilityText();
    const progress = clamp((state.player.x / (WORLD_W - 600)) * 100, 0, 100);
    dom.mapLine.style.setProperty("--map-progress", `${progress}%`);
  }

  let lastTime = performance.now();
  let accumulator = 0;
  function loop(now) {
    const rawDt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    accumulator += rawDt;
    while (accumulator >= 1 / 60) {
      update(1 / 60);
      input.jumpPressed = false;
      input.attackPressed = false;
      input.dashPressed = false;
      input.journalPressed = false;
      input.pausePressed = false;
      accumulator -= 1 / 60;
    }
    render();
    updateHud();
    requestAnimationFrame(loop);
  }

  function toggleJournal() {
    if (!state.running) return;
    state.paused = !dom.journalPanel.hidden;
    const show = dom.journalPanel.hidden;
    dom.journalPanel.hidden = !show;
    state.paused = show;
  }

  window.addEventListener("keydown", (event) => {
    if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.code)) event.preventDefault();
    if (!pressed.has(event.code)) {
      if (["Space", "ArrowUp", "KeyW"].includes(event.code)) input.jumpPressed = true;
      if (["KeyJ", "KeyX"].includes(event.code)) input.attackPressed = true;
      if (["ShiftLeft", "ShiftRight", "KeyK"].includes(event.code)) input.dashPressed = true;
      if (event.code === "KeyM" || event.code === "Tab") toggleJournal();
      if (event.code === "Escape") {
        if (!dom.journalPanel.hidden) {
          dom.journalPanel.hidden = true;
          state.paused = false;
        } else if (state.running) {
          state.paused = !state.paused;
          showToast(state.paused ? "远征暂停" : "继续远征");
        }
      }
    }
    pressed.add(event.code);
  });

  window.addEventListener("keyup", (event) => {
    pressed.delete(event.code);
  });

  document.querySelectorAll("[data-touch]").forEach((button) => {
    const action = button.getAttribute("data-touch");
    const down = (event) => {
      event.preventDefault();
      touchHeld.add(action);
      if (action === "jump") input.jumpPressed = true;
      if (action === "attack") input.attackPressed = true;
      if (action === "dash") input.dashPressed = true;
    };
    const up = (event) => {
      event.preventDefault();
      touchHeld.delete(action);
    };
    button.addEventListener("pointerdown", down);
    button.addEventListener("pointerup", up);
    button.addEventListener("pointercancel", up);
    button.addEventListener("pointerleave", up);
  });

  dom.startBtn.addEventListener("click", () => newGame());
  dom.continueBtn.addEventListener("click", () => {
    if (!loadGame()) showToast("没有可继续的存档。");
  });
  dom.resetBtn.addEventListener("click", () => {
    localStorage.removeItem(SAVE_KEY);
    showToast("存档已重置。");
  });
  dom.closeJournalBtn.addEventListener("click", () => {
    dom.journalPanel.hidden = true;
    state.paused = false;
  });

  dom.continueBtn.disabled = !localStorage.getItem(SAVE_KEY);
  if (new URLSearchParams(window.location.search).get("play") === "1") {
    newGame();
  }
  render();
  updateHud();
  requestAnimationFrame(loop);
})();
