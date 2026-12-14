// 14. 화면 렌더링: 퀴즈 러너(객관식/주관식/모의고사/완료 요약) & 오답노트
// [자동 분리] 이 파일은 순서가 중요합니다: HTML의 <script src> 순서를 바꾸지 마세요.
    /*************************************************************************
     * 6-6. 퀴즈 러너 · 오답노트
     *************************************************************************/
    function ensureQuizRunnerContrastStyles() {
      if (document.getElementById('quiz-runner-contrast-css')) return;
      const style = document.createElement('style');
      style.id = 'quiz-runner-contrast-css';
      style.textContent = `
        /* 한자 특정 글자 노란색 강조 (다크/라이트 모두 선명하게) */
        .quiz-stage-card .hanja-yellow-focus,
        .quiz-stage-card mark,
        .quiz-stage-card .quiz-hanja-highlight u,
        .quiz-stage-card .quiz-question-text u,
        .quiz-stage-card .quiz-subbox u {
          color: #b45309 !important;
          background: #fef08a !important;
          border-bottom: 3px solid #eab308 !important;
          text-decoration: none !important;
          padding: 0 6px;
          border-radius: 10px;
          font-weight: 800;
        }
        body.theme-arcade .quiz-stage-card .hanja-yellow-focus,
        body.theme-arcade .quiz-stage-card mark,
        body.theme-arcade .quiz-stage-card .quiz-hanja-highlight u,
        body.theme-arcade .quiz-stage-card .quiz-question-text u,
        body.theme-arcade .quiz-stage-card .quiz-subbox u {
          color: #fde047 !important;
          background: rgba(250, 204, 21, 0.22) !important;
          border-bottom: 3px solid #facc15 !important;
          text-shadow: 0 0 18px rgba(250, 204, 21, 0.45);
        }
        body.theme-arcade .quiz-stage-card .text-amber-500,
        body.theme-arcade .quiz-stage-card .text-amber-600,
        body.theme-arcade .quiz-stage-card .text-yellow-500,
        body.theme-arcade .quiz-stage-card .text-yellow-600 {
          color: #fde047 !important;
        }

        /* 다크 아케이드 테마 객관식 보기 선명한 고대비 보정 */
        body.theme-arcade .quiz-stage-card .q-choice.q-choice-default {
          background: rgba(15, 36, 61, 0.88) !important;
          border-color: rgba(56, 189, 248, 0.38) !important;
          color: #f8fafc !important;
        }
        body.theme-arcade .quiz-stage-card .q-choice.q-choice-default:hover:not(:disabled) {
          background: rgba(14, 165, 233, 0.24) !important;
          border-color: #38bdf8 !important;
        }
        body.theme-arcade .quiz-stage-card .q-choice.q-choice-default .q-choice-text {
          color: #f8fafc !important;
        }
        body.theme-arcade .quiz-stage-card .q-choice .q-choice-num {
          background: rgba(15, 23, 42, 0.92) !important;
          border-color: rgba(148, 163, 184, 0.48) !important;
          color: #f1f5f9 !important;
        }
        body.theme-arcade .quiz-stage-card .q-choice.is-correct {
          background: rgba(16, 185, 129, 0.22) !important;
          border-color: #34d399 !important;
          color: #a7f3d0 !important;
        }
        body.theme-arcade .quiz-stage-card .q-choice.is-correct .q-choice-text {
          color: #a7f3d0 !important;
        }
        body.theme-arcade .quiz-stage-card .q-choice.is-wrong {
          background: rgba(244, 63, 94, 0.22) !important;
          border-color: #fb7185 !important;
          color: #fecdd3 !important;
        }
        body.theme-arcade .quiz-stage-card .q-choice.is-wrong .q-choice-text {
          color: #fecdd3 !important;
        }
        body.theme-arcade .quiz-stage-card .q-choice.is-dimmed {
          background: rgba(15, 23, 42, 0.55) !important;
          border-color: rgba(71, 85, 105, 0.45) !important;
          opacity: 0.6;
        }
        body.theme-arcade .quiz-stage-card .q-choice.is-dimmed .q-choice-text {
          color: #cbd5e1 !important;
        }
      `;
      (document.head || document.documentElement).appendChild(style);
    }

    function escapeQuizRegExp(str) {
      return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    // 한자어(2글자 이상)나 문장 속 출제 대상 한자를 선명한 노란색으로 강조
    function formatQuizHighlightText(text, q, isSubBox = false) {
      const raw = String(text || '');
      if (!raw) return '';
      if (/<(span|mark|u|b|strong)\b/i.test(raw)) return raw;

      const explicitTarget = q.highlightTarget || q.targetChar || q.focusChar || '';
      let target = explicitTarget;
      if (!target && q.hanjaChar && !q.choiceIsHanja) {
        const compactLen = raw.replace(/\s+/g, '').length;
        if (compactLen >= 2 && raw.includes(q.hanjaChar)) {
          if (!isSubBox || /노란|강조|밑줄|색칠|표시|한자/.test(String(q.question || '') + String(q.type || ''))) {
            target = q.hanjaChar;
          }
        }
      }
      if (!target || !raw.includes(target)) return raw;
      const re = new RegExp(escapeQuizRegExp(target), 'g');
      return raw.replace(re, `<span class="hanja-yellow-focus">${target}</span>`);
    }

    function getFlagImgUrl(code, width = 240) {
      const c = String(code || '').trim().toLowerCase();
      if (!c) return '';
      return `https://cdn.jsdelivr.net/gh/lipis/flag-icons@7.2.3/flags/4x3/${c}.svg`;
    }

    function renderQuizFlagBox(code, className = 'w-44 h-28 rounded-lg border border-slate-200') {
      if (!code) return '';
      if (typeof renderFlagImgHtml === 'function') {
        return renderFlagImgHtml(code, className);
      }
      const url = getFlagImgUrl(code, 240);
      return `<img src="${url}" alt="국기 문제" class="${className} object-cover" />`;
    }

    // =========================================================================
    // 구글맵 해설 연동 (세계 국기 · 오늘의 세계 탐험 · 오늘의 역사 · 초등 한국사 · 장소 뉴스)
    // =========================================================================
    const HISTORIC_PLACE_MAP_RULES = [
      { re: /훈민정음\s*해례본|광흥사/, query: '경상북도 안동시 광흥사', title: '안동 광흥사 (훈민정음 해례본 발견지)', zoom: 12 },
      { re: /훈민정음|집현전|경복궁|세종대왕/, query: '서울특별시 종로구 경복궁', title: '서울 경복궁 (조선의 법궁 · 훈민정음 창제)', zoom: 14 },
      { re: /창덕궁|비원/, query: '서울특별시 종로구 창덕궁', title: '서울 창덕궁', zoom: 14 },
      { re: /덕수궁|대한제국/, query: '서울특별시 중구 덕수궁', title: '서울 덕수궁', zoom: 14 },
      { re: /수원\s*화성|정조|화성\s*행궁/, query: '경기도 수원시 수원화성', title: '수원 화성', zoom: 13 },
      { re: /불국사/, query: '경상북도 경주시 불국사', title: '경주 불국사', zoom: 14 },
      { re: /석굴암/, query: '경상북도 경주시 석굴암', title: '경주 석굴암', zoom: 14 },
      { re: /첨성대|선덕여왕/, query: '경상북도 경주시 첨성대', title: '경주 첨성대', zoom: 14 },
      { re: /황룡사|천마총|대릉원|문무대왕릉/, query: '경상북도 경주시 대릉원', title: '경주 신라 왕경 유적', zoom: 13 },
      { re: /한산도|거북선|이순신|통제영/, query: '경상남도 통영시 한산도', title: '통영 한산도 (한산도 대첩)', zoom: 11 },
      { re: /명량|울돌목/, query: '전라남도 해남군 울돌목', title: '해남 울돌목 (명량 대첩)', zoom: 12 },
      { re: /노량/, query: '경상남도 남해군 노량해협', title: '남해 노량해협', zoom: 12 },
      { re: /남한산성|병자호란/, query: '경기도 광주시 남한산성', title: '남한산성', zoom: 13 },
      { re: /행주산성|권율/, query: '경기도 고양시 행주산성', title: '고양 행주산성', zoom: 13 },
      { re: /강화도|팔만대장경|고려\s*수도|병인양요|신미양요|강화도\s*조약/, query: '인천광역시 강화군 강화도', title: '인천 강화도', zoom: 11 },
      { re: /해인사/, query: '경상남도 합천군 해인사', title: '합천 해인사 (팔만대장경)', zoom: 13 },
      { re: /직지|고인쇄/, query: '충청북도 청주시 청주고인쇄박물관', title: '청주 고인쇄박물관 (직지)', zoom: 13 },
      { re: /서대문\s*형무소|유관순/, query: '서울특별시 서대문구 서대문형무소역사관', title: '서대문형무소역사관', zoom: 14 },
      { re: /독립기념관/, query: '충청남도 천안시 독립기념관', title: '천안 독립기념관', zoom: 13 },
      { re: /안중근|하얼빈/, query: '하얼빈역', title: '하얼빈역', zoom: 12 },
      { re: /윤봉길|상하이|홍커우|임시정부/, query: '상하이 대한민국 임시정부 청사', title: '상하이 대한민국 임시정부 유적', zoom: 12 },
      { re: /독도|안용복|이사부/, query: '독도', title: '대한민국 독도', zoom: 13 },
      { re: /울릉도|우산국/, query: '경상북도 울릉군 울릉도', title: '경상북도 울릉도', zoom: 11 },
      { re: /고인돌/, query: '전북특별자치도 고창군 고창고인돌유적', title: '고창 고인돌 유적', zoom: 13 },
      { re: /미륵사|익산/, query: '전북특별자치도 익산시 미륵사지', title: '익산 미륵사지', zoom: 13 },
      { re: /무령왕릉|웅진|공주/, query: '충청남도 공주시 무령왕릉', title: '충남 공주 (백제 웅진)', zoom: 12 },
      { re: /부여|사비|백제금동대향로|낙화암/, query: '충청남도 부여군 부소산성', title: '충남 부여 (백제 사비)', zoom: 12 },
      { re: /동학|전주|한옥마을|경기전/, query: '전북특별자치도 전주시 전주한옥마을', title: '전북 전주', zoom: 12 },
      { re: /진주성|논개/, query: '경상남도 진주시 진주성', title: '진주성', zoom: 13 },
      { re: /백두산|단군|고조선/, query: '백두산', title: '백두산', zoom: 10 },
      { re: /한라산|탐라|제주/, query: '제주특별자치도 한라산', title: '제주도 · 한라산', zoom: 10 },
      { re: /평양|고구려|을지문덕|광개토/, query: '평양', title: '평양 (고구려의 수도)', zoom: 10 },
      { re: /개성|고려|왕건|선죽교|정몽주/, query: '개성', title: '개성 (고려의 수도)', zoom: 11 },
      { re: /경주|신라|김유신|화랑/, query: '경상북도 경주시', title: '경상북도 경주시 (신라의 수도)', zoom: 11 },
      { re: /나로우주센터|누리호/, query: '전라남도 고흥군 나로우주센터', title: '고흥 나로우주센터', zoom: 12 },
      { re: /세종과학기지|남극/, query: 'King Sejong Station Antarctica', title: '남극 세종과학기지', zoom: 8 },
      { re: /장보고과학기지/, query: 'Jang Bogo Station Antarctica', title: '남극 장보고과학기지', zoom: 8 },
      { re: /한강|위례성|몽촌토성|풍납토성/, query: '서울특별시 송파구 올림픽공원 몽촌토성', title: '서울 한강 유역 (백제 초기 도읍)', zoom: 12 },
      { re: /서울|한양/, query: '서울특별시', title: '서울특별시 (조선의 수도 한양)', zoom: 11 },
    ];

    function findCountryMetaByCodeOrName(code, nameHint = '') {
      const pool = typeof getCountriesPool === 'function'
        ? getCountriesPool()
        : (Array.isArray(window.COUNTRIES_DATA) ? window.COUNTRIES_DATA : []);
      const cCode = String(code || '').trim().toLowerCase();
      if (cCode) {
        const byCode = pool.find((c) => String(c.code || '').trim().toLowerCase() === cCode);
        if (byCode) return byCode;
      }
      const cleanHint = String(nameHint || '').replace(/\(.*?\)/g, '').trim();
      if (cleanHint) {
        const exact = pool.find((c) => String(c.name || '').trim() === cleanHint);
        if (exact) return exact;
        const partial = pool.find((c) => cleanHint.includes(String(c.name || '').trim()) && String(c.name || '').trim().length >= 2);
        if (partial) return partial;
      }
      return null;
    }

    function resolveQuizMapInfo(q) {
      if (!q || typeof q !== 'object') return null;

      // 1) 세계 국기 문제 (flagCode)
      if (q.flagCode) {
        const answerName = Array.isArray(q.choices) && typeof q.answer === 'number' ? q.choices[q.answer] : (q.correctAnswer || '');
        const meta = findCountryMetaByCodeOrName(q.flagCode, answerName);
        const countryName = meta?.name || String(answerName || q.flagCode).trim();
        const capital = meta?.capital ? String(meta.capital).trim() : '';
        const region = meta?.region ? String(meta.region).trim() : '';
        const subParts = [
          region ? `대륙: ${region}` : '',
          capital ? `수도: ${capital}` : '',
        ].filter(Boolean);
        return {
          badge: '🗺️ 세계 국기 위치 지도',
          title: countryName,
          subtitle: subParts.join(' · ') || '구글맵으로 나라의 위치와 주변 바다·이웃 나라를 살펴보세요!',
          query: countryName,
          capitalQuery: capital ? `${capital}, ${countryName}` : '',
          zoom: 4,
          flagCode: q.flagCode,
        };
      }

      // 2) 명시적 mapQuery가 지정된 문항
      if (q.mapQuery && String(q.mapQuery).trim()) {
        const mq = String(q.mapQuery).trim();
        return {
          badge: q.dailyModule === 'world' ? '🌍 오늘의 세계 탐험 지도' : (q.dailyModule === 'history' ? '🏛️ 오늘의 역사 현장 지도' : '📍 관련 장소 구글맵'),
          title: mq,
          subtitle: '정답 해설과 함께 실제 위치를 구글맵으로 확인해 보세요!',
          query: mq,
          capitalQuery: '',
          zoom: q.dailyModule === 'world' ? 4 : 11,
          flagCode: null,
        };
      }

      // 3) 오늘의 세계 탐험 (dailyModule === 'world')
      if (q.dailyModule === 'world') {
        const titleRaw = String(q.dailyTitle || q.type || '');
        const colonMatch = titleRaw.match(/[:：]\s*([^()·\n]+)/);
        const extractedCountry = String(q.country || (colonMatch ? colonMatch[1] : '')).trim();
        const combinedText = `${extractedCountry} ${q.question || ''} ${q.explain || ''} ${q.passage || ''}`;
        const meta = findCountryMetaByCodeOrName('', extractedCountry || combinedText);
        const countryName = meta?.name || extractedCountry;
        if (countryName) {
          const capital = meta?.capital ? String(meta.capital).trim() : '';
          const region = meta?.region ? String(meta.region).trim() : '';
          const subParts = [
            region ? `대륙: ${region}` : '',
            capital ? `수도: ${capital}` : '',
          ].filter(Boolean);
          return {
            badge: '🌍 오늘의 세계 탐험 지도',
            title: countryName,
            subtitle: subParts.join(' · ') || '구글맵으로 오늘 탐험한 나라의 위치와 주변 지리를 확인해 보세요!',
            query: countryName,
            capitalQuery: capital ? `${capital}, ${countryName}` : '',
            zoom: 4,
            flagCode: meta?.code || null,
          };
        }
      }

      // 4) 오늘의 역사 (dailyModule === 'history') 또는 초등 한국사 (q.histId)
      if (q.dailyModule === 'history' || q.histId) {
        const haystack = `${q.dailyTitle || ''} ${q.question || ''} ${q.explain || ''} ${q.passage || ''} ${q.subBox || ''}`;
        for (const rule of HISTORIC_PLACE_MAP_RULES) {
          if (rule.re.test(haystack)) {
            return {
              badge: q.dailyModule === 'history' ? '🏛️ 오늘의 역사 현장 지도' : '🏛️ 한국사 유적·지리 지도',
              title: rule.title,
              subtitle: '역사 속 이야기가 일어난 실제 위치를 지도에서 찾아보아요!',
              query: rule.query,
              capitalQuery: '',
              zoom: rule.zoom || 11,
              flagCode: null,
            };
          }
        }
      }

      // 5) 오늘의 신문 (dailyModule === 'news') 중 특정 국가·주요 과학/지리 장소가 핵심인 경우
      if (q.dailyModule === 'news') {
        const newsFocusText = `${q.dailyTitle || ''} ${q.question || ''}`;
        for (const rule of HISTORIC_PLACE_MAP_RULES) {
          if (rule.re.test(newsFocusText)) {
            return {
              badge: '📰 오늘의 신문 현장 지도',
              title: rule.title,
              subtitle: '신문 기사에 나온 실제 장소를 구글맵으로 확인해 보세요!',
              query: rule.query,
              capitalQuery: '',
              zoom: rule.zoom || 11,
              flagCode: null,
            };
          }
        }
        const countryMeta = findCountryMetaByCodeOrName('', newsFocusText);
        if (countryMeta && countryMeta.name) {
          return {
            badge: '📰 오늘의 신문 세계 지도',
            title: countryMeta.name,
            subtitle: countryMeta.capital ? `수도: ${countryMeta.capital}` : '신문 기사에 등장한 나라의 위치를 확인해 보세요!',
            query: countryMeta.name,
            capitalQuery: countryMeta.capital ? `${countryMeta.capital}, ${countryMeta.name}` : '',
            zoom: 4,
            flagCode: countryMeta.code || null,
          };
        }
      }

      return null;
    }

    window.updateQuizExplanationMap = function (encodedQuery, mapType = 'm', zoom = 5) {
      const iframe = document.getElementById('quiz-explain-gmap-iframe');
      if (!iframe) return;
      const qStr = decodeURIComponent(encodedQuery || '');
      if (!qStr) return;
      const tParam = mapType === 'k' ? 'k' : 'm';
      const zNum = Math.max(2, Math.min(18, Number(zoom) || 5));
      iframe.src = `https://maps.google.com/maps?q=${encodeURIComponent(qStr)}&t=${tParam}&z=${zNum}&hl=ko&output=embed`;

      const wrap = document.getElementById('quiz-explain-gmap-box');
      if (wrap) {
        wrap.querySelectorAll('[data-map-btn]').forEach((btn) => {
          const isActive = btn.dataset.mapBtn === `${tParam}_${zNum}`;
          btn.classList.toggle('bg-skyNote-600', isActive);
          btn.classList.toggle('text-white', isActive);
          btn.classList.toggle('border-skyNote-600', isActive);
        });
      }
    };

    function renderQuizExplanationMapHtml(q) {
      const info = resolveQuizMapInfo(q);
      if (!info || !info.query) return '';

      const baseZ = info.zoom || 5;
      const encMain = encodeURIComponent(info.query);
      const encCap = info.capitalQuery ? encodeURIComponent(info.capitalQuery) : '';
      const embedUrl = `https://maps.google.com/maps?q=${encMain}&t=m&z=${baseZ}&hl=ko&output=embed`;
      const externalUrl = `https://www.google.com/maps/search/?api=1&query=${encMain}`;

      return `
        <div id="quiz-explain-gmap-box" class="mt-4 pt-4 border-t border-slate-300/60">
          <div class="flex items-center justify-between flex-wrap gap-2 mb-2.5">
            <div class="flex items-center gap-2.5 min-w-0">
              ${info.flagCode ? renderQuizFlagBox(info.flagCode, 'w-11 h-7 rounded border border-slate-300 shrink-0') : ''}
              <div class="min-w-0 text-left">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span class="px-2.5 py-0.5 rounded-full bg-skyNote-100 text-skyNote-800 text-[11px] font-extrabold">${info.badge}</span>
                  <span class="text-sm sm:text-base font-extrabold text-slate-800">${info.title}</span>
                </div>
                <div class="text-xs font-bold text-slate-500 mt-0.5">${info.subtitle}</div>
              </div>
            </div>

            <div class="flex items-center gap-1.5 flex-wrap">
              <button type="button" data-map-btn="m_${baseZ}"
                onclick="updateQuizExplanationMap('${encMain}', 'm', ${baseZ})"
                class="px-2.5 py-1 rounded-lg bg-skyNote-600 text-white border border-skyNote-600 text-[11px] font-extrabold cursor-pointer transition">
                🗺️ 기본 지도
              </button>
              ${encCap ? `
                <button type="button" data-map-btn="m_10"
                  onclick="updateQuizExplanationMap('${encCap}', 'm', 10)"
                  class="px-2.5 py-1 rounded-lg bg-white hover:bg-skyNote-50 text-slate-700 border border-slate-300 text-[11px] font-extrabold cursor-pointer transition">
                  🏙️ 수도 가까이
                </button>
              ` : ''}
              <button type="button" data-map-btn="k_${Math.min(15, baseZ + 2)}"
                onclick="updateQuizExplanationMap('${encMain}', 'k', ${Math.min(15, baseZ + 2)})"
                class="px-2.5 py-1 rounded-lg bg-white hover:bg-skyNote-50 text-slate-700 border border-slate-300 text-[11px] font-extrabold cursor-pointer transition">
                🛰️ 위성 사진
              </button>
              <a href="${externalUrl}" target="_blank" rel="noopener noreferrer"
                class="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 text-slate-600 border border-slate-300 text-[11px] font-extrabold transition">
                ↗ 크게 열기
              </a>
            </div>
          </div>

          <div class="w-full h-56 sm:h-64 rounded-2xl overflow-hidden border-2 border-skyNote-200 bg-slate-100 shadow-inner">
            <iframe
              id="quiz-explain-gmap-iframe"
              src="${embedUrl}"
              title="${info.title} 구글맵"
              loading="lazy"
              referrerpolicy="no-referrer-when-downgrade"
              class="w-full h-full border-0"></iframe>
          </div>
        </div>
      `;
    }

    function renderQuizRunner(root) {
      ensureQuizRunnerContrastStyles();
      const s = quizSession;
      if (!s) return;

      if (s.completed) {
        const total = s.questions.filter(q => !q.isDelayedRetry).length || s.questions.length;
        const unitPts = total > 0 ? (100 / total) : 5;
        const score = s.mode === 'dailyExam'
          ? Math.min(100, Math.round(s.firstTryCorrectCount * unitPts))
          : Math.min(100, Math.round((s.firstTryCorrectCount / total) * 100));
        root.innerHTML = `
          <section class="bg-white rounded-3xl border-2 border-skyNote-200 p-9 shadow-sm text-center">
            <div class="text-6xl mb-4">${score >= 80 ? '🎉' : '👏'}</div>
            <h2 class="text-3xl font-extrabold text-slate-800 mb-2">${s.title} ${s.timedOut ? '시간 종료 자동 제출!' : '완료!'}</h2>
            <p class="text-lg font-bold text-slate-500 mb-6">
              총 <b>${total}문제</b> 중 첫 도전 정답 <b>${s.firstTryCorrectCount}문제</b> (<b>${score}점</b> / 100점)
            </p>
            <p class="mb-4">미응답 ${s.questions.filter(q => !q.isDelayedRetry && !s.responses?.has(q)).length}문제 · 다시 풀어 해결 ${s.questions.filter(q => q.isDelayedRetry && s.responses?.get(q)?.isCorrect).length}문제</p>
            <div class="flex justify-center gap-3 flex-wrap">
              ${s.mode === 'virtualMock' ? `
                <button onclick="startVirtualMockExam();" class="px-7 py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-lg shadow cursor-pointer">
                  🎲 새 가상 모의고사 또 풀기
                </button>
              ` : ''}
              <button onclick="quizSession = null; renderStage();" class="px-7 py-4 rounded-2xl bg-skyNote-500 hover:bg-skyNote-600 text-white font-extrabold text-lg cursor-pointer">
                목록으로 돌아가기
              </button>
            </div>
          </section>
        `;
        return;
      }

      const q = s.questions[s.index];
      if (!q.questionStartedAt && !s.isAnswered) {
        q.questionStartedAt = Date.now();
      }
      const pct = Math.round(((s.index + 1) / s.questions.length) * 100);
      const isSpelling = q.inputType === 'spelling' || q.inputType === 'spellbuilder';
      const isHanjaText = q.inputType === 'hanja_text';
      const isDirectInput = isSpelling || isHanjaText;
      const safeCorrectText = String(q.correctText || q.correctAnswer || '');
      const safeWordToSpeak = String(q.wordToSpeak || ((!q.speakAfterAnswer || s.isAnswered) ? (q.speakText || '') : ''));
      const safeChoices = Array.isArray(q.choices) ? q.choices : [];
      const autoSpellHint = isSpelling && safeCorrectText
        ? safeCorrectText[0] + ' ' + '_ '.repeat(Math.max(0, safeCorrectText.length - 1)).trim()
        : '';
      const hintDisplayText = q.hintText || (Array.isArray(q.hints) ? q.hints.join(' / ') : '') || autoSpellHint;
      const answeredCount = s.questions.filter((item) => s.responses?.has(item)).length;
      const allAnswered = answeredCount >= s.questions.length;
      const isLastQuestion = s.index + 1 >= s.questions.length;
      const highlightHtml = q.highlight ? formatQuizHighlightText(q.highlight, q, false) : '';
      const subBoxHtml = q.subBox ? formatQuizHighlightText(q.subBox, q, true) : '';

      root.innerHTML = `
        <section class="quiz-stage-card bg-white rounded-3xl border-2 border-skyNote-200 p-7 shadow-sm">
          <div class="flex items-center justify-between flex-wrap gap-2 mb-3">
            <span class="px-3.5 py-1.5 rounded-full bg-skyNote-100 text-skyNote-700 text-xs font-extrabold">${s.title}</span>
            <div class="flex items-center gap-3">
              ${typeof s.remainingSec === 'number' ? `
                <span id="mock-timer-badge" class="px-3.5 py-1.5 rounded-full text-sm font-extrabold tabular-nums ${
                  s.remainingSec <= 300 ? 'bg-rose-100 text-rose-700 animate-pulse' : 'bg-indigo-100 text-indigo-700'
                }">⏱️ ${formatTimerSec(s.remainingSec)}</span>
              ` : ''}
              <span class="text-sm font-extrabold text-slate-600">${s.index + 1} / ${s.questions.length} 문제 (풀이 ${answeredCount}/${s.questions.length})</span>
              ${s.mode === 'virtualMock' ? `
                <button onclick="completeCurrentQuizSession(false)" class="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold cursor-pointer">중간 제출</button>
              ` : ''}
              <button onclick="stopMockTimer(); quizSession = null; renderStage();" class="text-xs font-bold text-slate-400 hover:text-slate-600 underline cursor-pointer">나가기</button>
            </div>
          </div>

          <div class="w-full h-3 bg-slate-100 rounded-full overflow-hidden mb-3">
            <div class="h-full bg-skyNote-500 rounded-full transition-all duration-300" style="width: ${pct}%;"></div>
          </div>

          <!-- 문항 번호 바로가기 바 (이전·다음 문제 미리 확인 및 자유 이동) -->
          ${s.questions.length > 1 ? `
            <div class="flex items-center justify-center flex-wrap gap-1.5 mb-5">
              ${s.questions.map((item, qIdx) => {
                const resp = s.responses?.get(item);
                const isCur = qIdx === s.index;
                let pillCls = 'bg-slate-100 border-slate-300 text-slate-600 hover:border-skyNote-400';
                if (resp) {
                  pillCls = resp.isCorrect
                    ? 'bg-emerald-100 border-emerald-400 text-emerald-800'
                    : 'bg-rose-100 border-rose-400 text-rose-800';
                }
                if (isCur) {
                  pillCls += ' ring-2 ring-skyNote-400 font-extrabold scale-105';
                }
                const numText = item.isDelayedRetry ? `🔁${qIdx + 1}` : `${qIdx + 1}`;
                const statusIcon = resp ? (resp.isCorrect ? '✓' : '✕') : '';
                return `
                  <button type="button" onclick="jumpToQuizIndex(${qIdx})"
                    title="${qIdx + 1}번 문제로 이동"
                    class="px-2.5 py-1 rounded-lg border text-xs font-extrabold transition cursor-pointer ${pillCls}">
                    ${numText}${statusIcon ? ` ${statusIcon}` : ''}
                  </button>
                `;
              }).join('')}
            </div>
          ` : ''}

          <div class="text-center mb-6">
            <div class="text-xs font-extrabold text-skyNote-600 mb-2">${q.type} ${q.isDelayedRetry || s.isRetrying ? '· 🔁 틀린 문제 다시 풀기' : ''}</div>
            ${q.flagCode ? `
              <div class="my-4 inline-flex items-center justify-center p-3 bg-white rounded-2xl border-2 border-slate-200 shadow-sm">
                ${renderQuizFlagBox(q.flagCode, 'w-44 h-28 rounded-lg border border-slate-200')}
              </div>
            ` : ''}
            ${q.highlight ? `
              <div class="quiz-hanja-highlight hanja-font text-7xl font-bold text-slate-800 my-4 tracking-wider">${highlightHtml}</div>
            ` : ''}
            ${q.subBox ? `
              <div class="quiz-subbox my-4 p-4 rounded-2xl bg-skyNote-50 border border-skyNote-200 text-base font-bold text-slate-700 leading-relaxed max-w-2xl mx-auto text-left whitespace-pre-line">
                ${subBoxHtml}
              </div>
            ` : ''}
            <h3 class="quiz-question-text text-xl font-extrabold text-slate-800 max-w-2xl mx-auto leading-relaxed">${q.question}</h3>
            ${q.dailyModule ? `<div class="mt-2 flex flex-wrap justify-center gap-2"><button type="button" onclick="readQuestionLoud()" class="px-3 py-1 rounded-full bg-sky-100 text-xs font-bold text-sky-900 cursor-pointer">🔊 듣기</button>${!s.isAnswered && (q.hints || []).length > (s.hintLevel || 0) ? `<button type="button" onclick="revealQuizHint()" class="px-3 py-1 rounded-full bg-amber-100 text-xs font-bold text-amber-900 cursor-pointer">💡 힌트</button>` : ''}</div>` : ''}
            ${(s.hintLevel || 0) > 0 && q.hints ? `<p class="mt-2 text-sm font-bold text-amber-500">${q.hints.slice(0, s.hintLevel).join(' / ')}</p>` : ''}
            ${q.evidenceTask && !s.isAnswered && q.passage ? `<div class="mt-3 p-3 rounded-xl bg-amber-50 text-left max-w-2xl mx-auto"><p class="text-xs font-bold text-amber-900 mb-2">먼저 지문에서 근거 문장을 눌러 고르세요</p>${q.passage.split(/(?<=[.!?다요]\s)/).filter(Boolean).map((sentence, idx) => `<button type="button" onclick="selectEvidenceSentence(${idx})" class="block w-full text-left p-2 mb-1 rounded border text-sm cursor-pointer ${s.evidencePicked === idx ? 'bg-amber-200 border-amber-500 font-bold text-slate-900' : 'bg-white border-amber-200 text-slate-700'}">${sentence.trim()}</button>`).join('')}</div>` : ''}
            ${safeWordToSpeak && !isSpelling ? `
              <button onclick="speakEnglishWord('${safeWordToSpeak.replace(/'/g, "\\'")}')"
                class="mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-teal-50 hover:bg-teal-100 border border-teal-300 text-teal-700 text-sm font-extrabold cursor-pointer">
                🔊 영어 발음 듣기 (${safeWordToSpeak})
              </button>
            ` : ''}
          </div>

          ${isDirectInput ? `
            <div class="max-w-lg mx-auto mb-6">
              ${isSpelling && !s.isAnswered ? `
                <div class="flex justify-center gap-2 mb-4">
                  <button onclick="speakEnglishWord('${safeCorrectText.replace(/'/g, "\\'")}')"
                    class="px-4 py-2 rounded-xl bg-teal-50 hover:bg-teal-100 border border-teal-300 text-teal-700 text-sm font-extrabold cursor-pointer">
                    🔊 발음 듣기
                  </button>
                  <button onclick="toggleQuizHint()"
                    class="px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-700 text-sm font-extrabold cursor-pointer">
                    💡 초성·글자수 힌트
                  </button>
                </div>
                ${s.showHint ? `
                  <div class="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-center text-sm font-extrabold text-amber-800">
                    힌트: <span class="tracking-widest text-lg">${hintDisplayText}</span> (${safeCorrectText.length}글자)
                  </div>
                ` : ''}
              ` : ''}

              ${isHanjaText && !s.isAnswered && hintDisplayText ? `
                <div class="flex justify-center gap-2 mb-4">
                  <button onclick="toggleQuizHint()"
                    class="px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-700 text-sm font-extrabold cursor-pointer">
                    💡 힌트 보기
                  </button>
                </div>
                ${s.showHint ? `
                  <div class="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-center text-sm font-extrabold text-amber-800">
                    ${hintDisplayText}
                  </div>
                ` : ''}
              ` : ''}

              <div class="flex gap-2">
                <input id="spelling-answer-input" type="text" value="${s.typedAnswer || ''}"
                  ${s.isAnswered ? 'disabled' : ''}
                  oninput="updateTypedSpelling(this.value)"
                  onkeydown="if(event.key==='Enter'){ event.preventDefault(); ${s.isAnswered ? 'nextQuizStep()' : 'submitSpellingAnswer()'}; }"
                  placeholder="${isSpelling ? '영어 스펠링을 입력하세요...' : '정답을 직접 입력하세요...'}"
                  autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"
                  class="flex-1 px-5 py-4 rounded-2xl border-2 ${
                    s.isAnswered
                      ? (isTypedAnswerCorrect(q, s.typedAnswer) ? 'border-emerald-500 bg-emerald-50 text-emerald-800' : 'border-rose-500 bg-rose-50 text-rose-800')
                      : 'border-skyNote-300 focus:border-skyNote-500 bg-white text-slate-800'
                  } text-center text-2xl font-extrabold focus:outline-none" />
                ${!s.isAnswered ? `
                  <button onclick="submitSpellingAnswer()"
                    class="px-6 py-4 rounded-2xl bg-skyNote-600 hover:bg-skyNote-700 text-white font-extrabold text-lg shadow cursor-pointer">
                    확인
                  </button>
                ` : ''}
              </div>
            </div>
          ` : `
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3 max-w-2xl mx-auto mb-6">
              ${safeChoices.map((choice, idx) => {
                let cls = 'q-choice-default bg-slate-50 hover:bg-skyNote-50 border-slate-200 text-slate-900';
                if (s.isAnswered) {
                  if (idx === q.answer) cls = 'is-correct bg-emerald-50 border-emerald-500 text-emerald-800 ring-2 ring-emerald-200';
                  else if (idx === s.selected) cls = 'is-wrong bg-rose-50 border-rose-500 text-rose-800';
                  else cls = 'is-dimmed bg-slate-50 border-slate-200 text-slate-400';
                }
                const isBigHanja = q.choiceIsHanja;
                return `
                  <button onclick="submitQuizChoice(${idx})" ${s.isAnswered ? 'disabled' : ''}
                    class="q-choice p-4 rounded-2xl border-2 text-left transition cursor-pointer flex items-center gap-3 ${cls}">
                    <span class="q-choice-num w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-xs font-extrabold shrink-0">${idx + 1}</span>
                    <span class="q-choice-text ${isBigHanja ? 'hanja-font text-3xl font-bold' : 'text-lg font-extrabold'}">${choice}</span>
                  </button>
                `;
              }).join('')}
            </div>
          `}

          ${s.isAnswered ? `
            <div class="max-w-2xl mx-auto p-5 rounded-2xl border-2 mb-5 ${
              (isDirectInput ? isTypedAnswerCorrect(q, s.typedAnswer) : s.selected === q.answer)
                ? 'bg-emerald-50 border-emerald-200'
                : 'bg-amber-50 border-amber-200'
            }">
              <div class="text-base font-extrabold mb-1 ${
                (isDirectInput ? isTypedAnswerCorrect(q, s.typedAnswer) : s.selected === q.answer)
                  ? 'text-emerald-700'
                  : 'text-amber-800'
              }">
                ${(isDirectInput ? isTypedAnswerCorrect(q, s.typedAnswer) : s.selected === q.answer)
                  ? '⭕ 정답이에요! 아주 잘했어요!'
                  : isDirectInput
                    ? `❌ 아쉬워요! 입력: "${s.typedAnswer}" → 정답은 [ ${safeCorrectText} ] 이에요.`
                    : `❌ 아쉬워요! 정답은 ${q.answer + 1}번 [ ${safeChoices[q.answer] ?? safeCorrectText} ] 이에요.`}
              </div>
              <p class="text-sm font-bold text-slate-600">${q.explain}</p>
              ${renderQuizExplanationMapHtml(q)}
            </div>
          ` : ''}

          <!-- 하단 이전/다음 문제 확인 및 진행 버튼 -->
          <div class="max-w-2xl mx-auto flex items-center justify-between gap-3 flex-wrap pt-2">
            <button type="button" onclick="prevQuizStep()" ${s.index <= 0 ? 'disabled' : ''}
              class="px-5 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-700 font-extrabold text-sm cursor-pointer transition disabled:opacity-35 disabled:cursor-not-allowed">
              ← 이전 문제
            </button>

            <div class="flex items-center gap-2 flex-wrap justify-end">
              ${s.isAnswered ? `
                <button type="button" onclick="nextQuizStep()"
                  class="px-8 py-3.5 rounded-2xl bg-skyNote-500 hover:bg-skyNote-600 text-white font-extrabold text-base sm:text-lg shadow cursor-pointer transition">
                  ${allAnswered ? '결과 확인하기 🎉' : (isLastQuestion ? '안 푼 문제로 이동 →' : '다음 문제 → (Enter)')}
                </button>
              ` : `
                ${!isLastQuestion ? `
                  <button type="button" onclick="jumpToQuizIndex(${s.index + 1})"
                    class="px-5 py-3 rounded-2xl bg-skyNote-50 hover:bg-skyNote-100 border border-skyNote-300 text-skyNote-700 font-extrabold text-sm cursor-pointer transition">
                    다음 문제 확인 →
                  </button>
                ` : (allAnswered ? `
                  <button type="button" onclick="completeCurrentQuizSession(false)"
                    class="px-7 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm shadow cursor-pointer transition">
                    결과 확인하기 🎉
                  </button>
                ` : '')}
              `}
            </div>
          </div>
        </section>
      `;

      if (isDirectInput && !s.isAnswered) {
        setTimeout(() => document.getElementById('spelling-answer-input')?.focus(), 30);
      }
    }

    function jumpToQuizIndex(targetIdx) {
      const s = quizSession;
      if (!s || !Array.isArray(s.questions)) return;
      if (targetIdx < 0 || targetIdx >= s.questions.length) return;

      const q = s.questions[targetIdx];
      if (!q) return;
      s.index = targetIdx;
      const saved = s.responses && typeof s.responses.get === 'function' ? s.responses.get(q) : null;

      if (saved) {
        s.isAnswered = true;
        s.selected = typeof saved.selected === 'number' ? saved.selected : (saved.isCorrect ? q.answer : -1);
        s.typedAnswer = typeof saved.selected === 'string' ? saved.selected : (saved.typedAnswer || '');
        s.showHint = false;
        s.isRetrying = false;
      } else {
        s.isAnswered = false;
        s.selected = null;
        s.typedAnswer = '';
        s.showHint = false;
        s.isRetrying = false;
        s.hintLevel = 0;
        s.evidencePicked = -1;
        q.questionStartedAt = Date.now();
      }
      renderStage();
    }

    function prevQuizStep() {
      const s = quizSession;
      if (!s || s.index <= 0) return;
      jumpToQuizIndex(s.index - 1);
    }

    function updateTypedSpelling(val) {
      if (!quizSession) return;
      quizSession.typedAnswer = val;
    }

    function toggleQuizHint() {
      if (!quizSession) return;
      quizSession.showHint = !quizSession.showHint;
      renderStage();
    }

    function selectEvidenceSentence(idx) {
      if (!quizSession || quizSession.isAnswered) return;
      quizSession.evidencePicked = idx;
      renderStage();
    }

    function revealQuizHint() {
      if (!quizSession || quizSession.isAnswered) return;
      quizSession.hintLevel = (quizSession.hintLevel || 0) + 1;
      renderStage();
    }

    function readQuestionLoud() {
      const q = quizSession?.questions?.[quizSession.index];
      if (!q || !('speechSynthesis' in window)) return;
      const u = new SpeechSynthesisUtterance(`${q.passage || ''} ${q.question}`);
      u.lang = 'ko-KR';
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
    }

    function isTypedAnswerCorrect(q, typed) {
      const norm = String(typed || '').trim().toLowerCase().replace(/\s+/g, '');
      if (!norm) return false;
      if (Array.isArray(q.acceptAnswers) && q.acceptAnswers.length > 0) {
        return q.acceptAnswers.some(ans => String(ans).trim().toLowerCase().replace(/\s+/g, '') === norm);
      }
      const target = String(q.correctText || '').trim().toLowerCase().replace(/\s+/g, '');
      return norm === target;
    }

    function submitSpellingAnswer() {
      const s = quizSession;
      if (!s || s.isAnswered) return;
      if (!String(s.typedAnswer || '').trim()) {
        showToast('정답을 먼저 입력해 주세요!', 'amber');
        return;
      }
      const q = s.questions[s.index];
      if (q.evidenceTask && q.passage) {
        const sentences = q.passage.split(/(?<=[.!?다요]\s)/).filter(Boolean);
        if (!sentences[s.evidencePicked]?.includes(q.evidence)) {
          showToast('먼저 지문에서 근거가 되는 문장을 눌러 고르세요.', 'amber');
          return;
        }
      }
      const isCorrect = isTypedAnswerCorrect(q, s.typedAnswer);
      const elapsedMs = q.questionStartedAt ? Math.max(0, Date.now() - q.questionStartedAt) : 0;
      q.elapsedMs = elapsedMs;
      s.responses ||= new Map();
      s.responses.set(q, { selected: s.typedAnswer, typedAnswer: s.typedAnswer, isCorrect, elapsedMs });
      s.isAnswered = true;
      s.selected = isCorrect ? q.answer : -1;
      processQuizEvaluation(q, isCorrect, s.typedAnswer);
    }

    function submitQuizChoice(idx) {
      const s = quizSession;
      if (!s || s.isAnswered) return;
      const q = s.questions[s.index];
      if (q.evidenceTask && q.passage) {
        const sentences = q.passage.split(/(?<=[.!?다요]\s)/).filter(Boolean);
        if (!sentences[s.evidencePicked]?.includes(q.evidence)) {
          showToast('먼저 지문에서 근거가 되는 문장을 눌러 고르세요.', 'amber');
          return;
        }
      }
      s.selected = idx;
      s.isAnswered = true;
      const isCorrect = idx === q.answer;
      const elapsedMs = q.questionStartedAt ? Math.max(0, Date.now() - q.questionStartedAt) : 0;
      q.elapsedMs = elapsedMs;
      s.responses ||= new Map();
      s.responses.set(q, { selected: idx, isCorrect, elapsedMs });
      processQuizEvaluation(q, isCorrect);
    }

    function upsertWrongNoteItem(q, s, isDirectInput, userWrongText) {
      if (!Array.isArray(state.wrongNotes)) state.wrongNotes = [];
      const nowTs = Date.now();
      const todayDate = new Date(nowTs).toLocaleDateString('ko-KR');
      const hasValidChoiceAns = Array.isArray(q.choices) && typeof q.answer === 'number' && q.choices[q.answer] !== undefined;
      const resolvedCorrect = isDirectInput
        ? (q.correctText || '')
        : (hasValidChoiceAns ? q.choices[q.answer] : (q.correctAnswer || ''));
      const selectedIdx = !isDirectInput && typeof s.selected === 'number' && s.selected >= 0 ? s.selected : null;
      const resolvedUser = isDirectInput
        ? String(userWrongText || '').trim()
        : (selectedIdx !== null && Array.isArray(q.choices) && q.choices[selectedIdx] !== undefined ? q.choices[selectedIdx] : '');
      const respObj = s.responses && typeof s.responses.get === 'function' ? s.responses.get(q) : null;
      const elapsedMs = typeof q.elapsedMs === 'number' && q.elapsedMs > 0
        ? q.elapsedMs
        : (typeof respObj?.elapsedMs === 'number' && respObj.elapsedMs > 0 ? respObj.elapsedMs : 0);

      const attemptEntry = {
        at: nowTs,
        userAnswer: resolvedUser,
        selectedIdx,
        elapsedMs,
        isRetry: s.mode === 'wrong',
      };

      const normQ = String(q.question || '').trim();
      const normHi = String(q.highlight || '').trim();
      const normFlag = String(q.flagCode || '').trim();
      const existIdx = state.wrongNotes.findIndex((w) => {
        if (q.wrongNoteId && w.id === q.wrongNoteId) return true;
        return String(w.question || '').trim() === normQ
          && String(w.highlight || '').trim() === normHi
          && String(w.flagCode || '').trim() === normFlag;
      });

      if (existIdx >= 0) {
        const existing = state.wrongNotes[existIdx];
        existing.date = todayDate;
        existing.lastWrongAt = nowTs;
        if (!existing.createdAt) existing.createdAt = nowTs;
        existing.reviewed = false;
        if (resolvedUser) existing.userAnswer = resolvedUser;
        if (selectedIdx !== null) {
          existing.selectedIdx = selectedIdx;
          existing.userChoiceIdx = selectedIdx;
        }
        if (elapsedMs > 0) existing.elapsedMs = elapsedMs;
        if (!Array.isArray(existing.wrongHistory)) existing.wrongHistory = [];
        existing.wrongHistory.push(attemptEntry);
        existing.wrongHistory = existing.wrongHistory.slice(-10);

        if (hasValidChoiceAns) {
          existing.choices = [...q.choices];
          existing.answer = q.answer;
          existing.answerIdx = q.answer;
          existing.correctAnswer = resolvedCorrect;
        } else if (isDirectInput && resolvedCorrect) {
          existing.correctAnswer = resolvedCorrect;
          existing.correctText = resolvedCorrect;
        }
        state.wrongNotes.splice(existIdx, 1);
        state.wrongNotes.unshift(existing);
        return;
      }

      if (s.mode === 'wrong' && q.wrongNoteId) return;

      state.wrongNotes.unshift({
        id: `w_${nowTs}_${Math.random().toString(36).slice(2, 6)}`,
        date: todayDate,
        createdAt: nowTs,
        lastWrongAt: nowTs,
        type: q.type,
        question: q.question,
        highlight: q.highlight || null,
        flagCode: q.flagCode || null,
        correctAnswer: resolvedCorrect,
        userAnswer: resolvedUser,
        selectedIdx,
        userChoiceIdx: selectedIdx,
        elapsedMs,
        wrongHistory: [attemptEntry],
        explain: q.explain,
        hanjaChar: q.hanjaChar || null,
        engWord: q.engWord || null,
        korId: q.korId || null,
        idiomId: q.idiomId || null,
        histId: q.histId || null,
        choices: q.choices ? [...q.choices] : null,
        answer: hasValidChoiceAns ? q.answer : null,
        answerIdx: hasValidChoiceAns ? q.answer : null,
        passage: q.passage || null,
        subBox: q.subBox || q.passage || null,
        dailyModule: q.dailyModule || null,
        dailyTitle: q.dailyTitle || null,
        country: q.country || null,
        mapQuery: q.mapQuery || null,
        inputType: q.inputType || null,
        correctText: q.correctText || null,
        acceptAnswers: q.acceptAnswers ? [...q.acceptAnswers] : null,
        reviewed: false,
        reviewCount: 0,
        reviewedDates: [],
        reviewLogs: [],
      });
      state.wrongNotes = state.wrongNotes.slice(0, 100);
    }

    function processQuizEvaluation(q, isCorrect, userWrongText = null) {
      const s = quizSession;
      const isDirectInput = q.inputType === 'spelling' || q.inputType === 'spellbuilder' || q.inputType === 'hanja_text';
      const usedHint = (s.hintLevel || 0) > 0 || Boolean(s.showHint);
      playSfx(isCorrect ? 'correct' : 'wrong');

      if (!s.isRetrying) {
        if (typeof updateLeitnerStat === 'function' && !q.isDelayedRetry) {
          if (q.hanjaChar && state.hanjaStats) updateLeitnerStat(state.hanjaStats, q.hanjaChar, isCorrect, usedHint);
          if (q.idiomId && state.idiomStats) updateLeitnerStat(state.idiomStats, q.idiomId, isCorrect, usedHint);
          if (q.engWord && state.englishStats) updateLeitnerStat(state.englishStats, q.engWord, isCorrect, usedHint);
          if (q.korId && state.koreanStats) updateLeitnerStat(state.koreanStats, q.korId, isCorrect, usedHint);
          if (q.histId && state.historyStats) updateLeitnerStat(state.historyStats, q.histId, isCorrect, usedHint);
          if (q.flagCode && state.flagStats) updateLeitnerStat(state.flagStats, q.flagCode, isCorrect, usedHint);
          if (q.dailyModule) {
            state.dailyLearning ||= {};
            updateLeitnerStat(state.dailyLearning, q.dailyModule, isCorrect, usedHint);
          }
        }

        if (isCorrect) {
          if (!q.isDelayedRetry) {
            s.firstTryCorrectCount += 1;
          }
          if (q.dailyKey && state.dailyPending && state.dailyPending[q.dailyKey]) {
            delete state.dailyPending[q.dailyKey];
          }
          recordDailyActivity(true);
        } else {
          if (!q.isDelayedRetry) {
            s.wrongIndices.add(s.index);
            const allowDelayedRetry = s.mode !== 'virtualMock' && s.mode !== 'dailyExam' && s.mode !== 'wrong';
            if (allowDelayedRetry && !q._retryQueued) {
              q._retryQueued = true;
              s.questions.push({
                ...q,
                id: `${q.id || s.index}_retry`,
                isDelayedRetry: true,
                questionStartedAt: null,
              });
            }
          }
          const wrongLabel = q.hanjaChar ? `${q.hanjaChar} (${q.type})`
            : q.engWord ? `${q.engWord} (${q.type})`
            : q.korId ? `${q.type}`
            : q.idiomId ? `${q.highlight || q.type}`
            : q.histId ? `${q.type}`
            : q.flagCode ? `${q.choices?.[q.answer] || q.flagCode}`
            : q.type;
          const wrongKey = q.hanjaChar || q.engWord || q.korId || q.idiomId || q.histId || q.flagCode || q.id;
          recordDailyActivity(false, { key: wrongKey, label: wrongLabel, type: q.type });

          if (q.dailyKey) {
            state.dailyPending ||= {};
            state.dailyPending[q.dailyKey] = { question: { ...q }, nextDue: addDaysKey(1) };
          }
          upsertWrongNoteItem(q, s, isDirectInput, userWrongText);
        }
        if (typeof saveState === 'function') saveState();
      }

      renderStage();
    }

    function nextQuizStep() {
      const s = quizSession;
      if (!s) return;
      const q = s.questions[s.index];
      const isDirectInput = q.inputType === 'spelling' || q.inputType === 'spellbuilder' || q.inputType === 'hanja_text';
      const isCorrect = isDirectInput ? isTypedAnswerCorrect(q, s.typedAnswer) : (s.selected === q.answer);

      if (!isCorrect && s.isRetrying) {
        s.selected = null;
        s.typedAnswer = '';
        s.showHint = false;
        s.isAnswered = false;
        s.hintLevel = 0;
        s.evidencePicked = -1;
        q.questionStartedAt = Date.now();
        renderStage();
        return;
      }

      if (s.index + 1 < s.questions.length) {
        jumpToQuizIndex(s.index + 1);
        return;
      }

      const firstUnansweredIdx = s.questions.findIndex((item) => !s.responses?.has(item));
      if (firstUnansweredIdx >= 0) {
        showToast(`아직 풀지 않은 ${firstUnansweredIdx + 1}번 문제로 이동해요!`, 'amber');
        jumpToQuizIndex(firstUnansweredIdx);
        return;
      }

      completeCurrentQuizSession(false);
    }

    function completeCurrentQuizSession(timedOut = false) {
      const s = quizSession;
      if (!s || s.completed) return;
      stopMockTimer();
      s.completed = true;
      s.timedOut = timedOut;

      const baseQuestions = s.questions.filter(q => !q.isDelayedRetry);
      const baseTotal = baseQuestions.length || s.questions.length;
      const accuracy = baseTotal > 0 ? (s.firstTryCorrectCount / baseTotal) : 0;

      if (s.mode === 'virtualMock') {
        const key = String(s.mockStage || 'virtualMock');
        const prev = state.mockRecords[key] || { attempts: 0, bestScore: 0 };
        prev.attempts += 1;
        prev.bestScore = Math.max(prev.bestScore, s.firstTryCorrectCount);
        prev.lastDate = new Date().toLocaleDateString('ko-KR');
        state.mockRecords[key] = prev;
        saveState();
      }

      // 20_daily_exam_board.js가 로드되지 않은 환경에서만 폴백 기록 (중복 스티커/기록 방지)
      if (s.mode === 'dailyExam' && typeof window.ensureDailyExamState !== 'function') {
        const examState = state.dailyExam || { passScore: 80, stamps: 0, totalAttempts: 0, lastScore: null, lastDate: null, history: [] };
        state.dailyExam = examState;
        const scorePct = Math.min(100, Math.round((s.firstTryCorrectCount / Math.max(1, baseTotal)) * 100));
        const passScore = typeof examState.passScore === 'number' ? examState.passScore : 80;
        const stampEarned = scorePct >= passScore;
        if (stampEarned && examState.stamps < 50) {
          examState.stamps += 1;
          playSfx('achieve');
          launchConfetti(false, 'SR');
          showToast(`🌟 ${scorePct}점 달성! 칭찬스티커 +1 (${examState.stamps}/50)`, 'amber');
        } else {
          showToast(`📊 데일리 누적 시험 ${scorePct}점 기록 완료! (스티커 기준 ${passScore}점)`, 'sky');
        }
        examState.totalAttempts += 1;
        examState.lastScore = scorePct;
        examState.lastDate = getTodayKey();
        examState.history.unshift({
          date: getTodayKey(),
          rangeLabel: s.examRangeLabel || '',
          score: scorePct,
          correct: s.firstTryCorrectCount,
          total: baseTotal,
          passScore,
          stamped: stampEarned,
        });
        examState.history = examState.history.slice(0, 30);
        s.examPassScore = passScore;
        s.stampEarned = stampEarned;
        s.totalStampsNow = examState.stamps;
        saveState();
      }

      // C1: 세션 정답률 80% 이상 + 2초 이상 정상 풀이한 문항만 카드팩 게이지 반영
      if (accuracy >= 0.8) {
        const validPackQuestions = baseQuestions.filter((q) => {
          const resp = s.responses && typeof s.responses.get === 'function' ? s.responses.get(q) : null;
          if (!resp || !resp.isCorrect) return false;
          const ms = Number(resp.elapsedMs || q.elapsedMs || 0);
          return ms === 0 || ms >= 2000;
        });
        const packCreditCount = validPackQuestions.length;
        const rushedCount = Math.max(0, s.firstTryCorrectCount - packCreditCount);
        if (rushedCount > 0 && typeof showToast === 'function') {
          showToast(`⏱️ 2초 미만으로 너무 빨리 누른 ${rushedCount}문제는 카드팩 게이지에서 제외되었어요!`, 'amber');
        }
        if (packCreditCount > 0) {
          addSolvedAndMaybeReward(packCreditCount, true);
        }
      } else {
        showToast(`정답률 ${Math.round(accuracy * 100)}% — 80% 이상 달성하면 카드팩 게이지가 올라가요!`, 'amber');
      }

      // E1: 정답률 80% 이상일 때 섹션 완주 인정
      if (accuracy >= 0.8) {
        if (s.mode === 'practice') recordHanjaSubClear('practice');
        if (s.mode === 'idiom') recordHanjaSubClear('idiom');
        if (s.mode === 'english') recordEnglishSubClear('WORDS');
        if (s.mode === 'korean' || s.mode === 'koreanMulti') markSectionCompleted('korean');
        if (s.mode === 'flags' || s.mode === 'history') markSectionCompleted('social');
      }

      if (s.dailyModKey) {
        const targetDate = s.dailyTargetDate || getTodayKey();
        const isPastDate = targetDate < getTodayKey();
        const gotAllClearPack = markDailyModuleDone(s.dailyModKey, targetDate);
        if (s.dailyModKey === 'news' && targetDate === getTodayKey()) {
          showToast('📰 오늘의 신문 미션 완료! 이제 모든 과목 메뉴가 열렸어요! 🎉', 'green');
        }
        if (gotAllClearPack) {
          playSfx('achieve');
          launchConfetti(false, 'UR');
          showToast(isPastDate ? `🌟 ${targetDate} 빠진 데일리 5종 올클리어! 보너스 카드 +1팩 획득!` : '🌟 오늘의 데일리 미션 5종 올클리어! 보너스 카드 +1팩 획득!', 'amber');
        }
      }

      if (state.autoBackupOnFinish) {
        exportBackup(true);
      }

      renderStage();
    }

    function retryUnreviewedWrongNotes() {
      const unrev = (state.wrongNotes || []).filter(w => !w.reviewed);
      if (unrev.length === 0) {
        showToast('복습할 미완료 오답이 없어요!', 'green');
        return;
      }

      const qs = unrev.slice(0, 15).map((w, idx) => {
        if (Array.isArray(w.choices) && w.choices.length >= 2) {
          let rawAns = typeof w.answerIdx === 'number' && w.choices[w.answerIdx] !== undefined
            ? w.answerIdx
            : (typeof w.answer === 'number' && w.choices[w.answer] !== undefined
              ? w.answer
              : w.choices.findIndex(c => String(c).trim() === String(w.correctAnswer || '').trim()));
          if (rawAns >= 0 && rawAns < w.choices.length) {
            const mixed = shuffleChoices(w.choices, rawAns);
            return {
              id: `wrong_retry_${w.id}_${idx}`,
              wrongNoteId: w.id,
              type: `📕 오답 재도전 · ${w.type}`,
              question: w.question,
              highlight: w.highlight || null,
              flagCode: w.flagCode || null,
              subBox: w.subBox || null,
              inputType: w.inputType || null,
              correctText: w.correctText || null,
              acceptAnswers: w.acceptAnswers || null,
              choices: mixed.choices,
              answer: mixed.answer,
              explain: w.explain,
            };
          }
        }
        const fallbackChoices = [w.correctAnswer, w.userAnswer, '다시 확인 필요', '해당 없음'].filter(Boolean);
        const uniq = Array.from(new Set(fallbackChoices));
        while (uniq.length < 4) uniq.push(`보기 ${uniq.length + 1}`);
        const mixed = shuffleChoices(uniq.slice(0, 4), 0);
        return {
          id: `wrong_retry_${w.id}_${idx}`,
          wrongNoteId: w.id,
          type: `📕 오답 재도전 · ${w.type}`,
          question: w.question,
          highlight: w.highlight || null,
          flagCode: w.flagCode || null,
          choices: mixed.choices,
          answer: mixed.answer,
          explain: w.explain,
        };
      });

      quizSession = {
        mode: 'wrong',
        title: `📕 오답노트 미복습 재도전 (${qs.length}문제)`,
        questions: qs,
        index: 0,
        selected: null,
        typedAnswer: '',
        showHint: false,
        isAnswered: false,
        isRetrying: false,
        firstTryCorrectCount: 0,
        wrongIndices: new Set(),
        completed: false,
        earnedPacks: 0,
      };
      renderStage();
    }

    function renderWrongNotes(root) {
      if (window.CardEvolution && typeof window.CardEvolution.renderWrongNotes === 'function') {
        return window.CardEvolution.renderWrongNotes(root);
      }
      if (!document.querySelector('script[src*="24_card_evolution.js"]')) {
        const evoScript = document.createElement('script');
        evoScript.src = './js/24_card_evolution.js';
        evoScript.onload = () => {
          if (typeof currentTab !== 'undefined' && currentTab === 'wrong' && typeof renderStage === 'function') {
            renderStage();
          }
        };
        document.body.appendChild(evoScript);
      }

      const notes = state.wrongNotes || [];
      const unrevCount = notes.filter(n => !n.reviewed).length;
      const revCount = notes.length - unrevCount;

      root.innerHTML = `
        <section class="bg-white rounded-3xl border-2 border-skyNote-200 p-7 shadow-sm">
          <div class="flex items-center justify-between flex-wrap gap-3 mb-6">
            <div>
              <h2 class="text-3xl font-extrabold text-slate-800">📕 오답노트 (${notes.length}개)</h2>
              <p class="text-sm font-bold text-slate-500 mt-1">
                미복습 <b class="text-rose-600">${unrevCount}개</b> · 복습 완료 <b class="text-emerald-600">${revCount}개</b>
              </p>
            </div>
            <div class="flex items-center gap-2 flex-wrap">
              ${unrevCount > 0 ? `
                <button onclick="retryUnreviewedWrongNotes()" class="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-extrabold shadow cursor-pointer">
                  🔥 미복습 오답 (${Math.min(15, unrevCount)}문제) 바로 다시 풀기
                </button>
              ` : ''}
              ${notes.length > 0 ? `
                <button onclick="clearWrongNotes()" class="px-4 py-2 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 text-xs font-extrabold cursor-pointer">오답 비우기</button>
              ` : ''}
            </div>
          </div>

          ${notes.length === 0 ? `
            <div class="text-center py-14 text-slate-400 font-bold">
              <div class="text-5xl mb-3">✨</div>
              <p class="text-lg">아직 틀린 문제가 없어요! 대단해요!</p>
            </div>
          ` : `
            <div class="space-y-3">
              ${notes.map(w => `
                <div class="p-4 rounded-2xl border ${w.reviewed ? 'bg-emerald-50/40 border-emerald-200' : 'bg-rose-50/40 border-rose-200'} flex items-center justify-between gap-4 flex-wrap">
                  <div class="flex items-center gap-3.5">
                    ${w.flagCode ? `
                      ${renderQuizFlagBox(w.flagCode, 'w-14 h-9 rounded-lg border border-slate-200 shrink-0')}
                    ` : w.highlight ? `
                      <div class="hanja-font w-14 h-14 rounded-2xl bg-white border border-rose-200 flex items-center justify-center text-3xl font-bold text-slate-800 shrink-0">${w.highlight}</div>
                    ` : ''}
                    <div>
                      <div class="flex items-center gap-2 flex-wrap mb-0.5">
                        <span class="px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                          w.reviewed ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                        }">${w.reviewed ? '✅ 복습 완료' : '📌 미복습'}</span>
                        <span class="text-xs font-extrabold text-slate-500">${w.date} · ${w.type}</span>
                      </div>
                      <div class="text-base font-extrabold text-slate-800">${w.question}</div>
                      <div class="text-sm font-bold text-slate-600 mt-1">
                        내 답: <span class="text-rose-600 line-through">${w.userAnswer}</span> → 정답: <span class="text-emerald-700">${w.correctAnswer}</span>
                      </div>
                      <div class="text-xs font-bold text-slate-500 mt-1">${w.explain}</div>
                    </div>
                  </div>
                </div>
              `).join('')}
            </div>
          `}
        </section>
      `;
    }

    function clearWrongNotes() {
      state.wrongNotes = [];
      saveState();
      showToast('오답노트를 깨끗이 비웠어요!', 'sky');
      renderStage();
    }
