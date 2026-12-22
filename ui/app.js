(function () {
  'use strict';

  const M = window.SajuManse;
  const R = window.SajuMyeongri;
  const X = window.SajuExtras;
  const I = window.SajuInnovations;
  const STORAGE_KEY = 'saju_kasi_profiles_v1';
  const CHECKLIST_KEY = 'saju_checklist_v1';
  const CUSTOM_OKR_KEY = 'saju_custom_okr_v1';

  const state = {
    calendarType: 'solar',
    gender: 'M',
    showJargon: false,
    activeView: 'home',
    viewAllMode: false,
    activeExtraTab: 'compat',
    activeLabTab: 'decision',
    plannerYear: new Date().getFullYear(),
    okrYear: new Date().getFullYear(),
    dailyDate: new Date().toISOString().slice(0, 10),
    currentSaju: null,
    currentAnalysis: null,
    selectedDaeunIdx: 0,
    selectedSeunYear: new Date().getFullYear(),
    selectedWolunIdx: 0,
    groupMembers: [
      { name: '팀원 B(예시)', gender: 'F', year: 1994, month: 5, day: 12, hour: 10 },
      { name: '팀원 C(예시)', gender: 'M', year: 1988, month: 7, day: 15, hour: 14 }
    ]
  };

  const $ = id => document.getElementById(id);
  function escapeHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  }
  function pad2(n) { return String(n).padStart(2, '0'); }
  const ELEM_LABEL = { '木': '나무(목)', '火': '불(화)', '土': '흙(토)', '金': '쇠(금)', '水': '물(수)' };

  // =========================================================================
  // 뷰 / 패널 클릭 내비게이션 라우터
  // =========================================================================
  function navigateTo(view, opts = {}) {
    state.activeView = view;
    if (state.viewAllMode && opts.focusOnly !== false) {
      // 전체 보기 모드면 해당 섹션으로 스크롤만
      const target = $('view-' + view);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      document.querySelectorAll('.view-section').forEach(sec => {
        sec.classList.toggle('active', sec.id === 'view-' + view);
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    document.querySelectorAll('[data-nav]').forEach(btn => {
      btn.classList.toggle('active', !state.viewAllMode && btn.dataset.nav === view);
    });

    if (view === 'toolkit' && opts.subTab) {
      activateExtraTab(opts.subTab);
    }
    if (view === 'lab' && opts.subTab) {
      activateLabTab(opts.subTab);
    }
    if (view === 'report' && opts.chapterId) {
      setTimeout(() => {
        const el = $('chap-' + opts.chapterId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          document.querySelectorAll('.report-sec').forEach(x => x.classList.remove('highlight'));
          el.classList.add('highlight');
          setTimeout(() => el.classList.remove('highlight'), 1800);
        }
      }, 80);
    }
    if (view === 'core' && opts.anchorId) {
      setTimeout(() => {
        const el = $(opts.anchorId);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    }
  }

  function activateExtraTab(tab) {
    state.activeExtraTab = tab;
    document.querySelectorAll('[data-extra-tab]').forEach(b => b.classList.toggle('active', b.dataset.extraTab === tab));
    document.querySelectorAll('.tab-pane').forEach(p => p.classList.toggle('active', p.id === 'pane-' + tab));
  }

  function activateLabTab(tab) {
    state.activeLabTab = tab;
    document.querySelectorAll('[data-lab-tab]').forEach(b => b.classList.toggle('active', b.dataset.labTab === tab));
    document.querySelectorAll('.lab-pane').forEach(p => p.classList.toggle('active', p.id === 'lab-' + tab));
  }

  function toggleViewAllMode() {
    state.viewAllMode = !state.viewAllMode;
    document.body.classList.toggle('view-all-mode', state.viewAllMode);
    $('btnViewAll').classList.toggle('active', state.viewAllMode);
    $('btnViewAll').textContent = state.viewAllMode ? '🗂 탭 집중 보기' : '📜 전체 펼치기';
    document.querySelectorAll('[data-nav]').forEach(btn => {
      btn.classList.toggle('active', !state.viewAllMode && btn.dataset.nav === state.activeView);
    });
    if (!state.viewAllMode) navigateTo(state.activeView);
  }

  // =========================================================================
  // 초기화
  // =========================================================================
  function init() {
    $('inpCity').innerHTML = M.KOREAN_CITIES.map(c => `<option value="${c.id}">${c.name}</option>`).join('');

    const savedTheme = localStorage.getItem('saju_theme_v1') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    $('btnTheme').textContent = savedTheme === 'dark' ? '☀ 라이트' : '☾ 다크';

    document.body.classList.add('hide-jargon');
    $('btnToggleJargon').addEventListener('click', () => {
      state.showJargon = !state.showJargon;
      document.body.classList.toggle('hide-jargon', !state.showJargon);
      $('btnToggleJargon').textContent = state.showJargon ? '📖 쉬운 보기' : '🔎 명리 근거';
    });

    // 상단 내비 & 브랜드 홈
    $('brandHome').addEventListener('click', () => navigateTo('home'));
    document.querySelectorAll('[data-nav]').forEach(btn => {
      btn.addEventListener('click', () => navigateTo(btn.dataset.nav));
    });
    document.querySelectorAll('[data-back-home]').forEach(btn => {
      btn.addEventListener('click', () => navigateTo('home'));
    });
    $('btnViewAll').addEventListener('click', toggleViewAllMode);

    // 입력 패널 접기/펼치기
    $('btnToggleInput').addEventListener('click', () => {
      const dr = $('inputDrawer');
      const open = dr.classList.toggle('open');
      $('btnToggleInput').textContent = open ? '▲ 입력 닫기' : '✎ 생년월일 변경';
    });

    // 입력 폼 컨트롤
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
      $('inpHour').disabled = dis; $('inpMinute').disabled = dis;
    });

    $('btnAnalyze').addEventListener('click', () => {
      runAnalysisFromForm();
      $('inputDrawer').classList.remove('open');
      $('btnToggleInput').textContent = '✎ 생년월일 변경';
    });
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

    // 5종 툴킷 탭 이벤트
    document.querySelectorAll('[data-extra-tab]').forEach(btn => {
      btn.addEventListener('click', () => activateExtraTab(btn.dataset.extraTab));
    });
    $('btnCalcCompat').addEventListener('click', renderCompatResult);
    $('selCompatSaved').addEventListener('change', loadSavedIntoCompat);
    $('selPlannerYear').addEventListener('change', () => {
      state.plannerYear = parseInt($('selPlannerYear').value, 10);
      renderPlannerTab();
    });
    $('inpDailyDate').value = state.dailyDate;
    $('inpDailyDate').addEventListener('change', () => {
      if ($('inpDailyDate').value) { state.dailyDate = $('inpDailyDate').value; renderDailyTab(); }
    });
    $('btnTodayDate').addEventListener('click', () => {
      state.dailyDate = new Date().toISOString().slice(0, 10);
      $('inpDailyDate').value = state.dailyDate;
      renderDailyTab();
    });
    $('btnCopyChar').addEventListener('click', copyCharacterSummary);

    // 10종 혁신 연구소 탭 이벤트
    document.querySelectorAll('[data-lab-tab]').forEach(btn => {
      btn.addEventListener('click', () => activateLabTab(btn.dataset.labTab));
    });
    ['selDecisionType', 'selDecisionHorizon', 'selDecisionYear'].forEach(id => {
      $(id).addEventListener('change', renderLabDecision);
    });
    $('selGroupType').addEventListener('change', renderLabGroup);
    $('btnAddMember').addEventListener('click', addGroupMember);
    $('btnCalcGroup').addEventListener('click', renderLabGroup);
    $('selCommScenario').addEventListener('change', renderLabComm);
    $('selOkrYear').addEventListener('change', () => {
      state.okrYear = parseInt($('selOkrYear').value, 10);
      renderLabOkr();
    });
    $('btnCopyOkr').addEventListener('click', copyOkrMarkdown);
    $('btnAddCustomOkr').addEventListener('click', addCustomOkrItem);
    $('selFamilyBaseYear').addEventListener('change', renderFamilyView);
    $('btnFamilyToCompat').addEventListener('click', () => navigateTo('toolkit', { subTab: 'compat' }));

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
    } else hint.textContent = '';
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
    $('inpYear').value = p.y; $('inpMonth').value = p.m; $('inpDay').value = p.d;
    $('inpHour').value = p.h; $('inpMinute').value = p.mi;
    $('chkTimeUnknown').checked = p.unk;
    $('inpHour').disabled = p.unk; $('inpMinute').disabled = p.unk;
    state.gender = p.g;
    document.querySelectorAll('[data-gender]').forEach(b => b.classList.toggle('active', b.dataset.gender === p.g));
    $('inpCity').value = p.city;
    updateLeapHint();
    runAnalysisFromForm();
  }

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
    const saju = state.currentSaju, an = state.currentAnalysis;
    if (!saju || !an) return;

    renderProfileSummary(saju, an);
    renderHomeDashboard(saju, an);
    renderAuditBar(saju, an);
    renderPillars(saju);
    renderElementChartAndStrength(saju, an);
    renderGyeokAndYongsin(saju, an);
    renderInteractionsAndShinsal(saju, an);
    renderLuckTimeline(saju, an);
    renderReport(an);
    renderFamilyView();
    renderExtrasPanel();
    renderInnovationLab();
  }

  function renderFamilyView() {
    const saju = state.currentSaju, an = state.currentAnalysis;
    if (!saju || !an) return;
    const baseY = parseInt($('selFamilyBaseYear').value, 10) || new Date().getFullYear();
    const fm = I.analyzeMarriageAndChildren(saju, an, baseY);

    $('familyContent').innerHTML = `
      <div class="two-col-eq" style="margin-bottom:16px;">
        <div class="mini-box" style="margin:0;border-color:var(--accent);">
          <div style="display:flex;align-items:center;gap:14px;margin-bottom:10px;">
            <div class="score-circle"><span class="sc-num">${fm.marriageBaseScore}</span><span class="sc-sub">결혼운 지수</span></div>
            <div>
              <div style="font-size:15.5px;font-weight:800;">💍 결혼운 &amp; 배우자 인연</div>
              <div style="font-size:12.5px;color:var(--accent);font-weight:700;margin-top:2px;">${fm.marriageTimingStyle}</div>
            </div>
          </div>
          <p style="color:var(--text);margin-bottom:6px;"><b>잘 맞는 배우자상:</b> ${fm.spouseProfile.type} — ${fm.spouseProfile.traits}</p>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">
            <span class="pill pill-good">결혼·인연 TOP 3: ${fm.bestMarriageYears.map(x => `${x.year}년(${x.marriageScore}점)`).join(' · ')}</span>
            <span class="pill">인연 길성 해: ${fm.hongranBranch}</span>
          </div>
        </div>

        <div class="mini-box" style="margin:0;border-color:var(--accent);">
          <div style="display:flex;align-items:center;gap:14px;margin-bottom:10px;">
            <div class="score-circle"><span class="sc-num">${fm.childrenBaseScore}</span><span class="sc-sub">자녀운 지수</span></div>
            <div>
              <div style="font-size:15.5px;font-weight:800;">👶 자녀운 &amp; 양육 스타일</div>
              <div style="font-size:12.5px;color:var(--accent);font-weight:700;margin-top:2px;">${fm.parentingStyle}</div>
            </div>
          </div>
          <p style="color:var(--text);margin-bottom:6px;"><b>자녀 성향 · 궁합:</b> ${fm.childTalent} (${fm.hourSummary})</p>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">
            <span class="pill pill-good">자녀·경사 TOP 3: ${fm.bestChildrenYears.map(x => `${x.year}년(${x.childrenScore}점)`).join(' · ')}</span>
            <span class="pill">출산·경사 길성 해: ${fm.cheonheeBranch}</span>
          </div>
        </div>
      </div>

      <div style="font-size:14px;font-weight:800;color:var(--accent);margin-bottom:8px;">📅 향후 10년(${baseY}~${baseY + 9}년) 결혼 · 자녀 경사 타이밍 한눈에 보기</div>
      <div class="planner-grid" style="margin-bottom:16px;">
        ${fm.timeline10y.map(t => {
          const isBestM = fm.bestMarriageYears.some(b => b.year === t.year);
          const isBestC = fm.bestChildrenYears.some(b => b.year === t.year);
          const cls = (isBestM || isBestC) ? 'good' : '';
          return `
            <div class="month-card ${cls}">
              <div class="month-card-top">
                <span>${t.year}년 <span style="font-weight:500;font-size:11px;color:var(--text-muted);">(만 ${t.manAge}세)</span></span>
                <span class="hanja" style="font-size:12px;">${t.hanja}</span>
              </div>
              <div style="font-size:12px;">${isBestM ? '💍 ' : ''}결혼·인연: <b>${t.marriageScore}점</b> <span style="color:var(--text-muted);font-size:11px;">(${t.mTags[0]})</span></div>
              <div style="font-size:12px;">${isBestC ? '👶 ' : ''}자녀·경사: <b>${t.childrenScore}점</b> <span style="color:var(--text-muted);font-size:11px;">(${t.cTags[0]})</span></div>
            </div>`;
        }).join('')}
      </div>

      <div class="two-col-eq">
        <div class="advice-box" style="margin:0;">
          <div class="advice-title">💍 앞으로의 결혼 · 배우자 실전 조언 3가지</div>
          <ul class="advice-list">${fm.marriageAdvice.map(a => `<li>${a}</li>`).join('')}</ul>
        </div>
        <div class="advice-box" style="margin:0;">
          <div class="advice-title">👶 앞으로의 자녀 · 양육 실전 조언 3가지</div>
          <ul class="advice-list">${fm.childrenAdvice.map(a => `<li>${a}</li>`).join('')}</ul>
        </div>
      </div>`;
  }

  // =========================================================================
  // 상단 프로필 요약 스트립 & 🏠 클릭형 Bento 대시보드 허브
  // =========================================================================
  function renderProfileSummary(saju, an) {
    const inp = getFormInput();
    const sol = saju.input.solar, lun = saju.input.lunar;
    const p = saju.pillars;
    const cols = [p.year, p.month, p.day, p.hour].filter(Boolean);

    $('profileSummaryInfo').innerHTML = `
      <div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <span style="font-size:16px;font-weight:800;">${escapeHtml(inp.name)}</span>
          <span class="pill pill-accent">${an.dayMasterProfile.title}</span>
          <span class="pill">${an.power.strengthPlain}</span>
          <span class="pill">${an.gyeokguk.plainTitle}</span>
        </div>
        <div style="font-size:12px;color:var(--text-muted);margin-top:3px;">
          양력 ${sol.year}.${pad2(sol.month)}.${pad2(sol.day)} (음력 ${lun.year}.${pad2(lun.month)}.${pad2(lun.day)}${lun.isLeap ? ' 윤달' : ''})
          · ${saju.input.timeUnknown ? '시각미상' : pad2(saju.input.clockTime.hour) + ':' + pad2(saju.input.clockTime.minute)} · ${saju.input.gender === 'M' ? '남성' : '여성'} · ${escapeHtml(saju.input.cityName)}
        </div>
      </div>
      <div class="profile-chars">
        ${cols.map(c => `<span class="char-chip hanja el-${c.stem.elem}">${c.hanja}</span>`).join('')}
      </div>
    `;
  }

  function renderHomeDashboard(saju, an) {
    // 주요 지표 미리 계산
    const nowYear = new Date().getFullYear();
    const curD = saju.daeun.list[state.selectedDaeunIdx];
    const curS = saju.seun.find(s => s.year === state.selectedSeunYear);
    const luckQuick = R.analyzeLuckInteraction(saju, an, curD, curS, null);
    const planQ = X.buildYearlyPlanner(saju, an, state.plannerYear);
    const dParts = state.dailyDate.split('-').map(Number);
    const dailyQ = X.buildDailyAndAuspicious(saju, an, dParts[0], dParts[1], dParts[2]);
    const charQ = X.buildCharacterCard(saju, an);
    const lifeQ = X.buildLifeCurve(saju, an);

    const decQ = I.simulateDecisionTiming(saju, an, 'job', '12m', nowYear);
    const clkQ = I.buildDailyEnergyClock(saju, an);
    const cmpQ = I.buildDirectionCompass(saju, an);
    const brnQ = I.buildBurnoutProtocol(saju, an);
    const wpQ  = I.buildWealthPortfolio(saju, an);
    const archQ = I.matchSuccessArchetype(saju, an);
    const okrQ = I.buildYearlyOKR(saju, an, nowYear);
    const famQ = I.analyzeMarriageAndChildren(saju, an, nowYear);

    // 1) 핵심 사주 분석 5대 패널
    $('bentoCore').innerHTML = `
      <button class="bento-card" type="button" data-go-view="core">
        <div class="bento-top"><span class="bento-icon">🀄</span><span class="bento-arrow">이동 →</span></div>
        <div class="bento-title">내 사주 8글자 & 에너지 균형</div>
        <div class="bento-kpi">${saju.eightChars.hanja} · ${an.power.strengthPlain}</div>
        <div class="bento-desc">사주 원국 4주, 5가지 기운 레이더 차트, 에너지 강도 분석으로 바로 이동합니다.</div>
      </button>
      <button class="bento-card" type="button" data-go-view="core" data-anchor="cardStrength">
        <div class="bento-top"><span class="bento-icon">✨</span><span class="bento-arrow">이동 →</span></div>
        <div class="bento-title">강점 스타일 & 도움 기운</div>
        <div class="bento-kpi">추천: ${R.ELEM_PLAIN[an.yongsin.primaryElem]}</div>
        <div class="bento-desc">${an.gyeokguk.plainTitle} · 시너지/주의 포인트 및 타고난 매력 ${an.shinsal.length}건 확인.</div>
      </button>
      <button class="bento-card" type="button" data-go-view="family">
        <div class="bento-top"><span class="bento-icon">💍</span><span class="bento-arrow">이동 →</span></div>
        <div class="bento-title">결혼운 · 자녀운 심층 분석</div>
        <div class="bento-kpi">결혼 ${famQ.bestMarriageYears[0].year}년 · 자녀 ${famQ.bestChildrenYears[0].year}년</div>
        <div class="bento-desc">이상적 배우자상, 향후 10년 결혼·출산/경사 타이밍과 양육 전략을 봅니다.</div>
      </button>
      <button class="bento-card" type="button" data-go-view="luck">
        <div class="bento-top"><span class="bento-icon">📈</span><span class="bento-arrow">이동 →</span></div>
        <div class="bento-title">10년 대운 · 올해 · 월별 흐름</div>
        <div class="bento-kpi">${curD.startAge}~${curD.endAge}세 · ${luckQuick.grade}</div>
        <div class="bento-desc">10년 큰 운, 올해 운세, 12개월 흐름을 클릭해 시기별 전략을 바로 확인합니다.</div>
      </button>
      <button class="bento-card" type="button" data-go-view="report">
        <div class="bento-top"><span class="bento-icon">📖</span><span class="bento-arrow">이동 →</span></div>
        <div class="bento-title">8대 영역 실전 가이드 & 조언</div>
        <div class="bento-kpi">8개 챕터 × 실천 조언 24가지</div>
        <div class="bento-desc">기질·성격·직업·재물·관계·건강·결혼·자녀별 실용 해설과 앞으로의 조언.</div>
      </button>
    `;

    // 2) 실전 사주 툴킷 5종 클릭 패널
    $('bentoToolkit').innerHTML = [
      { tab: 'compat',  icon: '🤝', title: '두 사람 궁합', kpi: '연인·동업·가족 4대 점수', desc: '에너지 보완·대화·생활·목표 궁합과 실전 약속 3가지' },
      { tab: 'planner', icon: '📅', title: '올해 12개월 체크리스트', kpi: `BEST: ${planQ.best3.map(m => m.monthNum + '월').join('·')}`, desc: '12개월 신호등 플래너와 자동 저장 체크리스트' },
      { tab: 'daily',   icon: '☀️', title: '오늘 일진 & 14일 길일', kpi: `오늘 ${dailyQ.selected.score}점 · 길일 ${dailyQ.bestDays[0].dateStr.slice(5)}`, desc: '오늘의 행운 미션과 2주 내 최고의 날 TOP 3' },
      { tab: 'char',    icon: '🧬', title: '사주 캐릭터 & 능력치', kpi: `${charQ.code} · 6대 스탯`, desc: '충전/방전 버튼, 찰떡 파트너, 요약 텍스트 복사' },
      { tab: 'life',    icon: '🧭', title: '인생 100년 운세 곡선', kpi: `황금기 ${lifeQ.goldenTop2.map(g => g.startAge + '세').join('·')}`, desc: 'SVG 100년 곡선 그래프와 3단계 도약 로드맵' }
    ].map(it => `
      <button class="bento-card" type="button" data-go-view="toolkit" data-sub-tab="${it.tab}">
        <div class="bento-top"><span class="bento-icon">${it.icon}</span><span class="bento-arrow">→</span></div>
        <div class="bento-title">${it.title}</div>
        <div class="bento-kpi">${it.kpi}</div>
        <div class="bento-desc">${it.desc}</div>
      </button>`).join('');

    // 3) 혁신 전략 연구소 10종 클릭 패널
    $('bentoLab').innerHTML = [
      { tab: 'decision',  icon: '⚖️', title: '1. 중요 결정 타이밍', kpi: `이직 BEST ${decQ.best3[0].label}`, desc: '이직·창업·계약·결혼·시험·이사 골든타임 시뮬레이터' },
      { tab: 'multiverse',icon: '🔀', title: '2. 멀티버스 12시진', kpi: '12가지 출생시간 비교', desc: '"다른 시각에 태어났다면?" 비교 및 생시 추정' },
      { tab: 'group',     icon: '👥', title: '3. 팀·가족 케미 매트릭스', kpi: '3~5인 N×N 히트맵', desc: '다인 그룹 오행 밸런스·중재 허브·역할 분담' },
      { tab: 'clock',     icon: '⏳', title: '4. 24시간 집중 시간표', kpi: `골든타임 ${clkQ.topFocus[0].range}`, desc: '딥워크·미팅·휴식 최적 시간대 타임블록' },
      { tab: 'compass',   icon: '🧭', title: '5. 길방위·공간 나침반', kpi: `최고 방위 ${cmpQ.pInfo.dir}`, desc: 'SVG 8방위 나침반, 책상 배치·컬러·인테리어' },
      { tab: 'burnout',   icon: '🧪', title: '6. 번아웃 조기경보', kpi: `관리지수 ${brnQ.risk}점`, desc: '전조 증상 3단계, 안 맞는 휴식, 10분/주말 리셋' },
      { tab: 'portfolio', icon: '💰', title: '7. 자산배분 시뮬레이터', kpi: wpQ.styleName.split(' · ')[0], desc: '현금·안정·성장·자기계발 맞춤 비율과 함정 방어' },
      { tab: 'comm',      icon: '🗣️', title: '8. 갈등·협상 화법 코치', kpi: '5대 상황 실전 멘트', desc: '연봉 협상·충돌·거절 시 피할 말과 써먹는 스크립트' },
      { tab: 'archetype', icon: '🎯', title: '9. 성공 아키타입 매칭', kpi: `${archQ.primary.name} (${archQ.primary.matchPct}%)`, desc: '성공 공식·실패 패턴·30~50대 성장 분기점' },
      { tab: 'okr',       icon: '🎲', title: '10. 1년 분기 OKR 설계', kpi: `${okrQ.targetYear}년 Q1~Q4`, desc: '운세 흐름에 맞춘 분기별 목표 자동 설계 & 복사' }
    ].map(it => `
      <button class="bento-card" type="button" data-go-view="lab" data-sub-tab="${it.tab}">
        <div class="bento-top"><span class="bento-icon">${it.icon}</span><span class="bento-arrow">→</span></div>
        <div class="bento-title">${it.title}</div>
        <div class="bento-kpi">${it.kpi}</div>
        <div class="bento-desc">${it.desc}</div>
      </button>`).join('');

    // 클릭 이벤트 바인딩
    document.querySelectorAll('[data-go-view]').forEach(card => {
      card.addEventListener('click', () => {
        navigateTo(card.dataset.goView, {
          subTab: card.dataset.subTab,
          anchorId: card.dataset.anchor
        });
      });
    });
  }

  // =========================================================================
  // 기본 사주 원국 / 에너지 / 강점 / 대운 / 6대 리포트 렌더링
  // =========================================================================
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
      ${timeMeta.baseOffsetMinutes === 510 ? '<span class="pill pill-warn">1954~61년 표준시(UTC+8:30) 반영</span>' : ''}
      ${!input.timeUnknown ? `<span class="pill pill-good">태양시 ${adjStr} (${timeMeta.totalCorrectionMinutes >= 0 ? '+' : ''}${timeMeta.totalCorrectionMinutes}분)</span>` : ''}
      <span class="pill jargon-only">절기: ${timeMeta.prevJie.name}(${prevK.month}/${prevK.day} ${pad2(prevK.hour)}:${pad2(prevK.minute)}) · 사령 ${timeMeta.commandingHidden.stem.hanja}(${timeMeta.commandingHidden.tenGod})</span>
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
        return `<div class="pillar-col"><div class="pillar-head">${c.title} <span class="card-subtitle">${c.sub}</span></div><div style="padding:44px 12px;text-align:center;color:var(--text-muted);font-size:13px;">출생 시각 모름<br>(6글자 분석)</div></div>`;
      }
      const pl = c.p;
      const isGm = c.key !== 'day' && dayGm.includes(pl.branch.idx);
      const hiddenHtml = pl.hidden.map(h => `<span class="hidden-chip ${c.key === 'month' && h.stem.idx === cmdStemIdx ? 'is-cmd' : ''}">${h.stem.hanja}(${h.tenGod})</span>`).join('');
      return `
        <div class="pillar-col ${c.key === 'day' ? 'is-day' : ''}">
          <div class="pillar-head">${c.title} <span class="card-subtitle">${c.sub}</span>${isGm ? '<span class="pill pill-warn jargon-only" style="padding:1px 6px;font-size:10px;">공망</span>' : ''}</div>
          <div class="pillar-tengod">${c.key === 'day' ? '나(핵심 기운)' : pl.stemTenGod}</div>
          <div class="glyph-box el-${pl.stem.elem}"><div class="glyph-hanja hanja">${pl.stem.hanja}</div><div class="glyph-sub">${pl.stem.kor} · ${ELEM_LABEL[pl.stem.elem]}</div></div>
          <div class="glyph-box el-${pl.branch.elem}"><div class="glyph-hanja hanja">${pl.branch.hanja}</div><div class="glyph-sub">${pl.branch.kor} · ${ELEM_LABEL[pl.branch.elem]} (${pl.branch.animal})</div></div>
          <div class="pillar-tengod">${pl.branchTenGod}</div>
          <div class="pillar-meta jargon-only"><div class="hidden-list">${hiddenHtml}</div><div class="pillar-foot"><span>12운성: <b>${pl.twelveStage.kor}</b></span><span>${pl.naeum}</span></div></div>
        </div>`;
    }).join('');
    $('gongmangNote').textContent = `내 핵심 글자: ${saju.pillars.day.stem.hanja}(${saju.pillars.day.stem.kor}) · ${saju.pillars.year.branch.animal}띠`;
  }

  function renderElementChartAndStrength(saju, an) {
    const pw = an.power;
    const elemColors = { '木': 'var(--wood)', '火': 'var(--fire)', '土': 'var(--earth)', '金': 'var(--metal)', '水': 'var(--water)' };
    const roleByElem = {};
    for (const [grp, el] of Object.entries(pw.elemRoles)) roleByElem[el] = grp;

    const barsHtml = R.ELEMS.map(e => `
      <div class="el-row">
        <span class="pill el-${e}" style="justify-content:center;padding:3px 6px;font-size:11.5px;">${ELEM_LABEL[e]} · ${R.GROUP_PLAIN[roleByElem[e]]}</span>
        <div class="el-track"><div class="el-fill" style="width:${Math.min(100, pw.percent[e])}%;background:${elemColors[e]};"></div></div>
        <span style="text-align:right;font-size:12px;"><b>${pw.percent[e]}%</b> <span style="color:var(--text-muted)">(${pw.rawCounts[e]}개)</span></span>
      </div>`).join('');

    const cx = 105, cy = 102, maxR = 70;
    const pts = R.ELEMS.map((e, i) => {
      const ang = (-90 + i * 72) * Math.PI / 180;
      const ratio = Math.min(1, pw.percent[e] / 50);
      return {
        e, x: cx + Math.cos(ang) * maxR * ratio, y: cy + Math.sin(ang) * maxR * ratio,
        ox: cx + Math.cos(ang) * maxR, oy: cy + Math.sin(ang) * maxR,
        lx: cx + Math.cos(ang) * (maxR + 18), ly: cy + Math.sin(ang) * (maxR + 18)
      };
    });
    const gridPolys = [0.33, 0.66, 1.0].map(r => `<polygon points="${R.ELEMS.map((_, i) => { const a = (-90 + i * 72) * Math.PI / 180; return `${(cx + Math.cos(a) * maxR * r).toFixed(1)},${(cy + Math.sin(a) * maxR * r).toFixed(1)}`; }).join(' ')}" fill="none" stroke="var(--border-strong)" stroke-width="1" stroke-dasharray="${r < 1 ? '3,3' : ''}"/>`).join('');
    const svgRadar = `<svg viewBox="0 0 210 205" width="100%" style="max-width:200px;display:block;margin:0 auto;">${gridPolys}${pts.map(p => `<line x1="${cx}" y1="${cy}" x2="${p.ox.toFixed(1)}" y2="${p.oy.toFixed(1)}" stroke="var(--border)"/>`).join('')}<polygon points="${pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}" fill="var(--accent)" fill-opacity="0.22" stroke="var(--accent)" stroke-width="2.2"/>${pts.map(p => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4" fill="${elemColors[p.e]}"/>`).join('')}${pts.map(p => `<text x="${p.lx.toFixed(1)}" y="${(p.ly + 4).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="${elemColors[p.e]}">${R.ELEM_SHORT[p.e]} ${pw.percent[p.e]}%</text>`).join('')}</svg>`;

    $('elementPanel').innerHTML = `
      <div class="element-chart-grid"><div>${barsHtml}</div><div>${svgRadar}</div></div>
      <div class="gauge-wrap">
        <div style="font-size:13.5px;font-weight:700;">내 에너지 성향: <span style="color:var(--accent)">${pw.strengthPlain}</span> <span class="jargon-only" style="font-size:12px;color:var(--text-muted);">(${pw.strengthLevel} · ${pw.allyPercent}%)</span></div>
        <div class="gauge-bar"><div class="gauge-pin" style="left:${Math.max(2, Math.min(98, pw.allyPercent))}%;"></div></div>
        <div class="gauge-labels"><span>협업·충전형</span><span>유연형</span><span>균형형</span><span>주도형</span><span>강력 돌파형</span></div>
        <div style="margin-top:8px;font-size:12.5px;color:var(--text-muted);">${pw.strengthNote}</div>
      </div>`;
  }

  function renderGyeokAndYongsin(saju, an) {
    const g = an.gyeokguk, y = an.yongsin;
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
      ${y.tonggwan ? `<div class="mini-box"><h4>갈등 완충 기운: <span class="pill el-${y.tonggwan.element}">${R.ELEM_PLAIN[y.tonggwan.element]}</span></h4><p>${y.tonggwan.reason}</p></div>` : ''}
      <div class="mini-box" style="margin-bottom:0;border-color:var(--accent);">
        <h4>한눈에 보는 추천 기운 vs 주의 기운</h4>
        <div style="display:flex;flex-direction:column;gap:6px;margin-top:6px;font-size:12.5px;">
          <div><b>도움이 되는 기운(추천):</b> ${y.favorableElems.map(e => `<span class="pill el-${e}">${R.ELEM_PLAIN[e]}</span>`).join(' ')}</div>
          <div><b>과하면 피곤한 기운(주의):</b> ${y.unfavorableElems.length ? y.unfavorableElems.map(e => `<span class="pill el-${e}">${ELEM_LABEL[e]}</span>`).join(' ') : '<span class="card-subtitle">뚜렷한 주의 기운 적음</span>'}</div>
        </div>
      </div>`;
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
      ? rels.map(r => `<div class="rel-card ${r.cls}"><div class="rel-card-head"><span>${r.head}</span><span class="jargon-only" style="font-size:11px;opacity:.8;">${r.tag}</span></div><div class="rel-card-desc">${r.desc}</div></div>`).join('')
      : '<p class="card-subtitle" style="margin:0 0 12px;">사주 안에 큰 충돌이 적어 전반적으로 안정적이고 차분한 흐름입니다.</p>';

    $('shinsalWrap').innerHTML = an.shinsal.length
      ? an.shinsal.map(s => {
          const badgeCls = s.type === '강점' ? 'pill-good' : (s.type === '주의·강성' ? 'pill-warn' : 'pill-accent');
          return `<div class="shinsal-item"><div class="sh-head"><span class="sh-name">${s.plainName}</span><span class="pill ${badgeCls}" style="padding:1px 7px;font-size:10.5px;">${s.type}</span></div><div class="sh-basis">위치: ${s.basis} <span class="jargon-only">(${s.name})</span></div><div class="sh-desc">${s.desc}</div></div>`;
        }).join('')
      : '<span class="card-subtitle">특정 치우침 없이 균형 잡힌 기운입니다.</span>';
  }

  function renderLuckTimeline(saju, an) {
    const du = saju.daeun;
    $('daeunMeta').textContent = `10년 주기 변동 · 시작 나이 ${du.daeunNumber}세 (첫 전환기 ${du.firstTransition})`;
    $('daeunStrip').innerHTML = du.list.map((d, idx) => `
      <div class="luck-tile ${idx === state.selectedDaeunIdx ? 'active' : ''}" data-daeun="${idx}">
        <div class="lt-age">${d.startAge}~${d.endAge}세</div><div class="lt-age" style="font-weight:500;">${d.startYear}~</div>
        <div class="lt-gan hanja"><span class="el-${d.pillar.stem.elem}" style="border:none;padding:0 2px;border-radius:4px;">${d.pillar.stem.hanja}</span><span class="el-${d.pillar.branch.elem}" style="border:none;padding:0 2px;border-radius:4px;">${d.pillar.branch.hanja}</span></div>
        <div class="lt-god">${ELEM_LABEL[d.pillar.branch.elem].split('(')[0]} 기운</div>
      </div>`).join('');
    document.querySelectorAll('[data-daeun]').forEach(el => el.addEventListener('click', () => {
      state.selectedDaeunIdx = parseInt(el.dataset.daeun, 10);
      const curD = saju.daeun.list[state.selectedDaeunIdx];
      if (state.selectedSeunYear < curD.startYear || state.selectedSeunYear > curD.endYear) state.selectedSeunYear = curD.startYear;
      renderLuckTimeline(saju, an);
    }));

    const selD = du.list[state.selectedDaeunIdx];
    const seunSlice = saju.seun.filter(s => s.year >= selD.startYear && s.year <= selD.endYear);
    if (!seunSlice.some(s => s.year === state.selectedSeunYear) && seunSlice.length) state.selectedSeunYear = seunSlice[0].year;
    $('seunStrip').innerHTML = seunSlice.map(s => `
      <div class="luck-tile ${s.year === state.selectedSeunYear ? 'active' : ''}" data-seun="${s.year}">
        <div class="lt-age">${s.year}년</div><div class="lt-age" style="font-weight:500;">만 ${s.manAge}세</div>
        <div class="lt-gan hanja"><span class="el-${s.pillar.stem.elem}" style="border:none;padding:0 2px;border-radius:4px;">${s.pillar.stem.hanja}</span><span class="el-${s.pillar.branch.elem}" style="border:none;padding:0 2px;border-radius:4px;">${s.pillar.branch.hanja}</span></div>
        <div class="lt-god">${s.pillar.kor}년</div>
      </div>`).join('');
    document.querySelectorAll('[data-seun]').forEach(el => el.addEventListener('click', () => {
      state.selectedSeunYear = parseInt(el.dataset.seun, 10);
      renderLuckTimeline(saju, an);
    }));

    const wolunList = M.getWolun(state.selectedSeunYear, saju.pillars.day.stem.idx, saju.input.stageMode);
    $('wolunTitle').textContent = `${state.selectedSeunYear}년 월별 흐름 (절기 기준 12개월)`;
    $('wolunStrip').innerHTML = wolunList.map((w, idx) => `
      <div class="luck-tile ${idx === state.selectedWolunIdx ? 'active' : ''}" data-wolun="${idx}">
        <div class="lt-age">${w.solarMonthApprox}월 (${w.jieStart}~)</div>
        <div class="lt-gan hanja" style="font-size:17px;"><span class="el-${w.pillar.stem.elem}" style="border:none;padding:0 2px;border-radius:4px;">${w.pillar.stem.hanja}</span><span class="el-${w.pillar.branch.elem}" style="border:none;padding:0 2px;border-radius:4px;">${w.pillar.branch.hanja}</span></div>
        <div class="lt-god">${w.jieName}</div>
      </div>`).join('');
    document.querySelectorAll('[data-wolun]').forEach(el => el.addEventListener('click', () => {
      state.selectedWolunIdx = parseInt(el.dataset.wolun, 10);
      renderLuckTimeline(saju, an);
    }));

    const selS = saju.seun.find(s => s.year === state.selectedSeunYear);
    const selW = wolunList[state.selectedWolunIdx];
    const luckAn = R.analyzeLuckInteraction(saju, an, selD, selS, selW);
    const gradeCls = luckAn.totalScore >= 0.3 ? 'pill-good' : (luckAn.totalScore >= -0.9 ? 'pill-accent' : 'pill-warn');

    $('luckDetail').innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
        <div style="font-weight:700;font-size:14.5px;">${selD.startAge}~${selD.endAge}세 큰 흐름 × ${selS ? selS.year + '년' : ''} × ${selW.solarMonthApprox}월(${selW.jieName}) 실전 타이밍 분석</div>
        <span class="pill ${gradeCls}">${luckAn.grade}</span>
      </div>
      <p style="margin:0 0 10px;font-size:14px;line-height:1.6;">${luckAn.guidance}</p>
      ${luckAn.summaries.map(sm => `<div style="font-size:13.5px;margin-bottom:6px;line-height:1.6;">• ${sm.text} <span class="basis-badge jargon-only">${sm.basis}</span></div>`).join('')}
      <div class="advice-box" style="margin-top:10px;"><div class="advice-title">✓ 이 시기에 꼭 실천할 핵심 전략</div><ul class="advice-list">${luckAn.actionTips.map(t => `<li>${t}</li>`).join('')}</ul></div>
      ${luckAn.events.length ? `<div class="rel-card-list" style="margin-top:12px;margin-bottom:0;">${luckAn.events.slice(0, 6).map(e => `<div class="rel-card ${e.tone}"><div class="rel-card-head"><span>${e.category} (${e.pair})</span><span class="jargon-only">${e.name}</span></div><div class="rel-card-desc">${e.plain || e.name}</div></div>`).join('')}</div>` : ''}`;
  }

  function renderReport(an) {
    $('chapterJumpBar').innerHTML = an.report.map(sec =>
      `<button class="btn btn-sm" type="button" data-jump-chap="${sec.id}">${sec.title}</button>`
    ).join('');
    document.querySelectorAll('[data-jump-chap]').forEach(btn => {
      btn.addEventListener('click', () => navigateTo('report', { chapterId: btn.dataset.jumpChap, focusOnly: false }));
    });
    $('reportGrid').innerHTML = an.report.map(sec => `
      <div class="report-sec" id="chap-${sec.id}">
        <h3>${sec.title}</h3>
        <div>${sec.items.map(it => `<div class="report-item"><div>${it.text}</div><div class="basis-badge jargon-only">참고 근거: ${it.basis}</div></div>`).join('')}</div>
        <div class="advice-box"><div class="advice-title">➜ 앞으로의 구체적 조언 (바로 실천할 3가지)</div><ul class="advice-list">${sec.advice.map(a => `<li>${a}</li>`).join('')}</ul></div>
      </div>`).join('');
  }

  // =========================================================================
  // 기존 5종 실전 툴킷 렌더링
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
    $('compName').value = p.name; $('compGender').value = p.gender; $('compCal').value = p.calendarType;
    $('compYear').value = p.year; $('compMonth').value = p.month; $('compDay').value = p.day;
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
        calendarType: $('compCal').value, year: parseInt($('compYear').value, 10), month: parseInt($('compMonth').value, 10), day: parseInt($('compDay').value, 10),
        hour: hRaw === '' ? 12 : parseInt(hRaw, 10), minute: 0, timeUnknown: hRaw === '', gender: $('compGender').value,
        cityOrLon: $('inpCity').value, timeCorrection: $('selCorrection').value, jasiMode: $('selJasi').value, stageMode: $('selStage').value
      });
      const anB = R.analyzeSaju(sajuB);
      const res = X.calculateCompatibility(sajuA, anA, sajuB, anB, $('compRelation').value);
      const pName = escapeHtml($('compName').value.trim() || '상대방');
      const bars = [{ label: '에너지 보완도', val: res.scores.energy }, { label: '성격·대화 호흡', val: res.scores.comm }, { label: '일상·생활 리듬', val: res.scores.life }, { label: '목표·가치관 조화', val: res.scores.goal }];
      out.innerHTML = `
        <div class="score-hero">
          <div class="score-circle"><span class="sc-num">${res.totalScore}</span><span class="sc-sub">궁합 점수</span></div>
          <div style="flex:1;min-width:220px;">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;"><span style="font-size:16px;font-weight:800;">나 × ${pName}</span><span class="pill pill-accent">${res.grade}</span></div>
            <div style="font-size:14.5px;font-weight:700;color:var(--accent);">${res.title}</div>
            <div style="font-size:12.5px;color:var(--text-muted);margin-top:4px;">상대 기질: <b>${anB.dayMasterProfile.title}</b> · ${anB.gyeokguk.plainTitle}</div>
          </div>
        </div>
        <div class="two-col" style="gap:14px;">
          <div>${bars.map(b => `<div class="stat-row"><span style="font-weight:600;">${b.label}</span><div class="el-track"><div class="el-fill" style="width:${b.val}%;background:var(--accent);"></div></div><span style="text-align:right;font-weight:700;">${b.val}점</span></div>`).join('')}</div>
          <div style="display:flex;flex-direction:column;gap:8px;font-size:13px;">
            <div class="mini-box" style="margin:0;"><h4>✓ 잘 맞는 강점 포인트</h4>${res.strengths.map(s => `<p style="margin-bottom:4px;">• ${s}</p>`).join('')}</div>
            <div class="mini-box" style="margin:0;"><h4>△ 조율하면 좋은 포인트</h4>${res.cautions.map(c => `<p style="margin-bottom:4px;">• ${c}</p>`).join('')}</div>
          </div>
        </div>
        <div class="advice-box" style="margin-top:12px;"><div class="advice-title">➜ 두 사람이 오래 잘 지내기 위한 실전 약속 3가지</div><ul class="advice-list">${res.advice.map(a => `<li>${a}</li>`).join('')}</ul></div>`;
    } catch (err) {
      out.innerHTML = `<div class="error-banner" style="display:block;">상대방 날짜 입력 오류: ${escapeHtml(err.message)}</div>`;
    }
  }

  function loadChecklistState() { try { return JSON.parse(localStorage.getItem(CHECKLIST_KEY) || '{}'); } catch { return {}; } }
  function saveChecklistState(obj) { localStorage.setItem(CHECKLIST_KEY, JSON.stringify(obj)); }
  function renderPlannerTab() {
    const saju = state.currentSaju, an = state.currentAnalysis;
    if (!saju || !an) return;
    const plan = X.buildYearlyPlanner(saju, an, state.plannerYear);
    const savedChecks = loadChecklistState();
    const profileSig = `${saju.input.solar.year}_${saju.input.solar.month}_${saju.input.solar.day}`;
    $('plannerSummary').innerHTML = `<span class="pill pill-good">최고 상승 달 TOP 3: ${plan.best3.map(m => `${m.monthNum}월(${m.score}점)`).join(' · ')}</span><span class="pill pill-warn">휴식·점검 달: ${plan.careful2.map(m => `${m.monthNum}월(${m.score}점)`).join(' · ')}</span>`;
    $('plannerGrid').innerHTML = plan.months.map(m => `<div class="month-card ${m.tone === 'good' ? 'good' : (m.tone === 'warn' ? 'warn' : '')}"><div class="month-card-top"><span>${m.signalIcon} ${m.monthNum}월 <span style="font-weight:500;font-size:11px;color:var(--text-muted);">(${m.jieStart}~)</span></span><span>${m.score}점</span></div><div style="font-weight:700;font-size:12px;color:var(--accent);">${m.signal}</div><div style="font-size:11.5px;"><b>추천:</b> ${m.doTip}</div><div style="font-size:11.5px;color:var(--text-muted);"><b>주의:</b> ${m.avoidTip}</div></div>`).join('');
    $('plannerChecklist').innerHTML = plan.checklist.map(c => {
      const k = `${profileSig}_${c.id}`, checked = Boolean(savedChecks[k]);
      return `<label class="check-item ${checked ? 'checked' : ''}"><input type="checkbox" data-chk-key="${k}" ${checked ? 'checked' : ''} /><span>${c.text}</span></label>`;
    }).join('');
    document.querySelectorAll('[data-chk-key]').forEach(inp => inp.addEventListener('change', () => {
      const cur = loadChecklistState(); cur[inp.dataset.chkKey] = inp.checked; saveChecklistState(cur);
      inp.closest('.check-item').classList.toggle('checked', inp.checked);
    }));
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
        <div class="score-circle"><span class="sc-num">${d.score}</span><span class="sc-sub">${d.grade}</span></div>
        <div style="flex:1;min-width:220px;">
          <div style="font-size:15.5px;font-weight:800;margin-bottom:4px;">${d.dateStr} (${d.weekday}) · 오늘의 기운 <span class="hanja">${d.pillar.hanja}</span>(${d.pillar.kor})</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;"><span class="pill">업무·학업: <b>${d.areas.work}</b></span><span class="pill">금전·소비: <b>${d.areas.money}</b></span><span class="pill">대인·소통: <b>${d.areas.relation}</b></span></div>
          <div style="font-size:12.5px;color:var(--text-muted);">핵심 이유: ${d.reasons.join(' · ')}</div>
        </div>
      </div>
      <div class="two-col" style="gap:12px;">
        <div class="advice-box" style="margin:0;"><div class="advice-title">☀ 오늘의 딱 1가지 행운 미션</div><p style="margin:0 0 8px;font-size:13.5px;line-height:1.6;">${d.mission}</p><div style="font-size:12.5px;color:var(--text-muted);"><b>피할 행동:</b> ${d.avoid}</div></div>
        <div class="mini-box" style="margin:0;"><h4>🎨 오늘 어울리는 행운 가이드</h4><p style="margin-bottom:5px;"><b>추천 컬러:</b> ${d.lucky.color}</p><p style="margin-bottom:5px;"><b>유리한 방향 / 숫자:</b> ${d.lucky.dir} · ${d.lucky.num}</p><p><b>컨디션 아이템:</b> ${d.lucky.item}</p></div>
      </div>
      <div style="margin-top:14px;"><div style="font-size:13px;font-weight:700;color:var(--accent);margin-bottom:6px;">✨ 선택한 날부터 14일 이내 최고의 길일 TOP 3 (클릭해 상세 보기)</div>
        <div class="daily-best-grid">${res.bestDays.map((b, i) => `<div class="month-card good" style="cursor:pointer;" data-pick-day="${b.dateStr}"><div class="month-card-top"><span>${i + 1}위 · ${b.dateStr} (${b.weekday})</span><span>${b.score}점</span></div><div style="font-size:12px;font-weight:700;color:var(--good);">${b.grade}</div><div style="font-size:11.5px;color:var(--text-muted);">${b.reasons.join(', ')}</div></div>`).join('')}</div>
      </div>`;
    document.querySelectorAll('[data-pick-day]').forEach(card => card.addEventListener('click', () => {
      state.dailyDate = card.dataset.pickDay; $('inpDailyDate').value = state.dailyDate; renderDailyTab();
    }));
  }

  function renderCharacterTab() {
    const saju = state.currentSaju, an = state.currentAnalysis;
    if (!saju || !an) return;
    const ch = X.buildCharacterCard(saju, an);
    state.lastShareText = ch.shareText;
    $('charOutput').innerHTML = `
      <div class="score-hero">
        <div class="score-circle" style="border-radius:16px;width:86px;"><span class="sc-num" style="font-size:21px;">${ch.code}</span><span class="sc-sub">사주 유형</span></div>
        <div style="flex:1;min-width:220px;"><div style="font-size:16px;font-weight:800;margin-bottom:5px;">${ch.archetype}</div><div style="display:flex;gap:6px;flex-wrap:wrap;">${ch.axes.map(ax => `<span class="pill">${ax}</span>`).join('')}</div></div>
      </div>
      <div class="two-col" style="gap:14px;">
        <div><div style="font-size:13px;font-weight:700;margin-bottom:8px;">타고난 6대 능력치</div>${ch.stats.map(st => `<div class="stat-row"><span style="font-weight:600;">${st.label}</span><div class="el-track"><div class="el-fill" style="width:${st.val}%;background:var(--accent);"></div></div><span style="text-align:right;font-weight:700;">${st.val}</span></div>`).join('')}</div>
        <div style="display:flex;flex-direction:column;gap:9px;">
          <div class="mini-box" style="margin:0;"><h4>🔋 나를 살리는 충전 버튼</h4><p>${ch.chargeBtn}</p></div>
          <div class="mini-box" style="margin:0;"><h4>🪫 쉽게 지치는 방전 버튼 (주의)</h4><p>${ch.drainBtn}</p></div>
          <div class="mini-box" style="margin:0;"><h4>🤝 찰떡 파트너 / 팀원 스타일</h4><p>${ch.idealPartner}</p></div>
        </div>
      </div>`;
  }
  function copyTextHelper(txt, msg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(() => alert(msg)).catch(() => prompt('아래 텍스트를 복사하세요:', txt));
    } else prompt('아래 텍스트를 복사하세요:', txt);
  }
  function copyCharacterSummary() { if (state.lastShareText) copyTextHelper(state.lastShareText, '나의 사주 캐릭터 요약이 복사되었습니다!'); }

  function renderLifeCurveTab() {
    const saju = state.currentSaju, an = state.currentAnalysis;
    if (!saju || !an) return;
    const lc = X.buildLifeCurve(saju, an);
    const W = 760, H = 220, padL = 42, padR = 24, padT = 26, padB = 46;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const coords = lc.points.map((pt, i) => ({ ...pt, x: padL + (plotW * i) / (lc.points.length - 1), y: padT + plotH * (1 - (pt.score - 20) / 80) }));
    let pathD = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
    for (let i = 0; i < coords.length - 1; i++) {
      const c1 = coords[i], c2 = coords[i + 1], mx = ((c1.x + c2.x) / 2).toFixed(1);
      pathD += ` C ${mx} ${c1.y.toFixed(1)}, ${mx} ${c2.y.toFixed(1)}, ${c2.x.toFixed(1)} ${c2.y.toFixed(1)}`;
    }
    const areaD = `${pathD} L ${coords[coords.length - 1].x.toFixed(1)} ${(H - padB).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(H - padB).toFixed(1)} Z`;
    const svg = `<svg viewBox="0 0 ${W} ${H}" width="100%" style="min-width:560px;display:block;">${[40,60,80].map(v => { const gy = padT + plotH * (1 - (v - 20) / 80); return `<line x1="${padL}" y1="${gy.toFixed(1)}" x2="${W-padR}" y2="${gy.toFixed(1)}" stroke="var(--border)" stroke-dasharray="4,4"/><text x="${padL-8}" y="${(gy+4).toFixed(1)}" text-anchor="end" font-size="10.5" fill="var(--text-muted)">${v}</text>`; }).join('')}<path d="${areaD}" fill="var(--accent)" fill-opacity="0.14"/><path d="${pathD}" fill="none" stroke="var(--accent)" stroke-width="3"/>${coords.map(c => { const isGold = lc.goldenTop2.some(g => g.order === c.order); const col = c.isCurrent ? 'var(--fire)' : (isGold ? 'var(--wood)' : 'var(--accent)'); return `<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="${c.isCurrent || isGold ? 6.5 : 4.5}" fill="${col}" stroke="var(--surface)" stroke-width="2"/><text x="${c.x.toFixed(1)}" y="${(c.y - 11).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="${col}">${c.score}${c.isCurrent ? ' (현재)' : (isGold ? ' ★' : '')}</text><text x="${c.x.toFixed(1)}" y="${H - padB + 17}" text-anchor="middle" font-size="11" font-weight="700" fill="var(--text)">${c.startAge}세~</text><text x="${c.x.toFixed(1)}" y="${H - padB + 32}" text-anchor="middle" font-size="10.5" fill="var(--text-muted)">${c.tag}</text>`; }).join('')}</svg>`;
    $('lifeCurveOutput').innerHTML = `
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;"><span class="pill pill-good">★ 인생 황금기 TOP 2: ${lc.goldenTop2.map(g => `${g.startAge}~${g.endAge}세 (${g.startYear}년~)`).join(' · ')}</span><span class="pill pill-warn">내실 준비기: ${lc.prepPeriod.startAge}~${lc.prepPeriod.endAge}세</span><span class="pill pill-accent">현재 위치: ${lc.currentPt.startAge}~${lc.currentPt.endAge}세 (${lc.currentPt.tag})</span></div>
      <div class="life-svg-wrap">${svg}</div>
      <div class="advice-box"><div class="advice-title">➜ 지금 나이에서 황금기까지 준비할 3단계 인생 로드맵</div><ul class="advice-list">${lc.roadmap.map(r => `<li>${r}</li>`).join('')}</ul></div>`;
  }

  // =========================================================================
  // 신규 10종 혁신 전략 연구소 렌더링
  // =========================================================================
  function renderInnovationLab() {
    renderLabDecision();
    renderLabMultiverse();
    renderLabGroup();
    renderLabClock();
    renderLabCompass();
    renderLabBurnout();
    renderLabPortfolio();
    renderLabComm();
    renderLabArchetype();
    renderLabOkr();
  }

  // 1) 중요 결정 타이밍 시뮬레이터
  function renderLabDecision() {
    const saju = state.currentSaju, an = state.currentAnalysis;
    if (!saju || !an) return;
    const type = $('selDecisionType').value;
    const horizon = $('selDecisionHorizon').value;
    const baseYear = parseInt($('selDecisionYear').value, 10);
    const res = I.simulateDecisionTiming(saju, an, type, horizon, baseYear);

    $('labDecisionOut').innerHTML = `
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
        <span class="pill pill-good">🏆 골든타임 TOP 3: ${res.best3.map(b => `${b.label} (${b.score}점)`).join(' · ')}</span>
        <span class="pill pill-warn">⚠ 보류 권장: ${res.avoid2.map(a => `${a.label} (${a.score}점)`).join(' · ')}</span>
      </div>
      <div class="planner-grid">
        ${res.slots.map(sl => {
          const isBest = res.best3.some(b => b.label === sl.label);
          const isBad = res.avoid2.some(a => a.label === sl.label);
          return `
            <div class="month-card ${isBest ? 'good' : (isBad ? 'warn' : '')}">
              <div class="month-card-top"><span>${isBest ? '🏆 ' : (isBad ? '⚠ ' : '')}${sl.label}</span><span>${sl.score}점</span></div>
              <div style="font-size:11px;color:var(--text-muted);">${sl.sub}</div>
              <div style="font-size:11.5px;">${sl.reasons.join(' · ')}</div>
            </div>`;
        }).join('')}
      </div>
      <div class="advice-box">
        <div class="advice-title">➜ '${res.decisionLabel}' 성공률을 높이는 실행 전략 3가지</div>
        <ul class="advice-list">${res.checklist.map(c => `<li>${c}</li>`).join('')}</ul>
      </div>`;
  }

  // 2) 멀티버스 12시진 비교기
  function renderLabMultiverse() {
    const saju = state.currentSaju;
    if (!saju) return;
    const mv = I.buildMultiverse12Hours(saju);
    $('labMultiverseOut').innerHTML = `
      <p style="margin:0 0 12px;font-size:13.5px;color:var(--text-muted);">${mv.summary}</p>
      <div class="planner-grid">
        ${mv.list.map(h => `
          <div class="month-card ${h.isCurrent ? 'active-card good' : ''}" style="cursor:pointer;" data-apply-hour="${h.sampleH}" data-apply-min="${h.sampleM}">
            <div class="month-card-top">
              <span>${h.label} (${h.branch}) ${h.isCurrent ? '★현재' : ''}</span>
              <span class="hanja">${h.hourHanja}</span>
            </div>
            <div style="font-size:11px;color:var(--text-muted);">${h.range}</div>
            <div style="font-size:12px;font-weight:700;color:var(--accent);">${h.strengthPlain}</div>
            <div style="font-size:11.5px;">도움 기운: <b>${h.yongsinPlain.split('(')[0]}</b> · 주력: ${h.topTrait}</div>
            <div style="font-size:11px;color:var(--text-muted);margin-top:2px;">클릭 시 이 시각으로 즉시 적용</div>
          </div>`).join('')}
      </div>`;

    document.querySelectorAll('[data-apply-hour]').forEach(card => {
      card.addEventListener('click', () => {
        $('chkTimeUnknown').checked = false;
        $('inpHour').disabled = false; $('inpMinute').disabled = false;
        $('inpHour').value = card.dataset.applyHour;
        $('inpMinute').value = card.dataset.applyMin;
        runAnalysisFromForm();
      });
    });
  }

  // 3) 다인 팀·가족 케미 매트릭스
  function renderGroupInputs() {
    $('groupMembersEditor').innerHTML = state.groupMembers.map((m, idx) => `
      <div class="group-member-row">
        <input type="text" data-gm-idx="${idx}" data-gm-field="name" value="${escapeHtml(m.name)}" placeholder="이름" />
        <select data-gm-idx="${idx}" data-gm-field="gender"><option value="M" ${m.gender === 'M' ? 'selected' : ''}>남</option><option value="F" ${m.gender === 'F' ? 'selected' : ''}>여</option></select>
        <input type="number" data-gm-idx="${idx}" data-gm-field="year" value="${m.year}" min="1900" max="2050" />
        <input type="number" data-gm-idx="${idx}" data-gm-field="month" value="${m.month}" min="1" max="12" />
        <input type="number" data-gm-idx="${idx}" data-gm-field="day" value="${m.day}" min="1" max="31" />
        <input type="number" data-gm-idx="${idx}" data-gm-field="hour" value="${m.hour}" min="0" max="23" />
        <button class="btn btn-sm" type="button" data-gm-del="${idx}" ${state.groupMembers.length <= 2 ? 'disabled' : ''}>삭제</button>
      </div>`).join('');

    document.querySelectorAll('[data-gm-field]').forEach(inp => {
      inp.addEventListener('change', () => {
        const idx = parseInt(inp.dataset.gmIdx, 10);
        const f = inp.dataset.gmField;
        state.groupMembers[idx][f] = (f === 'name' || f === 'gender') ? inp.value : parseInt(inp.value, 10);
      });
    });
    document.querySelectorAll('[data-gm-del]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.groupMembers.splice(parseInt(btn.dataset.gmDel, 10), 1);
        renderLabGroup();
      });
    });
  }
  function addGroupMember() {
    if (state.groupMembers.length >= 4) { alert('나 포함 최대 5명까지 비교할 수 있습니다.'); return; }
    state.groupMembers.push({ name: `멤버 ${state.groupMembers.length + 2}`, gender: 'M', year: 1995, month: 3, day: 20, hour: 12 });
    renderLabGroup();
  }
  function renderLabGroup() {
    renderGroupInputs();
    const sajuMe = state.currentSaju, anMe = state.currentAnalysis;
    if (!sajuMe || !anMe) return;
    const out = $('labGroupOut');
    try {
      const members = [{ name: getFormInput().name + '(나)', saju: sajuMe, analysis: anMe }];
      for (const gm of state.groupMembers) {
        const s = M.calculateSaju({ year: gm.year, month: gm.month, day: gm.day, hour: gm.hour, minute: 0, gender: gm.gender });
        members.push({ name: gm.name || '멤버', saju: s, analysis: R.analyzeSaju(s) });
      }
      const res = I.analyzeGroupChemistry(members, $('selGroupType').value);
      const elemColors = { '木': 'var(--wood)', '火': 'var(--fire)', '土': 'var(--earth)', '金': 'var(--metal)', '水': 'var(--water)' };

      const matRows = members.map((m, i) => `
        <tr>
          <th>${escapeHtml(m.name)}</th>
          ${members.map((_, j) => {
            if (i === j) return '<td style="background:var(--surface-alt);color:var(--text-muted);">-</td>';
            const sc = res.matrix[i][j];
            const cls = sc >= 80 ? 'hm-high' : (sc >= 65 ? 'hm-mid' : 'hm-low');
            return `<td class="${cls}">${sc}점</td>`;
          }).join('')}
        </tr>`).join('');

      out.innerHTML = `
        <div class="score-hero">
          <div class="score-circle"><span class="sc-num">${res.avgTeamScore}</span><span class="sc-sub">그룹 케미</span></div>
          <div style="flex:1;min-width:220px;">
            <div style="font-size:15.5px;font-weight:800;margin-bottom:4px;">총 ${members.length}인 그룹 시너지 분석 · 핵심 연결 허브: <span style="color:var(--accent)">${escapeHtml(res.glueMember.name)}</span></div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <span class="pill pill-good">최고 호흡: ${escapeHtml(res.bestPair.a)} × ${escapeHtml(res.bestPair.b)} (${res.bestPair.score}점)</span>
              <span class="pill pill-warn">역할 분리 권장: ${escapeHtml(res.carePair.a)} × ${escapeHtml(res.carePair.b)} (${res.carePair.score}점)</span>
            </div>
          </div>
        </div>
        <div class="two-col-eq" style="margin-bottom:14px;">
          <div style="overflow-x:auto;">
            <div style="font-size:13px;font-weight:700;margin-bottom:7px;">멤버 간 궁합 히트맵</div>
            <table class="heatmap-table">
              <thead><tr><th>구분</th>${members.map(m => `<th>${escapeHtml(m.name)}</th>`).join('')}</tr></thead>
              <tbody>${matRows}</tbody>
            </table>
          </div>
          <div>
            <div style="font-size:13px;font-weight:700;margin-bottom:7px;">그룹 전체 5가지 기운 밸런스</div>
            ${R.ELEMS.map(e => `<div class="stat-row"><span class="pill el-${e}" style="justify-content:center;padding:2px 6px;">${ELEM_LABEL[e]}</span><div class="el-track"><div class="el-fill" style="width:${Math.min(100, res.teamElem[e] * 2)}%;background:${elemColors[e]};"></div></div><span style="text-align:right;font-weight:700;">${res.teamElem[e]}%</span></div>`).join('')}
            <div style="margin-top:8px;display:flex;flex-direction:column;gap:5px;">
              ${res.memberRoles.map(mr => `<div style="font-size:12.5px;padding:6px 9px;border-radius:8px;background:var(--surface-alt);border:1px solid var(--border);"><b>${escapeHtml(mr.name)}</b> → <span style="color:var(--accent);font-weight:700;">${mr.role}</span> (평균 ${mr.avgChem}점)</div>`).join('')}
            </div>
          </div>
        </div>
        <div class="advice-box"><div class="advice-title">➜ 이 그룹이 시너지를 내기 위한 협업 규칙 3가지</div><ul class="advice-list">${res.rules.map(r => `<li>${r}</li>`).join('')}</ul></div>`;
    } catch (err) {
      out.innerHTML = `<div class="error-banner" style="display:block;">멤버 날짜 오류: ${escapeHtml(err.message)}</div>`;
    }
  }

  // 4) 24시간 황금 생체·집중 시간표
  function renderLabClock() {
    const saju = state.currentSaju, an = state.currentAnalysis;
    if (!saju || !an) return;
    const clk = I.buildDailyEnergyClock(saju, an);
    $('labClockOut').innerHTML = `
      <div class="mini-box" style="border-color:var(--accent);margin-bottom:12px;">
        <h4>⏳ 나만의 하루 에너지 배치 요약</h4>
        <p style="color:var(--text);font-size:13.5px;">${clk.summary}</p>
      </div>
      <div class="planner-grid">
        ${clk.blocks.map(b => `
          <div class="month-card ${b.badge === 'good' ? 'good' : (b.badge === 'warn' ? 'warn' : '')}">
            <div class="month-card-top"><span>${b.range}</span><span>${b.isNight ? '🌙' : b.score + '점'}</span></div>
            <div style="font-weight:700;font-size:12px;color:var(--accent);">${b.mode}</div>
            <div style="font-size:11.5px;color:var(--text-muted);">${b.tip}</div>
          </div>`).join('')}
      </div>`;
  }

  // 5) 길방위 & 공간 인테리어 나침반 (Inline SVG)
  function renderLabCompass() {
    const saju = state.currentSaju, an = state.currentAnalysis;
    if (!saju || !an) return;
    const cmp = I.buildDirectionCompass(saju, an);
    const cx = 130, cy = 130, R_OUT = 96;
    const compassSvg = `
      <svg viewBox="0 0 260 260" width="100%" style="max-width:250px;display:block;margin:0 auto;">
        <circle cx="${cx}" cy="${cy}" r="${R_OUT}" fill="var(--surface-alt)" stroke="var(--border-strong)" stroke-width="2"/>
        <circle cx="${cx}" cy="${cy}" r="${R_OUT * 0.55}" fill="none" stroke="var(--border)" stroke-dasharray="4,4"/>
        ${cmp.compass8.map(c => {
          const rad = (c.angle - 90) * Math.PI / 180;
          const x = cx + Math.cos(rad) * (R_OUT - 22);
          const y = cy + Math.sin(rad) * (R_OUT - 22);
          const lx = cx + Math.cos(rad) * (R_OUT + 16);
          const ly = cy + Math.sin(rad) * (R_OUT + 16);
          const col = c.score >= 90 ? 'var(--wood)' : (c.score >= 80 ? 'var(--water)' : (c.score <= 45 ? 'var(--fire)' : 'var(--border-strong)'));
          const rDot = c.score >= 90 ? 11 : (c.score >= 80 ? 8 : 5);
          return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${col}" stroke-width="${c.score >= 90 ? 3 : 1.5}" opacity="0.7"/>
                  <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rDot}" fill="${col}"/>
                  <text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${c.score >= 80 ? col : 'var(--text-muted)'}">${c.name}</text>`;
        }).join('')}
        <circle cx="${cx}" cy="${cy}" r="16" fill="var(--accent)"/>
        <text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="11" font-weight="800" fill="#fff">나</text>
      </svg>`;

    $('labCompassOut').innerHTML = `
      <div class="two-col" style="align-items:center;margin-bottom:12px;">
        <div>${compassSvg}</div>
        <div style="display:flex;flex-direction:column;gap:9px;">
          <div class="mini-box" style="margin:0;border-color:var(--wood-bd);background:var(--good-bg);">
            <h4>🧭 최고 길방위: ${cmp.pInfo.dir}</h4>
            <p style="color:var(--text);"><b>추천 소재:</b> ${cmp.pInfo.material}<br><b>추천 컬러:</b> ${cmp.pInfo.color}</p>
          </div>
          <div class="mini-box" style="margin:0;">
            <h4>✨ 보조 도움 방위: ${cmp.sInfo.dir}</h4>
            <p><b>보조 소재·컬러:</b> ${cmp.sInfo.material} / ${cmp.sInfo.color}</p>
          </div>
          ${cmp.uInfo ? `<div class="mini-box" style="margin:0;background:var(--warn-bg);border-color:var(--fire-bd);"><h4>△ 과잉 주의 요소</h4><p>${cmp.uInfo.color} 톤이 공간을 너무 지배하지 않도록 조절하세요.</p></div>` : ''}
        </div>
      </div>
      <div class="advice-box"><div class="advice-title">➜ 바로 적용하는 공간·책상·여행 가이드</div><ul class="advice-list">${cmp.tips.map(t => `<li>${t}</li>`).join('')}</ul></div>`;
  }

  // 6) 스트레스·번아웃 조기 경보 & 리셋 처방전
  function renderLabBurnout() {
    const saju = state.currentSaju, an = state.currentAnalysis;
    if (!saju || !an) return;
    const b = I.buildBurnoutProtocol(saju, an);
    $('labBurnoutOut').innerHTML = `
      <div class="score-hero">
        <div class="score-circle" style="border-color:${b.risk >= 72 ? 'var(--fire)' : 'var(--accent)'};"><span class="sc-num" style="color:${b.risk >= 72 ? 'var(--fire)' : 'var(--accent)'};">${b.risk}</span><span class="sc-sub">피로 취약도</span></div>
        <div style="flex:1;min-width:220px;">
          <div style="font-size:15.5px;font-weight:800;">번아웃 유형: ${b.patternType} <span class="pill ${b.risk >= 72 ? 'pill-warn' : 'pill-accent'}">${b.riskLevel}</span></div>
          <div style="font-size:12.5px;color:var(--text-muted);margin-top:4px;">내 사주 구조상 스트레스가 누적될 때 나타나는 패턴과 맞춤 회복 처방입니다.</div>
        </div>
      </div>
      <div class="two-col-eq" style="margin-bottom:12px;">
        <div class="mini-box" style="margin:0;">
          <h4>🚨 내가 무너지는 3단계 전조 증상</h4>
          <ul class="advice-list" style="margin-top:6px;">${b.earlySigns.map(s => `<li>${s}</li>`).join('')}</ul>
        </div>
        <div class="mini-box" style="margin:0;background:var(--danger-bg);border-color:var(--fire-bd);">
          <h4>❌ 나에게 오히려 독이 되는 최악의 휴식법</h4>
          <p style="color:var(--text);font-size:13.5px;margin-top:6px;">${b.badRest}</p>
        </div>
      </div>
      <div class="advice-box">
        <div class="advice-title">✓ 즉효 리셋 처방전 (10분 응급 / 주말 완전 회복)</div>
        <ul class="advice-list">
          <li><b>10분 즉각 리셋:</b> ${b.reset10m}</li>
          <li><b>주말 완전 회복:</b> ${b.resetWeekend}</li>
        </ul>
      </div>`;
  }

  // 7) 사주 맞춤 재테크·자산배분 시뮬레이터
  function renderLabPortfolio() {
    const saju = state.currentSaju, an = state.currentAnalysis;
    if (!saju || !an) return;
    const wp = I.buildWealthPortfolio(saju, an);
    $('labPortfolioOut').innerHTML = `
      <div class="mini-box" style="border-color:var(--accent);">
        <h4>💰 나의 재무 기질 스타일: <span class="pill pill-accent">${wp.styleName}</span></h4>
        <div class="alloc-bar">${wp.alloc.map(a => `<div class="alloc-seg" style="width:${a.pct}%;background:${a.color};">${a.pct}%</div>`).join('')}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${wp.alloc.map(a => `<span class="pill"><span style="width:10px;height:10px;border-radius:50%;background:${a.color};display:inline-block;"></span>${a.label} <b>${a.pct}%</b></span>`).join('')}
        </div>
      </div>
      <div class="two-col-eq" style="margin-bottom:12px;">
        <div class="mini-box" style="margin:0;background:var(--warn-bg);border-color:var(--fire-bd);"><h4>⚠ 가장 자주 빠지는 돈의 함정</h4><p style="color:var(--text);">${wp.trap}</p></div>
        <div class="mini-box" style="margin:0;background:var(--good-bg);border-color:var(--wood-bd);"><h4>✓ 부를 지키는 핵심 공식</h4><p style="color:var(--text);">${wp.formula}</p></div>
      </div>
      <div class="advice-box"><div class="advice-title">➜ 바로 적용하는 재무 습관 3가지</div><ul class="advice-list">${wp.actions.map(a => `<li>${a}</li>`).join('')}</ul></div>`;
  }

  // 8) 갈등 해결 & 협상 실전 화법 코치
  function renderLabComm() {
    const saju = state.currentSaju, an = state.currentAnalysis;
    if (!saju || !an) return;
    const cm = I.buildCommunicationCoach(saju, an, $('selCommScenario').value);
    $('labCommOut').innerHTML = `
      <div style="margin-bottom:10px;"><span class="pill pill-accent">${cm.myStyleNote}</span></div>
      <div class="script-card bad"><b>❌ 내 사주에서 무심코 나오는 마이너스 화법 (피할 표현)</b><div style="margin-top:4px;">${cm.minus}</div></div>
      ${cm.scripts.map((sc, idx) => `<div class="script-card"><b>✅ 바로 써먹는 실전 멘트 ${idx + 1}</b><div style="margin-top:4px;">${sc}</div></div>`).join('')}
      <div class="advice-box"><div class="advice-title">➜ 대화·협상 승률을 높이는 태도 포인트</div><p style="margin:0;font-size:13.5px;">${cm.tip}</p></div>`;
  }

  // 9) 성공 아키타입 매칭 & 분기점 벤치마크
  function renderLabArchetype() {
    const saju = state.currentSaju, an = state.currentAnalysis;
    if (!saju || !an) return;
    const ar = I.matchSuccessArchetype(saju, an);
    const p = ar.primary;
    $('labArchetypeOut').innerHTML = `
      <div class="score-hero">
        <div class="score-circle"><span class="sc-num">${p.matchPct}%</span><span class="sc-sub">일치도</span></div>
        <div style="flex:1;min-width:220px;">
          <div style="font-size:16px;font-weight:800;margin-bottom:4px;">1순위 성공 아키타입: ${p.name}</div>
          <div style="font-size:13.5px;color:var(--accent);font-weight:600;">${p.tagline}</div>
          <div style="font-size:12px;color:var(--text-muted);margin-top:4px;">보조 2순위: <b>${ar.secondary.name} (${ar.secondary.matchPct}%)</b></div>
        </div>
      </div>
      <div class="two-col-eq" style="margin-bottom:12px;">
        <div class="mini-box" style="margin:0;"><h4>🏆 이 유형의 대표 성공 공식</h4><p style="color:var(--text);">${p.formula}</p></div>
        <div class="mini-box" style="margin:0;background:var(--warn-bg);border-color:var(--fire-bd);"><h4>⚠ 반드시 피할 실패 패턴(반면교사)</h4><p style="color:var(--text);">${p.antiPattern}</p></div>
      </div>
      <div class="advice-box" style="margin-bottom:12px;"><div class="advice-title">➜ 20~50대 생애 성장 분기점 벤치마크</div><p style="margin:0;font-size:13.5px;line-height:1.65;">${p.milestones}</p></div>
      <div style="font-size:13px;font-weight:700;margin-bottom:7px;">전체 6대 아키타입 적합도 비교</div>
      ${ar.all.map(a => `<div class="stat-row" style="grid-template-columns:180px 1fr 48px;"><span style="font-weight:600;">${a.name}</span><div class="el-track"><div class="el-fill" style="width:${a.matchPct}%;background:var(--accent);"></div></div><span style="text-align:right;font-weight:700;">${a.matchPct}%</span></div>`).join('')}`;
  }

  // 10) 분기별(Q1~Q4) 1년 OKR 자동 설계기
  function loadCustomOkr() { try { return JSON.parse(localStorage.getItem(CUSTOM_OKR_KEY) || '[]'); } catch { return []; } }
  function saveCustomOkr(arr) { localStorage.setItem(CUSTOM_OKR_KEY, JSON.stringify(arr)); }
  function addCustomOkrItem() {
    const val = $('inpCustomOkr').value.trim();
    if (!val) return;
    const arr = loadCustomOkr();
    arr.push({ id: Date.now().toString(36), year: state.okrYear, text: val, done: false });
    saveCustomOkr(arr);
    $('inpCustomOkr').value = '';
    renderLabOkr();
  }
  function renderLabOkr() {
    const saju = state.currentSaju, an = state.currentAnalysis;
    if (!saju || !an) return;
    const okr = I.buildYearlyOKR(saju, an, state.okrYear);
    state.lastOkrMarkdown = okr.markdown;
    const customList = loadCustomOkr().filter(x => x.year === state.okrYear);

    $('labOkrOut').innerHTML = `
      <div class="two-col-eq" style="margin-bottom:14px;">
        ${okr.quarters.map(q => `
          <div class="mini-box" style="margin:0;${q.avgScore >= 72 ? 'border-color:var(--wood-bd);background:var(--good-bg);' : ''}">
            <h4>${q.q} <span class="pill pill-accent">${q.mode} · 평균 ${q.avgScore}점</span></h4>
            <p style="color:var(--text);font-weight:600;margin-bottom:6px;">목표(O): ${q.objective}</p>
            <ul class="advice-list" style="font-size:12.5px;">${q.krs.map(k => `<li>${k}</li>`).join('')}</ul>
          </div>`).join('')}
      </div>
      <div style="font-size:13.5px;font-weight:700;color:var(--accent);margin-bottom:7px;">내가 추가한 ${state.okrYear}년 개인 목표 (자동 저장)</div>
      <div class="check-list">
        ${customList.length ? customList.map(c => `
          <div class="check-item ${c.done ? 'checked' : ''}" style="justify-content:space-between;">
            <label style="display:flex;gap:8px;align-items:center;cursor:pointer;flex:1;"><input type="checkbox" data-okr-chk="${c.id}" ${c.done ? 'checked' : ''} /><span>${escapeHtml(c.text)}</span></label>
            <button class="btn btn-sm" type="button" data-okr-del="${c.id}">삭제</button>
          </div>`).join('') : '<p class="card-subtitle" style="margin:0;">위 입력창에 올해 꼭 이루고 싶은 개인 목표를 추가해 보세요.</p>'}
      </div>`;

    document.querySelectorAll('[data-okr-chk]').forEach(cb => cb.addEventListener('change', () => {
      const arr = loadCustomOkr();
      const it = arr.find(x => x.id === cb.dataset.okrChk);
      if (it) it.done = cb.checked;
      saveCustomOkr(arr); renderLabOkr();
    }));
    document.querySelectorAll('[data-okr-del]').forEach(btn => btn.addEventListener('click', () => {
      saveCustomOkr(loadCustomOkr().filter(x => x.id !== btn.dataset.okrDel)); renderLabOkr();
    }));
  }
  function copyOkrMarkdown() { if (state.lastOkrMarkdown) copyTextHelper(state.lastOkrMarkdown, '1년 OKR 전략 마크다운이 복사되었습니다! 노션·메모장에 바로 붙여넣으세요.'); }

  // =========================================================================
  // 저장함 & 자체 검증 모달
  // =========================================================================
  function loadProfiles() { try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch { return []; } }
  function persistProfiles(list) { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); }
  function saveCurrentProfile() {
    if (!state.currentSaju) return;
    const inp = getFormInput(), list = loadProfiles();
    list.unshift({ id: Date.now().toString(36), savedAt: new Date().toISOString().slice(0, 16).replace('T', ' '), eightChars: state.currentSaju.eightChars.hanja, input: inp });
    persistProfiles(list.slice(0, 100));
    refreshCompatSavedDropdown();
    alert(`'${inp.name}' 사주가 저장함에 보관되었습니다.`);
  }
  function renderSavedList() {
    const list = loadProfiles();
    if (!list.length) { $('savedList').innerHTML = '<p style="color:var(--text-muted);text-align:center;padding:24px 0;">저장된 사주가 없습니다.</p>'; return; }
    $('savedList').innerHTML = list.map(item => `
      <div class="saved-row">
        <div>
          <div style="font-weight:700;">${escapeHtml(item.input.name)} <span class="hanja" style="color:var(--accent);margin-left:6px;">${item.eightChars}</span></div>
          <div style="font-size:12px;color:var(--text-muted);">${item.input.calendarType === 'lunar' ? '음력' : '양력'} ${item.input.year}.${pad2(item.input.month)}.${pad2(item.input.day)}${item.input.isLeapMonth ? '(윤)' : ''} ${item.input.timeUnknown ? '시각미상' : pad2(item.input.hour) + ':' + pad2(item.input.minute)} · ${item.input.gender === 'M' ? '남' : '여'}</div>
        </div>
        <div style="display:flex;gap:6px;"><button class="btn btn-sm btn-primary" data-load-id="${item.id}">불러오기</button><button class="btn btn-sm" data-del-id="${item.id}">삭제</button></div>
      </div>`).join('');
    document.querySelectorAll('[data-load-id]').forEach(btn => btn.addEventListener('click', () => {
      const found = loadProfiles().find(x => x.id === btn.dataset.loadId);
      if (!found) return;
      const p = found.input;
      $('inpName').value = p.name; state.calendarType = p.calendarType;
      document.querySelectorAll('[data-cal]').forEach(b => b.classList.toggle('active', b.dataset.cal === p.calendarType));
      $('leapWrap').style.display = p.calendarType === 'lunar' ? 'inline-flex' : 'none'; $('chkLeap').checked = Boolean(p.isLeapMonth);
      $('inpYear').value = p.year; $('inpMonth').value = p.month; $('inpDay').value = p.day; $('inpHour').value = p.hour; $('inpMinute').value = p.minute;
      $('chkTimeUnknown').checked = Boolean(p.timeUnknown); $('inpHour').disabled = Boolean(p.timeUnknown); $('inpMinute').disabled = Boolean(p.timeUnknown);
      state.gender = p.gender; document.querySelectorAll('[data-gender]').forEach(b => b.classList.toggle('active', b.dataset.gender === p.gender));
      $('inpCity').value = p.cityOrLon || 'seoul'; $('selCorrection').value = p.timeCorrection || 'longitude';
      $('selJasi').value = p.jasiMode || 'jojasi'; $('selStage').value = p.stageMode || 'classic';
      updateLeapHint(); runAnalysisFromForm(); closeModal('modalSaved');
    }));
    document.querySelectorAll('[data-del-id]').forEach(btn => btn.addEventListener('click', () => {
      persistProfiles(loadProfiles().filter(x => x.id !== btn.dataset.delId)); renderSavedList(); refreshCompatSavedDropdown();
    }));
  }
  function exportProfilesJson() {
    const blob = new Blob([JSON.stringify(loadProfiles(), null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `saju-profiles-${new Date().toISOString().slice(0,10)}.json`; a.click(); URL.revokeObjectURL(a.href);
  }
  function importProfilesJson(e) {
    const file = e.target.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const arr = JSON.parse(reader.result); if (!Array.isArray(arr)) throw new Error('배열 JSON 형식이 아닙니다.');
        persistProfiles([...arr, ...loadProfiles()].slice(0, 200)); renderSavedList(); refreshCompatSavedDropdown();
        alert(`${arr.length}건의 사주를 불러왔습니다.`);
      } catch (err) { alert('가져오기 실패: ' + err.message); }
    };
    reader.readAsText(file); e.target.value = '';
  }

  function runInBrowserGoldenTests() {
    const lines = []; let pass = 0, fail = 0;
    const check = (name, cond, detail = '') => { if (cond) { pass++; lines.push(`[PASS] ${name}${detail ? ' — ' + detail : ''}`); } else { fail++; lines.push(`[FAIL] ${name}${detail ? ' — ' + detail : ''}`); } };
    const minDiff = (a, b) => (M.gregorianToJD(a.year, a.month, a.day, a.hour, a.minute, a.second || 0) - M.gregorianToJD(b.year, b.month, b.day, b.hour, b.minute, 0)) * 1440;
    lines.push('=== 1. KASI 공식 입춘 절입시각 (±1분 이내) ===');
    [[1955,2,4,22,48,'UTC+8:30'],[1988,2,4,23,43,'UTC+9'],[1990,2,4,11,14,'UTC+9'],[2000,2,4,21,40,'UTC+9'],[2024,2,4,17,27,'UTC+9'],[2025,2,3,23,10,'UTC+9'],[2026,2,4,5,2,'UTC+9']].forEach(([y,mo,d,h,mi,nt]) => {
      const lc = M.getYearSolarTerms(y).find(t => t.lon === 315);
      const diff = minDiff(lc.kst, { year: y, month: mo, day: d, hour: h, minute: mi });
      check(`${y}년 입춘 (${nt})`, Math.abs(diff) <= 1.0, `오차 ${diff.toFixed(2)}분`);
    });
    lines.push('\n=== 2. KASI 공식 음력 윤달 일치 ===');
    [[1987,6,[1987,7,26]],[1995,8,[1995,9,25]],[2001,4,[2001,5,23]],[2020,4,[2020,5,23]],[2023,2,[2023,3,22]],[2025,6,[2025,7,25]]].forEach(([ly,lm,s]) => {
      const got = M.lunarToSolar(ly, lm, 1, true);
      check(`${ly}년 윤${lm}월 초하루`, got.year === s[0] && got.month === s[1] && got.day === s[2], `${got.year}-${got.month}-${got.day}`);
    });
    lines.push('\n=== 3. 경계값 · 6대 조언 · 15종 확장 기능 무결성 ===');
    const d88 = M.calculateSaju({ year:1988, month:7, day:15, hour:0, minute:15, gender:'M', cityOrLon:'seoul', timeCorrection:'longitude' });
    check('1988 서머타임 자동 보정', d88.timeMeta.isDST && d88.timeMeta.adjustedSolarTime.day === 14 && d88.pillars.hour.branch.hanja === '亥', d88.eightChars.hanja);
    const an = R.analyzeSaju(d88);
    check('8개 챕터(결혼·자녀 포함) 조언 24건 완비', an.report.length === 8 && an.report.every(sec => sec.advice.length === 3));
    const mv = I.buildMultiverse12Hours(d88);
    const fm = I.analyzeMarriageAndChildren(d88, an, 2026);
    check('결혼·자녀운 및 10종 혁신 기능 정상 동작', mv.list.length === 12 && fm.timeline10y.length === 10 && fm.bestMarriageYears.length === 3, `결혼TOP=${fm.bestMarriageYears[0].year}년 · 자녀TOP=${fm.bestChildrenYears[0].year}년`);
    $('testSummary').innerHTML = `<span class="pill ${fail === 0 ? 'pill-good' : 'pill-warn'}">실시간 검증 완료: PASS ${pass} / FAIL ${fail}</span>`;
    $('testLog').textContent = lines.join('\n');
  }

  function openModal(id) { $(id).classList.add('open'); }
  function closeModal(id) { $(id).classList.remove('open'); }
  document.addEventListener('DOMContentLoaded', init);
})();
