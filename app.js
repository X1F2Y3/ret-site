(() => {
  const state = {
    tone: 0.18,
    mode: 'grey',
    mouseX: window.innerWidth / 2,
    mouseY: window.innerHeight / 2,
    dimensions: [
      { id: 'sensory', name: '感官质感 Sensory', value: 24, desc: '视觉、听觉、空间与节律的感知开放度' },
      { id: 'affective', name: '情绪基调 Affective', value: 32, desc: '轻盈、安定、期待或沉重疏离的背景色调' },
      { id: 'cognitive', name: '认知预期 Cognitive', value: 28, desc: '对未知事物倾向于视为机遇还是风险' },
      { id: 'meaning', name: '意义赋予 Meaning', value: 20, desc: '日常细节是否自发显现故事与个人联系' },
      { id: 'possibility', name: '可能性感 Possibility', value: 16, desc: '从环境中感知到可探索与行动的抓手' },
      { id: 'relation', name: '自我-世界关系 Relation', value: 22, desc: '感到自己融入参与世界，还是旁观隔绝' }
    ]
  };

  const MODE_PRESETS = {
    grey: { label: '灰度默认态', dims: [24, 32, 28, 20, 16, 22] },
    lucid: { label: '晨光探索态', dims: [72, 68, 70, 65, 74, 70] },
    mythic: { label: '神秘纵深态', dims: [86, 62, 78, 92, 80, 76] },
    kinetic: { label: '行动涌流态', dims: [88, 84, 92, 85, 96, 90] }
  };

  // DOM refs
  const slider = document.getElementById('tone-slider');
  const percentEl = document.getElementById('tone-percent');
  const navLabel = document.getElementById('nav-tone-label');
  const modeBtns = document.querySelectorAll('.mode-btn');
  const cursorAura = document.getElementById('cursor-aura');

  function applyTone(val, explicitMode = null) {
    const pct = Math.max(0, Math.min(100, Number(val)));
    state.tone = pct / 100;
    document.documentElement.style.setProperty('--tone', state.tone.toFixed(2));
    percentEl.textContent = `${pct}%`;

    let mode = explicitMode;
    if (!mode) {
      if (pct < 36) mode = 'grey';
      else if (pct < 70) mode = 'lucid';
      else if (pct < 90) mode = 'mythic';
      else mode = 'kinetic';
    }
    state.mode = mode;
    document.body.setAttribute('data-mode', mode);
    navLabel.textContent = `${MODE_PRESETS[mode].label} · ${pct}%`;

    modeBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mode === mode);
    });
  }

  function syncDimensionsToPreset(mode) {
    const preset = MODE_PRESETS[mode].dims;
    state.dimensions.forEach((d, idx) => {
      d.value = preset[idx];
      const rangeEl = document.getElementById(`dim-range-${d.id}`);
      const valEl = document.getElementById(`dim-val-${d.id}`);
      if (rangeEl) rangeEl.value = d.value;
      if (valEl) valEl.textContent = `${d.value}%`;
    });
    drawRadar();
  }

  slider.addEventListener('input', (e) => {
    const val = Number(e.target.value);
    applyTone(val);
    // Smoothly interpolate dimensions based on tone
    const t = state.tone;
    state.dimensions.forEach((d, idx) => {
      const base = MODE_PRESETS.grey.dims[idx];
      const top = MODE_PRESETS.kinetic.dims[idx];
      d.value = Math.round(base + (top - base) * t);
      const rangeEl = document.getElementById(`dim-range-${d.id}`);
      const valEl = document.getElementById(`dim-val-${d.id}`);
      if (rangeEl) rangeEl.value = d.value;
      if (valEl) valEl.textContent = `${d.value}%`;
    });
    drawRadar();
  });

  modeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const val = Number(btn.dataset.value);
      const mode = btn.dataset.mode;
      slider.value = val;
      applyTone(val, mode);
      syncDimensionsToPreset(mode);
    });
  });

  // Cursor aura
  window.addEventListener('mousemove', (e) => {
    state.mouseX = e.clientX;
    state.mouseY = e.clientY;
    cursorAura.style.left = `${e.clientX}px`;
    cursorAura.style.top = `${e.clientY}px`;
  }, { passive: true });

  // Canvas 2D Atmospheric Particle Field
  const fieldCanvas = document.getElementById('ret-field');
  const fctx = fieldCanvas.getContext('2d');
  let particles = [];

  function resizeField() {
    fieldCanvas.width = window.innerWidth;
    fieldCanvas.height = window.innerHeight;
    const count = Math.min(95, Math.floor((window.innerWidth * window.innerHeight) / 16000));
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * fieldCanvas.width,
      y: Math.random() * fieldCanvas.height,
      vx: (Math.random() - 0.5) * 0.45,
      vy: (Math.random() - 0.5) * 0.45,
      r: Math.random() * 1.8 + 0.8
    }));
  }

  function getAccentRGB() {
    switch (state.mode) {
      case 'lucid': return [125, 211, 252];
      case 'mythic': return [196, 181, 253];
      case 'kinetic': return [251, 191, 36];
      default: return [156, 163, 175];
    }
  }

  function animateField() {
    fctx.clearRect(0, 0, fieldCanvas.width, fieldCanvas.height);
    const [r, g, b] = getAccentRGB();
    const speedScale = 0.35 + state.tone * 1.15;
    const linkDist = 90 + state.tone * 85;
    const alphaBase = 0.14 + state.tone * 0.48;

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.x += p.vx * speedScale;
      p.y += p.vy * speedScale;

      if (p.x < 0 || p.x > fieldCanvas.width) p.vx *= -1;
      if (p.y < 0 || p.y > fieldCanvas.height) p.vy *= -1;

      // Subtle mouse attraction when tone is higher
      const dxm = state.mouseX - p.x;
      const dym = state.mouseY - p.y;
      const distm = Math.hypot(dxm, dym);
      if (distm < 180 && distm > 8) {
        p.x += (dxm / distm) * 0.25 * (0.2 + state.tone);
        p.y += (dym / distm) * 0.25 * (0.2 + state.tone);
      }

      fctx.beginPath();
      fctx.arc(p.x, p.y, p.r * (0.85 + state.tone * 0.4), 0, Math.PI * 2);
      fctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alphaBase})`;
      fctx.fill();

      for (let j = i + 1; j < particles.length; j++) {
        const q = particles[j];
        const d = Math.hypot(p.x - q.x, p.y - q.y);
        if (d < linkDist) {
          const lineAlpha = (1 - d / linkDist) * (0.04 + state.tone * 0.16);
          fctx.beginPath();
          fctx.moveTo(p.x, p.y);
          fctx.lineTo(q.x, q.y);
          fctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${lineAlpha})`;
          fctx.lineWidth = 0.8;
          fctx.stroke();
        }
      }
    }
    requestAnimationFrame(animateField);
  }

  window.addEventListener('resize', resizeField);
  resizeField();
  animateField();

  // Street Comparator Dragging
  const comparator = document.getElementById('street-comparator');
  const paneBright = document.getElementById('pane-bright');
  const divider = document.getElementById('compare-divider');
  let dragging = false;

  function setComparePos(pct) {
    const clamped = Math.max(5, Math.min(95, pct));
    paneBright.style.clipPath = `inset(0 0 0 ${clamped}%)`;
    divider.style.left = `${clamped}%`;
    divider.setAttribute('aria-valuenow', Math.round(clamped));
  }

  function updateCompareFromClientX(clientX) {
    const rect = comparator.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setComparePos(pct);
  }

  divider.addEventListener('mousedown', () => { dragging = true; });
  window.addEventListener('mouseup', () => { dragging = false; });
  window.addEventListener('mousemove', (e) => {
    if (dragging) updateCompareFromClientX(e.clientX);
  });

  comparator.addEventListener('touchstart', (e) => {
    dragging = true;
    updateCompareFromClientX(e.touches[0].clientX);
  }, { passive: true });
  window.addEventListener('touchend', () => { dragging = false; });
  window.addEventListener('touchmove', (e) => {
    if (dragging) updateCompareFromClientX(e.touches[0].clientX);
  }, { passive: true });

  divider.addEventListener('keydown', (e) => {
    const cur = Number(divider.getAttribute('aria-valuenow') || 52);
    if (e.key === 'ArrowLeft') setComparePos(cur - 4);
    if (e.key === 'ArrowRight') setComparePos(cur + 4);
  });

  // Six Dimensions Controls & Radar Chart
  const controlsWrap = document.getElementById('dimension-controls');
  const radarCanvas = document.getElementById('radar-canvas');
  const rctx = radarCanvas.getContext('2d');
  const radarCaption = document.getElementById('radar-caption');

  state.dimensions.forEach(d => {
    const row = document.createElement('div');
    row.className = 'dim-row';
    row.innerHTML = `
      <div class="dim-top">
        <strong>${d.name}</strong>
        <span id="dim-val-${d.id}">${d.value}%</span>
      </div>
      <input type="range" id="dim-range-${d.id}" min="0" max="100" value="${d.value}" aria-label="${d.name}" />
      <div class="dim-desc">${d.desc}</div>
    `;
    controlsWrap.appendChild(row);

    const input = row.querySelector('input');
    input.addEventListener('input', (e) => {
      d.value = Number(e.target.value);
      document.getElementById(`dim-val-${d.id}`).textContent = `${d.value}%`;
      drawRadar();
    });
  });

  function drawRadar() {
    const w = radarCanvas.width;
    const h = radarCanvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const maxR = Math.min(w, h) * 0.34;
    const n = state.dimensions.length;

    rctx.clearRect(0, 0, w, h);

    // Grid rings
    for (let ring = 1; ring <= 4; ring++) {
      const r = (maxR * ring) / 4;
      rctx.beginPath();
      for (let i = 0; i <= n; i++) {
        const angle = (Math.PI * 2 * (i % n)) / n - Math.PI / 2;
        const x = cx + Math.cos(angle) * r;
        const y = cy + Math.sin(angle) * r;
        if (i === 0) rctx.moveTo(x, y);
        else rctx.lineTo(x, y);
      }
      rctx.strokeStyle = 'rgba(255,255,255,0.1)';
      rctx.lineWidth = 1;
      rctx.stroke();
    }

    // Spokes & labels
    rctx.font = '12px Inter, "Microsoft YaHei", sans-serif';
    rctx.textAlign = 'center';
    rctx.textBaseline = 'middle';
    state.dimensions.forEach((d, i) => {
      const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
      const x = cx + Math.cos(angle) * maxR;
      const y = cy + Math.sin(angle) * maxR;
      rctx.beginPath();
      rctx.moveTo(cx, cy);
      rctx.lineTo(x, y);
      rctx.strokeStyle = 'rgba(255,255,255,0.1)';
      rctx.stroke();

      const lx = cx + Math.cos(angle) * (maxR + 30);
      const ly = cy + Math.sin(angle) * (maxR + 22);
      rctx.fillStyle = 'rgba(238,240,244,0.78)';
      rctx.fillText(d.name.split(' ')[0], lx, ly);
    });

    // Data polygon
    const [r, g, b] = getAccentRGB();
    rctx.beginPath();
    state.dimensions.forEach((d, i) => {
      const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
      const rad = (maxR * d.value) / 100;
      const x = cx + Math.cos(angle) * rad;
      const y = cy + Math.sin(angle) * rad;
      if (i === 0) rctx.moveTo(x, y);
      else rctx.lineTo(x, y);
    });
    rctx.closePath();
    rctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.25)`;
    rctx.fill();
    rctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.95)`;
    rctx.lineWidth = 2;
    rctx.stroke();

    // Vertices
    state.dimensions.forEach((d, i) => {
      const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
      const rad = (maxR * d.value) / 100;
      const x = cx + Math.cos(angle) * rad;
      const y = cy + Math.sin(angle) * rad;
      rctx.beginPath();
      rctx.arc(x, y, 4.2, 0, Math.PI * 2);
      rctx.fillStyle = '#ffffff';
      rctx.fill();
    });

    // Caption evaluation
    const avg = Math.round(state.dimensions.reduce((a, c) => a + c.value, 0) / n);
    const poss = state.dimensions.find(d => d.id === 'possibility').value;
    if (avg < 35) {
      radarCaption.textContent = `当前均值 ${avg}% · 处于灰度省电态，建议先切断高频碎片刺激（清灰）`;
    } else if (poss < 50 && avg >= 50) {
      radarCaption.textContent = `当前均值 ${avg}% · 感官已打开但行动抓手偏弱，建议接入低门槛微行动`;
    } else {
      radarCaption.textContent = `当前均值 ${avg}% · 感知通道与可能性感协同开启，适合直接行为现实`;
    }
  }

  // 3D Tilt Cards
  document.querySelectorAll('.tilt-card').forEach(card => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const rx = ((e.clientY - rect.top) / rect.height - 0.5) * -7;
      const ry = ((e.clientX - rect.left) / rect.width - 0.5) * 7;
      card.style.transform = `perspective(700px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-4px)`;
    });
    card.addEventListener('mouseleave', () => {
      card.style.transform = 'perspective(700px) rotateX(0) rotateY(0) translateY(0)';
    });
  });

  // Scroll Reveal Observer
  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) entry.target.classList.add('visible');
    });
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  applyTone(18, 'grey');
  drawRadar();
})();
