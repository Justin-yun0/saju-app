(function () {
  'use strict';

  const M = window.SajuManse;
  const R = window.SajuMyeongri;
  const X = window.SajuExtras;
  const STORAGE_KEY = 'saju_kasi_profiles_v1';
  const CHECKLIST_KEY = 'saju_checklist_v1';

  const state = {
    calendarType: 'solar',
    gender: 'M',
    showJargon: false,
    activeExtraTab: 'compat',
    plannerYear: new Date().getFullYear(),
    dailyDate: new Date().toISOString().slice(0, 10),
    currentSaju: null,
    currentAnalysis: null,
    selectedDaeunIdx: 0,
    selectedSeunYear: new Date().getFullYear(),
    selectedWolunIdx: 0
  };

  const $ = id => document.getElementById(id);

  function escapeHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  }

  function pad2(n) { return String(n).padStart(2, '0'); }

  const ELEM_LABEL = { '木': '나무(목)', '火': '불(화)', '土': '흙(토)', '金': '쇠(금)', '水': '물(수)' };

  // =========================================================================
  // 초기화
  // =========================================================================
  function init() {
    const citySel = $('inpCity');
    citySel.innerHTML = M.KOREAN_CITIES.map(c =>
      `<option value="${c.id}">${c.name}</option>`
    ).join('');

    const savedTheme = localStorage.getItem('saju_theme_v1') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    $('btnTheme').textContent = savedTheme === 'dark' ? '☀ 라이트' : '☾ 다크';

    // 기본값: 쉬운 실용 모드 (전문 근거는 숨김, 버튼으로 언제든 전환)
    document.body.classList.add('hide-jargon');
    $('btnToggleJargon').addEventListener('click', () => {
      state.showJargon = !state.showJargon;
      document.body.classList.toggle('hide-jargon', !state.showJargon);
      $('btnToggleJargon').textContent = state.showJargon ? '📖 쉬운 보기' : '🔎 명리 근거 보기';
    });

    document.querySelectorAll('[data-cal]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.calendarType = btn.dataset.cal;
        document.querySelectorAll('[data-cal]').forEach(b => b.classList.toggle('active', b === btn));
        $('leapWrap').style.display = state.calendarType === 'lunar' ? 'inline-flex' : 'none';
        updateLeapHint();
      });
    });

    document.querySelectorAll('[data-gender]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.gender = btn.dataset.gender;
        document.querySelectorAll('[data-gender]').forEach(b => b.classList.toggle('active', b === btn));
      });
    });

    $('inpYear').addEventListener('change', updateLeapHint);
    $('chkTimeUnknown').addEventListener('change', () => {
      const dis = $('chkTimeUnknown').checked;
      $('inpHour').disabled = dis;
      $('inpMinute').disabled = dis;
    });

    $('btnAnalyze').addEventListener('click', runAnalysisFromForm);
    $('btnSaveProfile').addEventListener('click', saveCurrentProfile);
    $('btnOpenSaved').addEventListener('click', () => { renderSavedList(); openModal('modalSaved'); });
    $('btnRunTests').addEventListener('click', () => { openModal('modalTests'); runInBrowserGoldenTests(); });
    $('btnOpenDocs').addEventListener('click', () => openModal('modalDocs'));
    $('btnPrint').addEventListener('click', () => window.print());
    $('btnTheme').addEventListener('click', toggleTheme);
    $('btnExportJson').addEventListener('click', exportProfilesJson);
    $('inpImportJson').addEventListener('change', importProfilesJson);

    document.querySelectorAll('[data-close-modal]').forEach(btn => {
      btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
    });
    document.querySelectorAll('.modal-backdrop').forEach(bg => {
      bg.addEventListener('click', e => { if (e.target === bg) bg.classList.remove('open'); });
    });

    document.querySelectorAll('[data-preset]').forEach(btn => {
      btn.addEventListener('click', () => applyPreset(btn.dataset.preset));
    });

    ['inpCity', 'selCorrection', 'selJasi', 'selStage'].forEach(id => {
      $(id).addEventListener('change', runAnalysisFromForm);
    });

    // 5가지 확장 패널 탭 & 이벤트 바인딩
    document.querySelectorAll('[data-extra-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.activeExtraTab = btn.dataset.extraTab;
        document.querySelectorAll('[data-extra-tab]').forEach(b => b.classList.toggle('active', b === btn));
        document.querySelectorAll('.tab-pane').forEach(p => p.classList.toggle('active', p.id === 'pane-' + state.activeExtraTab));
      });
    });
    $('btnCalcCompat').addEventListener('click', renderCompatResult);
    $('selCompatSaved').addEventListener('change', loadSavedIntoCompat);
    $('selPlannerYear').addEventListener('change', () => {
      state.plannerYear = parseInt($('selPlannerYear').value, 10);
      renderPlannerTab();
    });
    $('inpDailyDate').value = state.dailyDate;
    $('inpDailyDate').addEventListener('change', () => {
      if ($('inpDailyDate').value) {
        state.dailyDate = $('inpDailyDate').value;
        renderDailyTab();
      }
    });
    $('btnTodayDate').addEventListener('click', () => {
      state.dailyDate = new Date().toISOString().slice(0, 10);
      $('inpDailyDate').value = state.dailyDate;
      renderDailyTab();
    });
    $('btnCopyChar').addEventListener('click', copyCharacterSummary);

    applyPreset('modern');
  }

  function toggleTheme() {
    const cur = document.documentElement.getAttribute('data-theme');
    const next = cur === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('saju_theme_v1', next);
    $('btnTheme').textContent = next === 'dark' ? '☀ 라이트' : '☾ 다크';
  }

  function updateLeapHint() {
    const hint = $('leapHint');
    if (state.calendarType !== 'lunar') { hint.textContent = ''; return; }
    const y = parseInt($('inpYear').value, 10);
    if (y >= 1900 && y <= 2050) {
      const ms = M.getLunarYearMonths(y);
      const lp = ms.find(m => m.isLeap);
      hint.textContent = lp ? `(${y}년 윤${lp.lunarMonth}월 있음)` : `(${y}년 윤달 없음)`;
    } else {
      hint.textContent = '';
    }
  }

  function applyPreset(key) {
    const presets = {
      modern: { name: '예시(1992 서울)', cal: 'solar', y: 1992, m: 10, d: 15, h: 14, mi: 20, leap: false, unk: false, g: 'M', city: 'seoul' },
      dst88:  { name: '1988 서머타임 출생', cal: 'solar', y: 1988, m: 7, d: 15, h: 0, mi: 15, leap: false, unk: false, g: 'M', city: 'seoul' },
      kst55:  { name: '1955 표준시 변경기', cal: 'solar', y: 1955, m: 2, d: 4, h: 22, mi: 51, leap: false, unk: false, g: 'F', city: 'seoul' },
      leap23: { name: '2023 음력 윤2월', cal: 'lunar', y: 2023, m: 2, d: 10, h: 9, mi: 30, leap: true, unk: false, g: 'F', city: 'busan' }
    };
    const p = presets[key];
    if (!p) return;
    $('inpName').value = p.name;
    state.calendarType = p.cal;
    document.querySelectorAll('[data-cal]').forEach(b => b.classList.toggle('active', b.dataset.cal === p.cal));
    $('leapWrap').style.display = p.cal === 'lunar' ? 'inline-flex' : 'none';
    $('chkLeap').checked = p.leap;
    $('inpYear').value = p.y;
    $('inpMonth').value = p.m;
    $('inpDay').value = p.d;
    $('inpHour').value = p.h;
    $('inpMinute').value = p.mi;
    $('chkTimeUnknown').checked = p.unk;
    $('inpHour').disabled = p.unk;
    $('inpMinute').disabled = p.unk;
    state.gender = p.g;
    document.querySelectorAll('[data-gender]').forEach(b => b.classList.toggle('active', b.dataset.gender === p.g));
    $('inpCity').value = p.city;
    updateLeapHint();
    runAnalysisFromForm();
  }

  // =========================================================================
  // 분석 실행 & 렌더링
  // =========================================================================
  function getFormInput() {
    return {
      name: $('inpName').value.trim() || '나의 사주',
      calendarType: state.calendarType,
      year: parseInt($('inpYear').value, 10),
      month: parseInt($('inpMonth').value, 10),
      day: parseInt($('inpDay').value, 10),
      isLeapMonth: state.calendarType === 'lunar' && $('chkLeap').checked,
      hour: parseInt($('inpHour').value, 10) || 0,
      minute: parseInt($('inpMinute').value, 10) || 0,
      timeUnknown: $('chkTimeUnknown').checked,
      gender: state.gender,
      cityOrLon: $('inpCity').value,
      timeCorrection: $('selCorrection').value,
      jasiMode: $('selJasi').value,
      stageMode: $('selStage').value
    };
  }

  function runAnalysisFromForm() {
    const errEl = $('errorBanner');
    errEl.style.display = 'none';
    try {
      const inp = getFormInput();
      const saju = M.calculateSaju(inp);
      const analysis = R.analyzeSaju(saju);
      state.currentSaju = saju;
      state.currentAnalysis = analysis;

      const nowYear = new Date().getFullYear();
      const dIdx = saju.daeun.list.findIndex(d => nowYear >= d.startYear && nowYear <= d.endYear);
      state.selectedDaeunIdx = dIdx >= 0 ? dIdx : 0;
      const seunMatch = saju.seun.find(s => s.year === nowYear);
      state.selectedSeunYear = seunMatch ? nowYear : saju.daeun.list[state.selectedDaeunIdx].startYear;
      state.selectedWolunIdx = Math.max(0, Math.min(11, new Date().getMonth() - 1));

      renderAll();
    } catch (err) {
      errEl.textContent = '입력 오류: ' + err.message;
      errEl.style.display = 'block';
    }
  }

  function renderAll() {
    const saju = state.currentSaju;
    const an = state.currentAnalysis;
    if (!saju || !an) return;

    renderAuditBar(saju, an);
    renderPillars(saju);
    renderElementChartAndStrength(saju, an);
    renderGyeokAndYongsin(saju, an);
    renderInteractionsAndShinsal(saju, an);
    renderLuckTimeline(saju, an);
    renderReport(an);
    renderExtrasPanel();
  }

  // =========================================================================
  // 5가지 흥미·실용 확장 패널 렌더링
  // =========================================================================
  function renderExtrasPanel() {
    refreshCompatSavedDropdown();
    renderCompatResult();
    renderPlannerTab();
    renderDailyTab();
    renderCharacterTab();
    renderLifeCurveTab();
  }

  function refreshCompatSavedDropdown() {
    const sel = $('selCompatSaved');
    const list = loadProfiles();
    sel.innerHTML = `<option value="">저장함에서 상대 불러오기 (선택)</option>` +
      list.map(it => `<option value="${it.id}">${escapeHtml(it.input.name)} (${it.input.year}.${pad2(it.input.month)}.${pad2(it.input.day)})</option>`).join('');
  }

  function loadSavedIntoCompat() {
    const id = $('selCompatSaved').value;
    if (!id) return;
    const found = loadProfiles().find(x => x.id === id);
    if (!found) return;
    const p = found.input;
    $('compName').value = p.name;
    $('compGender').value = p.gender;
    $('compCal').value = p.calendarType;
    $('compYear').value = p.year;
    $('compMonth').value = p.month;
    $('compDay').value = p.day;
    $('compHour').value = p.timeUnknown ? '' : p.hour;
    renderCompatResult();
  }

  function renderCompatResult() {
    const sajuA = state.currentSaju, anA = state.currentAnalysis;
    if (!sajuA || !anA) return;
    const out = $('compatOutput');
    try {
      const hRaw = $('compHour').value.trim();
      const sajuB = M.calculateSaju({
        calendarType: $('compCal').value,
        year: parseInt($('compYear').value, 10),
        month: parseInt($('compMonth').value, 10),
        day: parseInt($('compDay').value, 10),
        hour: hRaw === '' ? 12 : parseInt(hRaw, 10),
        minute: 0,
        timeUnknown: hRaw === '',
        gender: $('compGender').value,
        cityOrLon: $('inpCity').value,
        timeCorrection: $('selCorrection').value,
        jasiMode: $('selJasi').value,
        stageMode: $('selStage').value
      });
      const anB = R.analyzeSaju(sajuB);
      const relType = $('compRelation').value;
      const res = X.calculateCompatibility(sajuA, anA, sajuB, anB, relType);
      const pName = escapeHtml($('compName').value.trim() || '상대방');

      const bars = [
        { label: '에너지 보완도', val: res.scores.energy },
        { label: '성격·대화 호흡', val: res.scores.comm },
        { label: '일상·생활 리듬', val: res.scores.life },
        { label: '목표·가치관 조화', val: res.scores.goal }
      ];

      out.innerHTML = `
        <div class="score-hero">
          <div class="score-circle">
            <span class="sc-num">${res.totalScore}</span>
            <span class="sc-sub">궁합 점수</span>
          </div>
          <div style="flex:1;min-width:220px;">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
              <span style="font-size:16px;font-weight:800;">나 × ${pName}</span>
              <span class="pill pill-accent">${res.grade}</span>
            </div>
            <div style="font-size:14.5px;font-weight:700;color:var(--accent);">${res.title}</div>
            <div style="font-size:12.5px;color:var(--text-muted);margin-top:4px;">
              상대 기질: <b>${anB.dayMasterProfile.title}</b> · ${anB.gyeokguk.plainTitle}
            </div>
          </div>
        </div>
        <div class="two-col" style="gap:14px;">
          <div>
            ${bars.map(b => `
              <div class="stat-row">
                <span style="font-weight:600;">${b.label}</span>
                <div class="el-track"><div class="el-fill" style="width:${b.val}%;background:var(--accent);"></div></div>
                <span style="text-align:right;font-weight:700;">${b.val}점</span>
              </div>`).join('')}
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;font-size:13px;">
            <div class="mini-box" style="margin:0;">
              <h4>✓ 잘 맞는 강점 포인트</h4>
              ${res.strengths.map(s => `<p style="margin-bottom:4px;">• ${s}</p>`).join('')}
            </div>
            <div class="mini-box" style="margin:0;">
              <h4>△ 조율하면 좋은 포인트</h4>
              ${res.cautions.map(c => `<p style="margin-bottom:4px;">• ${c}</p>`).join('')}
            </div>
          </div>
        </div>
        <div class="advice-box" style="margin-top:12px;">
          <div class="advice-title">➜ 두 사람이 오래 잘 지내기 위한 실전 약속 3가지</div>
          <ul class="advice-list">
            ${res.advice.map(a => `<li>${a}</li>`).join('')}
          </ul>
        </div>`;
    } catch (err) {
      out.innerHTML = `<div class="error-banner" style="display:block;">상대방 날짜 입력 오류: ${escapeHtml(err.message)}</div>`;
    }
  }

  function loadChecklistState() {
    try { return JSON.parse(localStorage.getItem(CHECKLIST_KEY) || '{}'); } catch { return {}; }
  }
  function saveChecklistState(obj) {
    localStorage.setItem(CHECKLIST_KEY, JSON.stringify(obj));
  }

  function renderPlannerTab() {
    const saju = state.currentSaju, an = state.currentAnalysis;
    if (!saju || !an) return;
    const plan = X.buildYearlyPlanner(saju, an, state.plannerYear);
    const savedChecks = loadChecklistState();
    const profileSig = `${saju.input.solar.year}_${saju.input.solar.month}_${saju.input.solar.day}`;

    $('plannerSummary').innerHTML = `
      <span class="pill pill-good">최고 상승 달 TOP 3: ${plan.best3.map(m => `${m.monthNum}월(${m.score}점)`).join(' · ')}</span>
      <span class="pill pill-warn">휴식·점검 달: ${plan.careful2.map(m => `${m.monthNum}월(${m.score}점)`).join(' · ')}</span>
    `;

    $('plannerGrid').innerHTML = plan.months.map(m => `
      <div class="month-card ${m.tone === 'good' ? 'good' : (m.tone === 'warn' ? 'warn' : '')}">
        <div class="month-card-top">
          <span>${m.signalIcon} ${m.monthNum}월 <span style="font-weight:500;font-size:11px;color:var(--text-muted);">(${m.jieStart}~)</span></span>
          <span>${m.score}점</span>
        </div>
        <div style="font-weight:700;font-size:12px;color:var(--accent);">${m.signal}</div>
        <div style="font-size:11.5px;color:var(--text);"><b>추천:</b> ${m.doTip}</div>
        <div style="font-size:11.5px;color:var(--text-muted);"><b>주의:</b> ${m.avoidTip}</div>
      </div>`).join('');

    $('plannerChecklist').innerHTML = plan.checklist.map(c => {
      const k = `${profileSig}_${c.id}`;
      const checked = Boolean(savedChecks[k]);
      return `
        <label class="check-item ${checked ? 'checked' : ''}">
          <input type="checkbox" data-chk-key="${k}" ${checked ? 'checked' : ''} />
          <span>${c.text}</span>
        </label>`;
    }).join('');

    document.querySelectorAll('[data-chk-key]').forEach(inp => {
      inp.addEventListener('change', () => {
        const cur = loadChecklistState();
        cur[inp.dataset.chkKey] = inp.checked;
        saveChecklistState(cur);
        inp.closest('.check-item').classList.toggle('checked', inp.checked);
      });
    });
  }

  function renderDailyTab() {
    const saju = state.currentSaju, an = state.currentAnalysis;
    if (!saju || !an) return;
    const parts = state.dailyDate.split('-').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return;
    const res = X.buildDailyAndAuspicious(saju, an, parts[0], parts[1], parts[2]);
    const d = res.selected;

    $('dailyOutput').innerHTML = `
      <div class="score-hero">
        <div class="score-circle">
          <span class="sc-num">${d.score}</span>
          <span class="sc-sub">${d.grade}</span>
        </div>
        <div style="flex:1;min-width:220px;">
          <div style="font-size:15.5px;font-weight:800;margin-bottom:4px;">
            ${d.dateStr} (${d.weekday}) · 오늘의 기운 <span class="hanja">${d.pillar.hanja}</span>(${d.pillar.kor})
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
            <span class="pill">업무·학업: <b>${d.areas.work}</b></span>
            <span class="pill">금전·소비: <b>${d.areas.money}</b></span>
            <span class="pill">대인·소통: <b>${d.areas.relation}</b></span>
          </div>
          <div style="font-size:12.5px;color:var(--text-muted);">핵심 이유: ${d.reasons.join(' · ')}</div>
        </div>
      </div>

      <div class="two-col" style="gap:12px;">
        <div class="advice-box" style="margin:0;">
          <div class="advice-title">☀ 오늘의 딱 1가지 행운 미션</div>
          <p style="margin:0 0 8px;font-size:13.5px;line-height:1.6;">${d.mission}</p>
          <div style="font-size:12.5px;color:var(--text-muted);"><b>피할 행동:</b> ${d.avoid}</div>
        </div>
        <div class="mini-box" style="margin:0;">
          <h4>🎨 오늘 어울리는 행운 가이드</h4>
          <p style="margin-bottom:5px;"><b>추천 컬러:</b> ${d.lucky.color}</p>
          <p style="margin-bottom:5px;"><b>유리한 방향 / 숫자:</b> ${d.lucky.dir} · ${d.lucky.num}</p>
          <p><b>컨디션 아이템:</b> ${d.lucky.item}</p>
        </div>
      </div>

      <div style="margin-top:14px;">
        <div style="font-size:13px;font-weight:700;color:var(--accent);margin-bottom:6px;">✨ 선택한 날부터 14일 이내 최고의 길일(좋은 날) TOP 3</div>
        <div class="daily-best-grid">
          ${res.bestDays.map((b, i) => `
            <div class="month-card good" style="cursor:pointer;" data-pick-day="${b.dateStr}">
              <div class="month-card-top">
                <span>${i + 1}위 · ${b.dateStr} (${b.weekday})</span>
                <span>${b.score}점</span>
              </div>
              <div style="font-size:12px;font-weight:700;color:var(--good);">${b.grade}</div>
              <div style="font-size:11.5px;color:var(--text-muted);">${b.reasons.join(', ')}</div>
            </div>`).join('')}
        </div>
      </div>`;

    document.querySelectorAll('[data-pick-day]').forEach(card => {
      card.addEventListener('click', () => {
        state.dailyDate = card.dataset.pickDay;
        $('inpDailyDate').value = state.dailyDate;
        renderDailyTab();
      });
    });
  }

  function renderCharacterTab() {
    const saju = state.currentSaju, an = state.currentAnalysis;
    if (!saju || !an) return;
    const ch = X.buildCharacterCard(saju, an);
    state.lastShareText = ch.shareText;

    $('charOutput').innerHTML = `
      <div class="score-hero">
        <div class="score-circle" style="border-radius:16px;width:86px;">
          <span class="sc-num" style="font-size:21px;">${ch.code}</span>
          <span class="sc-sub">사주 유형</span>
        </div>
        <div style="flex:1;min-width:220px;">
          <div style="font-size:16px;font-weight:800;margin-bottom:5px;">${ch.archetype}</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${ch.axes.map(ax => `<span class="pill">${ax}</span>`).join('')}
          </div>
        </div>
      </div>
      <div class="two-col" style="gap:14px;">
        <div>
          <div style="font-size:13px;font-weight:700;margin-bottom:8px;">타고난 6대 능력치</div>
          ${ch.stats.map(st => `
            <div class="stat-row">
              <span style="font-weight:600;">${st.label}</span>
              <div class="el-track"><div class="el-fill" style="width:${st.val}%;background:var(--accent);"></div></div>
              <span style="text-align:right;font-weight:700;">${st.val}</span>
            </div>`).join('')}
        </div>
        <div style="display:flex;flex-direction:column;gap:9px;">
          <div class="mini-box" style="margin:0;">
            <h4>🔋 나를 살리는 충전 버튼</h4>
            <p>${ch.chargeBtn}</p>
          </div>
          <div class="mini-box" style="margin:0;">
            <h4>🪫 쉽게 지치는 방전 버튼 (주의)</h4>
            <p>${ch.drainBtn}</p>
          </div>
          <div class="mini-box" style="margin:0;">
            <h4>🤝 찰떡 파트너 / 팀원 스타일</h4>
            <p>${ch.idealPartner}</p>
          </div>
        </div>
      </div>`;
  }

  function copyCharacterSummary() {
    if (!state.lastShareText) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(state.lastShareText).then(() => {
        alert('나의 사주 캐릭터 요약이 클립보드에 복사되었습니다!');
      }).catch(() => prompt('아래 텍스트를 복사하세요:', state.lastShareText));
    } else {
      prompt('아래 텍스트를 복사하세요:', state.lastShareText);
    }
  }

  function renderLifeCurveTab() {
    const saju = state.currentSaju, an = state.currentAnalysis;
    if (!saju || !an) return;
    const lc = X.buildLifeCurve(saju, an);

    const W = 760, H = 220, padL = 42, padR = 24, padT = 26, padB = 46;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const coords = lc.points.map((pt, i) => {
      const x = padL + (plotW * i) / (lc.points.length - 1);
      const y = padT + plotH * (1 - (pt.score - 20) / 80);
      return { ...pt, x, y };
    });

    // 부드러운 곡선 path
    let pathD = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
    for (let i = 0; i < coords.length - 1; i++) {
      const c1 = coords[i], c2 = coords[i + 1];
      const mx = ((c1.x + c2.x) / 2).toFixed(1);
      pathD += ` C ${mx} ${c1.y.toFixed(1)}, ${mx} ${c2.y.toFixed(1)}, ${c2.x.toFixed(1)} ${c2.y.toFixed(1)}`;
    }
    const areaD = `${pathD} L ${coords[coords.length - 1].x.toFixed(1)} ${(H - padB).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(H - padB).toFixed(1)} Z`;

    const svg = `
      <svg viewBox="0 0 ${W} ${H}" width="100%" style="min-width:560px;display:block;">
        ${[40, 60, 80].map(v => {
          const gy = padT + plotH * (1 - (v - 20) / 80);
          return `<line x1="${padL}" y1="${gy.toFixed(1)}" x2="${W - padR}" y2="${gy.toFixed(1)}" stroke="var(--border)" stroke-dasharray="4,4"/>
                  <text x="${padL - 8}" y="${(gy + 4).toFixed(1)}" text-anchor="end" font-size="10.5" fill="var(--text-muted)">${v}</text>`;
        }).join('')}
        <path d="${areaD}" fill="var(--accent)" fill-opacity="0.14"/>
        <path d="${pathD}" fill="none" stroke="var(--accent)" stroke-width="3"/>
        ${coords.map(c => {
          const isGold = lc.goldenTop2.some(g => g.order === c.order);
          const col = c.isCurrent ? 'var(--fire)' : (isGold ? 'var(--wood)' : 'var(--accent)');
          return `
            <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="${c.isCurrent || isGold ? 6.5 : 4.5}" fill="${col}" stroke="var(--surface)" stroke-width="2"/>
            <text x="${c.x.toFixed(1)}" y="${(c.y - 11).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="${col}">${c.score}${c.isCurrent ? ' (현재)' : (isGold ? ' ★' : '')}</text>
            <text x="${c.x.toFixed(1)}" y="${H - padB + 17}" text-anchor="middle" font-size="11" font-weight="700" fill="var(--text)">${c.startAge}세~</text>
            <text x="${c.x.toFixed(1)}" y="${H - padB + 32}" text-anchor="middle" font-size="10.5" fill="var(--text-muted)">${c.tag}</text>`;
        }).join('')}
      </svg>`;

    $('lifeCurveOutput').innerHTML = `
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
        <span class="pill pill-good">★ 인생 황금기 TOP 2: ${lc.goldenTop2.map(g => `${g.startAge}~${g.endAge}세 (${g.startYear}년~)`).join(' · ')}</span>
        <span class="pill pill-warn">내실 준비기: ${lc.prepPeriod.startAge}~${lc.prepPeriod.endAge}세</span>
        <span class="pill pill-accent">현재 위치: ${lc.currentPt.startAge}~${lc.currentPt.endAge}세 (${lc.currentPt.tag})</span>
      </div>
      <div class="life-svg-wrap">${svg}</div>
      <div class="advice-box">
        <div class="advice-title">➜ 지금 나이에서 황금기까지 준비할 3단계 인생 로드맵</div>
        <ul class="advice-list">
          ${lc.roadmap.map(r => `<li>${r}</li>`).join('')}
        </ul>
      </div>`;
  }

  function renderAuditBar(saju, an) {
    const { input, timeMeta } = saju;
    const sol = input.solar, lun = input.lunar;
    const adj = timeMeta.adjustedSolarTime;
    const adjStr = adj ? `${adj.year}.${pad2(adj.month)}.${pad2(adj.day)} ${pad2(adj.hour)}:${pad2(adj.minute)}` : '시각 미상';
    const prevK = timeMeta.prevJie.kst;

    $('auditStrip').innerHTML = `
      <span class="pill pill-accent">${escapeHtml(an.dayMasterProfile.title)} · ${an.power.strengthPlain}</span>
      <span class="pill">양력 ${sol.year}.${pad2(sol.month)}.${pad2(sol.day)} / 음력 ${lun.year}.${pad2(lun.month)}.${pad2(lun.day)}${lun.isLeap ? '(윤)' : ''}</span>
      <span class="pill">${input.gender === 'M' ? '남성' : '여성'} · ${escapeHtml(input.cityName)}</span>
      ${timeMeta.isDST ? '<span class="pill pill-warn">서머타임 자동 보정(-1시간)</span>' : ''}
      ${timeMeta.baseOffsetMinutes === 510 ? '<span class="pill pill-warn">1954~61년 표준시(UTC+8:30) 자동 반영</span>' : ''}
      ${!input.timeUnknown ? `<span class="pill pill-good">태양시 보정 ${adjStr} (${timeMeta.totalCorrectionMinutes >= 0 ? '+' : ''}${timeMeta.totalCorrectionMinutes}분)</span>` : ''}
      <span class="pill jargon-only">기준 절기: ${timeMeta.prevJie.name}(${prevK.month}/${prevK.day} ${pad2(prevK.hour)}:${pad2(prevK.minute)}) · 사령 ${timeMeta.commandingHidden.stem.hanja}(${timeMeta.commandingHidden.tenGod})</span>
    `;
  }

  function renderPillars(saju) {
    const cols = [
      { key: 'hour', title: '말년·자녀', sub: '시주', p: saju.pillars.hour },
      { key: 'day',  title: '나 자신·배우자', sub: '일주 (핵심)', p: saju.pillars.day },
      { key: 'month',title: '청년·직업·사회', sub: '월주', p: saju.pillars.month },
      { key: 'year', title: '초년·가문·배경', sub: '연주', p: saju.pillars.year }
    ];
    const dayGm = saju.gongmang.day.map(b => b.idx);
    const cmdStemIdx = saju.timeMeta.commandingHidden.stem.idx;

    $('pillarsGrid').innerHTML = cols.map(c => {
      if (!c.p) {
        return `
          <div class="pillar-col">
            <div class="pillar-head">${c.title} <span class="card-subtitle">${c.sub}</span></div>
            <div style="padding:44px 12px; text-align:center; color:var(--text-muted); font-size:13px;">
              출생 시각 모름<br>(6글자 기준 분석)
            </div>
          </div>`;
      }
      const pl = c.p;
      const isGm = c.key !== 'day' && dayGm.includes(pl.branch.idx);
      const hiddenHtml = pl.hidden.map(h => {
        const isCmd = c.key === 'month' && h.stem.idx === cmdStemIdx;
        return `<span class="hidden-chip ${isCmd ? 'is-cmd' : ''}">${h.stem.hanja}(${h.tenGod})</span>`;
      }).join('');

      return `
        <div class="pillar-col ${c.key === 'day' ? 'is-day' : ''}">
          <div class="pillar-head">
            ${c.title} <span class="card-subtitle">${c.sub}</span>
            ${isGm ? '<span class="pill pill-warn jargon-only" style="padding:1px 6px;font-size:10px;">공망</span>' : ''}
          </div>
          <div class="pillar-tengod">${c.key === 'day' ? '나(핵심 기운)' : pl.stemTenGod}</div>
          <div class="glyph-box el-${pl.stem.elem}">
            <div class="glyph-hanja hanja">${pl.stem.hanja}</div>
            <div class="glyph-sub">${pl.stem.kor} · ${ELEM_LABEL[pl.stem.elem]}</div>
          </div>
          <div class="glyph-box el-${pl.branch.elem}">
            <div class="glyph-hanja hanja">${pl.branch.hanja}</div>
            <div class="glyph-sub">${pl.branch.kor} · ${ELEM_LABEL[pl.branch.elem]} (${pl.branch.animal})</div>
          </div>
          <div class="pillar-tengod">${pl.branchTenGod}</div>
          <div class="pillar-meta jargon-only">
            <div class="hidden-list">${hiddenHtml}</div>
            <div class="pillar-foot">
              <span>12운성: <b>${pl.twelveStage.kor}</b></span>
              <span>${pl.naeum}</span>
            </div>
          </div>
        </div>`;
    }).join('');

    $('gongmangNote').textContent =
      `내 핵심 글자: ${saju.pillars.day.stem.hanja}(${saju.pillars.day.stem.kor}) · ${saju.pillars.year.branch.animal}띠`;
  }

  function renderElementChartAndStrength(saju, an) {
    const pw = an.power;
    const elemColors = { '木': 'var(--wood)', '火': 'var(--fire)', '土': 'var(--earth)', '金': 'var(--metal)', '水': 'var(--water)' };
    const roleByElem = {};
    for (const [grp, el] of Object.entries(pw.elemRoles)) roleByElem[el] = grp;

    const barsHtml = R.ELEMS.map(e => {
      const pct = pw.percent[e];
      const cnt = pw.rawCounts[e];
      const grp = roleByElem[e];
      const plainGrp = R.GROUP_PLAIN[grp];
      return `
        <div class="el-row" style="grid-template-columns: 118px 1fr 78px;">
          <span class="pill el-${e}" style="justify-content:center;padding:3px 6px;font-size:11.5px;">${ELEM_LABEL[e]} · ${plainGrp}</span>
          <div class="el-track"><div class="el-fill" style="width:${Math.min(100, pct)}%;background:${elemColors[e]};"></div></div>
          <span style="text-align:right;font-size:12px;"><b>${pct}%</b> <span style="color:var(--text-muted)">(${cnt}개)</span></span>
        </div>`;
    }).join('');

    const cx = 110, cy = 105, maxR = 72;
    const pts = R.ELEMS.map((e, i) => {
      const ang = (-90 + i * 72) * Math.PI / 180;
      const ratio = Math.min(1, pw.percent[e] / 50);
      return {
        e,
        x: cx + Math.cos(ang) * maxR * ratio,
        y: cy + Math.sin(ang) * maxR * ratio,
        ox: cx + Math.cos(ang) * maxR,
        oy: cy + Math.sin(ang) * maxR,
        lx: cx + Math.cos(ang) * (maxR + 18),
        ly: cy + Math.sin(ang) * (maxR + 18)
      };
    });
    const gridPolys = [0.33, 0.66, 1.0].map(r => {
      const pStr = R.ELEMS.map((_, i) => {
        const a = (-90 + i * 72) * Math.PI / 180;
        return `${(cx + Math.cos(a) * maxR * r).toFixed(1)},${(cy + Math.sin(a) * maxR * r).toFixed(1)}`;
      }).join(' ');
      return `<polygon points="${pStr}" fill="none" stroke="var(--border-strong)" stroke-width="1" stroke-dasharray="${r < 1 ? '3,3' : ''}"/>`;
    }).join('');
    const dataPoly = pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const svgRadar = `
      <svg viewBox="0 0 220 210" width="100%" style="max-width:210px;display:block;margin:0 auto;">
        ${gridPolys}
        ${pts.map(p => `<line x1="${cx}" y1="${cy}" x2="${p.ox.toFixed(1)}" y2="${p.oy.toFixed(1)}" stroke="var(--border)" stroke-width="1"/>`).join('')}
        <polygon points="${dataPoly}" fill="var(--accent)" fill-opacity="0.24" stroke="var(--accent)" stroke-width="2.2"/>
        ${pts.map(p => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4" fill="${elemColors[p.e]}"/>`).join('')}
        ${pts.map(p => `<text x="${p.lx.toFixed(1)}" y="${(p.ly + 4).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="${elemColors[p.e]}">${R.ELEM_SHORT[p.e]} ${pw.percent[p.e]}%</text>`).join('')}
      </svg>`;

    $('elementPanel').innerHTML = `
      <div class="element-chart-grid">
        <div>${barsHtml}</div>
        <div>${svgRadar}</div>
      </div>
      <div class="gauge-wrap">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
          <span style="font-size:13.5px;font-weight:700;">내 에너지 성향: <span style="color:var(--accent)">${pw.strengthPlain}</span> <span class="jargon-only" style="font-size:12px;color:var(--text-muted);">(${pw.strengthLevel} · ${pw.allyPercent}%)</span></span>
        </div>
        <div class="gauge-bar"><div class="gauge-pin" style="left:${Math.max(2, Math.min(98, pw.allyPercent))}%;"></div></div>
        <div class="gauge-labels"><span>협업·충전형</span><span>유연형</span><span>균형형</span><span>주도형</span><span>강력 돌파형</span></div>
        <div style="margin-top:8px;font-size:12.5px;color:var(--text-muted);">${pw.strengthNote}</div>
      </div>
    `;
  }

  function renderGyeokAndYongsin(saju, an) {
    const g = an.gyeokguk;
    const y = an.yongsin;
    const favChips = y.favorableElems.map(e => `<span class="pill el-${e}">${R.ELEM_PLAIN[e]}</span>`).join(' ');
    const unfavChips = y.unfavorableElems.length
      ? y.unfavorableElems.map(e => `<span class="pill el-${e}">${ELEM_LABEL[e]}</span>`).join(' ')
      : '<span class="card-subtitle">뚜렷한 주의 기운 적음</span>';

    $('yongsinPanel').innerHTML = `
      <div class="mini-box">
        <h4>타고난 사회적 강점: <span class="pill pill-accent">${g.plainTitle}</span> <span class="card-subtitle jargon-only">${g.name}</span></h4>
        <p>${g.summary}</p>
        <p class="jargon-only" style="margin-top:4px;font-size:11.5px;">근거: ${g.basis}</p>
      </div>
      <div class="mini-box">
        <h4>가장 필요한 핵심 기운: <span class="pill el-${y.eokbu.element}">${R.ELEM_PLAIN[y.eokbu.element]}</span></h4>
        <p>${y.eokbu.reason}</p>
      </div>
      <div class="mini-box">
        <h4>계절·컨디션 조절 포인트: <span class="pill el-${y.johu.element}">${ELEM_LABEL[y.johu.element]}</span> <span class="card-subtitle">${y.johu.priority}</span></h4>
        <p>${y.johu.reason}. (${y.johu.status})</p>
      </div>
      ${y.tonggwan ? `
        <div class="mini-box">
          <h4>갈등 완충 기운: <span class="pill el-${y.tonggwan.element}">${R.ELEM_PLAIN[y.tonggwan.element]}</span></h4>
          <p>${y.tonggwan.reason}</p>
        </div>` : ''}
      <div class="mini-box" style="margin-bottom:0;border-color:var(--accent);">
        <h4>한눈에 보는 추천 기운 vs 주의 기운</h4>
        <div style="display:flex;flex-direction:column;gap:6px;margin-top:6px;font-size:12.5px;">
          <div><b>도움이 되는 기운(추천):</b> ${favChips}</div>
          <div><b>과하면 피곤한 기운(주의):</b> ${unfavChips}</div>
        </div>
      </div>
    `;
  }

  function renderInteractionsAndShinsal(saju, an) {
    const it = an.interactions;
    const rels = [];
    it.stemCombines.forEach(x => rels.push({ cls: 'good', head: `시너지 · ${x.pair}`, tag: x.name, desc: x.plain }));
    it.branchTrines.forEach(x => rels.push({ cls: 'good', head: `${x.type} · ${x.pair}`, tag: x.name, desc: x.plain }));
    it.branchDirectionals.forEach(x => rels.push({ cls: 'good', head: `집중 기운 · ${x.pair}`, tag: x.name, desc: x.plain }));
    it.branchSixCombines.forEach(x => rels.push({ cls: 'good', head: `조화 조합 · ${x.pair}`, tag: x.name, desc: x.plain }));
    it.stemClashes.forEach(x => rels.push({ cls: 'warn', head: `긴장·전환 · ${x.pair}`, tag: x.name, desc: x.plain }));
    it.branchClashes.forEach(x => rels.push({ cls: 'warn', head: `변화·이동 · ${x.pair}`, tag: x.name, desc: x.plain }));
    it.branchPunishes.forEach(x => rels.push({ cls: 'warn', head: `조율 포인트 · ${x.pair}`, tag: x.name, desc: x.plain }));
    it.branchBreaks.forEach(x => rels.push({ cls: '', head: `디테일 점검 · ${x.pair}`, tag: x.name, desc: x.plain }));
    it.branchHarms.forEach(x => rels.push({ cls: '', head: `감정 배려 · ${x.pair}`, tag: x.name, desc: x.plain }));
    it.branchWonjin.forEach(x => rels.push({ cls: '', head: `적정 거리 · ${x.pair}`, tag: x.name, desc: x.plain }));
    it.branchGuimun.forEach(x => rels.push({ cls: '', head: `직감·집중 · ${x.pair}`, tag: x.name, desc: x.plain }));

    $('interactionsWrap').innerHTML = rels.length
      ? rels.map(r => `
          <div class="rel-card ${r.cls}">
            <div class="rel-card-head">
              <span>${r.head}</span>
              <span class="jargon-only" style="font-size:11px;opacity:.8;">${r.tag}</span>
            </div>
            <div class="rel-card-desc">${r.desc}</div>
          </div>`).join('')
      : '<p class="card-subtitle" style="margin:0 0 12px;">사주 안에 큰 충돌이 적어 전반적으로 안정적이고 차분한 흐름입니다.</p>';

    $('shinsalWrap').innerHTML = an.shinsal.length
      ? an.shinsal.map(s => {
          const badgeCls = s.type === '강점' ? 'pill-good' : (s.type === '주의·강성' ? 'pill-warn' : 'pill-accent');
          return `
            <div class="shinsal-item">
              <div class="sh-head">
                <span class="sh-name">${s.plainName}</span>
                <span class="pill ${badgeCls}" style="padding:1px 7px;font-size:10.5px;">${s.type}</span>
              </div>
              <div class="sh-basis">위치: ${s.basis} <span class="jargon-only">(${s.name})</span></div>
              <div class="sh-desc">${s.desc}</div>
            </div>`;
        }).join('')
      : '<span class="card-subtitle">특정 치우침 없이 균형 잡힌 기운입니다.</span>';
  }

  function renderLuckTimeline(saju, an) {
    const du = saju.daeun;
    $('daeunMeta').textContent = `10년 주기 변동 · 시작 나이 ${du.daeunNumber}세 (첫 전환기 ${du.firstTransition})`;

    $('daeunStrip').innerHTML = du.list.map((d, idx) => `
      <div class="luck-tile ${idx === state.selectedDaeunIdx ? 'active' : ''}" data-daeun="${idx}">
        <div class="lt-age">${d.startAge}~${d.endAge}세</div>
        <div class="lt-age" style="font-weight:500;">${d.startYear}~</div>
        <div class="lt-gan hanja">
          <span class="el-${d.pillar.stem.elem}" style="border:none;padding:0 2px;border-radius:4px;">${d.pillar.stem.hanja}</span><span class="el-${d.pillar.branch.elem}" style="border:none;padding:0 2px;border-radius:4px;">${d.pillar.branch.hanja}</span>
        </div>
        <div class="lt-god">${ELEM_LABEL[d.pillar.branch.elem].split('(')[0]} 기운</div>
      </div>`).join('');

    document.querySelectorAll('[data-daeun]').forEach(el => {
      el.addEventListener('click', () => {
        state.selectedDaeunIdx = parseInt(el.dataset.daeun, 10);
        const curD = saju.daeun.list[state.selectedDaeunIdx];
        if (state.selectedSeunYear < curD.startYear || state.selectedSeunYear > curD.endYear) {
          state.selectedSeunYear = curD.startYear;
        }
        renderLuckTimeline(saju, an);
      });
    });

    const selD = du.list[state.selectedDaeunIdx];
    const seunSlice = saju.seun.filter(s => s.year >= selD.startYear && s.year <= selD.endYear);
    if (!seunSlice.some(s => s.year === state.selectedSeunYear) && seunSlice.length) {
      state.selectedSeunYear = seunSlice[0].year;
    }

    $('seunStrip').innerHTML = seunSlice.map(s => `
      <div class="luck-tile ${s.year === state.selectedSeunYear ? 'active' : ''}" data-seun="${s.year}">
        <div class="lt-age">${s.year}년</div>
        <div class="lt-age" style="font-weight:500;">만 ${s.manAge}세</div>
        <div class="lt-gan hanja">
          <span class="el-${s.pillar.stem.elem}" style="border:none;padding:0 2px;border-radius:4px;">${s.pillar.stem.hanja}</span><span class="el-${s.pillar.branch.elem}" style="border:none;padding:0 2px;border-radius:4px;">${s.pillar.branch.hanja}</span>
        </div>
        <div class="lt-god">${s.pillar.kor}년</div>
      </div>`).join('');

    document.querySelectorAll('[data-seun]').forEach(el => {
      el.addEventListener('click', () => {
        state.selectedSeunYear = parseInt(el.dataset.seun, 10);
        renderLuckTimeline(saju, an);
      });
    });

    const wolunList = M.getWolun(state.selectedSeunYear, saju.pillars.day.stem.idx, saju.input.stageMode);
    $('wolunTitle').textContent = `${state.selectedSeunYear}년 월별 흐름 (절기 기준 12개월)`;
    $('wolunStrip').innerHTML = wolunList.map((w, idx) => `
      <div class="luck-tile ${idx === state.selectedWolunIdx ? 'active' : ''}" data-wolun="${idx}">
        <div class="lt-age">${w.solarMonthApprox}월 (${w.jieStart}~)</div>
        <div class="lt-gan hanja" style="font-size:17px;">
          <span class="el-${w.pillar.stem.elem}" style="border:none;padding:0 2px;border-radius:4px;">${w.pillar.stem.hanja}</span><span class="el-${w.pillar.branch.elem}" style="border:none;padding:0 2px;border-radius:4px;">${w.pillar.branch.hanja}</span>
        </div>
        <div class="lt-god">${w.jieName}</div>
      </div>`).join('');

    document.querySelectorAll('[data-wolun]').forEach(el => {
      el.addEventListener('click', () => {
        state.selectedWolunIdx = parseInt(el.dataset.wolun, 10);
        renderLuckTimeline(saju, an);
      });
    });

    const selS = saju.seun.find(s => s.year === state.selectedSeunYear);
    const selW = wolunList[state.selectedWolunIdx];
    const luckAn = R.analyzeLuckInteraction(saju, an, selD, selS, selW);
    const gradeCls = luckAn.totalScore >= 0.3 ? 'pill-good' : (luckAn.totalScore >= -0.9 ? 'pill-accent' : 'pill-warn');

    $('luckDetail').innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
        <div style="font-weight:700;font-size:14.5px;">
          ${selD.startAge}~${selD.endAge}세 큰 흐름 × ${selS ? selS.year + '년' : ''} × ${selW.solarMonthApprox}월(${selW.jieName}) 실전 타이밍 분석
        </div>
        <span class="pill ${gradeCls}">${luckAn.grade}</span>
      </div>
      <p style="margin:0 0 10px;font-size:14px;line-height:1.6;">${luckAn.guidance}</p>
      ${luckAn.summaries.map(sm => `
        <div style="font-size:13.5px;margin-bottom:6px;line-height:1.6;">
          • ${sm.text} <span class="basis-badge jargon-only">${sm.basis}</span>
        </div>`).join('')}
      <div class="advice-box" style="margin-top:10px;">
        <div class="advice-title">✓ 이 시기에 꼭 실천할 핵심 전략</div>
        <ul class="advice-list">
          ${luckAn.actionTips.map(t => `<li>${t}</li>`).join('')}
        </ul>
      </div>
      ${luckAn.events.length ? `
        <div class="rel-card-list" style="margin-top:12px;margin-bottom:0;">
          ${luckAn.events.slice(0, 6).map(e => `
            <div class="rel-card ${e.tone}">
              <div class="rel-card-head"><span>${e.category} (${e.pair})</span><span class="jargon-only">${e.name}</span></div>
              <div class="rel-card-desc">${e.plain || e.name}</div>
            </div>`).join('')}
        </div>` : ''}
    `;
  }

  function renderReport(an) {
    $('reportGrid').innerHTML = an.report.map(sec => `
      <div class="report-sec">
        <h3>${sec.title}</h3>
        <div>
          ${sec.items.map(it => `
            <div class="report-item">
              <div>${it.text}</div>
              <div class="basis-badge jargon-only">참고 근거: ${it.basis}</div>
            </div>`).join('')}
        </div>
        <div class="advice-box">
          <div class="advice-title">➜ 앞으로의 구체적 조언 (바로 실천할 3가지)</div>
          <ul class="advice-list">
            ${sec.advice.map(a => `<li>${a}</li>`).join('')}
          </ul>
        </div>
      </div>`).join('');
  }

  // =========================================================================
  // 명조 저장함 (localStorage + JSON 백업/복원)
  // =========================================================================
  function loadProfiles() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch { return []; }
  }
  function persistProfiles(list) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  }
  function saveCurrentProfile() {
    if (!state.currentSaju) return;
    const inp = getFormInput();
    const list = loadProfiles();
    list.unshift({
      id: Date.now().toString(36),
      savedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      eightChars: state.currentSaju.eightChars.hanja,
      input: inp
    });
    persistProfiles(list.slice(0, 100));
    alert(`'${inp.name}' 사주가 저장함에 보관되었습니다.`);
  }
  function renderSavedList() {
    const list = loadProfiles();
    if (!list.length) {
      $('savedList').innerHTML = '<p style="color:var(--text-muted);text-align:center;padding:24px 0;">저장된 사주가 없습니다. 상단의 [사주 저장] 버튼을 눌러 보관하세요.</p>';
      return;
    }
    $('savedList').innerHTML = list.map(item => `
      <div class="saved-row">
        <div>
          <div style="font-weight:700;">${escapeHtml(item.input.name)} <span class="hanja" style="color:var(--accent);margin-left:6px;">${item.eightChars}</span></div>
          <div style="font-size:12px;color:var(--text-muted);">
            ${item.input.calendarType === 'lunar' ? '음력' : '양력'} ${item.input.year}.${pad2(item.input.month)}.${pad2(item.input.day)}${item.input.isLeapMonth ? '(윤)' : ''}
            ${item.input.timeUnknown ? '시각미상' : pad2(item.input.hour) + ':' + pad2(item.input.minute)} · ${item.input.gender === 'M' ? '남' : '여'} · 저장 ${item.savedAt}
          </div>
        </div>
        <div style="display:flex;gap:6px;">
          <button class="btn btn-sm btn-primary" data-load-id="${item.id}">불러오기</button>
          <button class="btn btn-sm" data-del-id="${item.id}">삭제</button>
        </div>
      </div>`).join('');

    document.querySelectorAll('[data-load-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const found = loadProfiles().find(x => x.id === btn.dataset.loadId);
        if (!found) return;
        const p = found.input;
        $('inpName').value = p.name;
        state.calendarType = p.calendarType;
        document.querySelectorAll('[data-cal]').forEach(b => b.classList.toggle('active', b.dataset.cal === p.calendarType));
        $('leapWrap').style.display = p.calendarType === 'lunar' ? 'inline-flex' : 'none';
        $('chkLeap').checked = Boolean(p.isLeapMonth);
        $('inpYear').value = p.year; $('inpMonth').value = p.month; $('inpDay').value = p.day;
        $('inpHour').value = p.hour; $('inpMinute').value = p.minute;
        $('chkTimeUnknown').checked = Boolean(p.timeUnknown);
        $('inpHour').disabled = Boolean(p.timeUnknown);
        $('inpMinute').disabled = Boolean(p.timeUnknown);
        state.gender = p.gender;
        document.querySelectorAll('[data-gender]').forEach(b => b.classList.toggle('active', b.dataset.gender === p.gender));
        $('inpCity').value = p.cityOrLon || 'seoul';
        $('selCorrection').value = p.timeCorrection || 'longitude';
        $('selJasi').value = p.jasiMode || 'jojasi';
        $('selStage').value = p.stageMode || 'classic';
        updateLeapHint();
        runAnalysisFromForm();
        closeModal('modalSaved');
      });
    });

    document.querySelectorAll('[data-del-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        persistProfiles(loadProfiles().filter(x => x.id !== btn.dataset.delId));
        renderSavedList();
      });
    });
  }
  function exportProfilesJson() {
    const data = JSON.stringify(loadProfiles(), null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `saju-profiles-${new Date().toISOString().slice(0,10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }
  function importProfilesJson(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const arr = JSON.parse(reader.result);
        if (!Array.isArray(arr)) throw new Error('올바른 백업 파일 형식이 아닙니다.');
        const merged = [...arr, ...loadProfiles()].slice(0, 200);
        persistProfiles(merged);
        renderSavedList();
        alert(`${arr.length}건의 사주를 불러왔습니다.`);
      } catch (err) {
        alert('가져오기 실패: ' + err.message);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  // =========================================================================
  // 브라우저 내장 자체 검증 (KASI Golden Test Suite)
  // =========================================================================
  function runInBrowserGoldenTests() {
    const lines = [];
    let pass = 0, fail = 0;
    const check = (name, cond, detail = '') => {
      if (cond) { pass++; lines.push(`[PASS] ${name}${detail ? ' — ' + detail : ''}`); }
      else { fail++; lines.push(`[FAIL] ${name}${detail ? ' — ' + detail : ''}`); }
    };
    const minDiff = (a, b) =>
      (M.gregorianToJD(a.year, a.month, a.day, a.hour, a.minute, a.second || 0) -
       M.gregorianToJD(b.year, b.month, b.day, b.hour, b.minute, 0)) * 1440;

    lines.push('=== 1. KASI 공식 입춘 절입시각 (±1분 이내) ===');
    [
      [1955,2,4,22,48,'UTC+8:30'], [1988,2,4,23,43,'UTC+9'], [1990,2,4,11,14,'UTC+9'],
      [2000,2,4,21,40,'UTC+9'], [2024,2,4,17,27,'UTC+9'], [2025,2,3,23,10,'UTC+9'], [2026,2,4,5,2,'UTC+9']
    ].forEach(([y,mo,d,h,mi,nt]) => {
      const lc = M.getYearSolarTerms(y).find(t => t.lon === 315);
      const diff = minDiff(lc.kst, { year: y, month: mo, day: d, hour: h, minute: mi });
      check(`${y}년 입춘 (${nt})`, Math.abs(diff) <= 1.0, `계산 ${lc.kst.month}/${lc.kst.day} ${pad2(lc.kst.hour)}:${pad2(lc.kst.minute)}:${pad2(lc.kst.second)}, 오차 ${diff.toFixed(2)}분`);
    });

    lines.push('\n=== 2. KASI 공식 음력 윤달 일치 ===');
    [
      [1987,6,[1987,7,26]], [1995,8,[1995,9,25]], [2001,4,[2001,5,23]],
      [2020,4,[2020,5,23]], [2023,2,[2023,3,22]], [2025,6,[2025,7,25]]
    ].forEach(([ly,lm,s]) => {
      const got = M.lunarToSolar(ly, lm, 1, true);
      check(`${ly}년 윤${lm}월 초하루`, got.year === s[0] && got.month === s[1] && got.day === s[2], `${got.year}-${got.month}-${got.day}`);
    });

    lines.push('\n=== 3. 입춘·표준시·서머타임·자시·대운·해석 검증 ===');
    const b24 = M.calculateSaju({ year:2024, month:2, day:4, hour:17, minute:25, gender:'M', timeCorrection:'standard_dst' });
    const a24 = M.calculateSaju({ year:2024, month:2, day:4, hour:17, minute:29, gender:'M', timeCorrection:'standard_dst' });
    check('2024 입춘 직전/직후 연·월주 전환', b24.pillars.year.hanja === '癸卯' && a24.pillars.year.hanja === '甲辰', `${b24.pillars.year.hanja} → ${a24.pillars.year.hanja}`);

    const k55 = M.calculateSaju({ year:1955, month:2, day:4, hour:22, minute:51, gender:'F', cityOrLon:'seoul', timeCorrection:'longitude' });
    check('1955 UTC+8:30 이중감산 방지', k55.timeMeta.baseOffsetMinutes === 510 && Math.abs(k55.timeMeta.totalCorrectionMinutes + 2.1) < 0.2, `보정 ${k55.timeMeta.totalCorrectionMinutes}분`);

    const d88 = M.calculateSaju({ year:1988, month:7, day:15, hour:0, minute:15, gender:'M', cityOrLon:'seoul', timeCorrection:'longitude' });
    check('1988 서머타임 자동 보정', d88.timeMeta.isDST && d88.timeMeta.adjustedSolarTime.day === 14 && d88.pillars.hour.branch.hanja === '亥', d88.eightChars.hanja);

    const an = R.analyzeSaju(d88);
    const hasAllAdvice = an.report.length === 6 && an.report.every(sec => Array.isArray(sec.advice) && sec.advice.length === 3);
    check('6개 챕터별 구체적 조언 3가지 및 무모순성', hasAllAdvice && an.yongsin.favorableElems.every(e => !an.yongsin.unfavorableElems.includes(e)), `챕터 ${an.report.length}개 × 조언 3건`);

    $('testSummary').innerHTML = `<span class="pill ${fail === 0 ? 'pill-good' : 'pill-warn'}">실시간 검증 완료: PASS ${pass} / FAIL ${fail}</span>`;
    $('testLog').textContent = lines.join('\n');
  }

  function openModal(id) { $(id).classList.add('open'); }
  function closeModal(id) { $(id).classList.remove('open'); }

  document.addEventListener('DOMContentLoaded', init);
})();
