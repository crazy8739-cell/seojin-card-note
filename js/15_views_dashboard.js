// 9-3B. 대시보드 · 오답노트
// [자동 분리] 이 파일은 순서가 중요합니다: HTML의 <script src> 순서를 바꾸지 마세요.
    // ---------- 9-3B. 학습 현황 요약 대시보드 (D1) ----------
    function renderDashboardView(root) {
      const streak = getStudyStreakDays();
      const last7 = getLast7DaysLog();
      const last7Total = last7.reduce((sum, d) => sum + d.solved, 0);
      const maxBar = Math.max(1, ...last7.map(d => d.solved));

      const calcAcc = (statsObj) => {
        const vals = Object.values(statsObj || {});
        const seen = vals.reduce((s, v) => s + (v.seen || 0), 0);
        const correct = vals.reduce((s, v) => s + (v.correct || 0), 0);
        return { seen, correct, rate: seen > 0 ? Math.round((correct / seen) * 100) : null };
      };

      const guguSeen = state.gugudanStats?.totalSolved || 0;
      const guguCorr = state.gugudanStats?.totalCorrect || 0;
      const subjects = [
        ...DAILY_MODULE_META.filter(m => state.dailyLearning[m.key]).map(m => ({
          name: m.label, ...calcAcc({daily:state.dailyLearning[m.key]}), color:'bg-emerald-500'
        })),
        { name: '📘 한자 (250자)', ...calcAcc(state.hanjaStats), color: 'bg-skyNote-500' },
        { name: '🔤 영어 단어', ...calcAcc(state.englishStats), color: 'bg-teal-500' },
        { name: '🇰🇷 국어 맞춤법·독해', ...calcAcc(state.koreanStats), color: 'bg-amber-500' },
        { name: '🏮 사자·고사성어', ...calcAcc(state.idiomStats), color: 'bg-orange-500' },
        { name: '🏛️ 초등 한국사', ...calcAcc(state.historyStats), color: 'bg-indigo-500' },
        { name: '✖️ 구구단', seen: guguSeen, correct: guguCorr, rate: guguSeen > 0 ? Math.round((guguCorr / guguSeen) * 100) : null, color: 'bg-rose-500' },
      ];

      const totalSeenAll = subjects.reduce((s, x) => s + x.seen, 0);
      const totalCorrAll = subjects.reduce((s, x) => s + x.correct, 0);
      const overallRate = totalSeenAll > 0 ? Math.round((totalCorrAll / totalSeenAll) * 100) : 0;

      // 약한 한자 TOP 10
      const weakHanja = HANJA_250
        .map(h => {
          const st = state.hanjaStats?.[h.char];
          if (!st || !st.seen) return null;
          const acc = Math.round(((st.correct || 0) / st.seen) * 100);
          return { ...h, seen: st.seen, wrong: st.wrong || 0, acc };
        })
        .filter(Boolean)
        .filter(x => x.wrong > 0 || x.acc < 100)
        .sort((a, b) => (b.wrong - a.wrong) || (a.acc - b.acc))
        .slice(0, 10);

      // 약한 영어 단어 TOP 10
      const weakEng = ENGLISH_WORDS
        .map(w => {
          const st = state.englishStats?.[w.word];
          if (!st || !st.seen) return null;
          const acc = Math.round(((st.correct || 0) / st.seen) * 100);
          return { ...w, seen: st.seen, wrong: st.wrong || 0, acc };
        })
        .filter(Boolean)
        .filter(x => x.wrong > 0 || x.acc < 100)
        .sort((a, b) => (b.wrong - a.wrong) || (a.acc - b.acc))
        .slice(0, 10);

      // 오늘 가장 많이 틀린 문제 TOP 3
      const todayKey = getTodayKey();
      const todayWrongTop3 = (state.todayWrongTracker && state.todayWrongTracker.date === todayKey)
        ? Object.values(state.todayWrongTracker.counts || {})
            .sort((a, b) => b.count - a.count)
            .slice(0, 3)
        : [];

      const backupDays = getDaysSinceLastBackup();

      root.innerHTML = `
        <section class="space-y-6">
          ${Object.keys(state.dailyPending).length ? `<div class="p-4 bg-amber-50 rounded-xl">다시 연습할 데일리 개념 · ${[...new Set(Object.values(state.dailyPending).map(r => dailyText(r.question.concept)))].join(', ')}</div>` : ''}
          <!-- 상단 요약 배너 -->
          <div class="bg-white rounded-3xl border-2 border-skyNote-200 p-7 shadow-sm">
            <div class="flex items-center justify-between flex-wrap gap-3 mb-6">
              <div>
                <h2 class="text-3xl font-extrabold text-slate-800">📈 서진이의 학습 현황</h2>
                <p class="text-sm font-bold text-slate-500 mt-1">과목별 실력과 최근 7일 공부 기록, 약한 문제를 한눈에 확인해요.</p>
              </div>
              <div class="text-xs font-extrabold px-3.5 py-2 rounded-xl ${backupDays >= BACKUP_REMIND_DAYS ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'}">
                ${state.lastBackupAt ? `마지막 백업: ${state.lastBackupAt.slice(0, 10)} (${backupDays}일 전)` : `백업 기록 없음 (${backupDays}일 경과)`}
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div class="p-5 rounded-2xl bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200">
                <div class="text-xs font-extrabold text-amber-700">연속 학습일</div>
                <div class="text-3xl font-extrabold text-slate-800 mt-1">🔥 ${streak}일 연속</div>
                <div class="text-xs font-bold text-slate-500 mt-1">매일 조금씩 꾸준히!</div>
              </div>
              <div class="p-5 rounded-2xl bg-gradient-to-br from-skyNote-50 to-indigo-50 border border-skyNote-200">
                <div class="text-xs font-extrabold text-skyNote-700">최근 7일 풀이 수</div>
                <div class="text-3xl font-extrabold text-slate-800 mt-1">✏️ ${last7Total}문제</div>
                <div class="text-xs font-bold text-slate-500 mt-1">전체 누적 ${state.totalSolved}문제</div>
              </div>
              <div class="p-5 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200">
                <div class="text-xs font-extrabold text-emerald-700">전체 누적 정답률</div>
                <div class="text-3xl font-extrabold text-slate-800 mt-1">🎯 ${overallRate}%</div>
                <div class="text-xs font-bold text-slate-500 mt-1">${totalCorrAll} / ${totalSeenAll} 정답</div>
              </div>
            </div>
          </div>

          <!-- 최근 7일 막대 그래프 + 과목별 정답률 -->
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div class="bg-white rounded-3xl border-2 border-skyNote-200 p-6 shadow-sm">
              <h3 class="text-lg font-extrabold text-slate-800 mb-4">📅 최근 7일 풀이 수</h3>
              <div class="flex items-end justify-between gap-2 h-44 pt-4 px-2">
                ${last7.map(d => {
                  const pct = d.solved > 0 ? Math.max(12, Math.round((d.solved / maxBar) * 100)) : 4;
                  const isToday = d.date === todayKey;
                  return `
                    <div class="flex-1 flex flex-col items-center h-full justify-end">
                      <div class="text-xs font-extrabold ${isToday ? 'text-skyNote-600' : 'text-slate-600'} mb-1">${d.solved}</div>
                      <div class="w-full max-w-[36px] rounded-t-xl transition-all ${d.solved > 0 ? (isToday ? 'bg-skyNote-500' : 'bg-skyNote-300') : 'bg-slate-100'}" style="height: ${pct}%" title="${d.date}: ${d.solved}문제 (정답 ${d.correct} / 오답 ${d.wrong})"></div>
                      <div class="text-[11px] font-extrabold mt-2 ${isToday ? 'text-skyNote-700' : 'text-slate-400'}">${isToday ? '오늘' : d.label}</div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>

            <div class="bg-white rounded-3xl border-2 border-skyNote-200 p-6 shadow-sm">
              <h3 class="text-lg font-extrabold text-slate-800 mb-4">📊 과목별 정답률</h3>
              <div class="space-y-3">
                ${subjects.map(sub => `
                  <div>
                    <div class="flex items-center justify-between text-xs font-extrabold mb-1">
                      <span class="text-slate-700">${sub.name}</span>
                      <span class="text-slate-500">${sub.rate !== null ? `${sub.rate}% (${sub.correct}/${sub.seen})` : '기록 없음'}</span>
                    </div>
                    <div class="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div class="h-full ${sub.color} rounded-full transition-all" style="width: ${sub.rate || 0}%;"></div>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>

          <!-- 오늘 가장 많이 틀린 문제 TOP 3 -->
          <div class="bg-white rounded-3xl border-2 border-rose-200 p-6 shadow-sm">
            <h3 class="text-lg font-extrabold text-slate-800 mb-3">🔥 오늘 가장 많이 틀린 문제 TOP 3</h3>
            ${todayWrongTop3.length === 0 ? `
              <div class="p-4 rounded-2xl bg-emerald-50 text-emerald-700 text-sm font-extrabold text-center">
                🌟 오늘 틀린 문제가 아직 없어요! 아주 잘하고 있어요!
              </div>
            ` : `
              <div class="space-y-2.5">
                ${todayWrongTop3.map((item, idx) => `
                  <div class="p-4 rounded-2xl bg-rose-50/70 border border-rose-200 flex items-center justify-between gap-3">
                    <div class="min-w-0">
                      <span class="inline-block px-2 py-0.5 rounded-full bg-rose-500 text-white text-[11px] font-extrabold mr-2">${idx + 1}위</span>
                      <span class="text-xs font-extrabold text-slate-400 mr-1.5">${item.type}</span>
                      <span class="text-sm font-extrabold text-slate-800">${item.label}</span>
                    </div>
                    <span class="px-3 py-1 rounded-full bg-white border border-rose-200 text-rose-600 text-xs font-extrabold shrink-0">${item.count}회 오답</span>
                  </div>
                `).join('')}
              </div>
            `}
          </div>

          <!-- 약한 한자 TOP 10 & 약한 영어 단어 TOP 10 -->
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div class="bg-white rounded-3xl border-2 border-skyNote-200 p-6 shadow-sm">
              <h3 class="text-lg font-extrabold text-slate-800 mb-3">📘 약한 한자 TOP 10</h3>
              ${weakHanja.length === 0 ? `
                <div class="p-6 rounded-2xl bg-slate-50 text-slate-400 text-sm font-bold text-center">아직 틀린 한자 기록이 없어요!</div>
              ` : `
                <div class="space-y-2">
                  ${weakHanja.map((h, idx) => `
                    <div class="px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
                      <div class="flex items-center gap-3">
                        <span class="text-xs font-extrabold text-slate-400 w-5">#${idx + 1}</span>
                        <span class="text-2xl font-extrabold text-slate-900">${h.char}</span>
                        <span class="text-sm font-extrabold text-skyNote-700">${h.huneum}</span>
                      </div>
                      <span class="text-xs font-extrabold text-rose-600">오답 ${h.wrong}회 · 정답률 ${h.acc}%</span>
                    </div>
                  `).join('')}
                </div>
              `}
            </div>

            <div class="bg-white rounded-3xl border-2 border-teal-200 p-6 shadow-sm">
              <h3 class="text-lg font-extrabold text-slate-800 mb-3">🔤 약한 영어 단어 TOP 10</h3>
              ${weakEng.length === 0 ? `
                <div class="p-6 rounded-2xl bg-slate-50 text-slate-400 text-sm font-bold text-center">아직 틀린 영어 단어 기록이 없어요!</div>
              ` : `
                <div class="space-y-2">
                  ${weakEng.map((w, idx) => `
                    <div class="px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
                      <div class="flex items-center gap-3">
                        <span class="text-xs font-extrabold text-slate-400 w-5">#${idx + 1}</span>
                        <span class="text-base font-extrabold text-slate-900">${w.word}</span>
                        <span class="text-xs font-bold text-teal-700">${w.mean}</span>
                      </div>
                      <span class="text-xs font-extrabold text-rose-600">오답 ${w.wrong}회 · 정답률 ${w.acc}%</span>
                    </div>
                  `).join('')}
                </div>
              `}
            </div>
          </div>
        </section>
      `;
    }

    // ---------- 9-3. 오답노트 ----------
    function renderWrongNoteView(root) {
      const notes = state.wrongNotes || [];
      const unreviewed = notes.filter(n => !n.reviewed);
      const isAdminOn = typeof isAdminAuthenticated === 'function' && isAdminAuthenticated();

      root.innerHTML = `
        <section class="bg-white rounded-3xl border-2 border-skyNote-200 p-7 shadow-sm">
          <div class="flex items-center justify-between flex-wrap gap-4 mb-6">
            <div>
              <h2 class="text-3xl font-extrabold text-slate-800">📝 오답노트</h2>
              <p class="text-base font-bold text-slate-500 mt-1">틀렸던 문제를 다시 맞히면 바로 복습 완료로 바뀌어요. (전체 ${notes.length}문제 · 미복습 ${unreviewed.length}문제)</p>
            </div>
            <div class="flex gap-2 flex-wrap items-center">
              ${unreviewed.filter(n => n.inputType === 'spellbuilder').length > 0 ? `
                <button onclick="startSpellBuilderWrongReview()" class="px-5 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-sm shadow cursor-pointer">
                  🧩 스펠 빌더 오답 ${unreviewed.filter(n => n.inputType === 'spellbuilder').length}문제 조립 복습
                </button>
              ` : ''}
              ${unreviewed.filter(n => n.inputType !== 'spellbuilder').length > 0 ? `
                <button onclick="startWrongReviewSession(true)" class="px-5 py-3 rounded-2xl bg-rose-500 hover:bg-rose-600 text-white font-extrabold text-sm shadow cursor-pointer">
                  🔁 미복습 ${unreviewed.filter(n => n.inputType !== 'spellbuilder').length}문제 다시 풀기
                </button>
              ` : ''}
              ${notes.length > 0 ? `
                <button onclick="startWrongReviewSession(false)" class="px-5 py-3 rounded-2xl bg-skyNote-500 hover:bg-skyNote-600 text-white font-extrabold text-sm shadow cursor-pointer">
                  전체 다시 풀기
                </button>
              ` : ''}
              <button onclick="toggleGlobalAdminMode()" class="px-4 py-3 rounded-2xl border font-extrabold text-xs cursor-pointer transition ${
                isAdminOn
                  ? 'bg-amber-100 hover:bg-amber-200 border-amber-400 text-amber-900'
                  : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-600'
              }">
                ${isAdminOn ? '🛠️ 관리자 모드: ON' : '🔐 관리자 모드: OFF'}
              </button>
              ${(notes.length > 0 && isAdminOn) ? `
                <button onclick="adminClearAllWrongNotes()" class="px-4 py-3 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs shadow cursor-pointer">
                  🗑️ 전체 삭제
                </button>
              ` : ''}
            </div>
          </div>

          ${notes.length === 0 ? `
            <div class="text-center py-16 bg-skyNote-50/60 rounded-3xl border-2 border-dashed border-skyNote-200">
              <div class="text-5xl mb-3">🌟</div>
              <div class="text-xl font-extrabold text-slate-700">아직 틀린 문제가 없어요!</div>
              <p class="text-sm font-bold text-slate-500 mt-1">한자 연습이나 모의고사에서 틀린 문제가 생기면 여기에 자동으로 모여요.</p>
            </div>
          ` : `
            <div class="space-y-3">
              ${notes.map(rawN => {
                const n = repairLegacyWrongNote(rawN);
                const ansText = Array.isArray(n.choices) && typeof n.answer === 'number' && n.choices[n.answer] != null
                  ? n.choices[n.answer]
                  : (n.correctText || '');
                return `
                  <div class="w-full p-5 rounded-2xl border-2 ${n.reviewed ? 'bg-slate-50 border-slate-200' : 'bg-rose-50/40 border-rose-200'} flex items-start justify-between gap-4 flex-wrap">
                    <div class="flex items-start gap-4 flex-1 min-w-0">
                      ${n.flagCode ? renderFlagImgHtml(n.flagCode, 'w-20 h-14 rounded-xl border border-slate-200 object-cover shrink-0 shadow-xs') : ''}
                      <div class="flex-1 min-w-0">
                        <div class="flex items-center gap-2 flex-wrap mb-1.5">
                          <span class="px-2.5 py-0.5 rounded-full text-xs font-extrabold ${n.reviewed ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}">
                            ${n.reviewed ? '복습 완료' : '미복습'}
                          </span>
                          <span class="text-xs font-extrabold text-slate-400">${dailyText(n.type || '')}</span>
                          ${n.lastWrongChoice ? `<span class="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 text-xs font-extrabold">❌ 누른 오답: ${dailyText(n.lastWrongChoice)}</span>` : ''}
                          ${typeof n.lastSolveDurationMs === 'number' ? `<span class="px-2.5 py-0.5 rounded-full bg-slate-200/80 text-slate-700 text-xs font-extrabold">⏱️ ${(n.lastSolveDurationMs / 1000).toFixed(1)}초 소요</span>` : ''}
                        </div>
                        <div class="text-lg font-extrabold text-slate-800 break-words">
                          ${n.question || ''} ${(n.highlight && !String(n.question || '').includes(n.highlight)) ? `<span class="text-skyNote-700">[${dailyText(n.highlight)}]</span>` : ''}
                        </div>
                        ${n.reviewed ? `
                          ${ansText ? `<div class="text-sm font-bold text-emerald-700 mt-1 break-words">정답: ${ansText}</div>` : ''}
                          ${n.explain ? `<div class="text-sm font-bold text-slate-500 mt-0.5 break-words">${n.explain}</div>` : ''}
                        ` : `
                          <div class="text-sm font-bold text-slate-400 mt-1">🔒 미복습 문제 — 다시 풀어 맞혀야 정답과 해설이 공개돼요!</div>
                        `}
                      </div>
                    </div>
                    <div class="flex items-center gap-2 flex-wrap shrink-0">
                      ${isAdminOn ? `
                        ${n.reviewed ? `
                          <button onclick="toggleWrongReviewed('${n.id}')" class="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-xs font-extrabold text-slate-700 cursor-pointer">
                            미복습으로
                          </button>
                        ` : ''}
                        <button onclick="deleteWrongNote('${n.id}')" class="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold cursor-pointer shadow-xs">
                          🗑️ 삭제
                        </button>
                      ` : (n.reviewed ? `
                        <button onclick="toggleWrongReviewed('${n.id}')" class="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-xs font-extrabold text-slate-700 cursor-pointer">
                          미복습으로
                        </button>
                        <span class="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-500 text-xs font-extrabold">
                          🔒 관리자 모드 ON 시 삭제 가능
                        </span>
                      ` : `
                        <span class="px-3 py-1.5 rounded-xl bg-rose-100/70 text-rose-700 text-xs font-extrabold">
                          🔒 다시 풀어 맞혀야 완료
                        </span>
                      `)}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </section>
      `;
    }

    function startSpellBuilderWrongReview() {
      const target = state.wrongNotes.filter(w => !w.reviewed && w.inputType === 'spellbuilder');
      if (target.length === 0) return;
      const allWords = getSpellBuilderWordsPool();
      const customList = target.map(wn => {
        const found = allWords.find(x => x.word === wn.engWord) || {
          word: wn.engWord, level: 2, mean: wn.highlight || '', cat: '오답 복습', emoji: '✨', syllables: [wn.engWord], ex: '', exKo: ''
        };
        return { ...found, wrongNoteId: wn.id };
      });
      startSpellBuilderSession(customList.length, customList, true);
    }

    // 기존에 저장된 국기 오답노트 중 flagCode 누락·중복 텍스트를 자동 복구
    function repairLegacyWrongNote(w) {
      if (!w) return w;
      const t = String(w.type || '');
      if (w.dailyKey || /오늘의 세계 탐험/.test(t)) return w;
      const isFlagRelated = /국기|수도|대륙/.test(t) || w.subject === 'flags';
      if (!isFlagRelated) return w;

      const copy = { ...w, subject: 'flags' };
      const pool = typeof getCountriesPool === 'function' ? getCountriesPool() : [];

      let matchedCountry = null;
      if (copy.countryCode || copy.flagCode) {
        matchedCountry = pool.find(c => c.code === (copy.countryCode || copy.flagCode));
      }
      if (!matchedCountry && pool.length > 0) {
        const ansText = Array.isArray(copy.choices) ? copy.choices[copy.answer] : '';
        const exp = String(copy.explain || '');
        matchedCountry =
          pool.find(c => ansText && (c.nameKo === ansText || c.capitalKo === ansText) && (exp.includes(c.nameKo) || exp.includes(c.capitalKo))) ||
          pool.find(c => exp.includes(`${c.nameKo} —`) || exp.includes(`${c.nameKo}(`)) ||
          pool.find(c => ansText && c.nameKo === ansText);
      }
      if (matchedCountry) {
        copy.countryCode = matchedCountry.code;
        if (/국기 →|수도 직접|대륙/.test(t)) {
          copy.flagCode = matchedCountry.code;
        }
      }

      if (copy.highlight && copy.question && copy.question.includes(copy.highlight)) {
        copy.highlight = null;
      }
      if (copy.question && copy.question.includes('을(를) 수도로 하는')) {
        const m = copy.question.match(/^'?([^']+?)'?을\(를\) 수도로 하는/);
        if (m) {
          copy.question = `${m[1]}${josa(m[1], '을', '를')} 수도로 하는 나라는 어디인가요?`;
        }
      }
      if (copy.question && /^'([^']+)'의 수도/.test(copy.question)) {
        copy.question = copy.question.replace(/^'([^']+)'의 수도/, '$1의 수도');
      }
      return copy;
    }

    function startWrongReviewSession(onlyUnreviewed) {
      const target = (onlyUnreviewed ? state.wrongNotes.filter(w => !w.reviewed) : state.wrongNotes)
        .filter(w => w.inputType !== 'spellbuilder');
      if (target.length === 0) return;
      quizSession = {
        mode: 'wrong',
        title: onlyUnreviewed ? '오답노트 미복습 다시 풀기' : '오답노트 전체 다시 풀기',
        questions: shuffle(target).map(w => {
          const rep = repairLegacyWrongNote(w);
          if (!rep.inputType && Array.isArray(rep.choices) && rep.choices.length > 1 && typeof rep.answer === 'number') {
            const mixed = shuffleChoices(rep.choices, rep.answer);
            return { ...rep, choices: mixed.choices, answer: mixed.answer, wrongNoteId: w.id };
          }
          return { ...rep, wrongNoteId: w.id };
        }),
        startedWithUnreviewedCount: getUnreviewedWrongCount(),
        startedWithOldUnreviewedCount: state.wrongNotes.filter(w => !w.reviewed && String(w.createdAt || '').slice(0, 10) < getTodayKey()).length,
        index: 0,
        selected: null,
        isAnswered: false,
        isRetrying: false,
        firstTryCorrectCount: 0,
        wrongIndices: new Set(),
        completed: false,
        earnedPacks: 0,
        wrongReviewBonusPack: 0,
      };
      renderStage();
    }

    function toggleWrongReviewed(id) {
      const item = state.wrongNotes.find(w => w.id === id);
      if (item && item.reviewed) {
        item.reviewed = false;
        saveState();
        renderStage();
      }
    }

    function deleteWrongNote(id) {
      if (!(typeof isAdminAuthenticated === 'function' && isAdminAuthenticated())) {
        showToast('🔒 관리자 모드를 먼저 ON 해주세요!', 'rose');
        return;
      }
      const item = state.wrongNotes.find(w => w.id === id);
      if (!item) return;
      state.wrongNotes = state.wrongNotes.filter(w => w.id !== id);
      saveState();
      showToast('오답노트 항목을 삭제했어요.', 'sky');
      renderStage();
    }

    function adminClearAllWrongNotes() {
      if (!(typeof isAdminAuthenticated === 'function' && isAdminAuthenticated())) {
        showToast('🔒 관리자 모드를 먼저 ON 해주세요!', 'rose');
        return;
      }
      if (!state.wrongNotes || state.wrongNotes.length === 0) return;
      state.wrongNotes = [];
      saveState();
      showToast('오답노트를 모두 비웠어요.', 'sky');
      renderStage();
    }