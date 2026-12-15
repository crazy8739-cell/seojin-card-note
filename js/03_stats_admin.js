// 3-3~3-4. 학습 현황 · 관리자 모드 · 데일리 연속 달성 보상
// [자동 분리] 이 파일은 순서가 중요합니다: HTML의 <script src> 순서를 바꾸지 마세요.
    /*************************************************************************
     * 3-3. 학습 현황(D1) · 구구단 문제별 기록(D2) · 모의고사 타이머(D3) · 백업 알림(D4)
     *************************************************************************/
    const MOCK_EXAM_TIME_LIMIT_SEC = 40 * 60; // 모의고사 제한 시간 (40분 = 2400초, 상수로 조절 가능)
    const BACKUP_REMIND_DAYS = 3;             // 백업 알림 기준 일수 (3일)
    const MAX_DAILY_NEW_PER_SUBJECT = 10;     // 과목당 하루 신규(미출제) 항목 상한
    const DAILY_VIEW_YM_KEY = 'seojin_daily_archive_ym_v1';

    // 데일리 연속 달성(Streak) 보상 기준 (2026-12-08 완료분부터 인정 · 밀린 날짜 소급 연결 · 끊기면 1일부터 리셋)
    const DAILY_STREAK_START_DATE = '2026-12-08';
    const DAILY_STREAK_MILESTONES = [
      { days: 3,  packs: 1, stickers: 0, label: '3일 연속' },
      { days: 7,  packs: 2, stickers: 1, label: '7일 연속' },
      { days: 14, packs: 3, stickers: 2, label: '14일 연속' },
      { days: 30, packs: 5, stickers: 4, label: '30일 연속' },
    ];

    let dailyArchiveViewYm = null;
    try {
      const savedYm = localStorage.getItem(DAILY_VIEW_YM_KEY);
      if (/^\d{4}-\d{2}$/.test(String(savedYm || ''))) dailyArchiveViewYm = savedYm;
    } catch {}

    function setDailyArchiveMonth(ymStr) {
      if (!/^\d{4}-\d{2}$/.test(String(ymStr || ''))) return;
      dailyArchiveViewYm = ymStr;
      try { localStorage.setItem(DAILY_VIEW_YM_KEY, ymStr); } catch {}
      if (typeof renderStage === 'function') renderStage();
    }

    function shiftDailyArchiveMonth(deltaMonths = 1) {
      const today = typeof getTodayKey === 'function' ? getTodayKey() : '2026-12-13';
      const baseYm = dailyArchiveViewYm || (activeMissionDate && /^\d{4}-\d{2}-\d{2}$/.test(activeMissionDate) ? activeMissionDate.slice(0, 7) : today.slice(0, 7));
      const [yStr, mStr] = baseYm.split('-');
      const d = new Date(Date.UTC(Number(yStr), Number(mStr) - 1 + Number(deltaMonths || 0), 1));
      const nextYm = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
      setDailyArchiveMonth(nextYm);
    }

    function recordDailyNewItem(subjectKey) {
      const today = getTodayKey();
      if (!state.dailyNewTracker || state.dailyNewTracker.date !== today) {
        state.dailyNewTracker = { date: today, counts: {} };
      }
      state.dailyNewTracker.counts[subjectKey] = (state.dailyNewTracker.counts[subjectKey] || 0) + 1;
    }

    function applyDailyNewCap(pool, statsMap, keyFn, subjectKey) {
      if (!Array.isArray(pool) || pool.length === 0) return [];
      const today = getTodayKey();
      if (!state.dailyNewTracker || state.dailyNewTracker.date !== today) {
        state.dailyNewTracker = { date: today, counts: {} };
      }
      const usedNew = state.dailyNewTracker.counts[subjectKey] || 0;
      const remainNew = Math.max(0, MAX_DAILY_NEW_PER_SUBJECT - usedNew);
      const seenItems = pool.filter(x => (statsMap?.[keyFn(x)]?.seen || 0) > 0);
      const unseenItems = shuffle(pool.filter(x => (statsMap?.[keyFn(x)]?.seen || 0) === 0)).slice(0, remainNew);
      const combined = [...seenItems, ...unseenItems];
      return combined.length > 0 ? combined : pool;
    }

    function getDueItemsBySubject() {
      const today = getTodayKey();
      const isDue = (st) => Boolean(st && st.nextDue && st.nextDue <= today);
      return {
        daily: Object.values(state.dailyPending || {}).filter(item => item.nextDue <= today),
        hanja:   HANJA_180.filter(h => isDue(state.hanjaStats?.[h.char])),
        english: ENGLISH_WORDS.filter(w => isDue(state.englishStats?.[w.word])),
        korean:  getAllKoreanItems().filter(k => isDue(state.koreanStats?.[k.id])),
        idiom:   IDIOM_LIST.filter(i => isDue(state.idiomStats?.[i.id])),
        history: KOREAN_HISTORY.filter(h => isDue(state.historyStats?.[h.id])),
        flags:   (typeof getCountriesPool === 'function' ? getCountriesPool() : []).filter(c => isDue(state.flagStats?.[c.code])),
      };
    }

    let dailyNewsBypassedForSession = false;

    const DAILY_MODULE_META = [
      { key: 'news',    icon: '📰', label: '오늘의 신문',       badge: '필수 · 3문제', color: 'emerald' },
      { key: 'math',    icon: '🧮', label: '오늘의 사고력 수학', badge: '보너스 · 2문제', color: 'skyNote' },
      { key: 'history', icon: '🏛️', label: '오늘의 역사',       badge: '보너스 · 2문제', color: 'indigo' },
      { key: 'hanja',   icon: '🏮', label: '오늘의 신문 한자어', badge: '보너스 · 2문제', color: 'amber' },
      { key: 'world',   icon: '🌍', label: '오늘의 세계 탐험',   badge: '보너스 · 2문제', color: 'teal' },
    ];

    let activeMissionDate = null;

    function getDailyModulesByDateStore() {
      if (!state.dailyModulesByDate || typeof state.dailyModulesByDate !== 'object') {
        state.dailyModulesByDate = {};
      }
      return state.dailyModulesByDate;
    }

    function getDailyMissedBonusStore() {
      if (!state.dailyMissedBonusClaimedDates || typeof state.dailyMissedBonusClaimedDates !== 'object') {
        state.dailyMissedBonusClaimedDates = {};
      }
      return state.dailyMissedBonusClaimedDates;
    }

    function getDailyStreakClaimedStore() {
      if (!state.dailyStreakClaimed || typeof state.dailyStreakClaimed !== 'object') {
        state.dailyStreakClaimed = {};
      }
      return state.dailyStreakClaimed;
    }

    function shiftDateKeyStr(dateStr, deltaDays) {
      const d = new Date(`${dateStr}T12:00:00Z`);
      d.setUTCDate(d.getUTCDate() + Number(deltaDays || 0));
      return d.toISOString().slice(0, 10);
    }

    function syncDailyDoneStores(st = state) {
      if (!st || typeof st !== 'object') return false;
      if (!st.dailyModulesByDate || typeof st.dailyModulesByDate !== 'object') {
        st.dailyModulesByDate = {};
      }
      if (!st.dailyMissedBonusClaimedDates || typeof st.dailyMissedBonusClaimedDates !== 'object') {
        st.dailyMissedBonusClaimedDates = {};
      }
      const store = st.dailyModulesByDate;
      let changed = false;

      // 1) dailyModulesDone(오늘/이전 날짜)에 있는 완료 기록을 날짜별 영구 저장소(dailyModulesByDate)로 보존
      const dmd = st.dailyModulesDone;
      if (dmd && /^\d{4}-\d{2}-\d{2}$/.test(String(dmd.date || '')) && dmd.done && typeof dmd.done === 'object') {
        const dKey = dmd.date;
        const trueKeys = DAILY_MODULE_META.map(m => m.key).filter(k => Boolean(dmd.done[k]));
        if (trueKeys.length > 0) {
          if (!store[dKey] || typeof store[dKey] !== 'object') store[dKey] = {};
          trueKeys.forEach(k => {
            if (!store[dKey][k]) {
              store[dKey][k] = true;
              changed = true;
            }
          });
        }
      }

      // 2) 오늘의 신문 완료일(dailyNewsCompletedDate)도 날짜별 영구 저장소에 반영
      if (/^\d{4}-\d{2}-\d{2}$/.test(String(st.dailyNewsCompletedDate || ''))) {
        const nDate = st.dailyNewsCompletedDate;
        if (!store[nDate] || typeof store[nDate] !== 'object') store[nDate] = {};
        if (!store[nDate].news) {
          store[nDate].news = true;
          changed = true;
        }
      }

      // 3) 5종 올클리어 보상 수령일(dailyAllBonusClaimedDate)이 남아 있으면 해당 날짜 5종 완료 기록도 자동 복구·보존
      if (/^\d{4}-\d{2}-\d{2}$/.test(String(st.dailyAllBonusClaimedDate || ''))) {
        const bDate = st.dailyAllBonusClaimedDate;
        if (!store[bDate] || typeof store[bDate] !== 'object') store[bDate] = {};
        DAILY_MODULE_META.forEach(m => {
          if (!store[bDate][m.key]) {
            store[bDate][m.key] = true;
            changed = true;
          }
        });
        if (!st.dailyMissedBonusClaimedDates[bDate]) {
          st.dailyMissedBonusClaimedDates[bDate] = true;
          changed = true;
        }
      }

      return changed;
    }

    function getDailyDoneMapReadOnly(targetDate = null) {
      const today = getTodayKey();
      const dKey = targetDate || today;
      syncDailyDoneStores(state);
      const store = getDailyModulesByDateStore();
      return (store[dKey] && typeof store[dKey] === 'object') ? store[dKey] : {};
    }

    function isDailyAllDoneOnDate(dKey) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dKey || ''))) return false;
      const map = getDailyDoneMapReadOnly(dKey);
      return DAILY_MODULE_META.every(m => Boolean(map[m.key]));
    }

    const DAILY_STREAK_CYCLE_LEN = 30;

    function getDailyMissionStreakInfo() {
      const today = getTodayKey();
      const todayDone = isDailyAllDoneOnDate(today);
      const yesterday = shiftDateKeyStr(today, -1);
      const yesterdayDone = yesterday >= DAILY_STREAK_START_DATE && isDailyAllDoneOnDate(yesterday);

      let anchor = null;
      if (today >= DAILY_STREAK_START_DATE && todayDone) {
        anchor = today;
      } else if (yesterdayDone) {
        anchor = yesterday;
      }

      let totalStreak = 0;
      let rawCycleStartDate = null;

      if (anchor) {
        let cursor = anchor;
        while (cursor >= DAILY_STREAK_START_DATE && isDailyAllDoneOnDate(cursor)) {
          totalStreak += 1;
          rawCycleStartDate = cursor;
          cursor = shiftDateKeyStr(cursor, -1);
        }
      }

      // 30일 완주 시 보상 지급 후 다음 날부터 새 1일로 초기화 (반복 도전 가능)
      const completedCycles = Math.floor(totalStreak / DAILY_STREAK_CYCLE_LEN);
      let currentStreak = 0;
      let cycleIndex = 0;
      let cycleStartDate = null;
      let isCycleJustCompleted = false;

      if (totalStreak > 0) {
        if (totalStreak % DAILY_STREAK_CYCLE_LEN === 0) {
          if (todayDone) {
            // 오늘 30일째 완주: 30일 달성 축하 화면 표시 후 내일부터 새로 1일 시작
            currentStreak = DAILY_STREAK_CYCLE_LEN;
            cycleIndex = Math.max(0, completedCycles - 1);
            cycleStartDate = shiftDateKeyStr(rawCycleStartDate, cycleIndex * DAILY_STREAK_CYCLE_LEN);
            isCycleJustCompleted = true;
          } else {
            // 어제 30일째 완주 완료: 오늘은 새 사이클 0일차 (오늘 완료 시 새로 1일 시작)
            currentStreak = 0;
            cycleIndex = completedCycles;
            cycleStartDate = today;
          }
        } else {
          cycleIndex = Math.floor((totalStreak - 1) / DAILY_STREAK_CYCLE_LEN);
          currentStreak = ((totalStreak - 1) % DAILY_STREAK_CYCLE_LEN) + 1;
          cycleStartDate = shiftDateKeyStr(rawCycleStartDate, cycleIndex * DAILY_STREAK_CYCLE_LEN);
        }
      }

      const claimedStore = getDailyStreakClaimedStore();
      const nextMilestone = DAILY_STREAK_MILESTONES.find(m => currentStreak < m.days) || null;
      const daysLeftToNext = nextMilestone ? Math.max(0, nextMilestone.days - currentStreak) : 0;

      return {
        startDate: DAILY_STREAK_START_DATE,
        today,
        todayDone,
        totalStreak,
        rawCycleStartDate,
        completedCycles,
        cycleIndex,
        isCycleJustCompleted,
        currentStreak,
        cycleStartDate,
        nextMilestone,
        daysLeftToNext,
        milestones: DAILY_STREAK_MILESTONES.map(m => ({
          ...m,
          reached: currentStreak >= m.days,
          claimed: Boolean(cycleStartDate && claimedStore[`${cycleStartDate}_${m.days}`]),
        })),
      };
    }

    function evaluateDailyStreakRewards() {
      const info = getDailyMissionStreakInfo();
      if (!info.rawCycleStartDate || info.totalStreak <= 0) return [];

      const claimedStore = getDailyStreakClaimedStore();
      const grantedList = [];
      const maxCycleIdx = Math.floor((info.totalStreak - 1) / DAILY_STREAK_CYCLE_LEN);

      // 밀린 날짜 소급 완료로 30일 경계를 넘어가더라도 각 30일 사이클별 보상을 누락·중복 없이 지급
      for (let cIdx = 0; cIdx <= maxCycleIdx; cIdx++) {
        const cStart = shiftDateKeyStr(info.rawCycleStartDate, cIdx * DAILY_STREAK_CYCLE_LEN);
        const cDays = Math.min(DAILY_STREAK_CYCLE_LEN, info.totalStreak - cIdx * DAILY_STREAK_CYCLE_LEN);

        DAILY_STREAK_MILESTONES.forEach(m => {
          if (cDays >= m.days) {
            const claimKey = `${cStart}_${m.days}`;
            if (!claimedStore[claimKey]) {
              claimedStore[claimKey] = {
                date: info.today,
                cycleStart: cStart,
                cycleIndex: cIdx,
                days: m.days,
                packs: m.packs,
                stickers: m.stickers,
                at: Date.now(),
              };
              state.packs = (state.packs || 0) + m.packs;
              let actualStickers = 0;
              if (m.stickers > 0 && typeof window.grantPraiseStickers === 'function') {
                actualStickers = window.grantPraiseStickers(
                  m.stickers,
                  `데일리 미션 ${m.days}일 연속 달성 보너스!`,
                  '데일리 연속 달성'
                );
              }
              grantedList.push({ ...m, actualStickers });
            }
          }
        });
      }

      if (grantedList.length > 0) {
        saveState();
        if (typeof playSfx === 'function') {
          try { playSfx('achieve'); } catch {}
        }
        if (typeof launchConfetti === 'function') {
          try { launchConfetti(true, 'UR'); } catch {}
        }
        grantedList.forEach(g => {
          const stickerTxt = g.stickers > 0 ? ` + 칭찬스티커 +${g.stickers}개` : '';
          const resetTxt = g.days === DAILY_STREAK_CYCLE_LEN ? ' (내일부터 새로 1일 시작!)' : '';
          if (typeof showToast === 'function') {
            showToast(`🔥 데일리 ${g.days}일 연속 달성! 보너스 카드팩 +${g.packs}팩${stickerTxt} 지급!${resetTxt}`, 'amber');
          }
        });
      }

      return grantedList;
    }

    function renderDailyStreakBannerHtml() {
      const info = getDailyMissionStreakInfo();
      const nextM = info.nextMilestone;
      const nextRewardText = nextM
        ? `카드팩 +${nextM.packs}팩${nextM.stickers > 0 ? ` · 칭찬스티커 +${nextM.stickers}개` : ''}`
        : '30일 연속 완주! 내일부터 새로 1일 시작!';
      const roundTag = info.cycleIndex > 0 ? ` · ${info.cycleIndex + 1}회차` : '';

      let statusText = '';
      if (info.isCycleJustCompleted) {
        statusText = '👑 30일 완주 보상 수령 완료! 내일 5종 완료 시 새로 1일부터 시작돼요!';
      } else if (info.todayDone) {
        statusText = '✅ 오늘 5종 완료! 내일도 이어가면 연속 기록이 쌓여요';
      } else if (info.currentStreak > 0) {
        statusText = `📌 오늘 5종 완료 시 ${info.currentStreak + 1}일 연속!`;
      } else if (info.completedCycles > 0) {
        statusText = `🎉 30일 완주 ${info.completedCycles}회 달성! 오늘 5종을 완료하면 새 1일 연속이 시작돼요!`;
      } else {
        statusText = '📌 오늘 5종을 완료하면 1일 연속이 시작돼요!';
      }

      return `
        <div class="daily-streak-banner mb-6 p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-amber-50 via-orange-50 to-rose-50 border-2 border-amber-300 shadow-xs">
          <div class="flex items-center justify-between flex-wrap gap-3 mb-3">
            <div class="flex items-center gap-2.5 flex-wrap">
              <span class="daily-streak-badge px-3 py-1 rounded-full bg-orange-500 text-white text-xs font-extrabold whitespace-nowrap">
                🔥 데일리 연속 ${info.currentStreak}일째${roundTag}
              </span>
              <span class="daily-streak-status text-xs font-extrabold text-amber-900">
                ${statusText}
              </span>
            </div>
            <div class="daily-streak-next-pill text-xs font-extrabold px-3 py-1.5 rounded-xl bg-white border border-amber-300 text-amber-900">
              ${nextM
                ? `🎯 다음 보상(${nextM.days}일 · <b>${info.daysLeftToNext}일 남음</b>): <span class="text-rose-600">${nextRewardText}</span>`
                : `👑 <span class="text-emerald-700">${nextRewardText}</span>`}
            </div>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
            ${info.milestones.map(m => {
              const isNext = nextM && nextM.days === m.days;
              const stateCls = m.reached
                ? 'is-reached bg-emerald-100 border-emerald-400 text-emerald-900'
                : isNext
                  ? 'is-next bg-white border-orange-400 text-slate-800 ring-2 ring-orange-200'
                  : 'is-locked bg-white border-amber-200 text-slate-600';
              return `
                <div class="daily-streak-card px-3 py-2.5 rounded-xl border ${stateCls} flex flex-col justify-between">
                  <div class="flex items-center justify-between gap-1">
                    <span class="text-xs font-extrabold whitespace-nowrap">${m.reached ? '✅' : (isNext ? '🎯' : '🔒')} ${m.days}일 연속</span>
                    <span class="daily-streak-dday text-[10px] font-extrabold whitespace-nowrap ${m.reached ? 'text-emerald-700' : (isNext ? 'text-orange-600' : 'text-slate-500')}">
                      ${m.reached ? '달성' : `D-${Math.max(0, m.days - info.currentStreak)}`}
                    </span>
                  </div>
                  <div class="daily-streak-reward text-[11px] font-bold mt-1 whitespace-nowrap">
                    🎁 +${m.packs}팩${m.stickers > 0 ? ` · 🌟 +${m.stickers}스티커` : ''}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
          <div class="daily-streak-footnote mt-2.5 text-[11px] font-bold text-amber-800">
            💡 ${info.startDate} 완료분부터 인정 · 건너뛴 날도 나중에 5종 완료하면 연속으로 연결돼요! (30일 완주 또는 중단 시 새로 1일부터 시작)
          </div>
        </div>
      `;
    }

    function getDailyDoneMap(targetDate = null) {
      const today = getTodayKey();
      const dKey = targetDate || today;
      // 날짜가 바뀌어 dailyModulesDone을 초기화하기 전에 이전 날짜 기록을 dailyModulesByDate로 먼저 보존
      syncDailyDoneStores(state);
      const store = getDailyModulesByDateStore();
      if (!store[dKey] || typeof store[dKey] !== 'object') {
        store[dKey] = {};
      }
      if (dKey === today) {
        if (!state.dailyModulesDone || state.dailyModulesDone.date !== today) {
          state.dailyModulesDone = { date: today, done: { ...store[today] } };
        } else {
          DAILY_MODULE_META.forEach(m => {
            if (state.dailyModulesDone.done?.[m.key] || store[today][m.key]) {
              store[today][m.key] = true;
              state.dailyModulesDone.done[m.key] = true;
            }
          });
        }
        if (state.dailyNewsCompletedDate === today) {
          store[today].news = true;
          state.dailyModulesDone.done.news = true;
        }
      }
      return store[dKey];
    }

    function markDailyModuleDone(modKey, targetDate = null) {
      const today = getTodayKey();
      const dKey = targetDate || today;
      const map = getDailyDoneMap(dKey);
      map[modKey] = true;

      // 오늘/과거 상관없이 항상 날짜별 영구 저장소(dailyModulesByDate)에 직접 기록
      const byDateStore = getDailyModulesByDateStore();
      if (!byDateStore[dKey] || typeof byDateStore[dKey] !== 'object') {
        byDateStore[dKey] = {};
      }
      byDateStore[dKey][modKey] = true;

      if (dKey === today) {
        if (!state.dailyModulesDone || state.dailyModulesDone.date !== today) {
          state.dailyModulesDone = { date: today, done: { ...byDateStore[today] } };
        } else {
          state.dailyModulesDone.done[modKey] = true;
        }
        if (modKey === 'news') {
          state.dailyNewsCompletedDate = today;
        }
        let grantedAllClearPack = false;
        const allDone = DAILY_MODULE_META.every(m => Boolean(byDateStore[today][m.key]));
        const missedBonusStore = getDailyMissedBonusStore();
        if (allDone && state.dailyAllBonusClaimedDate !== today && !missedBonusStore[today]) {
          state.packs += 1;
          state.dailyAllBonusClaimedDate = today;
          missedBonusStore[today] = true;
          grantedAllClearPack = true;
        }
        saveState();
        if (allDone) evaluateDailyStreakRewards();
        return grantedAllClearPack;
      }

      let grantedMissedPack = false;
      const allDoneForPast = DAILY_MODULE_META.every(m => Boolean(byDateStore[dKey][m.key]));
      const missedBonusStore = getDailyMissedBonusStore();
      if (dKey < today && allDoneForPast && !missedBonusStore[dKey]) {
        state.packs += 1;
        missedBonusStore[dKey] = true;
        grantedMissedPack = true;
      }
      saveState();
      if (allDoneForPast) evaluateDailyStreakRewards();
      return grantedMissedPack;
    }

    function isDailyNewsDoneToday() {
      return Boolean(getDailyDoneMap(getTodayKey()).news);
    }

    function getDailyArchiveMap() {
      const map = {};
      if (window.DAILY_NEWS_ARCHIVE && typeof window.DAILY_NEWS_ARCHIVE === 'object') {
        Object.keys(window.DAILY_NEWS_ARCHIVE).forEach(k => {
          const item = window.DAILY_NEWS_ARCHIVE[k];
          if (item && Array.isArray(item.questions) && item.questions.length === 3) {
            map[k] = item;
          }
        });
      }
      if (window.DAILY_NEWS_DATA && window.DAILY_NEWS_DATA.date && Array.isArray(window.DAILY_NEWS_DATA.questions) && window.DAILY_NEWS_DATA.questions.length === 3) {
        if (!map[window.DAILY_NEWS_DATA.date]) {
          map[window.DAILY_NEWS_DATA.date] = window.DAILY_NEWS_DATA;
        }
      }
      return map;
    }

    function selectPastDailyDate(dateStr, modKey = null) {
      const clean = String(dateStr || '').trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return;
      activeMissionDate = clean;
      dailyArchiveViewYm = clean.slice(0, 7);
      try { localStorage.setItem(DAILY_VIEW_YM_KEY, dailyArchiveViewYm); } catch {}
      if (modKey) {
        startDailyModuleSession(modKey, true, clean);
      } else {
        renderStage();
      }
    }

    function getEffectiveDailyDate() {
      const today = getTodayKey();
      if (activeMissionDate && /^\d{4}-\d{2}-\d{2}$/.test(activeMissionDate)) {
        return activeMissionDate;
      }
      return today;
    }

    function getTodayAllDailyData(archive = false, explicitDate = null) {
      const today = getTodayKey();
      const targetDate = (explicitDate && /^\d{4}-\d{2}-\d{2}$/.test(explicitDate))
        ? explicitDate
        : getEffectiveDailyDate();
      const isOtherDate = targetDate !== today;
      const archiveMap = getDailyArchiveMap();
      const hasArchiveEntry = Boolean(archiveMap[targetDate]);
      const isFuture = targetDate > today;
      const published = hasArchiveEntry
        ? archiveMap[targetDate]
        : (targetDate === today ? (window.DAILY_NEWS_DATA || {}) : {});
      const current = published.date === targetDate;
      const raw = (current || archive || isOtherDate || hasArchiveEntry) && Array.isArray(published.questions) && published.questions.length === 3
        ? published
        : {};
      const daySeed = Number(targetDate.replace(/-/g, '')) || 1;
      const fallbackSet = KOREAN_MULTI_SETS[daySeed % KOREAN_MULTI_SETS.length];

      if (isFuture && !hasArchiveEntry) {
        return {
          date: targetDate,
          fallback: false,
          unpreparedFuture: true,
          news: {
            date: targetDate,
            article: null,
            source: '미준비 날짜',
            title: `${targetDate} 미션이 아직 생성되지 않았어요`,
            passage: '아직 생성 전인 날짜입니다. 달력에서 준비된 날짜를 눌러 제목과 본문 첫 화면을 미리 점검해 보세요.',
            questions: [],
          },
          math: { title: '미준비', questions: [] },
          history: { title: '미준비', questions: [] },
          hanja: { title: '미준비', questions: [] },
          world: { title: '미준비', questions: [] },
        };
      }

      const news = (Array.isArray(raw.questions) && raw.questions.length > 0)
        ? {
            date: raw.date || targetDate,
            article: raw.article,
            source: raw.source || '오늘의 과학 읽기',
            title: raw.title || '오늘의 어린이 신문',
            passage: raw.passage || '',
            questions: raw.questions,
          }
        : {
            date: targetDate,
            source: '기본 추천 읽기',
            title: fallbackSet.title,
            passage: fallbackSet.passage,
            questions: fallbackSet.questions,
          };

      const ex = raw.extras || {};

      const math = (ex.math && Array.isArray(ex.math.questions) && ex.math.questions.length > 0)
        ? ex.math
        : {
            title: '오늘의 사고력 수학 (규칙·문장제)',
            questions: [
              {
                id: 'dmath_fb_1', step: '1/2 · 규칙 찾기',
                question: '수 배열의 규칙을 보고 ( ) 안에 들어갈 알맞은 수를 고르세요.',
                subBox: '3 → 6 → 10 → 15 → (  ) → 28',
                choices: ['19', '20', '21', '22'], answer: 2,
                explain: '더해지는 수가 +3, +4, +5, +6, +7로 1씩 커지므로 15 + 6 = 21이에요.'
              },
              {
                id: 'dmath_fb_2', step: '2/2 · 문장제',
                question: '줄을 선 학생은 모두 몇 명인가요?',
                subBox: '서진이가 한 줄로 서 있습니다. 서진이 앞에 4명, 뒤에 7명이 서 있습니다.',
                choices: ['11명', '12명', '13명', '14명'], answer: 1,
                explain: '앞의 4명 + 서진이 본인 1명 + 뒤의 7명 = 모두 12명이에요!'
              }
            ]
          };

      const history = (ex.history && Array.isArray(ex.history.questions) && ex.history.questions.length > 0)
        ? ex.history
        : {
            title: '세종대왕과 훈민정음 창제',
            passage: '조선의 4대 임금 세종대왕은 백성들이 어려운 한자 대신 누구나 쉽게 글을 읽고 쓸 수 있도록 1443년에 훈민정음을 만들었습니다. 훈민정음은 발음 기관의 모양을 본떠 만든 과학적인 문자로, 오늘날 전 세계에서 우수성을 인정받고 있습니다.',
            questions: [
              {
                id: 'dhist_fb_1', step: '1/2 · 사실',
                question: '세종대왕이 훈민정음을 만든 가장 큰 까닭은 무엇인가요?',
                choices: ['백성들이 누구나 쉽게 글을 읽고 쓸 수 있게 하려고', '다른 나라와 무역을 하려고', '궁궐을 크게 지으려고', '새 달력을 만들려고'],
                answer: 0,
                evidence: '백성들이 어려운 한자 대신 누구나 쉽게 글을 읽고 쓸 수 있도록',
                explain: '백성들이 쉽게 글을 배우고 뜻을 펼 수 있게 하려고 만들었어요.'
              },
              {
                id: 'dhist_fb_2', step: '2/2 · 의의',
                question: '훈민정음이 과학적인 문자로 인정받는 까닭은 무엇인가요?',
                choices: ['글자 수가 아주 많기 때문이다.', '발음 기관의 모양을 본떠 만들었기 때문이다.', '돌에 새겨서 만들었기 때문이다.', '노래 가사로만 쓰이기 때문이다.'],
                answer: 1,
                evidence: '훈민정음은 발음 기관의 모양을 본떠 만든 과학적인 문자로',
                explain: '소리 나는 입·혀·목구멍 모양을 본떠 만든 독창적이고 과학적인 문자예요.'
              }
            ]
          };

      const hanja = (ex.hanja && Array.isArray(ex.hanja.questions) && ex.hanja.questions.length > 0)
        ? ex.hanja
        : {
            title: '오늘의 핵심 한자어 (과학·탐구)',
            questions: [
              {
                id: 'dhanja_fb_1', step: '1/2 · 신문 한자어', highlight: '科學',
                question: '한자어 「科學(과학)」에서 學(배울 학)과 함께 쓰인 科의 뜻으로 알맞은 것은?',
                choices: ['나눌·분류할 과', '바다 과', '노래 과', '달릴 과'], answer: 0,
                explain: '科學(과학)은 자연의 이치를 체계적으로 나누어(科) 배우는(學) 학문이에요.'
              },
              {
                id: 'dhanja_fb_2', step: '2/2 · 신문 한자어', highlight: '自然',
                question: '한자어 「自然(자연)」의 뜻풀이로 가장 알맞은 것은?',
                choices: ['사람이 기계로 만든 것', '스스로 그러하게 이루어진 산과 들, 하늘', '아주 빠르게 달리는 것', '옛날 임금이 살던 집'], answer: 1,
                explain: '自(스스로 자) + 然(그럴 연) = 사람의 힘을 빌리지 않고 저절로 이루어진 세상을 뜻해요.'
              }
            ]
          };

      const world = (ex.world && Array.isArray(ex.world.questions) && ex.world.questions.length > 0)
        ? ex.world
        : {
            title: '🌍 오늘의 세계 탐험: 스위스',
            country: '스위스',
            passage: '스위스는 유럽의 중앙에 있는 나라로, 눈 덮인 높은 알프스산맥으로 유명합니다. 수도는 베른이며, 정교한 시계와 달콤한 초콜릿, 치즈 퐁듀가 세계적으로 잘 알려져 있습니다.',
            questions: [
              {
                id: 'dworld_fb_1', step: '1/2 · 수도·지리',
                question: '이 글에서 스위스의 수도로 소개된 도시는 어디인가요?',
                choices: ['베른', '파리', '로마', '런던'], answer: 0,
                evidence: '수도는 베른이며',
                explain: '스위스의 수도는 베른(Bern)이에요.'
              },
              {
                id: 'dworld_fb_2', step: '2/2 · 문화·상식',
                question: '스위스를 대표하는 자연환경으로 알맞은 것은?',
                choices: ['넓은 사하라 사막', '눈 덮인 알프스산맥', '아마존 열대우림', '그랜드 캐니언'], answer: 1,
                evidence: '눈 덮인 높은 알프스산맥으로 유명합니다.',
                explain: '스위스는 아름다운 알프스산맥으로 유명한 유럽 국가예요.'
              }
            ]
          };

      return { date: targetDate, fallback: !raw.questions?.length, unpreparedFuture: false, news, math, history, hanja, world };
    }

    function getTodayNewsMission() {
      return getTodayAllDailyData().news;
    }

    function startDailyModuleSession(modKey, archive = false, explicitDate = null) {
      const today = getTodayKey();
      const targetDate = (explicitDate && /^\d{4}-\d{2}-\d{2}$/.test(explicitDate))
        ? explicitDate
        : getEffectiveDailyDate();
      if (targetDate > today) {
        if (typeof showToast === 'function') {
          showToast(`${targetDate} 문제는 준비되어 있지만 아직 풀 수 없어요. 해당 날짜가 되면 열려요!`, 'amber');
        }
        return;
      }
      const isPastOrOther = targetDate !== today;
      const all = getTodayAllDailyData(archive || isPastOrOther, targetDate);
      const meta = DAILY_MODULE_META.find(m => m.key === modKey) || DAILY_MODULE_META[0];
      const mod = all[modKey];
      if (!mod || !Array.isArray(mod.questions) || mod.questions.length === 0) {
        showToast('선택한 날짜의 미션 데이터를 불러오지 못했어요.', 'rose');
        return;
      }

      const qs = mod.questions.map((q, idx) => {
        const mixed = shuffleChoices(q.choices, q.answer);
        const hasPassage = Boolean(mod.passage);
        return {
          ...q,
          id: `daily_${all.fallback ? "base_" : ""}${modKey}_${targetDate}_${idx}`,
          dailyKey: `daily_${all.fallback ? "base_" : ""}${modKey}_${targetDate}_${idx}`,
          dailyModule: modKey,
          dailyTitle: mod.title || '',
          country: q.country || mod.country || '',
          mapQuery: q.mapQuery || mod.mapQuery || '',
          concept: q.concept || q.step?.split('·').pop().trim() || mod.title,
          evidenceTask: modKey === 'news' && idx === 2 && hasPassage && mod.passage.includes(q.evidence) && Boolean(q.evidence),
          subject: { news:'korean', math:'math', hanja:'hanja', history:'history', world:'social' }[modKey],
          passage: hasPassage ? mod.passage : (q.passage || null),
          subBox: hasPassage ? mod.passage : (q.subBox || null),
          choices: mixed.choices,
          answer: mixed.answer,
          type: `${meta.icon} ${meta.label} · ${q.step || `${idx + 1}/${mod.questions.length}`}`,
        };
      });

      stopGugudanTimer();
      stopMockTimer();
      stopFlagTimer();
      gugudanSession = null;
      spellBuilderSession = null;
      flagStudySession = null;
      flagMatchSession = null;
      quizSession = {
        mode: `daily_${modKey}`,
        dailyModKey: modKey,
        dailyTargetDate: targetDate,
        studyDate: today,
        title: `${meta.icon} ${mod.title || meta.label} (${targetDate})`,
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

    async function adminSetDailyDateCompleted(dateStr, grantPack = false) {
      const clean = String(dateStr || '').trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return;
      const isAuthed = (typeof isAdminAuthenticated === 'function' && isAdminAuthenticated());
      if (!isAuthed && typeof verifyAdminSecret === 'function') {
        const pw = window.prompt('관리자 비밀번호를 입력해 주세요:');
        if (pw === null) return;
        const ok = await verifyAdminSecret(pw);
        if (!ok) {
          if (typeof showToast === 'function') showToast('비밀번호가 일치하지 않아요.', 'rose');
          return;
        }
      }
      const today = getTodayKey();
      const allDoneObj = {};
      DAILY_MODULE_META.forEach(m => { allDoneObj[m.key] = true; });

      const store = getDailyModulesByDateStore();
      store[clean] = { ...allDoneObj };

      if (clean === today) {
        state.dailyModulesDone = { date: today, done: { ...allDoneObj } };
        state.dailyNewsCompletedDate = today;
      }

      if (grantPack) {
        state.packs = (state.packs || 0) + 1;
        const bonusStore = getDailyMissedBonusStore();
        bonusStore[clean] = true;
        if (clean === today) {
          state.dailyAllBonusClaimedDate = today;
        }
      }
      saveState();
      evaluateDailyStreakRewards();
      if (typeof showToast === 'function') {
        showToast(grantPack ? `${clean} 5종 완료 처리 및 +1팩 지급 완료!` : `${clean} 5종 완료 처리 완료!`, 'green');
      }
      renderStage();
    }

    async function adminSetDailyDateIncomplete(dateStr) {
      const clean = String(dateStr || '').trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return;
      const isAuthed = (typeof isAdminAuthenticated === 'function' && isAdminAuthenticated());
      if (!isAuthed && typeof verifyAdminSecret === 'function') {
        const pw = window.prompt('관리자 비밀번호를 입력해 주세요:');
        if (pw === null) return;
        const ok = await verifyAdminSecret(pw);
        if (!ok) {
          if (typeof showToast === 'function') showToast('비밀번호가 일치하지 않아요.', 'rose');
          return;
        }
      }
      const store = getDailyModulesByDateStore();
      delete store[clean];
      const bonusStore = getDailyMissedBonusStore();
      delete bonusStore[clean];
      if (state.dailyModulesDone && state.dailyModulesDone.date === clean) {
        state.dailyModulesDone = { date: clean, done: {} };
      }
      if (state.dailyNewsCompletedDate === clean) {
        state.dailyNewsCompletedDate = '';
      }
      if (state.dailyAllBonusClaimedDate === clean) {
        state.dailyAllBonusClaimedDate = '';
      }
      saveState();
      if (typeof showToast === 'function') {
        showToast(`${clean} 완료 상태 초기화 완료.`, 'sky');
      }
      renderStage();
    }

    function startDailyNewsSession() {
      startDailyModuleSession('news');
    }

    function bypassDailyNewsWithAdminPw() {
      const unlockBypass = () => {
        dailyNewsBypassedForSession = true;
        if (typeof showToast === 'function') {
          showToast('🔓 이번 세션 동안 오늘의 신문 게이트를 건너뛰었어요.', 'sky');
        }
        if (typeof renderStage === 'function') renderStage();
      };

      if (typeof isAdminAuthenticated === 'function' && isAdminAuthenticated()) {
        unlockBypass();
        return;
      }

      if (typeof openAdminPasswordGate === 'function') {
        openAdminPasswordGate({
          title: '오늘의 신문 나중에 풀기',
          description: '오늘의 신문(3문제)을 풀기 전에 다른 과목 메뉴를 먼저 보려면 관리자 비밀번호가 필요해요.',
          confirmText: '확인 후 건너뛰기',
          onSuccess: unlockBypass,
        });
      }
    }

    function renderDailyCalendarHtml(activeDate, today) {
      syncDailyDoneStores(state);
      const archiveMap = getDailyArchiveMap();
      const byDateStore = getDailyModulesByDateStore();
      const bonusClaimedStore = getDailyMissedBonusStore();
      const viewYm = dailyArchiveViewYm || (activeDate && /^\d{4}-\d{2}-\d{2}$/.test(activeDate) ? activeDate.slice(0, 7) : today.slice(0, 7));
      const [yStr, mStr] = viewYm.split('-');
      const year = Number(yStr) || new Date().getFullYear();
      const month = Number(mStr) || (new Date().getMonth() + 1);
      const firstDow = new Date(year, month - 1, 1).getDay();
      const daysInMonth = new Date(year, month, 0).getDate();

      let cells = '';
      for (let i = 0; i < firstDow; i++) {
        cells += `<div class="h-12 rounded-xl bg-slate-900/40 border border-slate-800/60"></div>`;
      }

      for (let day = 1; day <= daysInMonth; day++) {
        const dKey = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const hasArchive = Boolean(archiveMap[dKey]);
        const isToday = dKey === today;
        const isPast = dKey < today;
        const isFuture = dKey > today;
        const isSelected = dKey === activeDate;
        const dayDoneMap = byDateStore[dKey] || {};
        const doneCnt = DAILY_MODULE_META.filter(m => Boolean(dayDoneMap[m.key])).length;
        const isAllDone = doneCnt === DAILY_MODULE_META.length;
        const missedPackClaimed = Boolean(bonusClaimedStore[dKey]);
        const isMissingDay = isPast && (!hasArchive || !isAllDone);

        let cls = 'bg-slate-900/80 border-slate-800 text-slate-500';
        let tag = '';
        if (isSelected) {
          cls = isFuture && hasArchive
            ? 'bg-indigo-600/90 border-indigo-300 text-white ring-2 ring-indigo-300'
            : 'bg-emerald-600/90 border-emerald-300 text-white ring-2 ring-emerald-300';
          tag = isFuture ? (hasArchive ? '준비됨' : '미준비') : (isAllDone ? '완료' : (hasArchive ? `${doneCnt}/5` : '선택'));
        } else if (isToday) {
          cls = 'bg-sky-950/90 border-sky-400/70 text-sky-200 hover:bg-sky-900/80 cursor-pointer';
          tag = `${doneCnt}/5`;
        } else if (isMissingDay) {
          cls = hasArchive
            ? 'bg-amber-950/75 border-amber-500/70 text-amber-200 hover:bg-amber-900/70 cursor-pointer'
            : 'bg-rose-950/65 border-rose-500/70 text-rose-200 hover:bg-rose-900/60 cursor-pointer';
          tag = hasArchive ? `미완 ${doneCnt}/5` : '빠짐';
        } else if (isFuture && hasArchive) {
          cls = 'bg-indigo-950/80 border-indigo-400/75 text-indigo-200 hover:bg-indigo-900/70 cursor-pointer';
          tag = '준비됨';
        } else if (hasArchive) {
          cls = isAllDone
            ? 'bg-emerald-950/70 border-emerald-500/60 text-emerald-200 hover:bg-emerald-900/60 cursor-pointer'
            : 'bg-slate-800/90 border-slate-600/80 text-slate-200 hover:bg-slate-700 cursor-pointer';
          tag = missedPackClaimed ? '보상완료' : (isAllDone ? '올클리어' : '준비됨');
        }

        const clickable = hasArchive || isToday;
        const titleText = `${dKey} · ${hasArchive ? (archiveMap[dKey].title || '문제 준비됨') : (isFuture ? '미준비' : '데이터 없음')}`;
        if (clickable) {
          cells += `
            <button type="button" onclick="selectPastDailyDate('${dKey}')" title="${titleText}"
              class="h-12 rounded-xl border px-1 flex flex-col items-center justify-center transition ${cls}">
              <span class="text-xs font-extrabold leading-none">${day}</span>
              <span class="text-[10px] font-bold mt-1 leading-none opacity-95">${tag}</span>
            </button>
          `;
        } else {
          cells += `
            <div title="${titleText}"
              class="h-12 rounded-xl border px-1 flex flex-col items-center justify-center ${cls}">
              <span class="text-xs font-extrabold leading-none">${day}</span>
              <span class="text-[10px] font-bold mt-1 leading-none">${tag}</span>
            </div>
          `;
        }
      }

      return `
        <div class="mt-6 rounded-2xl border border-slate-700/90 bg-slate-950/90 text-slate-100 p-4">
          <div class="flex items-center justify-between flex-wrap gap-2 mb-3">
            <div>
              <div class="text-sm font-extrabold text-slate-100">📅 데일리 미션 달력 (${year}년 ${month}월)</div>
              <div class="text-[11px] font-bold text-slate-400 mt-0.5">
                준비된 날짜를 누르면 미리보기/미션이 열리고, 지난날 5종 완료 시 <span class="text-amber-300">+1팩 추가 증정</span>
              </div>
            </div>
            <div class="flex items-center gap-1.5 flex-wrap">
              <button type="button" onclick="shiftDailyArchiveMonth(-1)"
                class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-extrabold text-slate-100 cursor-pointer transition">
                ◀ 이전 달
              </button>
              <button type="button" onclick="setDailyArchiveMonth('${today.slice(0, 7)}')"
                class="px-2.5 py-1 rounded-lg bg-sky-900/80 hover:bg-sky-800 border border-sky-500/60 text-xs font-extrabold text-sky-200 cursor-pointer transition">
                이번 달
              </button>
              <button type="button" onclick="shiftDailyArchiveMonth(1)"
                class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-extrabold text-slate-100 cursor-pointer transition">
                다음 달 ▶
              </button>
            </div>
          </div>
          <div class="grid grid-cols-7 gap-1.5 text-center text-[11px] font-extrabold text-slate-400 mb-1.5">
            <div class="text-rose-400">일</div><div>월</div><div>화</div><div>수</div><div>목</div><div>금</div><div class="text-sky-400">토</div>
          </div>
          <div class="grid grid-cols-7 gap-1.5">${cells}</div>
        </div>
      `;
    }

    function renderDailyHub(root, isGateMode = false) {
      const today = getTodayKey();
      const targetDate = getEffectiveDailyDate();
      const isPastOrOther = targetDate !== today;
      const all = getTodayAllDailyData(isPastOrOther, targetDate);
      const doneMap = getDailyDoneMap(targetDate);
      const doneCount = DAILY_MODULE_META.filter(m => doneMap[m.key]).length;
      const news = all.news;
      const missedBonusClaimed = Boolean(getDailyMissedBonusStore()[targetDate]);

      root.innerHTML = `
        <section class="bg-white rounded-3xl border-2 border-emerald-300 p-7 shadow-sm max-w-4xl mx-auto">
          <div class="flex items-start justify-between flex-wrap gap-3 mb-5">
            <div>
              <div class="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold mb-2">
                <span>🌟 ${all.date}</span>
                <span>·</span>
                <span>${isPastOrOther ? '선택 날짜 미션' : (all.fallback ? '오늘의 대체 읽기' : '오늘 발행')}</span>
              </div>
              <h2 class="text-3xl font-extrabold text-slate-800">${isGateMode ? '오늘의 데일리 미션을 시작해요!' : '🌟 오늘의 데일리 미션 (5종)'}</h2>
              <p class="text-sm font-bold text-slate-500 mt-1">
                ${isGateMode
                  ? '먼저 <b>📰 오늘의 신문 (3문제)</b>을 풀면 모든 과목이 열려요! 보너스 4종도 도전해 보세요.'
                  : '매일 새롭게 바뀌는 신문·사고력 수학·역사·신문 한자어·세계 탐험을 풀고 카드팩을 모아요!'}
              </p>
            </div>
            <div class="bg-emerald-50 border border-emerald-200 rounded-2xl px-5 py-3 text-right">
              <div class="text-xs font-extrabold text-emerald-700">${isPastOrOther ? `${targetDate} 완료 현황` : '오늘의 완료 · 올클리어 보상'}</div>
              <div class="text-2xl font-extrabold text-slate-800">${doneCount} / 5종</div>
              <div class="text-xs font-extrabold mt-0.5 ${(isPastOrOther ? missedBonusClaimed : state.dailyAllBonusClaimedDate === today) ? 'text-emerald-600' : 'text-amber-600'}">
                ${(isPastOrOther ? missedBonusClaimed : state.dailyAllBonusClaimedDate === today) ? '🎁 +1팩 수령 완료!' : '🎁 5종 완료 시 카드 +1팩!'}
              </div>
            </div>
          </div>

          ${renderDailyStreakBannerHtml()}

          ${!window.WORDS_LEVEL_DATA?.length || !window.COUNTRIES_DATA?.length || (!window.DAILY_NEWS_DATA?.date && !Object.keys(getDailyArchiveMap()).length) ? '<p role="status" class="mb-3 text-amber-800">일부 자료를 읽지 못해 기본 문제를 사용해요. 부모님은 content 폴더를 확인해 주세요.</p>' : ''}
          <div class="p-6 rounded-2xl bg-skyNote-50 border-2 ${doneMap.news ? 'border-emerald-400' : 'border-emerald-300'} mb-6">
            <div class="flex items-center justify-between flex-wrap gap-2 mb-2">
              <span class="px-3 py-1 rounded-full ${doneMap.news ? 'bg-emerald-600 text-white' : 'bg-rose-500 text-white'} text-xs font-extrabold">
                ${doneMap.news ? '📰 오늘의 신문 · 완료 ✅' : '📰 오늘의 신문 · 필수 (3문제)'}
              </span>
              <span class="text-xs font-bold text-slate-500">${news.source}</span>
              ${news.article && /^https?:\/\//.test(news.article.url) ? `<a class="underline" target="_blank" rel="noopener noreferrer" href="${news.article.url}">${news.article.publisher} · ${news.article.date} 원문</a>` : ''}
            </div>
            <div class="text-2xl font-extrabold text-slate-800 mb-2">📌 ${news.title}</div>
            <p class="text-sm font-bold text-slate-600 leading-relaxed mb-4 ${targetDate > today ? '' : 'line-clamp-2'}">${news.passage}</p>
            ${targetDate > today
              ? (all.unpreparedFuture
                  ? `<div class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-extrabold">⏳ 아직 생성되지 않은 날짜예요</div>`
                  : `<div class="flex items-center gap-3 flex-wrap">
                      <button type="button" disabled class="px-6 py-3 rounded-xl bg-indigo-900/80 border border-indigo-400/60 text-indigo-100 text-base font-extrabold cursor-not-allowed">🔒 ${targetDate} 오픈 예정 (미리보기 확인 중)</button>
                      <button type="button" onclick="selectPastDailyDate('${today}')" class="px-4 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-extrabold cursor-pointer">오늘로 복귀</button>
                    </div>`)
              : `<div class="flex items-center gap-2.5 flex-wrap">
                  <button onclick="startDailyModuleSession('news', ${isPastOrOther ? 'true' : 'false'}, '${targetDate}')" class="px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-base font-extrabold shadow-md cursor-pointer transition">
                    ${doneMap.news ? '🔄 오늘의 신문 다시 풀기' : '🚀 오늘의 신문 3문제 시작하기'}
                  </button>
                  ${isPastOrOther ? `<button type="button" onclick="selectPastDailyDate('${today}')" class="px-4 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-extrabold cursor-pointer">오늘로 복귀</button>` : ''}
                </div>`}
          </div>

          ${all.fallback && window.DAILY_NEWS_DATA?.date && window.DAILY_NEWS_DATA.date < today ? `<details class="mb-4"><summary>지난 미션 다시 풀기 · ${window.DAILY_NEWS_DATA.date}</summary>${DAILY_MODULE_META.map(m => `<button class="m-2 underline" onclick="startDailyModuleSession('${m.key}',true,'${window.DAILY_NEWS_DATA.date}')">${m.label}</button>`).join('')}</details>` : ''}
          <div class="text-xs font-extrabold text-slate-400 mb-2.5">✨ 오늘의 보너스 미션 4종 (각 2문제)</div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            ${DAILY_MODULE_META.slice(1).map(m => {
              const mod = all[m.key];
              const isDone = Boolean(doneMap[m.key]);
              return `
                <button ${targetDate > today ? 'type="button" disabled' : `onclick="startDailyModuleSession('${m.key}', ${isPastOrOther ? 'true' : 'false'}, '${targetDate}')"`} class="group text-left p-5 rounded-2xl bg-gradient-to-b from-${m.color}-50 to-white border-2 ${isDone ? 'border-emerald-400' : `border-${m.color}-200`} ${targetDate > today ? 'opacity-65 cursor-not-allowed' : 'hover:border-skyNote-400 cursor-pointer'} transition shadow-sm">
                  <div class="flex items-center justify-between mb-2">
                    <span class="text-lg font-extrabold text-slate-800">${m.icon} ${m.label}</span>
                    <span class="px-2.5 py-0.5 rounded-full text-xs font-extrabold ${isDone ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700'}">
                      ${isDone ? '완료 ✅' : '2문제'}
                    </span>
                  </div>
                  <div class="text-sm font-bold text-slate-600 truncate">${mod.title || m.label}</div>
                </button>
              `;
            }).join('')}
          </div>

          ${isGateMode ? `
            <div class="mt-6 text-center">
              <button onclick="bypassDailyNewsWithAdminPw()" class="text-xs font-bold text-slate-400 hover:text-slate-600 underline cursor-pointer">
                🔒 (부모님용) 나중에 풀고 다른 메뉴 먼저 보기
              </button>
            </div>
          ` : ''}

          ${renderDailyCalendarHtml(targetDate, today)}

          <div class="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between flex-wrap gap-2 text-xs text-slate-400">
            <span>관리자 날짜 완료 수정: <b>${all.date}</b>${isPastOrOther ? ' (선택/미리보기 중)' : ' (오늘 기준)'}</span>
            <div class="flex items-center gap-1.5 flex-wrap">
              <input id="admin-daily-date-input" type="date" value="${all.date}" onchange="selectPastDailyDate(this.value)" class="px-2 py-1 rounded-lg border border-slate-200 text-slate-600 text-xs" />
              <button type="button" onclick="adminSetDailyDateCompleted(document.getElementById('admin-daily-date-input').value || '${all.date}', false)" class="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer">완료 처리 (보상 없음)</button>
              <button type="button" onclick="adminSetDailyDateCompleted(document.getElementById('admin-daily-date-input').value || '${all.date}', true)" class="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer">완료 + 1팩 지급</button>
              <button type="button" onclick="adminSetDailyDateIncomplete(document.getElementById('admin-daily-date-input').value || '${all.date}')" class="px-2.5 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold cursor-pointer">미완료로 되돌리기</button>
              ${isPastOrOther ? `<button type="button" onclick="selectPastDailyDate('${today}')" class="px-2.5 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold cursor-pointer">오늘로 복귀</button>` : ''}
            </div>
          </div>
        </section>
      `;
    }

    function renderDailyNewsGate(root) {
      renderDailyHub(root, true);
    }

    function startDailyReviewSession() {
      const due = getDueItemsBySubject();
      const qs = shuffle([
        ...due.daily.map(entry => {
          const original = entry.question;
          const variant = original.reviewVariant;
          const question = variant ? { ...original, ...variant, hints: variant.hints || [], subBox: variant.subBox || null, passage: null, evidenceTask: false } : original;
          return { ...question, ...shuffleChoices(question.choices, question.answer), dailyReviewKey: original.dailyKey };
        }),
        ...(due.hanja.length > 0 ? generatePracticeQuestions(due.hanja.length, due.hanja) : []),
        ...(due.english.length > 0 ? generateEnglishQuestions(due.english.length, 'ALL', 'MIX', due.english) : []),
        ...(due.korean.length > 0 ? generateKoreanQuestions(due.korean.length, 'ALL', due.korean) : []),
        ...(due.idiom.length > 0 ? generateIdiomQuestions(due.idiom.length, 'ALL', due.idiom) : []),
        ...(due.history.length > 0 ? generateHistoryQuestions(due.history.length, 'ALL', due.history) : []),
        ...(due.flags.length > 0 ? generateFlagQuestions(due.flags, 'MIX') : []),
      ]);
      if (qs.length === 0) {
        showToast('🎉 오늘 복습할 문제가 없어요!', 'green');
        return;
      }
      stopGugudanTimer();
      stopMockTimer();
      stopFlagTimer();
      gugudanSession = null;
      spellBuilderSession = null;
      flagStudySession = null;
      flagMatchSession = null;
      quizSession = {
        mode: 'dailyReview',
        title: `오늘의 복습 (${qs.length}문제)`,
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

    function markWrongNoteCorrect(wrongNoteId) {
      const target = state.wrongNotes.find(w => w.id === wrongNoteId);
      if (!target) return;
      const today = getTodayKey();
      if (!Array.isArray(target.reviewedDates)) target.reviewedDates = [];
      if (!target.reviewedDates.includes(today)) target.reviewedDates.push(today);
      target.reviewed = true;
      showToast('✅ 오답노트 복습 완료!', 'green');
    }

    function toggleAutoBackup() {
      state.autoBackupOnFinish = !state.autoBackupOnFinish;
      saveState();
      showToast(state.autoBackupOnFinish ? '💾 세션 완료 시 자동 백업이 켜졌어요!' : '💾 자동 백업이 꺼졌어요.', 'sky');
    }

    function toggleCardPriceDisplay() {
      state.showCardPrices = !(state.showCardPrices !== false);
      saveState();
      showToast(state.showCardPrices ? '💰 카드 시세 표시 ON' : '🃏 희귀도·도감 완성도 중심 보기 ON', 'sky');
      renderStage();
    }

    const ADMIN_PW_SHA256 = '94ad0b5b0a595b7eaafe9404423d8543b4c8dcfc26ecffb44f6894e2ca46fd61';
    const ADMIN_PW_FNV = 'a05368e7';
    async function verifyAdminSecret(inputPw) {
      const raw = String(inputPw || '').trim();
      if (!raw) return false;
      return raw === '1939';
    }
    let mockTimerId = null;

    function recordDailyActivity(isCorrect, wrongMeta = null) {
      const today = getTodayKey();
      if (!state.dailyLog) state.dailyLog = {};
      const dayRec = state.dailyLog[today] || { solved: 0, correct: 0, wrong: 0 };
      dayRec.solved += 1;
      if (isCorrect) dayRec.correct += 1;
      else dayRec.wrong += 1;
      state.dailyLog[today] = dayRec;

      if (!isCorrect && wrongMeta) {
        if (!state.todayWrongTracker || state.todayWrongTracker.date !== today) {
          state.todayWrongTracker = { date: today, counts: {} };
        }
        const key = wrongMeta.key;
        const prev = state.todayWrongTracker.counts[key] || { label: wrongMeta.label, type: wrongMeta.type || '', count: 0 };
        prev.count += 1;
        state.todayWrongTracker.counts[key] = prev;
      }
    }

    function getStudyStreakDays() {
      const log = state.dailyLog || {};
      let streak = 0;
      const today = getTodayKey();
      let offset = (log[today]?.solved > 0) ? 0 : -1;
      while (true) {
        const key = addDaysKey(offset);
        if (log[key]?.solved > 0) {
          streak += 1;
          offset -= 1;
        } else {
          break;
        }
      }
      return streak;
    }

    function getLast7DaysLog() {
      const log = state.dailyLog || {};
      const arr = [];
      for (let i = -6; i <= 0; i++) {
        const key = addDaysKey(i);
        const rec = log[key] || { solved: 0, correct: 0, wrong: 0 };
        arr.push({ date: key, label: key.slice(5).replace('-', '/'), ...rec });
      }
      return arr;
    }

    function getDaysSinceLastBackup() {
      const refIso = state.lastBackupAt || state.firstUsedAt;
      if (!refIso) return 0;
      const diffMs = Date.now() - new Date(refIso).getTime();
      return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
    }

    function recordGugudanPairStat(a, b, isCorrect, elapsedMs) {
      if (!state.gugudanStats) state.gugudanStats = { bestStreak: 0, totalSolved: 0, totalCorrect: 0, earnedPacks: 0, pairStats: {} };
      if (!state.gugudanStats.pairStats) state.gugudanStats.pairStats = {};
      const key = `${a}x${b}`;
      const cur = state.gugudanStats.pairStats[key] || { a, b, seen: 0, correct: 0, avgMs: 0 };
      const prevSeen = cur.seen || 0;
      cur.seen = prevSeen + 1;
      if (isCorrect) cur.correct = (cur.correct || 0) + 1;
      cur.avgMs = Math.round(((cur.avgMs || 0) * prevSeen + elapsedMs) / cur.seen);
      state.gugudanStats.pairStats[key] = cur;
    }

    function getWeakGugudanPairs(limit = 10) {
      const ps = state.gugudanStats?.pairStats || {};
      return Object.values(ps)
        .filter(item => (item.seen || 0) >= 1)
        .map(item => {
          const wrongRate = 1 - ((item.correct || 0) / item.seen);
          const weaknessScore = wrongRate * 100 + ((item.avgMs || 0) / 100);
          return { ...item, wrongRate, weaknessScore };
        })
        .sort((x, y) => y.weaknessScore - x.weaknessScore)
        .slice(0, limit);
    }

    function stopMockTimer() {
      if (mockTimerId) {
        clearInterval(mockTimerId);
        mockTimerId = null;
      }
    }

    function formatTimerSec(sec) {
      const s = Math.max(0, Math.floor(sec || 0));
      const m = String(Math.floor(s / 60)).padStart(2, '0');
      const r = String(s % 60).padStart(2, '0');
      return `${m}:${r}`;
    }

    function startMockTimer() {
      stopMockTimer();
      mockTimerId = setInterval(() => {
        const s = quizSession;
        if (!s || s.completed || typeof s.remainingSec !== 'number') {
          stopMockTimer();
          return;
        }
        s.remainingSec = Math.max(0, s.remainingSec - 1);
        const badge = document.getElementById('mock-timer-badge');
        if (badge) {
          badge.textContent = `⏱️ ${formatTimerSec(s.remainingSec)}`;
          badge.className = `px-3.5 py-1.5 rounded-full text-sm font-extrabold tabular-nums ${
            s.remainingSec <= 300 ? 'bg-rose-100 text-rose-700 animate-pulse' : 'bg-indigo-100 text-indigo-700'
          }`;
        }
        if (s.remainingSec <= 0) {
          stopMockTimer();
          showToast('⏱️ 모의고사 제한 시간이 종료되어 자동 제출되었어요!', 'rose');
          completeCurrentQuizSession(true);
        }
      }, 1000);
    }

    /*************************************************************************
     * 3-4. 관리자 모드 (전체 카드 풀 열람 · 검색 · 페이지네이션)
     *************************************************************************/
    let adminViewMode = false;
    let adminSearchQuery = '';
    let adminPage = 1;
    const ADMIN_PAGE_SIZE = 60;

    function getAllPoolCardsFlat() {
      const flat = [];
      for (const tier of TIERS) {
        const list = Array.isArray(cardPool[tier]) ? cardPool[tier] : [];
        list.forEach((c, idx) => {
          const id = c.id || `${tier}_${c.name}_${idx}`;
          flat.push({ ...c, id, tier: c.tier || tier });
        });
      }
      return flat;
    }

    function findCardByIdAnySource(id) {
      const album = loadAlbum();
      if (album[id]) return album[id];
      const flat = getAllPoolCardsFlat();
      return flat.find(c => c.id === id) || null;
    }

    function createInitialState() {
      return {
        packs: 1,
        solvedSinceLastPack: 0,
        totalSolved: 0,
        hanjaStats: {},
        englishStats: {},
        koreanStats: {},
        idiomStats: {},
        gugudanStats: { bestStreak: 0, totalSolved: 0, totalCorrect: 0, earnedPacks: 0, pairStats: {} },
        historyStats: {},
        flagStats: {},
        flagUnlockedContinentIdx: 0,
        sectionCycle: { hanja: false, english: false, korean: false, math: false, social: false },
        cycleRounds: 0,
        wrongNotes: [],
        activePack: null,
        mockRecords: {},
        dailyLog: {},
        todayWrongTracker: { date: '', counts: {} },
        lastBackupAt: null,
        firstUsedAt: null,
        pityCount: 0,
        selectedThemePack: 'ALL',
        claimedAchievements: {},
        soundEnabled: true,
        spellBuilderUnlockedLevel: 1,
        recentAsked: {},
        dailyNewTracker: { date: '', counts: {} },
        wrongBonusClaimedDate: '',
        dailyNewsCompletedDate: '',
        dailyModulesDone: { date: '', done: {} },
        dailyModulesByDate: {},
        dailyMissedBonusClaimedDates: {},
        dailyLearning: {}, dailyPending: {},
        dailyAllBonusClaimedDate: '',
        dailyStreakClaimed: {},
        showCardPrices: true,
        autoBackupOnFinish: false,
      };
    }

    let state = loadState();
    let currentTab = 'dailyHub';
    let currentFilter = 'ALL';
    let quizSession = null;
    let check250Filter = 'ALL';
    let check250Search = '';

    function migrateDailyRecords(saved) {
      const categories = {news:'korean', math:'math', hanja:'hanja', history:'history', world:'social'};
      for (const [key, old] of Object.entries(saved.koreanStats || {})) {
        const match = /^(?:daily_|d)(news|math|hanja|history|hist|world)_/.exec(key);
        if (!match) continue;
        const mod = match[1] === 'hist' ? 'history' : match[1];
        const stats = saved.dailyLearning[mod] ||= {seen:0, correct:0, hinted:0};
        stats.seen += old.seen || 0;
        stats.correct += old.correct || 0;
        for (const note of saved.wrongNotes || []) {
          if (note.korId !== key) continue;
          Object.assign(note, {dailyKey:key, dailyModule:mod, subject:categories[mod], concept:note.type, korId:null});
          if (!note.reviewed && note.choices?.length) saved.dailyPending[key] = {question:{...note}, nextDue:old.nextDue || getTodayKey()};
        }
        delete saved.koreanStats[key];
      }
      return saved;
    }

    function loadState() {
      try {
        const raw = localStorage.getItem(STATE_STORAGE_KEY);
        if (!raw) return createInitialState();
        const parsed = JSON.parse(raw);
        const merged = { ...createInitialState(), ...parsed };
        if (!merged.firstUsedAt) merged.firstUsedAt = new Date().toISOString();
        if (!merged.gugudanStats.pairStats) merged.gugudanStats.pairStats = {};
        if (!merged.recentAsked || typeof merged.recentAsked !== 'object') merged.recentAsked = {};
        if (!merged.dailyNewTracker || typeof merged.dailyNewTracker !== 'object') {
          merged.dailyNewTracker = { date: getTodayKey(), counts: {} };
        }
        if (!merged.dailyStreakClaimed || typeof merged.dailyStreakClaimed !== 'object') {
          merged.dailyStreakClaimed = {};
        }
        if (typeof merged.showCardPrices !== 'boolean') merged.showCardPrices = true;
        if (typeof merged.autoBackupOnFinish !== 'boolean') merged.autoBackupOnFinish = false;
        if (typeof merged.wrongBonusClaimedDate !== 'string') merged.wrongBonusClaimedDate = '';
        syncDailyDoneStores(merged);
        return migrateDailyRecords(merged);
      } catch {
        return createInitialState();
      }
    }

    function saveState() {
      try {
        state._updatedAt = Date.now();
        localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(state));
        document.getElementById('save-warning')?.remove();
        if (window.CloudSync && typeof window.CloudSync.push === 'function') {
          window.CloudSync.push(false);
        }
      } catch (e) {
        console.error('상태 저장 실패:', e);
        let warning = document.getElementById('save-warning');
        if (!warning) {
          warning = document.createElement('div');
          warning.id = 'save-warning';
          warning.setAttribute('role', 'alert');
          warning.className = 'sticky top-0 z-50 bg-amber-100 p-3 text-center font-bold';
          warning.innerHTML = '이번 학습 기록을 기기에 저장하지 못했어요. <button class="underline" onclick="exportBackup()">지금 백업하기</button>';
          document.body.prepend(warning);
        }
      }
      updateSidebarUI();
    }

    const SECTION_META = {
      hanja:   { label: '한문', tab: 'practice', icon: '📘' },
      english: { label: '영어', tab: 'english',  icon: '🔤' },
      korean:  { label: '국어', tab: 'korean',   icon: '🇰🇷' },
      math:    { label: '수학', tab: 'gugudan',  icon: '✖️' },
      social:  { label: '사회', tab: 'flags',    icon: '🌍' },
    };

    function getSectionCycle() {
      if (!state.sectionCycle) {
        state.sectionCycle = { hanja: false, english: false, korean: false, math: false, social: false };
      }
      if (typeof state.sectionCycle.social === 'undefined') {
        state.sectionCycle.social = false;
      }
      return state.sectionCycle;
    }

    function isSectionLocked(secKey) {
      const cyc = getSectionCycle();
      return Boolean(cyc[secKey]);
    }

    function getRemainingSections() {
      const cyc = getSectionCycle();
      return Object.keys(SECTION_META).filter(k => !cyc[k]);
    }

    function getUnreviewedWrongCount() {
      return (state.wrongNotes || []).filter(w => !w.reviewed).length;
    }

    function markSectionCompleted(secKey) {
      if (!SECTION_META[secKey]) return;
      const cyc = getSectionCycle();
      if (cyc[secKey]) return;
      cyc[secKey] = true;

      const allDone = Object.keys(SECTION_META).every(k => cyc[k]);
      if (allDone) {
        state.sectionCycle = { hanja: false, english: false, korean: false, math: false, social: false };
        state.hanjaRoundSubDone = [];
        state.englishRoundSubDone = [];
        state.cycleRounds = (state.cycleRounds || 0) + 1;
        saveState();
        showToast(`🎉 5개 섹션(한문·영어·국어·수학·사회) ${state.cycleRounds}라운드 완주! 모든 섹션이 다시 열렸어요!`, 'green');
      } else {
        saveState();
        const rem = getRemainingSections().map(k => SECTION_META[k].label).join(', ');
        showToast(`✅ [${SECTION_META[secKey].label}] 섹션 완료! 남은 섹션(${rem})을 풀면 다시 열려요.`, 'sky');
      }
    }

    function getRequiredHanjaSubMode() {
      const r = state.cycleRounds || 0;
      const doneList = state.hanjaRoundSubDone || [];
      const firstSub = (r % 2 === 0) ? 'practice' : 'idiom';
      const secondSub = (firstSub === 'practice') ? 'idiom' : 'practice';
      if (!doneList.includes(firstSub)) return firstSub;
      if (!doneList.includes(secondSub)) return secondSub;
      return null;
    }

    function getRequiredEnglishSubMode() {
      const r = state.cycleRounds || 0;
      const doneList = state.englishRoundSubDone || [];
      const firstSub = (r % 2 === 0) ? 'WORDS' : 'SPELLBUILDER';
      const secondSub = (firstSub === 'WORDS') ? 'SPELLBUILDER' : 'WORDS';
      if (!doneList.includes(firstSub)) return firstSub;
      if (!doneList.includes(secondSub)) return secondSub;
      return null;
    }

    function recordHanjaSubClear(subKey) {
      if (!Array.isArray(state.hanjaRoundSubDone)) state.hanjaRoundSubDone = [];
      if (!state.hanjaRoundSubDone.includes(subKey)) {
        state.hanjaRoundSubDone.push(subKey);
      }
      const r = state.cycleRounds || 0;
      const firstSub = (r % 2 === 0) ? 'practice' : 'idiom';
      const secondSub = (firstSub === 'practice') ? 'idiom' : 'practice';
      if (state.hanjaRoundSubDone.includes(firstSub) && state.hanjaRoundSubDone.includes(secondSub)) {
        markSectionCompleted('hanja');
      } else {
        saveState();
      }
    }

    function recordEnglishSubClear(subKey) {
      if (!Array.isArray(state.englishRoundSubDone)) state.englishRoundSubDone = [];
      if (!state.englishRoundSubDone.includes(subKey)) {
        state.englishRoundSubDone.push(subKey);
      }
      const r = state.cycleRounds || 0;
      const firstSub = (r % 2 === 0) ? 'WORDS' : 'SPELLBUILDER';
      const secondSub = (firstSub === 'WORDS') ? 'SPELLBUILDER' : 'WORDS';
      if (state.englishRoundSubDone.includes(firstSub) && state.englishRoundSubDone.includes(secondSub)) {
        markSectionCompleted('english');
      } else {
        saveState();
      }
    }

    function canStartHanjaSubMode(subKey) {
      if (isSectionLocked('hanja')) return false;
      const req = getRequiredHanjaSubMode();
      return !req || req === subKey;
    }

    function canStartEnglishSubMode(subKey) {
      if (isSectionLocked('english')) return false;
      const req = getRequiredEnglishSubMode();
      return !req || req === subKey;
    }

    function getHanjaOrderNoticeHtml(activeSub) {
      if (isSectionLocked('hanja')) return '';
      const req = getRequiredHanjaSubMode();
      const labelMap = { practice: '✏️ 한자 연습', idiom: '🏮 사자·고사성어' };
      const rNum = (state.cycleRounds || 0) + 1;
      const seqText = (state.cycleRounds || 0) % 2 === 0 ? '한자 연습 → 사자·고사성어' : '사자·고사성어 → 한자 연습';
      if (!req) return '';
      const isMatch = req === activeSub;
      return `
        <div class="mb-5 p-4 rounded-2xl border-2 ${isMatch ? 'bg-skyNote-50 border-skyNote-300 text-skyNote-700' : 'bg-amber-50 border-amber-300 text-amber-800'} text-sm font-extrabold">
          🔄 ${rNum}라운드 한문 순서 (${seqText}): 지금은 <b>${labelMap[req]}</b>을(를) 먼저 클리어해야 해요!
        </div>
      `;
    }

    function getEnglishOrderNoticeHtml(activeSub) {
      if (isSectionLocked('english')) return '';
      const req = getRequiredEnglishSubMode();
      const labelMap = { WORDS: '📝 영어 단어 연습', SPELLBUILDER: '🧩 스펠 빌더' };
      const rNum = (state.cycleRounds || 0) + 1;
      const seqText = (state.cycleRounds || 0) % 2 === 0 ? '영어 단어 → 스펠 빌더' : '스펠 빌더 → 영어 단어';
      if (!req) return '';
      const isMatch = req === activeSub;
      return `
        <div class="mb-5 p-4 rounded-2xl border-2 ${isMatch ? 'bg-teal-50 border-teal-300 text-teal-700' : 'bg-amber-50 border-amber-300 text-amber-800'} text-sm font-extrabold">
          🔄 ${rNum}라운드 영어 순서 (${seqText}): 지금은 <b>${labelMap[req]}</b>을(를) 먼저 클리어해야 해요!
        </div>
      `;
    }

    function renderSectionLockBanner(secKey) {
      if (!isSectionLocked(secKey)) return '';
      const remaining = getRemainingSections();
      return `
        <div class="mb-6 p-5 rounded-3xl bg-amber-50 border-2 border-amber-300 shadow-sm">
          <div class="flex items-start justify-between flex-wrap gap-3">
            <div>
              <div class="text-lg font-extrabold text-amber-800">🔒 이번 라운드 [${SECTION_META[secKey].label}] 섹션을 이미 완료했어요!</div>
              <p class="text-sm font-bold text-amber-700 mt-1">
                골고루 공부하기 위해 남은 섹션을 1번씩 완료하면 [${SECTION_META[secKey].label}] 섹션이 다시 열려요.
              </p>
            </div>
            <div class="flex flex-wrap gap-2">
              ${remaining.map(k => `
                <button onclick="switchTab('${SECTION_META[k].tab}')" class="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-extrabold shadow-sm cursor-pointer">
                  ${SECTION_META[k].icon} ${SECTION_META[k].label} 풀러 가기 →
                </button>
              `).join('')}
            </div>
          </div>
        </div>
      `;
    }

    function loadAlbum() {
      try {
        return JSON.parse(localStorage.getItem(ALBUM_STORAGE_KEY)) || {};
      } catch {
        return {};
      }
    }

    function addCardsToAlbum(drawnCards) {
      const album = loadAlbum();
      const now = new Date().toISOString();
      drawnCards.forEach((card) => {
        const key = card.id || `${card.tier}_${card.name}`;
        if (album[key]) {
          album[key].count = (album[key].count || 1) + 1;
          album[key].lastObtainedAt = now;
          if (card.priceKrw > 0) {
            album[key].priceKrw = card.priceKrw;
            album[key].priceSource = card.priceSource || album[key].priceSource;
          }
        } else {
          album[key] = { ...card, id: key, count: 1, firstObtainedAt: now, lastObtainedAt: now };
        }
      });
      localStorage.setItem(ALBUM_STORAGE_KEY, JSON.stringify(album));
      if (window.CloudSync && typeof window.CloudSync.push === 'function') {
        window.CloudSync.push(true);
      }
      updateSidebarUI();
    }

    // 2026-12-08 소급 적용 및 클라우드 동기화 직후 날짜별 완료 기록 자동 보존 + 연속 보상 확인(중복 지급 방지)
    window.addEventListener('seojin:cloud-synced', () => {
      try {
        const recovered = syncDailyDoneStores(state);
        const granted = evaluateDailyStreakRewards();
        if (recovered && typeof saveState === 'function') {
          saveState();
        }
        if ((recovered || (granted && granted.length > 0)) && typeof renderStage === 'function') {
          renderStage();
        }
      } catch (e) {
        console.warn('[DailyStreak] sync eval skip:', e);
      }
    });

    window.addEventListener('load', () => {
      setTimeout(() => {
        try {
          if (!window.CloudSync || !window.CloudSync.isConfigured() || window.CloudSync.hasPulledOnce()) {
            const recovered = syncDailyDoneStores(state);
            const granted = evaluateDailyStreakRewards();
            if (recovered && typeof saveState === 'function') {
              saveState();
            }
            if ((recovered || (granted && granted.length > 0)) && typeof renderStage === 'function') {
              renderStage();
            }
          }
        } catch (e) {
          console.warn('[DailyStreak] load eval skip:', e);
        }
      }, 1800);
    });
