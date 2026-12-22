/**
 * Builds standalone zero-dependency offline `saju.html`, `index.html`, and `dist/index.html`
 */
const fs = require('fs');
const path = require('path');

const root = __dirname;
const css = fs.readFileSync(path.join(root, 'ui', 'styles.css'), 'utf8');
const lutJs = fs.readFileSync(path.join(root, 'engine', 'kasi-lut.js'), 'utf8');
const manseJs = fs.readFileSync(path.join(root, 'engine', 'manse.js'), 'utf8');
const myeongriJs = fs.readFileSync(path.join(root, 'engine', 'myeongri.js'), 'utf8');
const extrasJs = fs.readFileSync(path.join(root, 'engine', 'extras.js'), 'utf8');
const innovJs = fs.readFileSync(path.join(root, 'engine', 'innovations.js'), 'utf8');
const appJs = fs.readFileSync(path.join(root, 'ui', 'app.js'), 'utf8');

const html = `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>정밀 한국 사주 스튜디오 · 실전 인생 가이드 (KASI 1900–2050)</title>
  <style>
${css}
  </style>
</head>
<body>
  <header class="app-header">
    <div class="header-inner">
      <div class="brand" id="brandHome" title="대시보드 홈으로 이동">
        <div class="brand-mark hanja">命</div>
        <div>
          <h1>정밀 한국 사주 스튜디오</h1>
          <p>KASI 1900–2050 천문역법 · 실전 인생 가이드 &amp; 15종 전략 툴킷</p>
        </div>
      </div>
      <div class="header-actions">
        <button class="btn" id="btnToggleJargon" type="button">🔎 명리 근거</button>
        <button class="btn" id="btnSaveProfile" type="button">★ 저장</button>
        <button class="btn" id="btnOpenSaved" type="button">📂 저장함</button>
        <button class="btn" id="btnRunTests" type="button">✓ 정확도 검증</button>
        <button class="btn" id="btnOpenDocs" type="button">ⓘ 기준 안내</button>
        <button class="btn" id="btnPrint" type="button">🖨 인쇄</button>
        <button class="btn" id="btnTheme" type="button">☾ 다크</button>
      </div>
    </div>

    <nav class="nav-bar no-print">
      <div class="nav-inner">
        <div class="nav-pills">
          <button class="nav-pill active" type="button" data-nav="home">🏠 한눈에 대시보드</button>
          <button class="nav-pill" type="button" data-nav="core">🀄 원국·에너지</button>
          <button class="nav-pill" type="button" data-nav="family">💍 결혼·자녀운</button>
          <button class="nav-pill" type="button" data-nav="luck">📈 대운·세운·월운</button>
          <button class="nav-pill" type="button" data-nav="report">📖 8대 실전 가이드</button>
          <button class="nav-pill" type="button" data-nav="toolkit">🧰 실전 툴킷 <span class="nav-badge">5</span></button>
          <button class="nav-pill" type="button" data-nav="lab">🚀 혁신 연구소 <span class="nav-badge">10</span></button>
        </div>
        <button class="btn btn-sm" id="btnViewAll" type="button">📜 전체 펼치기</button>
      </div>
    </nav>
  </header>

  <main class="container">
    <!-- 상단 프로필 요약 & 접이식 생년월일 입력 패널 -->
    <section class="profile-bar no-print">
      <div class="profile-info" id="profileSummaryInfo"></div>
      <div style="display:flex;gap:8px;align-items:center;">
        <button class="btn btn-primary" id="btnToggleInput" type="button">✎ 생년월일 변경</button>
      </div>

      <div class="input-drawer" id="inputDrawer" style="width:100%;">
        <div class="input-grid">
          <div class="field">
            <label for="inpName">이름 / 별칭</label>
            <input id="inpName" type="text" placeholder="예: 홍길동" />
          </div>
          <div class="field">
            <label>성별</label>
            <div class="segmented">
              <button type="button" data-gender="M" class="active">남성</button>
              <button type="button" data-gender="F">여성</button>
            </div>
          </div>
          <div class="field">
            <label>달력</label>
            <div class="segmented">
              <button type="button" data-cal="solar" class="active">양력</button>
              <button type="button" data-cal="lunar">음력</button>
            </div>
          </div>
          <div class="field">
            <label for="inpYear">출생 연도 (1900~2050)</label>
            <input id="inpYear" type="number" min="1900" max="2050" value="1992" />
          </div>
          <div class="field">
            <label for="inpMonth">월</label>
            <input id="inpMonth" type="number" min="1" max="12" value="10" />
          </div>
          <div class="field">
            <label for="inpDay">일</label>
            <input id="inpDay" type="number" min="1" max="31" value="15" />
          </div>
          <div class="field">
            <label for="inpHour">시 (0~23)</label>
            <input id="inpHour" type="number" min="0" max="23" value="14" />
          </div>
          <div class="field">
            <label for="inpMinute">분 (0~59)</label>
            <input id="inpMinute" type="number" min="0" max="59" value="20" />
          </div>
        </div>

        <div class="inline-checks">
          <label id="leapWrap" style="display:none;">
            <input type="checkbox" id="chkLeap" /> 윤달(閏月) <span id="leapHint" style="color:var(--accent);font-weight:600;"></span>
          </label>
          <label><input type="checkbox" id="chkTimeUnknown" /> 출생 시각 모름 (6글자 기준 분석)</label>
        </div>

        <div class="advanced-bar">
          <div class="field"><label for="inpCity">출생 지역 (태양시 맞춤)</label><select id="inpCity"></select></div>
          <div class="field">
            <label for="selCorrection">시간 보정 방식</label>
            <select id="selCorrection">
              <option value="longitude" selected>한국 표준 보정 (경도·서머타임 자동)</option>
              <option value="true_solar">천문 진태양시 (경도+균시차 포함)</option>
              <option value="standard_dst">표준시 + 서머타임만 보정</option>
              <option value="none">입력 시각 그대로</option>
            </select>
          </div>
          <div class="field">
            <label for="selJasi">밤 11시~자정 출생 기준</label>
            <select id="selJasi">
              <option value="jojasi" selected>다음 날로 계산 (한국 표준)</option>
              <option value="yajasi">당일로 유지 (야자시)</option>
            </select>
          </div>
          <div class="field">
            <label for="selStage">세부 에너지 계산 방식</label>
            <select id="selStage">
              <option value="classic" selected>정통 방식 (권장)</option>
              <option value="same">간편 동일 방식</option>
            </select>
          </div>
        </div>

        <div class="preset-bar">
          <div class="presets">
            <span class="card-subtitle">빠른 예시:</span>
            <button class="btn btn-sm" type="button" data-preset="modern">1992 서울</button>
            <button class="btn btn-sm" type="button" data-preset="dst88">1988 서머타임</button>
            <button class="btn btn-sm" type="button" data-preset="kst55">1955 표준시 변경기</button>
            <button class="btn btn-sm" type="button" data-preset="leap23">2023 음력 윤2월</button>
          </div>
          <button class="btn btn-primary" id="btnAnalyze" type="button" style="padding:9px 22px;font-size:14px;">분석 적용하기</button>
        </div>
        <div class="error-banner" id="errorBanner"></div>
      </div>
    </section>

    <!-- ==================== VIEW 1: 한눈에 대시보드 허브 ==================== -->
    <section class="view-section active" id="view-home">
      <div>
        <div class="bento-group-title">📌 핵심 사주 분석 (5대 영역) — 원하는 패널을 클릭하면 바로 이동합니다</div>
        <div class="bento-grid-5" id="bentoCore"></div>
      </div>
      <div>
        <div class="bento-group-title">🧰 실전 사주 툴킷 (5종) — 클릭하여 바로 실행</div>
        <div class="bento-grid-5" id="bentoToolkit"></div>
      </div>
      <div>
        <div class="bento-group-title">🚀 혁신 전략 연구소 (신규 10종) — 클릭하여 원하는 연구 도구로 즉시 이동</div>
        <div class="bento-grid-5" id="bentoLab"></div>
      </div>
    </section>

    <!-- ==================== VIEW 2: 원국 · 에너지 · 강점 · 매력 ==================== -->
    <section class="view-section" id="view-core">
      <div class="section-bar no-print">
        <h2>🀄 내 사주 8글자 · 에너지 밸런스 · 강점 스타일</h2>
        <button class="btn btn-sm btn-soft" type="button" data-back-home>← 대시보드로</button>
      </div>
      <div class="audit-strip" id="auditStrip"></div>

      <section class="card">
        <div class="card-title"><span>내 사주 8글자 한눈에 보기</span><span class="card-subtitle" id="gongmangNote"></span></div>
        <div class="pillars-grid" id="pillarsGrid"></div>
      </section>

      <div class="two-col" id="cardStrength">
        <section class="card">
          <div class="card-title"><span>내 에너지 균형표 (5가지 기운 &amp; 강도)</span><span class="card-subtitle">계절·뿌리 가중 실제 비중</span></div>
          <div id="elementPanel"></div>
        </section>
        <section class="card">
          <div class="card-title"><span>내 강점 스타일 &amp; 나에게 힘이 되는 기운</span><span class="card-subtitle">채울 때 운과 컨디션이 살아나는 방향</span></div>
          <div id="yongsinPanel"></div>
        </section>
      </div>

      <section class="card">
        <div class="card-title"><span>사주 속 시너지 · 주의 포인트 &amp; 타고난 특별한 매력</span><span class="card-subtitle">일·관계·변화에서 자주 나타나는 핵심 특징</span></div>
        <div class="rel-card-list" id="interactionsWrap"></div>
        <div class="shinsal-list" id="shinsalWrap"></div>
      </section>
    </section>

    <!-- ==================== VIEW 2.5: 결혼운 · 자녀운 심층 분석 ==================== -->
    <section class="view-section" id="view-family">
      <div class="section-bar no-print">
        <h2>💍 결혼운 · 배우자 인연 · 자녀운 심층 분석</h2>
        <button class="btn btn-sm btn-soft" type="button" data-back-home>← 대시보드로</button>
      </div>
      <section class="card">
        <div class="card-title">
          <span>결혼 적기 · 배우자상 · 향후 10년 자녀/경사 타이밍</span>
          <div class="no-print" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <label for="selFamilyBaseYear" style="font-size:12.5px;font-weight:700;color:var(--text-muted);">10년 기준 연도:</label>
            <select id="selFamilyBaseYear" style="padding:5px 9px;border-radius:8px;border:1px solid var(--border-strong);background:var(--surface-alt);color:var(--text);font-size:12.5px;">
              <option value="2025">2025~2034년</option>
              <option value="2026" selected>2026~2035년</option>
              <option value="2027">2027~2036년</option>
              <option value="2030">2030~2039년</option>
            </select>
            <button class="btn btn-sm btn-primary" id="btnFamilyToCompat" type="button">🤝 상대와 궁합 바로 보기</button>
          </div>
        </div>
        <div id="familyContent"></div>
      </section>
    </section>

    <!-- ==================== VIEW 3: 대운 · 세운 · 월운 ==================== -->
    <section class="view-section" id="view-luck">
      <div class="section-bar no-print">
        <h2>📈 10년 큰 흐름 · 올해 운세 · 월별 실전 타이밍</h2>
        <button class="btn btn-sm btn-soft" type="button" data-back-home>← 대시보드로</button>
      </div>
      <section class="card">
        <div class="card-title"><span>시기별 운세 타임라인 (클릭하여 연동 분석)</span><span class="card-subtitle" id="daeunMeta"></span></div>
        <div style="font-size:12px;font-weight:700;color:var(--text-muted);margin-bottom:6px;">10년 단위 큰 흐름 (클릭하면 해당 10년의 연도별 운세를 봅니다)</div>
        <div class="luck-strip" id="daeunStrip"></div>
        <div style="font-size:12px;font-weight:700;color:var(--text-muted);margin:12px 0 6px;">연도별 운세 (클릭하면 그해 월별 흐름과 행동 전략이 바뀝니다)</div>
        <div class="luck-strip" id="seunStrip"></div>
        <div style="font-size:12px;font-weight:700;color:var(--text-muted);margin:12px 0 6px;" id="wolunTitle">월별 흐름</div>
        <div class="luck-strip wolun" id="wolunStrip"></div>
        <div class="luck-detail" id="luckDetail"></div>
      </section>
    </section>

    <!-- ==================== VIEW 4: 8대 영역 실전 가이드 ==================== -->
    <section class="view-section" id="view-report">
      <div class="section-bar no-print">
        <h2>📖 8대 영역 실전 사주 가이드 &amp; 앞으로의 행동 전략 (결혼·자녀운 포함)</h2>
        <button class="btn btn-sm btn-soft" type="button" data-back-home>← 대시보드로</button>
      </div>
      <section class="card">
        <div class="chapter-jump no-print" id="chapterJumpBar"></div>
        <div class="report-grid" id="reportGrid"></div>
      </section>
    </section>

    <!-- ==================== VIEW 5: 실전 툴킷 (기존 5종) ==================== -->
    <section class="view-section" id="view-toolkit">
      <div class="section-bar no-print">
        <h2>🧰 실전 사주 툴킷 (5종)</h2>
        <button class="btn btn-sm btn-soft" type="button" data-back-home>← 대시보드로</button>
      </div>
      <section class="card">
        <div class="tab-bar no-print">
          <button class="tab-btn active" type="button" data-extra-tab="compat">🤝 두 사람 궁합</button>
          <button class="tab-btn" type="button" data-extra-tab="planner">📅 올해 12개월 &amp; 체크리스트</button>
          <button class="tab-btn" type="button" data-extra-tab="daily">☀️ 오늘 일진 &amp; 14일 길일</button>
          <button class="tab-btn" type="button" data-extra-tab="char">🧬 사주 캐릭터 &amp; 능력치</button>
          <button class="tab-btn" type="button" data-extra-tab="life">🧭 인생 100년 운세 곡선</button>
        </div>

        <div class="tab-pane active" id="pane-compat">
          <div class="compat-form no-print">
            <div class="field"><label for="compName">상대방 이름</label><input id="compName" type="text" value="상대방 예시" /></div>
            <div class="field"><label for="compRelation">관계 유형</label><select id="compRelation"><option value="lover" selected>연인 · 배우자</option><option value="business">동업 · 직장 동료</option><option value="family">가족 · 친구</option></select></div>
            <div class="field"><label for="compGender">상대 성별</label><select id="compGender"><option value="F" selected>여성</option><option value="M">남성</option></select></div>
            <div class="field"><label for="compCal">달력</label><select id="compCal"><option value="solar" selected>양력</option><option value="lunar">음력</option></select></div>
            <div class="field"><label for="compYear">출생 연도</label><input id="compYear" type="number" min="1900" max="2050" value="1994" /></div>
            <div class="field"><label for="compMonth">월</label><input id="compMonth" type="number" min="1" max="12" value="5" /></div>
            <div class="field"><label for="compDay">일</label><input id="compDay" type="number" min="1" max="31" value="12" /></div>
            <div class="field"><label for="compHour">시 (모르면 비움)</label><input id="compHour" type="number" min="0" max="23" placeholder="모름" value="10" /></div>
            <div class="field" style="grid-column:span 2;"><label for="selCompatSaved">저장함 빠른 불러오기</label><select id="selCompatSaved"><option value="">저장함에서 상대 불러오기 (선택)</option></select></div>
            <div class="field" style="grid-column:span 2;"><button class="btn btn-primary" id="btnCalcCompat" type="button" style="justify-content:center;padding:9px;">두 사람 궁합 분석하기</button></div>
          </div>
          <div id="compatOutput"></div>
        </div>

        <div class="tab-pane" id="pane-planner">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
            <div style="display:flex;align-items:center;gap:8px;">
              <label for="selPlannerYear" style="font-size:13px;font-weight:700;">대상 연도:</label>
              <select id="selPlannerYear" style="padding:6px 10px;border-radius:8px;border:1px solid var(--border-strong);background:var(--surface-alt);color:var(--text);">
                <option value="2025">2025년</option><option value="2026" selected>2026년</option><option value="2027">2027년</option><option value="2028">2028년</option>
              </select>
            </div>
            <div id="plannerSummary" style="display:flex;gap:7px;flex-wrap:wrap;"></div>
          </div>
          <div class="planner-grid" id="plannerGrid"></div>
          <div style="font-size:14px;font-weight:700;color:var(--accent);margin-bottom:8px;">✓ 나만의 올해 핵심 실행 체크리스트 (자동 저장)</div>
          <div class="check-list" id="plannerChecklist"></div>
        </div>

        <div class="tab-pane" id="pane-daily">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
            <label for="inpDailyDate" style="font-size:13px;font-weight:700;">확인할 날짜:</label>
            <input id="inpDailyDate" type="date" style="padding:7px 10px;border-radius:8px;border:1px solid var(--border-strong);background:var(--surface-alt);color:var(--text);" />
            <button class="btn btn-sm" id="btnTodayDate" type="button">오늘로 맞추기</button>
          </div>
          <div id="dailyOutput"></div>
        </div>

        <div class="tab-pane" id="pane-char">
          <div style="display:flex;justify-content:flex-end;margin-bottom:10px;" class="no-print">
            <button class="btn btn-sm btn-primary" id="btnCopyChar" type="button">📋 캐릭터 요약 복사하기</button>
          </div>
          <div id="charOutput"></div>
        </div>

        <div class="tab-pane" id="pane-life"><div id="lifeCurveOutput"></div></div>
      </section>
    </section>

    <!-- ==================== VIEW 6: 혁신 전략 연구소 (신규 10종) ==================== -->
    <section class="view-section" id="view-lab">
      <div class="section-bar no-print">
        <h2>🚀 혁신 전략 연구소 (신규 10가지 특화 기능)</h2>
        <button class="btn btn-sm btn-soft" type="button" data-back-home>← 대시보드로</button>
      </div>
      <section class="card">
        <div class="tab-bar no-print">
          <button class="tab-btn active" type="button" data-lab-tab="decision">⚖️ 1. 결정 타이밍</button>
          <button class="tab-btn" type="button" data-lab-tab="multiverse">🔀 2. 12시진 멀티버스</button>
          <button class="tab-btn" type="button" data-lab-tab="group">👥 3. 팀·가족 매트릭스</button>
          <button class="tab-btn" type="button" data-lab-tab="clock">⏳ 4. 24시간 집중표</button>
          <button class="tab-btn" type="button" data-lab-tab="compass">🧭 5. 길방위 나침반</button>
          <button class="tab-btn" type="button" data-lab-tab="burnout">🧪 6. 번아웃 경보</button>
          <button class="tab-btn" type="button" data-lab-tab="portfolio">💰 7. 자산배분 랩</button>
          <button class="tab-btn" type="button" data-lab-tab="comm">🗣️ 8. 협상 화법 코치</button>
          <button class="tab-btn" type="button" data-lab-tab="archetype">🎯 9. 성공 아키타입</button>
          <button class="tab-btn" type="button" data-lab-tab="okr">🎲 10. 1년 OKR 설계</button>
        </div>

        <!-- 1. 중요 결정 타이밍 시뮬레이터 -->
        <div class="lab-pane active" id="lab-decision">
          <div class="compat-form no-print" style="grid-template-columns:repeat(3,minmax(0,1fr));">
            <div class="field"><label for="selDecisionType">고민 중인 중요 결정</label>
              <select id="selDecisionType">
                <option value="job">이직 · 승진 도전</option><option value="startup">창업 · 사업 시작</option>
                <option value="contract">부동산 · 큰 계약</option><option value="marriage">결혼 · 동거 결정</option>
                <option value="exam">시험 · 자격증 도전</option><option value="move">이사 · 해외 이동</option>
              </select>
            </div>
            <div class="field"><label for="selDecisionHorizon">탐색 기간</label>
              <select id="selDecisionHorizon"><option value="12m" selected>선택 연도 12개월</option><option value="5y">향후 5년 장기 흐름</option></select>
            </div>
            <div class="field"><label for="selDecisionYear">기준 연도</label>
              <select id="selDecisionYear"><option value="2026" selected>2026년</option><option value="2027">2027년</option><option value="2028">2028년</option></select>
            </div>
          </div>
          <div id="labDecisionOut"></div>
        </div>

        <!-- 2. 멀티버스 12시진 비교기 -->
        <div class="lab-pane" id="lab-multiverse"><div id="labMultiverseOut"></div></div>

        <!-- 3. 다인 팀·가족 케미 매트릭스 -->
        <div class="lab-pane" id="lab-group">
          <div class="mini-box no-print">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
              <div style="display:flex;align-items:center;gap:8px;">
                <label for="selGroupType" style="font-size:13px;font-weight:700;">그룹 성격:</label>
                <select id="selGroupType" style="padding:5px 9px;border-radius:8px;border:1px solid var(--border-strong);background:var(--surface);color:var(--text);">
                  <option value="team" selected>프로젝트 팀 · 창업 · 직장</option><option value="family">가족 · 친구 모임</option>
                </select>
              </div>
              <div style="display:flex;gap:6px;">
                <button class="btn btn-sm" id="btnAddMember" type="button">+ 멤버 추가 (최대 5인)</button>
                <button class="btn btn-sm btn-primary" id="btnCalcGroup" type="button">그룹 케미 분석</button>
              </div>
            </div>
            <div style="font-size:11.5px;color:var(--text-muted);margin-bottom:6px;">※ 현재 입력된 본인은 자동 포함됩니다. 아래 함께할 멤버(이름 · 성별 · 연 · 월 · 일 · 시)를 수정하세요.</div>
            <div id="groupMembersEditor"></div>
          </div>
          <div id="labGroupOut"></div>
        </div>

        <!-- 4. 24시간 집중 시간표 -->
        <div class="lab-pane" id="lab-clock"><div id="labClockOut"></div></div>

        <!-- 5. 길방위 & 공간 나침반 -->
        <div class="lab-pane" id="lab-compass"><div id="labCompassOut"></div></div>

        <!-- 6. 번아웃 경보 -->
        <div class="lab-pane" id="lab-burnout"><div id="labBurnoutOut"></div></div>

        <!-- 7. 자산배분 시뮬레이터 -->
        <div class="lab-pane" id="lab-portfolio"><div id="labPortfolioOut"></div></div>

        <!-- 8. 갈등·협상 화법 코치 -->
        <div class="lab-pane" id="lab-comm">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
            <label for="selCommScenario" style="font-size:13px;font-weight:700;">대화·협상 상황 선택:</label>
            <select id="selCommScenario" style="padding:7px 11px;border-radius:9px;border:1px solid var(--border-strong);background:var(--surface-alt);color:var(--text);">
              <option value="salary" selected>연봉 · 조건 협상</option>
              <option value="work_conflict">상사 · 동료와 의견 충돌</option>
              <option value="lover_fight">연인 · 배우자와 말다툼</option>
              <option value="refusal">무리한 부탁 깔끔하게 거절하기</option>
              <option value="pitch">중요한 영업 · 발표 · 제안</option>
            </select>
          </div>
          <div id="labCommOut"></div>
        </div>

        <!-- 9. 성공 아키타입 -->
        <div class="lab-pane" id="lab-archetype"><div id="labArchetypeOut"></div></div>

        <!-- 10. 1년 OKR 자동 설계기 -->
        <div class="lab-pane" id="lab-okr">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;" class="no-print">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <select id="selOkrYear" style="padding:7px 10px;border-radius:8px;border:1px solid var(--border-strong);background:var(--surface-alt);color:var(--text);">
                <option value="2026" selected>2026년 OKR</option><option value="2027">2027년 OKR</option><option value="2028">2028년 OKR</option>
              </select>
              <input id="inpCustomOkr" type="text" placeholder="올해 내 개인 목표 추가 (예: 자격증 취득)" style="padding:7px 10px;border-radius:8px;border:1px solid var(--border-strong);background:var(--surface-alt);color:var(--text);min-width:220px;" />
              <button class="btn btn-sm" id="btnAddCustomOkr" type="button">+ 목표 추가</button>
            </div>
            <button class="btn btn-sm btn-primary" id="btnCopyOkr" type="button">📋 마크다운 복사 (노션용)</button>
          </div>
          <div id="labOkrOut"></div>
        </div>
      </section>
    </section>
  </main>

  <!-- 모달: 저장함 -->
  <div class="modal-backdrop" id="modalSaved">
    <div class="modal">
      <div class="modal-head">
        <span>사주 저장함 (브라우저 로컬 보관)</span>
        <div style="display:flex;gap:6px;align-items:center;">
          <button class="btn btn-sm" id="btnExportJson" type="button">JSON 내보내기</button>
          <label class="btn btn-sm" style="cursor:pointer;">JSON 가져오기<input type="file" id="inpImportJson" accept=".json" style="display:none;" /></label>
          <button class="btn btn-sm" data-close-modal="modalSaved" type="button">닫기</button>
        </div>
      </div>
      <div class="modal-body" id="savedList"></div>
    </div>
  </div>

  <!-- 모달: 자체 검증 테스트 -->
  <div class="modal-backdrop" id="modalTests">
    <div class="modal">
      <div class="modal-head"><span>KASI 역법 · 경계값 · 확장 기능 실시간 자체 검증</span><button class="btn btn-sm" data-close-modal="modalTests" type="button">닫기</button></div>
      <div class="modal-body"><div id="testSummary" style="margin-bottom:10px;"></div><div class="test-log" id="testLog"></div></div>
    </div>
  </div>

  <!-- 모달: 기준 안내 -->
  <div class="modal-backdrop" id="modalDocs">
    <div class="modal">
      <div class="modal-head"><span>적용된 천문역법 · 명리 기준 및 한계점 안내</span><button class="btn btn-sm" data-close-modal="modalDocs" type="button">닫기</button></div>
      <div class="modal-body" style="line-height:1.7;">
        <h4 style="margin-top:0;">1. 천문역법 및 만세력 기준</h4>
        <ul>
          <li><b>24절기(1899~2051):</b> VSOP87/JPL 1초 단위 절입시각 내장 (한국천문연구원 KASI 분 단위 발표치와 0분 오차).</li>
          <li><b>음력·윤달(1900~2050):</b> KASI 공식 음양력 55,152일 전수 검증(오차 0일) 테이블 내장.</li>
          <li><b>한국 역사 표준시 &amp; 서머타임:</b> 1954~1961 UTC+8:30 및 서머타임 12개 시행 구간 자동 보정.</li>
        </ul>
        <h4>2. 해석 및 활용 한계 안내</h4>
        <ul>
          <li>모든 6대 가이드, 5종 툴킷, 10종 혁신 연구 도구는 정통 자평명리(격국·억부·조후·형충회합) 계산 결과를 실생활 행동 전략으로 번역한 것입니다.</li>
          <li>상단 <b>🔎 명리 근거</b> 버튼을 누르면 각 해석의 한자·지장간·12운성·십신 근거를 언제든 확인하실 수 있습니다.</li>
          <li>건강·재무·법률 조언은 자기 이해와 의사결정 참고용이며 전문 의료·금융·법률 자문을 대체하지 않습니다.</li>
        </ul>
      </div>
    </div>
  </div>

  <script>${lutJs}</script>
  <script>${manseJs}</script>
  <script>${myeongriJs}</script>
  <script>${extrasJs}</script>
  <script>${innovJs}</script>
  <script>${appJs}</script>
</body>
</html>
`;

const targets = [
  path.join(root, 'saju.html'),
  path.join(root, 'index.html'),
  path.join(root, 'dist', 'index.html')
];
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
for (const p of targets) fs.writeFileSync(p, html, 'utf8');
console.log(`Built standalone offline HTML to saju.html, index.html, dist/index.html (${(html.length / 1024).toFixed(1)} KB)`);
