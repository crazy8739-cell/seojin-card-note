// 14. 화면 렌더링: 퀴즈 러너(객관식/주관식/모의고사/완료 요약) & 오답노트
// [자동 분리] 이 파일은 순서가 중요합니다: HTML의 <script src> 순서를 바꾸지 마세요.
    /*************************************************************************
     * 6-6. 퀴즈 러너 · 오답노트
     *************************************************************************/
    function renderQuizRunner(root) {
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
      const isSpelling = q.inputType === 'spelling';
      const isHanjaText = q.inputType === 'hanja_text';
      const isDirectInput = isSpelling || isHanjaText;

      root.innerHTML = `
        <section class="bg-white rounded-3xl border-2 border-skyNote-200 p-7 shadow-sm">
          <div class="flex items-center justify-between flex-wrap gap-2 mb-3">
            <span class="px-3.5 py-1.5 rounded-full bg-skyNote-100 text-skyNote-700 text-xs font-extrabold">${s.title}</span>
            <div class="flex items-center gap-3">
              ${typeof s.remainingSec === 'number' ? `
                <span id="mock-timer-badge" class="px-3.5 py-1.5 rounded-full text-sm font-extrabold tabular-nums ${
                  s.remainingSec <= 300 ? 'bg-rose-100 text-rose-700 animate-pulse' : 'bg-indigo-100 text-indigo-700'
                }">⏱️ ${formatTimerSec(s.remainingSec)}</span>
              ` : ''}
              <span class="text-sm font-extrabold text-slate-600">${s.index + 1} / ${s.questions.length} 문제</span>
              ${s.mode === 'virtualMock' ? `
                <button onclick="completeCurrentQuizSession(false)" class="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold cursor-pointer">중간 제출</button>
              ` : ''}
              <button onclick="stopMockTimer(); quizSession = null; renderStage();" class="text-xs font-bold text-slate-400 hover:text-slate-600 underline cursor-pointer">나가기</button>
            </div>
          </div>

          <div class="w-full h-3 bg-slate-100 rounded-full overflow-hidden mb-6">
            <div class="h-full bg-skyNote-500 rounded-full transition-all duration-300" style="width: ${pct}%;"></div>
          </div>

          <div class="text-center mb-6">
            <div class="text-xs font-extrabold text-skyNote-600 mb-2">${q.type} ${s.isRetrying ? '· 🔁 다시 풀기' : ''}</div>
            ${q.flagCode ? `
              <div class="my-4 inline-flex items-center justify-center p-3 bg-white rounded-2xl border-2 border-slate-200 shadow-sm">
                <img src="${getFlagImgUrl(q.flagCode, 240)}" alt="국기 문제" class="w-44 h-28 object-cover rounded-lg border border-slate-200" />
              </div>
            ` : ''}
            ${q.highlight ? `
              <div class="hanja-font text-7xl font-bold text-slate-800 my-4 tracking-wider">${q.highlight}</div>
            ` : ''}
            ${q.subBox ? `
              <div class="my-4 p-4 rounded-2xl bg-skyNote-50 border border-skyNote-200 text-base font-bold text-slate-700 leading-relaxed max-w-2xl mx-auto text-left whitespace-pre-line">
                ${q.subBox}
              </div>
            ` : ''}
            <h3 class="text-xl font-extrabold text-slate-800 max-w-2xl mx-auto leading-relaxed">${q.question}</h3>
            ${q.dailyModule ? `<div class="mt-2 flex flex-wrap justify-center gap-2"><button type="button" onclick="readQuestionLoud()" class="px-3 py-1 rounded-full bg-sky-100 text-xs font-bold text-sky-900">🔊 듣기</button>${!s.isAnswered && (q.hints || []).length > (s.hintLevel || 0) ? `<button type="button" onclick="revealQuizHint()" class="px-3 py-1 rounded-full bg-amber-100 text-xs font-bold text-amber-900">💡 힌트</button>` : ''}</div>` : ''}
            ${(s.hintLevel || 0) > 0 && q.hints ? `<p class="mt-2 text-sm text-amber-900">${q.hints.slice(0, s.hintLevel).join(' / ')}</p>` : ''}
            ${q.evidenceTask && !s.isAnswered && q.passage ? `<div class="mt-3 p-3 rounded-xl bg-amber-50 text-left"><p class="text-xs font-bold text-amber-900 mb-2">먼저 지문에서 근거 문장을 눌러 고르세요</p>${q.passage.split(/(?<=[.!?다요]\s)/).filter(Boolean).map((sentence, idx) => `<button type="button" onclick="selectEvidenceSentence(${idx})" class="block w-full text-left p-2 mb-1 rounded border text-sm ${s.evidencePicked === idx ? 'bg-amber-200 border-amber-500 font-bold' : 'bg-white border-amber-200'}">${sentence.trim()}</button>`).join('')}</div>` : ''}
            ${q.wordToSpeak && !isSpelling ? `
              <button onclick="speakEnglishWord('${q.wordToSpeak.replace(/'/g, "\\'")}')"
                class="mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-teal-50 hover:bg-teal-100 border border-teal-300 text-teal-700 text-sm font-extrabold cursor-pointer">
                🔊 영어 발음 듣기 (${q.wordToSpeak})
              </button>
            ` : ''}
          </div>

          ${isDirectInput ? `
            <div class="max-w-lg mx-auto mb-6">
              ${isSpelling && !s.isAnswered ? `
                <div class="flex justify-center gap-2 mb-4">
                  <button onclick="speakEnglishWord('${q.correctText.replace(/'/g, "\\'")}')"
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
                    힌트: <span class="tracking-widest text-lg">${q.hintText}</span> (${q.correctText.length}글자)
                  </div>
                ` : ''}
              ` : ''}

              ${isHanjaText && !s.isAnswered ? `
                <div class="flex justify-center gap-2 mb-4">
                  <button onclick="toggleQuizHint()"
                    class="px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-700 text-sm font-extrabold cursor-pointer">
                    💡 힌트 보기
                  </button>
                </div>
                ${s.showHint ? `
                  <div class="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-center text-sm font-extrabold text-amber-800">
                    ${q.hintText}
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
              ${q.choices.map((choice, idx) => {
                let cls = 'bg-slate-50 hover:bg-skyNote-50 border-slate-200 text-slate-800';
                if (s.isAnswered) {
                  if (idx === q.answer) cls = 'bg-emerald-50 border-emerald-500 text-emerald-800 ring-2 ring-emerald-200';
                  else if (idx === s.selected) cls = 'bg-rose-50 border-rose-500 text-rose-800';
                  else cls = 'bg-slate-50 border-slate-200 text-slate-400';
                }
                const isBigHanja = q.choiceIsHanja;
                return `
                  <button onclick="submitQuizChoice(${idx})" ${s.isAnswered ? 'disabled' : ''}
                    class="q-choice p-4 rounded-2xl border-2 text-left transition cursor-pointer flex items-center gap-3 ${cls}">
                    <span class="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-xs font-extrabold shrink-0">${idx + 1}</span>
                    <span class="${isBigHanja ? 'hanja-font text-3xl font-bold' : 'text-lg font-extrabold'}">${choice}</span>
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
                    ? `❌ 아쉬워요! 입력: "${s.typedAnswer}" → 정답은 [ ${q.correctText} ] 이에요.`
                    : `❌ 아쉬워요! 정답은 ${q.answer + 1}번 [ ${q.choices[q.answer]} ] 이에요.`}
              </div>
              <p class="text-sm font-bold text-slate-600">${q.explain}</p>
            </div>
            <div class="text-center">
              <button onclick="nextQuizStep()" class="px-8 py-4 rounded-2xl bg-skyNote-500 hover:bg-skyNote-600 text-white font-extrabold text-lg shadow cursor-pointer">
                ${s.index + 1 >= s.questions.length ? '결과 확인하기 🎉' : '다음 문제 → (Enter)'}
              </button>
            </div>
          ` : ''}
        </section>
      `;

      if (isDirectInput && !s.isAnswered) {
        setTimeout(() => document.getElementById('spelling-answer-input')?.focus(), 30);
      }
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
      s.responses.set(q, { selected: s.typedAnswer, isCorrect, elapsedMs });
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

    function processQuizEvaluation(q, isCorrect, userWrongText = null) {
      const s = quizSession;
      const isDirectInput = q.inputType === 'spelling' || q.inputType === 'hanja_text';
      const usedHint = (s.hintLevel || 0) > 0;
      playSfx(isCorrect ? 'correct' : 'wrong');

      if (!s.isRetrying) {
        if (isCorrect) {
          s.firstTryCorrectCount += 1;
          recordDailyActivity(true);
        } else {
          s.wrongIndices.add(s.index);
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
          if (!q.dailyKey) state.wrongNotes.unshift({
            id: `w_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            date: new Date().toLocaleDateString('ko-KR'),
            type: q.type,
            question: q.question,
            highlight: q.highlight || null,
            flagCode: q.flagCode || null,
            correctAnswer: isDirectInput ? q.correctText : q.choices[q.answer],
            userAnswer: isDirectInput ? `"${userWrongText}"` : q.choices[s.selected],
            explain: q.explain,
            hanjaChar: q.hanjaChar || null,
            engWord: q.engWord || null,
            korId: q.korId || null,
            idiomId: q.idiomId || null,
            histId: q.histId || null,
            choices: q.choices ? [...q.choices] : null,
            answerIdx: typeof q.answer === 'number' ? q.answer : null,
            subBox: q.subBox || null,
            inputType: q.inputType || null,
            correctText: q.correctText || null,
            acceptAnswers: q.acceptAnswers ? [...q.acceptAnswers] : null,
            reviewed: false,
            reviewedDates: [],
          });
          state.wrongNotes = state.wrongNotes.slice(0, 100);
        }

        if (q.dailyModule) {
          state.dailyLearning ||= {};
          const dl = state.dailyLearning[q.dailyModule] ||= { seen: 0, correct: 0, hinted: 0 };
          dl.seen += 1;
          if (isCorrect) dl.correct += 1;
          if (usedHint) dl.hinted += 1;
        }
        if (q.dailyReviewKey && isCorrect) delete state.dailyPending?.[q.dailyReviewKey];
        if (q.hanjaChar && updateLeitnerStat(state.hanjaStats, q.hanjaChar, isCorrect, usedHint)) recordDailyNewItem('hanja');
        if (q.engWord && updateLeitnerStat(state.englishStats, q.engWord, isCorrect, usedHint)) recordDailyNewItem('english');
        if (q.korId && updateLeitnerStat(state.koreanStats, q.korId, isCorrect, usedHint)) recordDailyNewItem('korean');
        if (q.idiomId && updateLeitnerStat(state.idiomStats, q.idiomId, isCorrect, usedHint)) recordDailyNewItem('idiom');
        if (q.histId && updateLeitnerStat(state.historyStats, q.histId, isCorrect, usedHint)) recordDailyNewItem('history');
        if (q.flagCode && updateLeitnerStat(state.flagStats, q.flagCode, isCorrect, usedHint)) recordDailyNewItem('flags');

        if (q.wrongNoteId && isCorrect) {
          markWrongNoteCorrect(q.wrongNoteId);
        }

        // B1: 오답 지연 재출제(3문제 뒤) 또는 즉시 재도전 분기
        const isMockExam = s.mode === 'virtualMock';
        if (!isCorrect && !isMockExam) {
          const remainCount = s.questions.length - 1 - s.index;
          if (remainCount >= 3 && !q.isDelayedRetry) {
            const retryCopy = { ...q, isDelayedRetry: true, questionStartedAt: null };
            s.questions.splice(s.index + 4, 0, retryCopy);
          } else {
            s.isRetrying = true;
          }
        } else {
          s.isRetrying = false;
        }

        saveState();
      } else {
        if (isCorrect) {
          s.isRetrying = false;
          if (q.wrongNoteId) {
            markWrongNoteCorrect(q.wrongNoteId);
            saveState();
          }
        }
      }

      renderStage();
    }

    function nextQuizStep() {
      const s = quizSession;
      if (!s) return;
      const q = s.questions[s.index];
      const isDirectInput = q.inputType === 'spelling' || q.inputType === 'hanja_text';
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

      s.index += 1;
      s.selected = null;
      s.typedAnswer = '';
      s.showHint = false;
      s.isAnswered = false;
      s.isRetrying = false;
      s.hintLevel = 0;
      s.evidencePicked = -1;

      if (s.index >= s.questions.length) {
        completeCurrentQuizSession(false);
        return;
      }

      s.questions[s.index].questionStartedAt = Date.now();
      renderStage();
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
        const key = String(s.mockStage);
        const prev = state.mockRecords[key] || { attempts: 0, bestScore: 0 };
        prev.attempts += 1;
        prev.bestScore = Math.max(prev.bestScore, s.firstTryCorrectCount);
        prev.lastDate = new Date().toLocaleDateString('ko-KR');
        state.mockRecords[key] = prev;
        saveState();
      }

      if (s.mode === 'dailyExam') {
        const examState = typeof ensureDailyExamState === 'function'
          ? ensureDailyExamState()
          : (state.dailyExam || { passScore: 80, stamps: 0, totalAttempts: 0, lastScore: null, lastDate: null, history: [] });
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

      // D4: 자동 백업 옵션이 켜져 있으면 세션 완료 시 자동 저장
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
        if (Array.isArray(w.choices) && w.choices.length >= 2 && typeof w.answerIdx === 'number') {
          const mixed = shuffleChoices(w.choices, w.answerIdx);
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
      const notes = state.wrongNotes || [];
      const unrevCount = notes.filter(n => !n.reviewed).length;
      const revCount = notes.length - unrevCount;
      const today = getTodayKey();
      const canClaimWrongBonus = notes.length > 0 && unrevCount === 0 && state.wrongBonusClaimedDate !== today;

      root.innerHTML = `
        <section class="bg-white rounded-3xl border-2 border-skyNote-200 p-7 shadow-sm">
          <div class="flex items-center justify-between flex-wrap gap-3 mb-6">
            <div>
              <h2 class="text-3xl font-extrabold text-slate-800">📕 오답노트 (${notes.length}개)</h2>
              <p class="text-sm font-bold text-slate-500 mt-1">
                미복습 <b class="text-rose-600">${unrevCount}개</b> · 복습 완료 <b class="text-emerald-600">${revCount}개</b> · 미복습을 모두 복습하면 하루 1회 보너스 카드팩을 드려요!
              </p>
            </div>
            <div class="flex items-center gap-2 flex-wrap">
              ${canClaimWrongBonus ? `
                <button onclick="claimWrongNotesClearBonus()"
                  class="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white text-sm font-extrabold shadow cursor-pointer animate-bounce">
                  🎁 오답 0개 달성! 보너스 +1팩 받기
                </button>
              ` : ''}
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
                      <img src="${getFlagImgUrl(w.flagCode, 80)}" alt="국기" class="w-14 h-9 object-cover rounded-lg border border-slate-200 shrink-0" />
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

    function claimWrongNotesClearBonus() {
      const today = getTodayKey();
      const notes = state.wrongNotes || [];
      const unrevCount = notes.filter(n => !n.reviewed).length;
      if (notes.length === 0 || unrevCount > 0) {
        showToast('미복습 오답을 모두 복습한 뒤에 받을 수 있어요!', 'amber');
        return;
      }
      if (state.wrongBonusClaimedDate === today) {
        showToast('오늘의 오답 클리어 보너스는 이미 받았어요!', 'sky');
        return;
      }
      state.wrongBonusClaimedDate = today;
      state.packs += 1;
      saveState();
      playSfx('achieve');
      launchConfetti(false, 'SR');
      showToast('🎁 미복습 오답 0개 달성! 보너스 포켓몬 카드 +1팩을 받았어요!', 'green');
      renderStage();
    }