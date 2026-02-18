/**
 * Treino de Mira 3D - Alvos em esferas 3D e pistola
 * Three.js + raycast para disparo
 */

(function () {
  'use strict';

  const DIFFICULTIES = {
    facil: {
      label: 'Fácil',
      targetCount: 5,
      targetMinRadius: 0.55,
      targetMaxRadius: 0.9,
      spawnIntervalMs: 1800,
      roundDurationMs: 60000,
      pointsPerHit: 80,
      pointsBonusSmall: 30,
    },
    normal: {
      label: 'Normal',
      targetCount: 6,
      targetMinRadius: 0.35,
      targetMaxRadius: 0.7,
      spawnIntervalMs: 1200,
      roundDurationMs: 60000,
      pointsPerHit: 100,
      pointsBonusSmall: 50,
    },
    dificil: {
      label: 'Difícil',
      targetCount: 8,
      targetMinRadius: 0.18,
      targetMaxRadius: 0.4,
      spawnIntervalMs: 700,
      roundDurationMs: 60000,
      pointsPerHit: 150,
      pointsBonusSmall: 80,
    },
  };

  const BASE_CONFIG = {
    targetColors: [0xef4444, 0xf97316, 0xeab308, 0x22c55e, 0x3b82f6, 0x8b5cf6],
    spawnArea: { x: [-4, 4], y: [-2.5, 2.5], z: [-14, -5] },
  };

  let CONFIG = { ...BASE_CONFIG, ...DIFFICULTIES.normal };
  let selectedDifficulty = 'normal';
  let selectedScenario   = 'open';

  // ─── Conquistas ────────────────────────────────────────────────────────────

  const ACHIEVEMENTS = [
    {
      id: 'primeira_estrela',
      icon: '⭐', title: 'Primeira Estrela',
      desc: 'Termine sua primeira partida.',
      check: (s) => s.totalGames >= 1,
    },
    {
      id: 'veterano',
      icon: '🪖', title: 'Veterano',
      desc: 'Jogue 10 partidas.',
      check: (s) => s.totalGames >= 10,
    },
    {
      id: 'performer',
      icon: '🎭', title: 'Performer',
      desc: 'Jogue nas 3 dificuldades pelo menos uma vez.',
      check: (s) => s.gamesPerDiff.facil >= 1 && s.gamesPerDiff.normal >= 1 && s.gamesPerDiff.dificil >= 1,
    },
    {
      id: 'atirador_elite',
      icon: '🎯', title: 'Atirador de Elite',
      desc: 'Termine uma partida com 90%+ de precisão.',
      check: (s) => s.maxAccuracyEver >= 90,
    },
    {
      id: 'aguia_real',
      icon: '🦅', title: 'Águia Real',
      desc: '100% de precisão com mínimo 10 acertos.',
      check: (s) => s.perfectHundredGames >= 1,
    },
    {
      id: 'fantasma',
      icon: '👻', title: 'Fantasma',
      desc: 'Termine sem errar nenhum tiro (mín. 5 acertos).',
      check: (s) => s.perfectGames >= 1,
    },
    {
      id: 'ninja',
      icon: '🥷', title: 'Ninja',
      desc: 'Alcance um streak de 10 acertos seguidos.',
      check: (s) => s.maxStreakEver >= 10,
    },
    {
      id: 'chama_viva',
      icon: '🔥', title: 'Chama Viva',
      desc: 'Alcance um streak de 20 acertos seguidos.',
      check: (s) => s.maxStreakEver >= 20,
    },
    {
      id: 'arqueiro_sombrio',
      icon: '🏹', title: 'Arqueiro Sombrio',
      desc: 'Alcance um streak de 30 acertos seguidos.',
      check: (s) => s.maxStreakEver >= 30,
    },
    {
      id: 'relampago',
      icon: '⚡', title: 'Relâmpago',
      desc: 'Alcance 1500+ pontos em uma única partida.',
      check: (s) => s.maxScoreEver >= 1500,
    },
    {
      id: 'exterminador',
      icon: '💀', title: 'Exterminador',
      desc: 'Acerte 200 alvos no total (acumulado).',
      check: (s) => s.totalHits >= 200,
    },
    {
      id: 'bombardeiro',
      icon: '💣', title: 'Bombardeiro',
      desc: 'Acumule 5000 pontos no total entre todas as partidas.',
      check: (s) => s.totalPoints >= 5000,
    },
    {
      id: 'equilibrista',
      icon: '🎪', title: 'Equilibrista',
      desc: '75%+ de precisão no modo Difícil.',
      check: (s) => s.bestAccuracyDificil >= 75,
    },
    {
      id: 'vidente',
      icon: '🔮', title: 'Vidente',
      desc: 'Streak de 5 no modo Difícil.',
      check: (s) => s.bestStreakDificil >= 5,
    },
    {
      id: 'diamante',
      icon: '💎', title: 'Diamante',
      desc: 'Desbloqueie 10 outras conquistas.',
      check: (s) => s.totalUnlocked >= 10,
    },
  ];

  const STATS_KEY       = 'aimtrainer_stats';
  const UNLOCKED_KEY    = 'aimtrainer_unlocked';

  function loadStats() {
    try {
      const raw = localStorage.getItem(STATS_KEY);
      const defaults = {
        totalGames: 0, totalHits: 0, totalPoints: 0,
        gamesPerDiff: { facil: 0, normal: 0, dificil: 0 },
        maxStreakEver: 0, maxAccuracyEver: 0, maxScoreEver: 0,
        perfectGames: 0, perfectHundredGames: 0,
        bestAccuracyDificil: 0, bestStreakDificil: 0,
      };
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      parsed.gamesPerDiff = { facil: 0, normal: 0, dificil: 0, ...parsed.gamesPerDiff };
      return { ...defaults, ...parsed };
    } catch { return loadStats(); }
  }

  function saveStats(stats) {
    try { localStorage.setItem(STATS_KEY, JSON.stringify(stats)); } catch { /* quota */ }
  }

  function loadUnlocked() {
    try { return JSON.parse(localStorage.getItem(UNLOCKED_KEY) || '[]'); } catch { return []; }
  }

  function saveUnlocked(ids) {
    try { localStorage.setItem(UNLOCKED_KEY, JSON.stringify(ids)); } catch { /* quota */ }
  }

  function updateStats(roundResult) {
    const s = loadStats();
    const { diff, score, accuracy, streak, hits, misses } = roundResult;
    const totalShots = hits + misses;

    s.totalGames++;
    s.totalHits   += hits;
    s.totalPoints += score;
    s.gamesPerDiff[diff] = (s.gamesPerDiff[diff] || 0) + 1;
    s.maxStreakEver    = Math.max(s.maxStreakEver,    streak);
    s.maxAccuracyEver  = Math.max(s.maxAccuracyEver,  accuracy);
    s.maxScoreEver     = Math.max(s.maxScoreEver,     score);
    if (misses === 0 && hits >= 5)  s.perfectGames++;
    if (accuracy === 100 && hits >= 10) s.perfectHundredGames++;
    if (diff === 'dificil') {
      s.bestAccuracyDificil = Math.max(s.bestAccuracyDificil, accuracy);
      s.bestStreakDificil   = Math.max(s.bestStreakDificil,   streak);
    }
    saveStats(s);
    return s;
  }

  function checkNewAchievements(stats) {
    const unlocked = loadUnlocked();
    const statsWithCount = { ...stats, totalUnlocked: unlocked.length };
    const newOnes = ACHIEVEMENTS.filter(
      (a) => !unlocked.includes(a.id) && a.check(statsWithCount)
    );
    if (newOnes.length > 0) {
      saveUnlocked([...unlocked, ...newOnes.map((a) => a.id)]);
    }
    return newOnes;
  }

  function renderAchievements() {
    const unlocked = loadUnlocked();
    const total = ACHIEVEMENTS.length;
    const count = unlocked.length;

    $('achievements-progress').innerHTML =
      `<p class="ach-progress-text">${count} / ${total} conquistas desbloqueadas</p>
       <div class="ach-progress-bar"><div class="ach-progress-fill" style="width:${Math.round(count/total*100)}%"></div></div>`;

    $('achievements-grid').innerHTML = ACHIEVEMENTS.map((a) => {
      const isUnlocked = unlocked.includes(a.id);
      return `
        <div class="ach-card ${isUnlocked ? 'ach-card--unlocked' : 'ach-card--locked'}">
          <span class="ach-icon">${isUnlocked ? a.icon : '🔒'}</span>
          <span class="ach-title">${a.title}</span>
          <span class="ach-desc">${isUnlocked ? a.desc : '???'}</span>
          ${isUnlocked ? '<span class="ach-badge">Desbloqueado</span>' : ''}
        </div>`;
    }).join('');
  }

  function renderNewAchievements(newOnes) {
    const el = $('new-achievements');
    if (!newOnes.length) { el.innerHTML = ''; return; }
    el.innerHTML = `
      <p class="na-title">🏆 Conquistas desbloqueadas!</p>
      <div class="na-list">
        ${newOnes.map((a) => `
          <div class="na-item">
            <span class="na-icon">${a.icon}</span>
            <div>
              <span class="na-name">${a.title}</span>
              <span class="na-desc">${a.desc}</span>
            </div>
          </div>`).join('')}
      </div>`;
  }

  // ──────────────────────────────────────────────────────────────────────────

  const $ = (id) => document.getElementById(id);
  const container = $('scene-container');
  const crosshair = $('crosshair');
  const startScreen = $('start-screen');
  const gameOverScreen = $('game-over-screen');
  const btnStart = $('btn-start');
  const btnRestart = $('btn-restart');
  const btnChangeDiff = $('btn-change-diff');

  let scene, camera, renderer, gun, raycaster, mouse;
  let audioCtx = null;

  function getAudioContext() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function playHitSound(isBonus) {
    const ctx = getAudioContext();
    const now = ctx.currentTime;

    function chirp(startFreq, endFreq, startTime, volume, duration) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(startFreq, startTime);
      osc.frequency.exponentialRampToValueAtTime(endFreq, startTime + duration * 0.6);
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(volume, startTime + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.01);
    }

    if (isBonus) {
      // Dois chirps ascendentes em sequência — som de "double-ding" positivo
      chirp(260, 520, now,        0.2,  0.1);
      chirp(320, 640, now + 0.08, 0.18, 0.12);
    } else {
      // Um chirp único, curto e limpo
      chirp(220, 440, now, 0.2, 0.1);
    }
  }

  const TITLES = [
    { minAccuracy: 100, minShots: 10, name: 'Perfeito',   icon: '💎', desc: 'Sem um único erro.',          color: '#e0f2fe', glow: '#38bdf8' },
    { minAccuracy: 95,  minShots: 5,  name: 'Lenda',      icon: '🌟', desc: 'Precisão quase impossível.',  color: '#fef08a', glow: '#facc15' },
    { minAccuracy: 90,  minShots: 5,  name: 'Elite',      icon: '🔥', desc: 'Nível profissional.',         color: '#fed7aa', glow: '#f97316' },
    { minAccuracy: 80,  minShots: 5,  name: 'Sniper',     icon: '🎯', desc: 'Mira afiada e consistente.',  color: '#d8b4fe', glow: '#a855f7' },
    { minAccuracy: 65,  minShots: 3,  name: 'Marksman',   icon: '⚡', desc: 'Acima da média.',             color: '#99f6e4', glow: '#14b8a6' },
    { minAccuracy: 50,  minShots: 3,  name: 'Pistoleiro', icon: '🔫', desc: 'Na média. Continue treinando.', color: '#93c5fd', glow: '#3b82f6' },
    { minAccuracy: 30,  minShots: 1,  name: 'Atirador',   icon: '🟢', desc: 'Bom começo.',                color: '#86efac', glow: '#22c55e' },
    { minAccuracy: 0,   minShots: 0,  name: 'Recruta',    icon: '🪖', desc: 'Todo mestre já foi novato.',  color: '#cbd5e1', glow: '#64748b' },
  ];

  function getTitleByAccuracy(accuracy, totalShots) {
    return TITLES.find(
      (t) => accuracy >= t.minAccuracy && totalShots >= t.minShots
    ) ?? TITLES[TITLES.length - 1];
  }

  const STORAGE_KEY = 'aimtrainer_records';

  function emptyRecord() {
    return { score: 0, accuracy: 0, streak: 0 };
  }

  function loadRecords() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const data = raw ? JSON.parse(raw) : {};
      return {
        facil:   { ...emptyRecord(), ...data.facil },
        normal:  { ...emptyRecord(), ...data.normal },
        dificil: { ...emptyRecord(), ...data.dificil },
      };
    } catch {
      return { facil: emptyRecord(), normal: emptyRecord(), dificil: emptyRecord() };
    }
  }

  function saveRecords(records) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(records)); } catch { /* quota exceeded */ }
  }

  // Atualiza e retorna quais campos foram novos recordes
  function updateRecords(diffKey, score, accuracy, streak) {
    const records = loadRecords();
    const prev = records[diffKey];
    const broken = {
      score:    score    > prev.score,
      accuracy: accuracy > prev.accuracy,
      streak:   streak   > prev.streak,
    };
    if (broken.score)    prev.score    = score;
    if (broken.accuracy) prev.accuracy = accuracy;
    if (broken.streak)   prev.streak   = streak;
    records[diffKey] = prev;
    saveRecords(records);
    return broken;
  }

  function renderStartRecords() {
    const records = loadRecords();
    const diffs = [
      { key: 'facil', label: 'Fácil' },
      { key: 'normal', label: 'Normal' },
      { key: 'dificil', label: 'Difícil' },
    ];
    const hasAny = diffs.some((d) => records[d.key].score > 0);
    const el = $('start-records');
    if (!el) return;

    if (!hasAny) {
      el.innerHTML = '<p class="start-records-empty">Nenhum recorde ainda. Jogue sua primeira partida!</p>';
      return;
    }

    el.innerHTML = `
      <p class="start-records-title">🏆 Seus Recordes</p>
      <div class="start-records-grid">
        ${diffs.map(({ key, label }) => {
          const r = records[key];
          const empty = r.score === 0;
          return `
            <div class="sr-col">
              <span class="sr-diff">${label}</span>
              ${empty
                ? '<span class="sr-none">—</span>'
                : `<span class="sr-val">${r.score} <span class="sr-unit">pts</span></span>
                   <span class="sr-val">${r.accuracy}<span class="sr-unit">% prec.</span></span>
                   <span class="sr-val">${r.streak}<span class="sr-unit"> streak</span></span>`
              }
            </div>`;
        }).join('')}
      </div>`;
  }

  function renderRecordsDisplay(diffKey, score, accuracy, streak, broken) {
    const records = loadRecords();
    const r = records[diffKey];
    const anyBroken = broken.score || broken.accuracy || broken.streak;

    function row(label, current, best, isBroken) {
      return `
        <tr>
          <td class="rd-label">${label}</td>
          <td class="rd-current ${isBroken ? 'rd-new' : ''}">${current}${isBroken ? ' <span class="rd-badge">NOVO 🏆</span>' : ''}</td>
          <td class="rd-best">${best}</td>
        </tr>`;
    }

    $('records-display').innerHTML = `
      ${anyBroken ? '<p class="rd-congrats">🏆 Novo recorde pessoal!</p>' : ''}
      <table class="rd-table">
        <thead>
          <tr><th></th><th>Esta partida</th><th>Recorde</th></tr>
        </thead>
        <tbody>
          ${row('Pontos',   score,         r.score,    broken.score)}
          ${row('Precisão', accuracy + '%', r.accuracy + '%', broken.accuracy)}
          ${row('Streak',   streak,        r.streak,   broken.streak)}
        </tbody>
      </table>`;
  }

  const STREAK_MILESTONES = [
    { at: 3,  label: '3 seguidos!',      color: '#fbbf24' },
    { at: 5,  label: 'Em Chamas! 🔥',    color: '#f97316' },
    { at: 10, label: 'Imparável! ⚡',    color: '#a78bfa' },
    { at: 15, label: 'INSANO! 🌟',       color: '#f472b6' },
    { at: 20, label: 'GODLIKE! 💀',      color: '#ef4444' },
  ];

  function getStreakMultiplier(streak) {
    if (streak >= 10) return 3;
    if (streak >= 5)  return 2;
    if (streak >= 3)  return 1.5;
    return 1;
  }

  let streakToastTimer = null;

  function showStreakToast(milestone) {
    const toast = $('streak-toast');
    toast.textContent = milestone.label;
    toast.style.color = milestone.color;
    toast.style.textShadow = `0 0 20px ${milestone.color}`;
    toast.classList.remove('hidden', 'streak-toast--out');
    toast.classList.add('streak-toast--in');

    if (streakToastTimer) clearTimeout(streakToastTimer);
    streakToastTimer = setTimeout(() => {
      toast.classList.remove('streak-toast--in');
      toast.classList.add('streak-toast--out');
      setTimeout(() => toast.classList.add('hidden'), 400);
    }, 1200);
  }

  function checkStreakMilestone(streak) {
    const milestone = STREAK_MILESTONES.find((m) => m.at === streak);
    if (milestone) showStreakToast(milestone);
  }

  let state = {
    running: false,
    targets: [],
    score: 0,
    hits: 0,
    misses: 0,
    streak: 0,
    maxStreak: 0,
    roundEndTimer: null,
    animationId: null,
  };

  function randomBetween(min, max) {
    return min + Math.random() * (max - min);
  }

  function initScene() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0d0d1a);
    scene.fog = new THREE.FogExp2(0x0d0d1a, 0.04);

    const aspect = container.clientWidth / container.clientHeight;
    camera = new THREE.PerspectiveCamera(60, aspect, 0.1, 100);
    camera.position.set(0, 0, 0);
    camera.lookAt(0, 0, -1);

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.appendChild(renderer.domElement);

    // Luz ambiente mais quente para PBR
    const ambient = new THREE.AmbientLight(0x334466, 1.2);
    scene.add(ambient);

    // Luz principal — branca, frontal-superior
    const key = new THREE.DirectionalLight(0xffffff, 2.0);
    key.position.set(3, 5, 4);
    scene.add(key);

    // Luz de preenchimento — azul fria vinda de baixo/trás
    const fill = new THREE.DirectionalLight(0x4488ff, 0.6);
    fill.position.set(-3, -2, -3);
    scene.add(fill);

    // Rim light — toque de brilho na borda das esferas
    const rim = new THREE.DirectionalLight(0xffeedd, 0.8);
    rim.position.set(0, -3, -8);
    scene.add(rim);

    raycaster = new THREE.Raycaster();
    mouse = new THREE.Vector2();

    createGun();
    camera.add(gun);
  }

  function createGun() {
    gun = new THREE.Group();
    const grip = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.2, 0.04),
      new THREE.MeshPhongMaterial({ color: 0x333333 })
    );
    grip.position.set(0.35, -0.15, -0.6);
    grip.rotation.z = 0.15;
    gun.add(grip);
    const slide = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.08, 0.25),
      new THREE.MeshPhongMaterial({ color: 0x444444 })
    );
    slide.position.set(0.35, -0.08, -0.65);
    gun.add(slide);
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 0.12, 8),
      new THREE.MeshPhongMaterial({ color: 0x222222 })
    );
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0.35, -0.08, -0.78);
    gun.add(barrel);
  }

  function createTarget() {
    const radius = randomBetween(CONFIG.targetMinRadius, CONFIG.targetMaxRadius);
    const color = CONFIG.targetColors[Math.floor(Math.random() * CONFIG.targetColors.length)];

    const geometry = new THREE.SphereGeometry(radius, 32, 32);

    // Material PBR — reflexo e shading que mudam visivelmente ao girar
    const material = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.45,
      metalness: 0.25,
      envMapIntensity: 1,
    });
    const sphere = new THREE.Mesh(geometry, material);

    // Wireframe translúcido sobreposto — torna a rotação 3D claramente visível
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      wireframe: true,
      transparent: true,
      opacity: 0.08,
    });
    const wireframe = new THREE.Mesh(geometry, wireMat);
    sphere.add(wireframe);

    // Grupo que posiciona o alvo na cena
    const group = new THREE.Group();
    group.add(sphere);

    const a = CONFIG.spawnArea;
    group.position.set(
      randomBetween(a.x[0], a.x[1]),
      randomBetween(a.y[0], a.y[1]),
      randomBetween(a.z[0], a.z[1])
    );

    // Velocidade de rotação única por alvo
    const spinX = randomBetween(-0.008, 0.008);
    const spinY = randomBetween(0.006, 0.018) * (Math.random() < 0.5 ? 1 : -1);
    const spinZ = randomBetween(-0.005, 0.005);

    return { mesh: group, sphere, radius, color, spinX, spinY, spinZ };
  }

  function spawnTargets() {
    let attempts = 0;
    while (state.targets.length < CONFIG.targetCount && attempts < 100) {
      attempts++;
      const t = createTarget();
      const overlap = state.targets.some(
        (other) =>
          t.mesh.position.distanceTo(other.mesh.position) < t.radius + other.radius + 0.4
      );
      if (!overlap) {
        scene.add(t.mesh);
        state.targets.push(t);
      }
    }
  }

  function disposeTarget(t) {
    scene.remove(t.mesh);
    t.sphere.geometry.dispose();
    t.sphere.material.dispose();
    t.sphere.children.forEach((child) => child.material.dispose());
  }

  function removeTarget(index) {
    disposeTarget(state.targets[index]);
    state.targets.splice(index, 1);
  }

  function clearTargets() {
    state.targets.forEach(disposeTarget);
    state.targets = [];
  }

  function getMouseNormalized(clientX, clientY) {
    const rect = container.getBoundingClientRect();
    mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  function hitTest(clickX, clickY) {
    getMouseNormalized(clickX, clickY);
    raycaster.setFromCamera(mouse, camera);
    const spheres = state.targets.map((t) => t.sphere);
    const hits = raycaster.intersectObjects(spheres);
    if (hits.length === 0) return null;
    const hitSphere = hits[0].object;
    const index = state.targets.findIndex((t) => t.sphere === hitSphere);
    return index >= 0 ? { index, target: state.targets[index] } : null;
  }

  function onCanvasClick(e) {
    if (!state.running) return;
    const clientX = e.clientX ?? e.touches?.[0]?.clientX;
    const clientY = e.clientY ?? e.touches?.[0]?.clientY;
    const result = hitTest(clientX, clientY);
    if (result) {
      const hitPos   = result.target.mesh.position.clone();
      const hitColor = result.target.color;
      const hitRadius = result.target.radius;

      removeTarget(result.index);
      spawnParticles(hitPos, hitColor, hitRadius);

      state.hits++;
      state.streak++;
      state.maxStreak = Math.max(state.maxStreak, state.streak);

      const midRadius = (CONFIG.targetMinRadius + CONFIG.targetMaxRadius) / 2;
      const isBonus = hitRadius < midRadius;
      const bonus = isBonus ? CONFIG.pointsBonusSmall : 0;
      const multiplier = getStreakMultiplier(state.streak);
      state.score += Math.round((CONFIG.pointsPerHit + bonus) * multiplier);

      checkStreakMilestone(state.streak);
      playHitSound(isBonus);
      spawnTargets();
    } else {
      state.misses++;
      state.streak = 0;
    }
    updateHUD();
  }

  function updateHUD() {
    $('score').textContent = state.score;
    $('hits').textContent = state.hits;
    $('misses').textContent = state.misses;
    const total = state.hits + state.misses;
    $('accuracy').textContent = total ? Math.round((state.hits / total) * 100) + '%' : '0%';

    $('streak-count').textContent = state.streak;
    const mult = getStreakMultiplier(state.streak);
    const multEl = $('streak-multiplier');
    if (mult > 1) {
      multEl.textContent = mult + 'x';
      multEl.classList.remove('hidden');
      // Cor do multiplicador sobe de intensidade com o streak
      const tier = mult >= 3 ? 'streak-mult--3x' : mult >= 2 ? 'streak-mult--2x' : 'streak-mult--1-5x';
      multEl.className = `streak-mult ${tier}`;
    } else {
      multEl.classList.add('hidden');
    }

    const streakEl = $('streak-count');
    streakEl.className = state.streak > 0 ? 'streak-active' : '';
  }

  // ─── Cenários ──────────────────────────────────────────────────────────────

  let scenarioMeshes = [];
  let scenarioLights = [];

  // Textura de concreto com noise e fissuras
  function makeTex(bg, noiseAlpha = 0.05, cracks = false) {
    const S = 512;
    const cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const c = cv.getContext('2d');
    c.fillStyle = bg;
    c.fillRect(0, 0, S, S);
    for (let i = 0; i < 6000; i++) {
      const a = Math.random() * noiseAlpha;
      c.fillStyle = `rgba(255,255,255,${a})`;
      c.fillRect(Math.random() * S, Math.random() * S, 1 + Math.random() * 3, 1 + Math.random() * 3);
    }
    if (cracks) {
      c.strokeStyle = 'rgba(0,0,0,0.18)';
      for (let i = 0; i < 8; i++) {
        c.lineWidth = Math.random() * 1.5 + 0.5;
        c.beginPath();
        let x = Math.random() * S, y = Math.random() * S;
        c.moveTo(x, y);
        for (let j = 0; j < 4; j++) {
          x += (Math.random() - 0.5) * 80;
          y += (Math.random() - 0.5) * 80;
          c.lineTo(x, y);
        }
        c.stroke();
      }
    }
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }

  // Textura de chão com grid tático e lane central
  function makeFloorTex() {
    const S = 1024;
    const cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const c = cv.getContext('2d');
    c.fillStyle = '#10121a';
    c.fillRect(0, 0, S, S);
    // Lane central levemente mais clara
    c.fillStyle = 'rgba(255,255,255,0.025)';
    c.fillRect(S * 0.35, 0, S * 0.3, S);
    // Grid
    c.strokeStyle = 'rgba(255,255,255,0.06)';
    c.lineWidth = 1;
    const step = S / 16;
    for (let i = 0; i <= 16; i++) {
      c.beginPath(); c.moveTo(i * step, 0); c.lineTo(i * step, S); c.stroke();
      c.beginPath(); c.moveTo(0, i * step); c.lineTo(S, i * step); c.stroke();
    }
    // Noise
    for (let i = 0; i < 3000; i++) {
      c.fillStyle = `rgba(255,255,255,${Math.random() * 0.03})`;
      c.fillRect(Math.random() * S, Math.random() * S, 2, 2);
    }
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(8, 8);
    return t;
  }

  // Parede de fundo com marcas de bala e alvo pintado
  function makeBackWallTex() {
    const S = 1024;
    const cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const c = cv.getContext('2d');
    c.fillStyle = '#1e2028';
    c.fillRect(0, 0, S, S);
    // Noise concreto
    for (let i = 0; i < 8000; i++) {
      const a = Math.random() * 0.04;
      c.fillStyle = `rgba(255,255,255,${a})`;
      c.fillRect(Math.random() * S, Math.random() * S, 1 + Math.random() * 3, 1 + Math.random() * 3);
    }
    // Faixas horizontais de concreto (blocos)
    c.strokeStyle = 'rgba(0,0,0,0.2)';
    c.lineWidth = 2;
    for (let y = 64; y < S; y += 64) {
      c.beginPath(); c.moveTo(0, y); c.lineTo(S, y); c.stroke();
    }
    // Marcas de bala (círculos escuros com halo)
    for (let i = 0; i < 55; i++) {
      const x = 80 + Math.random() * (S - 160);
      const y = 80 + Math.random() * (S - 160);
      const r = 2 + Math.random() * 4;
      const grad = c.createRadialGradient(x, y, 0, x, y, r * 3);
      grad.addColorStop(0, 'rgba(0,0,0,0.9)');
      grad.addColorStop(0.4, 'rgba(0,0,0,0.5)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = grad;
      c.beginPath();
      c.arc(x, y, r * 3, 0, Math.PI * 2);
      c.fill();
    }
    return new THREE.CanvasTexture(cv);
  }

  // Stripes de alerta no chão (amarelo/preto)
  function makeHazardTex() {
    const S = 256;
    const cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const c = cv.getContext('2d');
    const stripeW = 24;
    for (let i = 0; i < S / stripeW + 1; i++) {
      c.fillStyle = i % 2 === 0 ? '#1a1a00' : '#3a3000';
      c.fillRect(i * stripeW, 0, stripeW, S);
    }
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(6, 1);
    return t;
  }

  function addSceneMesh(mesh) {
    scene.add(mesh);
    scenarioMeshes.push(mesh);
    return mesh;
  }

  function addSceneLight(light) {
    scene.add(light);
    scenarioLights.push(light);
    return light;
  }

  function clearScenario() {
    scenarioMeshes.forEach((m) => {
      scene.remove(m);
      if (m.geometry) m.geometry.dispose();
      if (m.material) {
        if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
        else m.material.dispose();
      }
    });
    scenarioLights.forEach((l) => scene.remove(l));
    scenarioMeshes = [];
    scenarioLights = [];
  }

  function buildScenarioBunker() {
    // Escala realista: câmera = nível do olho (y=0) a 1.7m do chão
    const W = 12, H = 5, D = 26;
    const FY = -1.7;          // floor Y  (1.7m abaixo da câmera)
    const CY = FY + H;        // ceil Y   (3.3m acima da câmera)
    const LX = -W / 2;        // left X  = -6
    const RX =  W / 2;        // right X =  6
    const FZ =  1.5;          // front Z
    const BZ = -(D - FZ);     // back Z  = -24.5
    const midZ = (FZ + BZ) / 2; // center Z = -11.5

    // ─── Materiais ────────────────────────────────────────────────────────────
    const floorMat   = new THREE.MeshStandardMaterial({ map: makeFloorTex(),          roughness: 0.95, metalness: 0.0 });
    const wallMat    = new THREE.MeshStandardMaterial({ map: makeTex('#1b1d24',0.04,true), roughness: 0.9, metalness: 0.0 });
    const ceilMat    = new THREE.MeshStandardMaterial({ map: makeTex('#141519',0.03),  roughness: 1.0,  metalness: 0.0 });
    const backMat    = new THREE.MeshStandardMaterial({ map: makeBackWallTex(),        roughness: 0.85, metalness: 0.0 });
    const metalDark  = new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.5, metalness: 0.7 });
    const metalMid   = new THREE.MeshStandardMaterial({ color: 0x2d3038, roughness: 0.4, metalness: 0.8 });
    const woodMat    = new THREE.MeshStandardMaterial({ color: 0x3d2b1f, roughness: 0.9, metalness: 0.0 });
    const oliveMat   = new THREE.MeshStandardMaterial({ color: 0x3b4a2e, roughness: 0.9, metalness: 0.1 });
    const emitWhite  = new THREE.MeshBasicMaterial({ color: 0xf0f4ff });
    const emitYellow = new THREE.MeshBasicMaterial({ color: 0xffe8a0 });

    // ─── Estrutura base ───────────────────────────────────────────────────────

    // Chão
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, FY, midZ);
    addSceneMesh(floor);

    // Teto
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(W, D), ceilMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, CY, midZ);
    addSceneMesh(ceiling);

    // Paredes laterais
    [[LX, Math.PI / 2], [RX, -Math.PI / 2]].forEach(([x, ry]) => {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(D, H), wallMat);
      w.rotation.y = ry;
      w.position.set(x, FY + H / 2, midZ);
      addSceneMesh(w);
    });

    // Parede dos fundos
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(W, H), backMat);
    backWall.position.set(0, FY + H / 2, BZ);
    addSceneMesh(backWall);

    // ─── Detalhes do chão ─────────────────────────────────────────────────────

    // Faixas de distância (verdes)
    const lineMat = new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.18 });
    [-5, -10, -15, -20, -22].forEach((z) => {
      const line = new THREE.Mesh(new THREE.PlaneGeometry(W, 0.06), lineMat);
      line.rotation.x = -Math.PI / 2;
      line.position.set(0, FY + 0.01, z);
      addSceneMesh(line);
    });

    // Stripes de alerta nas bordas
    const hazMat = new THREE.MeshBasicMaterial({ map: makeHazardTex(), transparent: true, opacity: 0.35 });
    [-1, 1].forEach((sign) => {
      const stripe = new THREE.Mesh(new THREE.PlaneGeometry(D, 0.6), hazMat);
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(sign * (W / 2 - 0.3), FY + 0.01, midZ);
      addSceneMesh(stripe);
    });

    // ─── Pilares e rodapé ─────────────────────────────────────────────────────

    // Pilares em I ao longo das paredes
    const pPos = [[LX + 0.15, -5], [LX + 0.15, -12], [LX + 0.15, -19],
                  [RX - 0.15, -5], [RX - 0.15, -12], [RX - 0.15, -19]];
    pPos.forEach(([x, z]) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.2, H, 0.2), metalDark);
      p.position.set(x, FY + H / 2, z);
      addSceneMesh(p);
      // Faixa metálica horizontal no meio do pilar
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.22), metalMid);
      band.position.set(x, FY + H / 2, z);
      addSceneMesh(band);
    });

    // Rodapé nas paredes laterais
    [[LX + 0.05, Math.PI / 2], [RX - 0.05, -Math.PI / 2]].forEach(([x, ry]) => {
      const skirting = new THREE.Mesh(new THREE.BoxGeometry(D, 0.15, 0.1), metalDark);
      skirting.rotation.y = ry;
      skirting.position.set(x, FY + 0.075, midZ);
      addSceneMesh(skirting);
    });

    // ─── Bancada de tiro (shooting bench) ─────────────────────────────────────

    const benchW = 5, benchH = 0.12, benchD = 0.8;
    const bench = new THREE.Mesh(new THREE.BoxGeometry(benchW, benchH, benchD), metalMid);
    bench.position.set(0, FY + 1.0, 0.5);
    addSceneMesh(bench);

    // Pés da bancada
    [[benchW / 2 - 0.15, 0.5], [-benchW / 2 + 0.15, 0.5]].forEach(([x, z]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.0, 0.06), metalDark);
      leg.position.set(x, FY + 0.5, z);
      addSceneMesh(leg);
    });

    // Sandbags sobre a bancada
    for (let i = -1; i <= 1; i++) {
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.22, 0.28), oliveMat);
      bag.rotation.y = (Math.random() - 0.5) * 0.2;
      bag.position.set(i * 0.65, FY + 1.18, 0.45);
      addSceneMesh(bag);
    }

    // ─── Caixas de munição nos cantos ─────────────────────────────────────────

    const cratePositions = [
      [LX + 0.8, -1.5], [LX + 0.8, -2.8],
      [RX - 0.8, -1.5],
    ];
    cratePositions.forEach(([x, z], i) => {
      const crateH = i === 1 ? 0.5 : 0.35;
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.7, crateH, 0.5), oliveMat);
      crate.position.set(x, FY + crateH / 2, z);
      addSceneMesh(crate);
      // Cruz metálica na caixa
      const barH = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.03, 0.03), metalMid);
      barH.position.set(x, FY + crateH, z);
      addSceneMesh(barH);
      const barV = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.52), metalMid);
      barV.position.set(x, FY + crateH, z);
      addSceneMesh(barV);
    });

    // ─── Molduras de alvos na parede do fundo ─────────────────────────────────

    const framePositions = [-4.5, -1.5, 1.5, 4.5];
    const frameW = 1.2, frameH = 1.6, frameThick = 0.05;
    framePositions.forEach((fx) => {
      const fy = FY + 2.2;
      const fz = BZ + 0.05;
      const frameMat = new THREE.MeshStandardMaterial({ color: 0x3a3a3a, metalness: 0.6, roughness: 0.4 });
      // Topo, base, esquerda, direita
      const bars = [
        new THREE.Mesh(new THREE.BoxGeometry(frameW + frameThick * 2, frameThick, frameThick), frameMat), // topo
        new THREE.Mesh(new THREE.BoxGeometry(frameW + frameThick * 2, frameThick, frameThick), frameMat), // base
        new THREE.Mesh(new THREE.BoxGeometry(frameThick, frameH, frameThick), frameMat), // esq
        new THREE.Mesh(new THREE.BoxGeometry(frameThick, frameH, frameThick), frameMat), // dir
      ];
      bars[0].position.set(fx, fy + frameH / 2, fz);
      bars[1].position.set(fx, fy - frameH / 2, fz);
      bars[2].position.set(fx - frameW / 2, fy, fz);
      bars[3].position.set(fx + frameW / 2, fy, fz);
      bars.forEach((b) => addSceneMesh(b));

      // Fio de arame prendendo a moldura no teto
      const wireGeo = new THREE.CylinderGeometry(0.01, 0.01, CY - (fy + frameH / 2) - 0.1, 4);
      const wire = new THREE.Mesh(wireGeo, metalMid);
      wire.position.set(fx, (CY + fy + frameH / 2) / 2, fz);
      addSceneMesh(wire);
    });

    // ─── Luminárias fluorescentes no teto ──────────────────────────────────────

    const stripLightZ = [-4, -10, -17, -22];
    const stripMat = new THREE.MeshStandardMaterial({ color: 0xd0e8ff, emissive: 0xd0e8ff, emissiveIntensity: 2.0 });
    const coverMat = new THREE.MeshStandardMaterial({ color: 0x888899, metalness: 0.5, roughness: 0.3 });
    stripLightZ.forEach((z) => {
      // Calha metálica
      const cover = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.08, 0.25), coverMat);
      cover.position.set(0, CY - 0.04, z);
      addSceneMesh(cover);
      // Tubo emissivo
      const strip = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.04, 0.1), stripMat);
      strip.position.set(0, CY - 0.08, z);
      addSceneMesh(strip);
      // Luz pontual
      const pl = new THREE.PointLight(0xc8dcff, 18, 11);
      pl.position.set(0, CY - 0.2, z);
      addSceneLight(pl);
    });

    // ─── Luz ambiente amarelada de emergência (nas paredes) ───────────────────

    [BZ + 0.5, -14, -7].forEach((z) => {
      const emerg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.15, 0.12), emitYellow);
      emerg.position.set(LX + 0.1, FY + H - 0.5, z);
      addSceneMesh(emerg);
      const el = new THREE.PointLight(0xffcc44, 4, 6);
      el.position.set(LX + 0.4, FY + H - 0.5, z);
      addSceneLight(el);
    });

    // ─── Duto de ventilação no teto ───────────────────────────────────────────

    const ductMat = new THREE.MeshStandardMaterial({ color: 0x1e2028, metalness: 0.8, roughness: 0.3 });
    [-8, -16].forEach((z) => {
      const duct = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.4, 2.5), ductMat);
      duct.position.set(LX + 0.5, CY - 0.2, z);
      addSceneMesh(duct);
      // Grade
      for (let gi = 0; gi < 3; gi++) {
        const grate = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.02, 0.06), metalMid);
        grate.position.set(LX + 0.6, CY - 0.5, z - 0.8 + gi * 0.8);
        addSceneMesh(grate);
      }
    });
  }

  function buildScenario(type) {
    clearScenario();
    if (type === 'bunker') {
      scene.background = new THREE.Color(0x080a0e);
      scene.fog = new THREE.FogExp2(0x080a0e, 0.028);
      // Spawn na frente das molduras de alvo, dentro da sala
      // Limites: x em [-5,5] (dentro das paredes de ±6), y de 0 a 2m acima do olho, z até a parede do fundo
      CONFIG.spawnArea = { x: [-4.5, 4.5], y: [-0.2, 2.0], z: [-22, -5] };
      buildScenarioBunker();
    } else {
      scene.background = new THREE.Color(0x0d0d1a);
      scene.fog = new THREE.FogExp2(0x0d0d1a, 0.04);
      CONFIG.spawnArea = { ...BASE_CONFIG.spawnArea };
    }
  }

  // ───────────────────────────────────────────────────────────────────────────

  // ─── Sistema de partículas ─────────────────────────────────────────────────

  const activeParticles = [];
  const PARTICLE_COUNT   = 28;
  const PARTICLE_MAX_AGE = 45;

  function spawnParticles(position, color, radius) {
    const count = PARTICLE_COUNT;
    const positions = new Float32Array(count * 3);
    const velocities = [];

    for (let i = 0; i < count; i++) {
      positions[i * 3]     = position.x;
      positions[i * 3 + 1] = position.y;
      positions[i * 3 + 2] = position.z;

      // Direção esférica aleatória
      const theta = Math.random() * Math.PI * 2;
      const phi   = Math.acos(2 * Math.random() - 1);
      const speed = randomBetween(0.04, 0.14) * (radius * 4);
      velocities.push(new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta) * speed,
        Math.sin(phi) * Math.sin(theta) * speed,
        Math.cos(phi) * speed,
      ));
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const material = new THREE.PointsMaterial({
      color,
      size: Math.max(radius * 0.45, 0.08),
      transparent: true,
      opacity: 1,
      depthWrite: false,
      sizeAttenuation: true,
    });

    const points = new THREE.Points(geometry, material);
    scene.add(points);
    activeParticles.push({ points, velocities, age: 0 });
  }

  function updateParticles() {
    for (let i = activeParticles.length - 1; i >= 0; i--) {
      const p = activeParticles[i];
      p.age++;
      const t   = p.age / PARTICLE_MAX_AGE;
      const pos = p.points.geometry.attributes.position.array;

      for (let j = 0; j < p.velocities.length; j++) {
        const v = p.velocities[j];
        pos[j * 3]     += v.x;
        pos[j * 3 + 1] += v.y - 0.004; // leve gravidade
        pos[j * 3 + 2] += v.z;
        v.multiplyScalar(0.91);          // amortecimento
      }

      p.points.geometry.attributes.position.needsUpdate = true;
      p.points.material.opacity = Math.max(0, 1 - t * t); // fade suave

      if (p.age >= PARTICLE_MAX_AGE) {
        scene.remove(p.points);
        p.points.geometry.dispose();
        p.points.material.dispose();
        activeParticles.splice(i, 1);
      }
    }
  }

  function clearParticles() {
    for (const p of activeParticles) {
      scene.remove(p.points);
      p.points.geometry.dispose();
      p.points.material.dispose();
    }
    activeParticles.length = 0;
  }

  // ───────────────────────────────────────────────────────────────────────────

  function gameLoop() {
    if (!state.running) return;
    state.targets.forEach((t) => {
      t.sphere.rotation.x += t.spinX;
      t.sphere.rotation.y += t.spinY;
      t.sphere.rotation.z += t.spinZ;
    });
    updateParticles();
    renderer.render(scene, camera);
    state.animationId = requestAnimationFrame(gameLoop);
  }

  function applyDifficulty(key) {
    selectedDifficulty = key;
    CONFIG = { ...BASE_CONFIG, ...DIFFICULTIES[key] };
  }

  function startRound() {
    if (state.animationId) cancelAnimationFrame(state.animationId);
    if (state.roundEndTimer) clearTimeout(state.roundEndTimer);
    clearTargets();
    clearParticles();
    buildScenario(selectedScenario);

    state.running = true;
    state.score = 0;
    state.hits = 0;
    state.misses = 0;
    state.streak = 0;
    state.maxStreak = 0;
    updateHUD();

    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    spawnTargets();
    gameLoop();
    state.roundEndTimer = setTimeout(endRound, CONFIG.roundDurationMs);

    setTimeout(spawnLoop, CONFIG.spawnIntervalMs);
  }

  function endRound() {
    state.running = false;
    if (state.animationId) cancelAnimationFrame(state.animationId);
    if (state.roundEndTimer) clearTimeout(state.roundEndTimer);

    const total = state.hits + state.misses;
    const accuracy = total ? Math.round((state.hits / total) * 100) : 0;
    const diff = DIFFICULTIES[selectedDifficulty].label;
    const title = getTitleByAccuracy(accuracy, total);

    $('title-icon').textContent = title.icon;
    $('title-name').textContent = title.name;
    $('title-name').style.color = title.color;
    $('title-name').style.textShadow = `0 0 24px ${title.glow}, 0 0 48px ${title.glow}44`;
    $('title-desc').textContent = title.desc;

    const titleEl = $('title-display');
    titleEl.classList.remove('title-animate');
    void titleEl.offsetWidth; // força reflow para reiniciar animação
    titleEl.classList.add('title-animate');

    $('final-stats').innerHTML =
      `<strong>Dificuldade:</strong> ${diff}<br>` +
      `Pontos: <strong>${state.score}</strong> | Acertos: <strong>${state.hits}</strong> | ` +
      `Erros: <strong>${state.misses}</strong> | Precisão: <strong>${accuracy}%</strong><br>` +
      `Melhor Streak: <strong>${state.maxStreak}</strong>`;

    const broken  = updateRecords(selectedDifficulty, state.score, accuracy, state.maxStreak);
    renderRecordsDisplay(selectedDifficulty, state.score, accuracy, state.maxStreak, broken);

    const stats   = updateStats({ diff: selectedDifficulty, score: state.score, accuracy, streak: state.maxStreak, hits: state.hits, misses: state.misses });
    const newOnes = checkNewAchievements(stats);
    renderNewAchievements(newOnes);

    gameOverScreen.classList.remove('hidden');
  }

  function showStartScreen() {
    gameOverScreen.classList.add('hidden');
    startScreen.classList.remove('hidden');
    renderStartRecords();
  }

  function updateCrosshairPosition(x, y) {
    crosshair.style.left = x + 'px';
    crosshair.style.top = y + 'px';
  }

  function onResize() {
    const w = container.clientWidth;
    const h = container.clientHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  function spawnLoop() {
    if (!state.running) return;
    spawnTargets();
    setTimeout(spawnLoop, CONFIG.spawnIntervalMs);
  }

  function initDifficultyCards() {
    const cards = document.querySelectorAll('.diff-card');
    cards.forEach((card) => {
      card.addEventListener('click', () => {
        cards.forEach((c) => c.classList.remove('diff-card--selected'));
        card.classList.add('diff-card--selected');
        selectedDifficulty = card.dataset.difficulty;
      });
    });
  }

  function initScenarioCards() {
    document.querySelectorAll('.scenario-card').forEach((card) => {
      card.addEventListener('click', () => {
        document.querySelectorAll('.scenario-card').forEach((c) => c.classList.remove('scenario-card--selected'));
        card.classList.add('scenario-card--selected');
        selectedScenario = card.dataset.scenario;
      });
    });
  }

  function initMenuTabs() {
    document.querySelectorAll('.menu-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        const target = tab.dataset.tab;
        document.querySelectorAll('.menu-tab').forEach((t) => t.classList.remove('menu-tab--active'));
        tab.classList.add('menu-tab--active');
        document.querySelectorAll('.tab-panel').forEach((p) => p.classList.add('hidden'));
        $('tab-' + target).classList.remove('hidden');
        if (target === 'conquistas') renderAchievements();
      });
    });
  }

  function init() {
    initScene();
    initDifficultyCards();
    initScenarioCards();
    initMenuTabs();
    renderStartRecords();

    window.addEventListener('resize', onResize);
    container.addEventListener('click', onCanvasClick);
    document.addEventListener('mousemove', (e) => updateCrosshairPosition(e.clientX, e.clientY));

    btnStart.addEventListener('click', () => {
      applyDifficulty(selectedDifficulty);
      startRound();
    });

    btnRestart.addEventListener('click', () => {
      applyDifficulty(selectedDifficulty);
      startRound();
    });

    btnChangeDiff.addEventListener('click', () => {
      showStartScreen();
    });
  }

  init();
})();
