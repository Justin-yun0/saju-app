/**
 * Builds standalone zero-dependency offline `saju.html` by inlining:
 * - ui/styles.css
 * - engine/kasi-lut.js
 * - engine/manse.js
 * - engine/myeongri.js
 * - ui/app.js
 */
const fs = require('fs');
const path = require('path');

const root = __dirname;
const css = fs.readFileSync(path.join(root, 'ui', 'styles.css'), 'utf8');
const lutJs = fs.readFileSync(path.join(root, 'engine', 'kasi-lut.js'), 'utf8');
const manseJs = fs.readFileSync(path.join(root, 'engine', 'manse.js'), 'utf8');
const myeongriJs = fs.readFileSync(path.join(root, 'engine', 'myeongri.js'), 'utf8');
const extrasJs = fs.readFileSync(path.join(root, 'engine', 'extras.js'), 'utf8');
const appJs = fs.readFileSync(path.join(root, 'ui', 'app.js'), 'utf8');

const html = `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>정통 한국 만세력 · 자평명리 분석기 (KASI 1900–2050)</title>
  <style>
${css}
  </style>
</head>
<body>
  <header class="app-header">
    <div class="header-inner">
      <div class="brand">
        <div class="brand-mark hanja">命</div>
        <div>
          <h1>정밀 한국 사주 · 실전 인생 가이드</h1>
          <p>한국천문연구원(KASI) 역법 정확도 + 쉬운 실용 해설 · 100% 오프라인 단일 HTML</p>
        </div>
      </div>
      <div class="header-actions">
        <button class="btn" id="btnToggleJargon" type="button">🔎 명리 근거 보기</button>
        <button class="btn" id="btnSaveProfile" type="button">★ 사주 저장</button>
        <button class="btn" id="btnOpenSaved" type="button">📂 저장함</button>
        <button class="btn" id="btnRunTests" type="button">✓ 정확도 검증</button>
        <button class="btn" id="btnOpenDocs" type="button">ⓘ 기준 안내</button>
        <button class="btn" id="btnPrint" type="button">🖨 인쇄/PDF</button>
        <button class="btn" id="btnTheme" type="button">☾ 다크</button>
      </div>
    </div>
  </header>

  <main class="container">
    <!-- 1. 입력 패널 -->
    <section class="card no-print">
      <div class="card-title">
        <span>생년월일시 및 역법 조건 입력</span>
        <span class="card-subtitle">지원 범위: 1900년 ~ 2050년 (양력·음력·윤달 상호 변환)</span>
      </div>

      <div class="input-grid">
        <div class="field">
          <label for="inpName">이름 / 별칭</label>
          <input id="inpName" type="text" placeholder="예: 홍길동" />
        </div>
        <div class="field">
          <label>성별</label>
          <div class="segmented">
            <button type="button" data-gender="M" class="active">남성 (乾)</button>
            <button type="button" data-gender="F">여성 (坤)</button>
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
        <label>
          <input type="checkbox" id="chkTimeUnknown" /> 출생 시각 모름 (삼주 6글자 분석)
        </label>
      </div>

      <div class="advanced-bar">
        <div class="field">
          <label for="inpCity">출생 지역 (태양시 자동 맞춤)</label>
          <select id="inpCity"></select>
        </div>
        <div class="field">
          <label for="selCorrection">시간 보정 방식</label>
          <select id="selCorrection">
            <option value="longitude" selected>한국 표준 보정 (지역 경도·서머타임 자동)</option>
            <option value="true_solar">천문 진태양시 (경도 + 계절 시차 포함)</option>
            <option value="standard_dst">표준시 + 서머타임만 보정</option>
            <option value="none">입력 시각 그대로 (보정 안 함)</option>
          </select>
        </div>
        <div class="field">
          <label for="selJasi">밤 11시~자정 출생 기준</label>
          <select id="selJasi">
            <option value="jojasi" selected>다음 날로 계산 (한국 표준)</option>
            <option value="yajasi">당일로 유지 (야자시 방식)</option>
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
        <button class="btn btn-primary" id="btnAnalyze" type="button" style="padding:10px 24px;font-size:14.5px;">내 사주 분석하기</button>
      </div>
      <div class="error-banner" id="errorBanner"></div>
    </section>

    <!-- 2. 천문·시간 보정 감사 바 -->
    <section class="audit-strip" id="auditStrip"></section>

    <!-- 3. 사주 원국표 -->
    <section class="card">
      <div class="card-title">
        <span>내 사주 8글자 한눈에 보기</span>
        <span class="card-subtitle" id="gongmangNote"></span>
      </div>
      <div class="pillars-grid" id="pillarsGrid"></div>
    </section>

    <!-- 4. 오행 세력 · 에너지 성향 & 강점 · 도움 기운 -->
    <div class="two-col">
      <section class="card">
        <div class="card-title">
          <span>내 에너지 균형표 (5가지 기운 & 강도)</span>
          <span class="card-subtitle">태어난 계절과 뿌리까지 반영한 실제 비중</span>
        </div>
        <div id="elementPanel"></div>
      </section>

      <section class="card">
        <div class="card-title">
          <span>내 강점 스타일 & 나에게 힘이 되는 기운</span>
          <span class="card-subtitle">어떤 방향을 채울 때 운과 컨디션이 살아나는지</span>
        </div>
        <div id="yongsinPanel"></div>
      </section>
    </div>

    <!-- 5. 시너지·주의 포인트 & 타고난 매력 -->
    <section class="card">
      <div class="card-title">
        <span>사주 속 시너지 · 주의 포인트 & 타고난 특별한 매력</span>
        <span class="card-subtitle">관계·일·이동·변화에서 자주 나타나는 핵심 특징</span>
      </div>
      <div class="rel-card-list" id="interactionsWrap"></div>
      <div class="shinsal-list" id="shinsalWrap"></div>
    </section>

    <!-- 6. 10년 큰 흐름 · 올해 운세 · 월별 타이밍 -->
    <section class="card">
      <div class="card-title">
        <span>10년 큰 흐름 · 올해 운세 · 월별 실전 타이밍</span>
        <span class="card-subtitle" id="daeunMeta"></span>
      </div>
      <div style="font-size:12px;font-weight:700;color:var(--text-muted);margin-bottom:6px;">10년 단위 큰 흐름 (클릭하면 해당 10년의 연도별 운세를 봅니다)</div>
      <div class="luck-strip" id="daeunStrip"></div>

      <div style="font-size:12px;font-weight:700;color:var(--text-muted);margin:12px 0 6px;">연도별 운세 (클릭하면 그해 월별 흐름과 행동 전략이 바뀝니다)</div>
      <div class="luck-strip" id="seunStrip"></div>

      <div style="font-size:12px;font-weight:700;color:var(--text-muted);margin:12px 0 6px;" id="wolunTitle">월별 흐름</div>
      <div class="luck-strip wolun" id="wolunStrip"></div>

      <div class="luck-detail" id="luckDetail"></div>
    </section>

    <!-- 7. 실전 6대 챕터 리포트 & 앞으로의 조언 -->
    <section class="card">
      <div class="card-title">
        <span>6대 영역 실전 사주 가이드 & 앞으로의 행동 전략</span>
        <span class="card-subtitle">어려운 용어를 빼고 각 챕터마다 바로 실행할 조언 3가지를 정리했습니다</span>
      </div>
      <div class="report-grid" id="reportGrid"></div>
    </section>

    <!-- 8. 실전 사주 툴킷 & 흥미 연구소 (5가지 확장 패널) -->
    <section class="card">
      <div class="card-title">
        <span>실전 사주 툴킷 & 흥미 연구소 (5가지 확장 기능)</span>
        <span class="card-subtitle">궁합 · 올해 12개월 체크리스트 · 오늘 일진/길일 · 캐릭터 카드 · 100년 인생 곡선</span>
      </div>

      <div class="tab-bar no-print">
        <button class="tab-btn active" type="button" data-extra-tab="compat">🤝 두 사람 궁합</button>
        <button class="tab-btn" type="button" data-extra-tab="planner">📅 올해 12개월 & 체크리스트</button>
        <button class="tab-btn" type="button" data-extra-tab="daily">☀️ 오늘 일진 & 14일 길일</button>
        <button class="tab-btn" type="button" data-extra-tab="char">🧬 사주 캐릭터 & 능력치</button>
        <button class="tab-btn" type="button" data-extra-tab="life">🧭 인생 100년 운세 곡선</button>
      </div>

      <!-- 탭 1: 두 사람 궁합 -->
      <div class="tab-pane active" id="pane-compat">
        <div class="compat-form no-print">
          <div class="field">
            <label for="compName">상대방 이름</label>
            <input id="compName" type="text" value="상대방 예시" />
          </div>
          <div class="field">
            <label for="compRelation">관계 유형</label>
            <select id="compRelation">
              <option value="lover" selected>연인 · 배우자</option>
              <option value="business">동업 · 직장 동료</option>
              <option value="family">가족 · 친구</option>
            </select>
          </div>
          <div class="field">
            <label for="compGender">상대 성별</label>
            <select id="compGender">
              <option value="F" selected>여성</option>
              <option value="M">남성</option>
            </select>
          </div>
          <div class="field">
            <label for="compCal">달력</label>
            <select id="compCal">
              <option value="solar" selected>양력</option>
              <option value="lunar">음력</option>
            </select>
          </div>
          <div class="field">
            <label for="compYear">출생 연도</label>
            <input id="compYear" type="number" min="1900" max="2050" value="1994" />
          </div>
          <div class="field">
            <label for="compMonth">월</label>
            <input id="compMonth" type="number" min="1" max="12" value="5" />
          </div>
          <div class="field">
            <label for="compDay">일</label>
            <input id="compDay" type="number" min="1" max="31" value="12" />
          </div>
          <div class="field">
            <label for="compHour">시 (모르면 비움)</label>
            <input id="compHour" type="number" min="0" max="23" placeholder="모름" value="10" />
          </div>
          <div class="field" style="grid-column: span 2;">
            <label for="selCompatSaved">저장함 빠른 불러오기</label>
            <select id="selCompatSaved"><option value="">저장함에서 상대 불러오기 (선택)</option></select>
          </div>
          <div class="field" style="grid-column: span 2;">
            <button class="btn btn-primary" id="btnCalcCompat" type="button" style="justify-content:center;padding:9px;">두 사람 궁합 분석하기</button>
          </div>
        </div>
        <div id="compatOutput"></div>
      </div>

      <!-- 탭 2: 올해 12개월 & 체크리스트 -->
      <div class="tab-pane" id="pane-planner">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
          <div style="display:flex;align-items:center;gap:8px;">
            <label for="selPlannerYear" style="font-size:13px;font-weight:700;">대상 연도:</label>
            <select id="selPlannerYear" style="padding:6px 10px;border-radius:8px;border:1px solid var(--border-strong);background:var(--surface-alt);color:var(--text);">
              <option value="2025">2025년</option>
              <option value="2026" selected>2026년 (올해)</option>
              <option value="2027">2027년 (내년)</option>
              <option value="2028">2028년</option>
            </select>
          </div>
          <div id="plannerSummary" style="display:flex;gap:7px;flex-wrap:wrap;"></div>
        </div>
        <div class="planner-grid" id="plannerGrid"></div>
        <div style="font-size:14px;font-weight:700;color:var(--accent);margin-bottom:8px;">✓ 나만의 올해 핵심 실행 체크리스트 (체크 시 자동 저장)</div>
        <div class="check-list" id="plannerChecklist"></div>
      </div>

      <!-- 탭 3: 오늘 일진 & 14일 길일 -->
      <div class="tab-pane" id="pane-daily">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
          <label for="inpDailyDate" style="font-size:13px;font-weight:700;">확인할 날짜 (오늘 또는 중요 일정일):</label>
          <input id="inpDailyDate" type="date" style="padding:7px 10px;border-radius:8px;border:1px solid var(--border-strong);background:var(--surface-alt);color:var(--text);" />
          <button class="btn btn-sm" id="btnTodayDate" type="button">오늘로 맞추기</button>
        </div>
        <div id="dailyOutput"></div>
      </div>

      <!-- 탭 4: 사주 캐릭터 & 능력치 -->
      <div class="tab-pane" id="pane-char">
        <div style="display:flex;justify-content:flex-end;margin-bottom:10px;" class="no-print">
          <button class="btn btn-sm btn-primary" id="btnCopyChar" type="button">📋 캐릭터 요약 복사하기</button>
        </div>
        <div id="charOutput"></div>
      </div>

      <!-- 탭 5: 인생 100년 운세 곡선 -->
      <div class="tab-pane" id="pane-life">
        <div id="lifeCurveOutput"></div>
      </div>
    </section>
  </main>

  <!-- 모달: 저장함 -->
  <div class="modal-backdrop" id="modalSaved">
    <div class="modal">
      <div class="modal-head">
        <span>명조 저장함 (브라우저 로컬 보관)</span>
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
      <div class="modal-head">
        <span>KASI 역법 · 경계값 · 무모순성 실시간 자체 검증</span>
        <button class="btn btn-sm" data-close-modal="modalTests" type="button">닫기</button>
      </div>
      <div class="modal-body">
        <div id="testSummary" style="margin-bottom:10px;"></div>
        <div class="test-log" id="testLog"></div>
      </div>
    </div>
  </div>

  <!-- 모달: 기준 및 한계점 문서 -->
  <div class="modal-backdrop" id="modalDocs">
    <div class="modal">
      <div class="modal-head">
        <span>적용된 천문역법 · 명리 기준 및 한계점 안내</span>
        <button class="btn btn-sm" data-close-modal="modalDocs" type="button">닫기</button>
      </div>
      <div class="modal-body" style="line-height:1.7;">
        <h4 style="margin-top:0;">1. 천문역법 및 만세력 기준 (객관 영역)</h4>
        <ul>
          <li><b>24절기 절입시각 (1899~2051):</b> VSOP87/JPL 정밀 태양 황경 계산 데이터(1초 단위)를 내장하여 한국천문연구원(KASI) 공식 절입시각(분 단위)과 0분 오차로 일치합니다.</li>
          <li><b>음력·윤달 변환 (1900~2050):</b> 한국천문연구원(KASI) 공식 음양력 55,152일 전수 검증(오차 0일) 테이블을 내장했습니다.</li>
          <li><b>한국 표준시 변천 & 서머타임:</b> 1908~1911·1954.03.21~1961.08.09(동경 127.5°, UTC+8:30)와 1948~1951·1955~1960·1987~1988년 서머타임 12개 시행 구간을 UTC 기준으로 일괄 환산하여 경도 이중감산 오류를 원천 차단했습니다.</li>
          <li><b>대운수 산출:</b> 출생 UTC 시각과 직전/직후 절입 UTC 시각의 차이를 3일=1년으로 환산(반올림, 최소 1세~최대 10세)하고 정밀 교운기 연·월을 병기합니다.</li>
        </ul>
        <h4>2. 한국 자평명리 해석 기준 및 유파별 차이 (해석 영역)</h4>
        <ul>
          <li><b>격국론:</b> 《자평진전》 정통 투간 우선순위(본기→중기→초기, 건록격·양인격·월겁격 별도 처리)를 따릅니다.</li>
          <li><b>조후론:</b> 《궁통보감》 10일간 × 12월지 120개 조합 매트릭스를 기준으로 원국 조후 구비 여부를 판별합니다.</li>
          <li><b>유파 선택권:</b> 자시 처리(조자시 익일 vs 야자시 당일), 시간 보정(경도 vs 진태양시 vs 표준시), 12운성(음생양사 vs 동생동사)은 학파 간 견해차가 존재하므로 상단 설정에서 직접 전환할 수 있습니다.</li>
          <li><b>한계점 안내:</b> 극약(&lt;22%)·극강(&gt;76%) 사주의 진종격(眞從格)/가종격 판별이나 특수 외격(화격·곡직격 등)은 생애 이력 대조가 필요하므로 일반 억부·조후 판단과 함께 검토 지침으로 제시합니다. 또한 사주 명리 해석은 자기 이해와 의사결정 참고 도구이며 의료·법률·투자 자문을 대체하지 않습니다.</li>
        </ul>
      </div>
    </div>
  </div>

  <script>
${lutJs}
  </script>
  <script>
${manseJs}
  </script>
  <script>
${myeongriJs}
  </script>
  <script>
${extrasJs}
  </script>
  <script>
${appJs}
  </script>
</body>
</html>
`;

const outPath = path.join(root, 'saju.html');
fs.writeFileSync(outPath, html, 'utf8');
console.log(`Built standalone offline HTML: ${outPath} (${(html.length / 1024).toFixed(1)} KB)`);
