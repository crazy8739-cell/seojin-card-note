// 9-2. 공통 문제 풀이 러너
// [자동 분리] 이 파일은 순서가 중요합니다: HTML의 <script src> 순서를 바꾸지 마세요.
    // ---------- 9-2. 공통 문제 풀이 러너 ----------
    function renderQuizRunner(root) {
      const s = quizSession;
      if (s.completed) {
        const total = s.questions.filter(q => !q.isDelayedRetry).length || s.questions.length;
        const score = Math.min(100, Math.round((s.firstTryCorrectCount / total) * 100));
        root.innerHTML = `
          <section class="bg-white rounded-3xl border-2 border-skyNote-200 p-9 shadow-sm text-center">
            <div class="text-6xl mb-4">${score >= 80 ? '🎉' : '👏'}</div>
            <h2 class="text-3xl font-extrabold text-slate-800 mb-2">${s.title} ${s.timedOut ? '시간 종료 자동 제출!' : '완료!'}</h2>
            <p class="text-lg font-bold text-slate-500 mb-6">
              총 <b>${total}문제</b> 중 첫 도전 정답 <b>${s.firstTryCorrectCount}문제</b> (${score}점)
            </p>

            <p class="mb-4">미응답 ${s.questions.filter(q => !q.isDelayedRetry && !s.responses?.has(q)).length}문제 · 다시 풀어 해결 ${s.questions.filter(q => q.isDelayedRetry && s.responses?.get(q)?.isCorrect).length}문제</p>
            ${s.questions.some(q => q.dailyKey) ? `<p class="mb-4">힌트 없이 첫 답을 맞힌 문제 ${s.questions.filter(q => !q.isDelayedRetry && !s.hintLevels?.get(q) && s.responses?.get(q)?.isCorrect).length}개 · 힌트로 푼 문제 ${s.questions.filter(q => !q.isDelayedRetry && s.hintLevels?.get(q) && s.responses?.get(q)?.isCorrect).length}개</p>` : ''}
            ${(() => {
              const learned = s.questions.find(q => q.dailyKey && !q.isDelayedRetry && s.responses?.get(q)?.isCorrect);
              return learned ? `<p class="mb-4">오늘 배운 내용 · ${dailyText(learned.explain)}</p>` : '';
            })()}
            ${s.wrongReviewBonusPack > 0 ? `
              <div class="max-w-lg mx-auto mb-5 p-5 rounded-3xl bg-gradient-to-r from-emerald-50 to-teal-50 border-2 border-emerald-300 shadow-sm">
                <div class="text-2xl font-extrabold text-emerald-700 mb-1">🎉 오답 복습 완료 보너스 +${s.wrongReviewBonusPack}팩!</div>
                <p class="text-sm font-bold text-emerald-600">오답노트를 깨끗하게 비워서 보너스 카드팩을 추가로 받았어요!</p>
              </div>
            ` : ''}

            ${s.blockedByWrong ? `
              <div class="max-w-lg mx-auto mb-7 p-5 rounded-3xl bg-rose-50 border-2 border-rose-300 shadow-sm">
                <div class="text-xl font-extrabold text-rose-700 mb-1">💪 조금만 더 힘내요! (80% 이상 달성 시 지급)</div>
                <p class="text-sm font-bold text-rose-600">${s.blockedReason}</p>
              </div>
            ` : (s.earnedPacks > 0 ? `
              <div class="max-w-lg mx-auto mb-7 p-5 rounded-3xl bg-gradient-to-r from-amber-50 to-yellow-50 border-2 border-amber-300 shadow-sm">
                <div class="text-2xl font-extrabold text-amber-700 mb-1">🎁 카드팩 ${s.earnedPacks}팩 획득!</div>
                <p class="text-sm font-bold text-amber-600">정답률 80% 이상 달성! (1팩 10장 · 10번째 카드 R 이상 확정)</p>
                ${getUnreviewedWrongCount() > 0 ? `<p class="text-xs font-extrabold text-rose-600 mt-2">💡 미복습 오답 ${getUnreviewedWrongCount()}문제를 모두 복습하면 보너스 +1팩을 추가로 받아요!</p>` : ''}
              </div>
            ` : `
              <div class="max-w-lg mx-auto mb-7 p-4 rounded-2xl bg-skyNote-50 border border-skyNote-200 text-sm font-bold text-skyNote-700">
                다음 카드팩까지 <b>${Math.max(0, QUESTIONS_PER_PACK - state.solvedSinceLastPack)}문제</b> 남았어요! (현재 보유 ${state.packs}팩)
                ${getUnreviewedWrongCount() > 0 ? `<div class="text-xs font-extrabold text-rose-600 mt-1.5">💡 미복습 오답 ${getUnreviewedWrongCount()}문제를 모두 복습하면 보너스 +1팩!</div>` : ''}
              </div>
            `)}

            <div class="flex flex-wrap gap-3 justify-center">
              ${getUnreviewedWrongCount() > 0 ? `
                <button onclick="quizSession = null; switchTab('wrong');" class="px-8 py-4 rounded-2xl bg-rose-500 hover:bg-rose-600 text-white font-extrabold text-lg shadow-md cursor-pointer">
                  📝 오답노트 비우러 가기 (${getUnreviewedWrongCount()}문제)
                </button>
              ` : (state.packs > 0 ? `
                <button onclick="quizSession = null; switchTab('pack');" class="px-8 py-4 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-extrabold text-lg shadow-md cursor-pointer">
                  🎁 카드팩 열러 가기 (${state.packs}팩)
                </button>
              ` : '')}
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
      if (!s.isAnswered && !s.questionShownAt) {
        s.questionShownAt = Date.now();
      }
      const total = s.questions.length;
      const isTextInput = q.inputType === 'spelling' || q.inputType === 'hanja_text';
      const isSpelling = q.inputType === 'spelling';
      const hasLongChoice = !isTextInput && q.choices.some(c => c.length >= 12);
      const normInput = (str) => String(str || '').replace(/\s+/g, '').toLowerCase();
      const acceptedList = (q.acceptAnswers && q.acceptAnswers.length > 0) ? q.acceptAnswers : [q.correctText];
      const isCorrect = s.isAnswered && (isTextInput
        ? acceptedList.some(ans => normInput(s.typedAnswer) === normInput(ans))
        : (s.selected === q.answer));

      root.innerHTML = `
        <section class="bg-white rounded-3xl border-2 border-skyNote-200 p-7 lg:p-9 shadow-sm">
          <div class="flex items-center justify-between gap-3 mb-5">
            <div class="flex items-center gap-2.5 flex-wrap">
              <span class="px-3.5 py-1.5 rounded-full bg-skyNote-100 text-skyNote-700 text-sm font-extrabold">${s.title}</span>
              <span class="px-3.5 py-1.5 rounded-full bg-slate-100 text-slate-600 text-sm font-extrabold">${q.type}</span>
              ${q.isDelayedRetry ? '<span class="px-3 py-1 rounded-full bg-amber-100 text-amber-700 text-sm font-extrabold">🔁 틀린 문제 다시 풀기</span>' : ''}
            </div>
            <div class="flex items-center gap-2.5">
              ${typeof s.remainingSec === 'number' ? `
                <span id="mock-timer-badge" class="px-3.5 py-1.5 rounded-full text-sm font-extrabold tabular-nums ${s.remainingSec <= 300 ? 'bg-rose-100 text-rose-700 animate-pulse' : 'bg-indigo-100 text-indigo-700'}">
                  ⏱️ ${formatTimerSec(s.remainingSec)}
                </span>
              ` : ''}
              <span class="text-lg font-extrabold text-skyNote-600">${s.index + 1} / ${total}</span>
              <button onclick="stopMockTimer(); quizSession = null; renderStage();" class="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-sm font-extrabold cursor-pointer">나가기</button>
            </div>
          </div>

          <div class="w-full h-2.5 bg-skyNote-100 rounded-full overflow-hidden mb-7">
            <div class="h-full bg-skyNote-500 rounded-full transition-all duration-300" style="width: ${((s.index + 1) / total) * 100}%"></div>
          </div>

                    <!-- 문제 번호 빠른 이동 바 (풀기 전에도 1, 2, 3... 번 넘나들며 미리 보기 가능) -->
          <div class="mb-5 p-3 rounded-2xl bg-slate-50/90 border border-slate-200/80 flex items-center justify-between flex-wrap gap-2">
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="text-xs font-extrabold text-slate-400 mr-1">문제 이동:</span>
              ${s.questions.map((item, idx) => {
                const isCur = idx === s.index;
                const isDoneItem = s.responses?.has(item);
                const wasRight = isDoneItem && s.responses.get(item).isCorrect;
                const cls = isCur
                  ? 'bg-skyNote-600 text-white border-skyNote-600 ring-2 ring-skyNote-300 shadow-sm'
                  : isDoneItem
                    ? (wasRight ? 'bg-emerald-100 text-emerald-800 border-emerald-300 hover:bg-emerald-200' : 'bg-rose-100 text-rose-800 border-rose-300 hover:bg-rose-200')
                    : 'bg-white text-slate-700 border-slate-200 hover:border-skyNote-400 hover:bg-skyNote-50';
                return `<button type="button" onclick="jumpToQuizQuestion(${idx})" class="w-8 h-8 rounded-xl border text-xs font-extrabold transition cursor-pointer ${cls}">${idx + 1}</button>`;
              }).join('')}
            </div>
            <div class="flex items-center gap-1.5">
              <button type="button" onclick="jumpToQuizQuestion(Math.max(0, quizSession.index - 1))" ${s.index === 0 ? 'disabled' : ''} class="px-3 py-1 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-35 disabled:cursor-not-allowed text-xs font-extrabold text-slate-700 cursor-pointer">
                ← 이전
              </button>
              <button type="button" onclick="jumpToQuizQuestion(Math.min(quizSession.questions.length - 1, quizSession.index + 1))" ${s.index >= total - 1 ? 'disabled' : ''} class="px-3 py-1 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-35 disabled:cursor-not-allowed text-xs font-extrabold text-slate-700 cursor-pointer">
                다음 →
              </button>
            </div>
          </div>

          ${(() => {
            const isDailyNews = q.dailyModule === 'news' && q.subBox;
            const subBoxHtml = q.subBox ? (() => {
              const showEvidence = s.isAnswered && Boolean(q.passage) && (!q.evidenceTask || s.responses?.get(q)?.foundEvidence);
              const renderedSubBox = showEvidence ? highlightPassageEvidence(String(q.subBox), q) : q.subBox;
              const hasHl = showEvidence && renderedSubBox.includes('kor-evidence-hl');
              return `
              <div class="${isDailyNews ? 'mb-6' : 'mt-5'} p-6 rounded-2xl bg-skyNote-50/80 border-2 border-skyNote-200 ${String(q.subBox).length > 75 ? 'text-xl leading-loose' : 'text-2xl leading-relaxed'} font-bold text-slate-800">
                ${isDailyNews ? `<div class="mb-2.5 flex items-center justify-between gap-2 flex-wrap"><span class="inline-block px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold">📰 오늘의 신문 본문</span>${hasHl ? `<span class="inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold">🔎 지문 속 정답 근거 문장</span>` : ''}</div>` : (hasHl ? `<div class="mb-2.5"><span class="inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold">🔎 지문 속 정답 근거 문장</span></div>` : '')}
                ${renderedSubBox}
              </div>
              `;
            })() : '';

            return `
          ${isDailyNews ? subBoxHtml : ''}
          <div class="mb-6">
            <div class="q-title text-slate-800">${q.num ? `${q.num}. ` : ''}${q.question}</div>

            ${q.flagCode ? `
              <div class="${s.isAnswered ? 'mt-3 py-2.5 px-4 rounded-2xl' : 'mt-4 py-3.5 px-5 rounded-3xl'} bg-slate-50 border-2 border-skyNote-200 flex flex-col items-center justify-center">
                ${renderFlagImgHtml(q.flagCode, s.isAnswered ? 'w-32 sm:w-36 aspect-[4/3] rounded-xl shadow-sm border border-slate-200 object-cover' : 'w-44 sm:w-52 aspect-[4/3] rounded-2xl shadow-md border-2 border-slate-200 object-cover')}
              </div>
            ` : ''}

            ${q.highlight ? `
              <div class="mt-5 py-6 px-8 rounded-3xl bg-skyNote-50 border-2 border-skyNote-200 text-center flex flex-col items-center gap-3">
                <span class="${q.highlight.length <= 2 ? 'text-7xl' : 'text-5xl'} font-extrabold text-slate-900 tracking-wider"> ${q.targetChar && q.dailyKey ? [...q.highlight].map(c => c === q.targetChar ? `<mark>${dailyText(c)}</mark>` : dailyText(c)).join('') : q.highlight}</span>
                ${(q.speakText && (!q.speakAfterAnswer || s.isAnswered)) ? `
                  <button onclick="speakEnglishWord('${q.speakText.replace(/'/g, "\\'")}')" class="px-4 py-2 rounded-full bg-teal-500 hover:bg-teal-600 text-white text-sm font-extrabold shadow-sm cursor-pointer">
                    🔊 영어 발음 듣기
                  </button>
                ` : ''}
              </div>
            ` : ((q.speakText && (!q.speakAfterAnswer || s.isAnswered)) ? `
              <div class="mt-3">
                <button onclick="speakEnglishWord('${q.speakText.replace(/'/g, "\\'")}')" class="px-4 py-2 rounded-full bg-teal-500 hover:bg-teal-600 text-white text-sm font-extrabold shadow-sm cursor-pointer">
                  🔊 예문 발음 듣기
                </button>
              </div>
            ` : '')}

            ${!isDailyNews ? subBoxHtml : ''}
          </div>
            `;
          })()}

          ${q.evidenceTask && s.isAnswered && !s.responses.get(q)?.foundEvidence ? `<fieldset class="mb-4 p-4 border rounded-xl"><legend>어느 문장이 답의 근거일까요?</legend>${evidenceSentences(q).map((line,i) => `<button class="block text-left p-2 underline" onclick="chooseEvidence(${i})">${dailyText(line)}</button>`).join('')}</fieldset>` : ''}
          ${q.hints?.length && !s.isAnswered ? `<div class="mb-4">${q.hints.slice(0,s.hintLevels?.get(q)||0).map(h => `<p>${dailyText(h)}</p>`).join('')}${(s.hintLevels?.get(q)||0) < q.hints.length ? '<button class="p-2 underline" onclick="revealMathHint()">힌트 한 단계 보기</button>' : ''}</div>` : ''}
          ${isTextInput ? `
            <div class="mb-6">
              <div class="flex items-center justify-center gap-2 mb-4 flex-wrap">
                <span class="px-3.5 py-1.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-sm font-extrabold">
                  ${isSpelling
                    ? `글자 수: ${q.correctText.length}글자 (${q.correctText.split('').map((ch, idx) => (s.showHint && idx === 0) ? ch : '_').join(' ')})`
                    : `직접 입력 (${s.showHint ? `첫 글자 힌트: ${q.correctText[0]}` : '띄어쓰기 상관없이 채점'})`}
                </span>
                ${!s.isAnswered && !s.showHint ? `
                  <button onclick="quizSession.showHint = true; renderStage();" class="px-3.5 py-1.5 rounded-full bg-amber-50 border border-amber-200 hover:bg-amber-100 text-amber-700 text-sm font-extrabold cursor-pointer">
                    💡 첫 글자 힌트 보기
                  </button>
                ` : ''}
              </div>
              <div class="flex gap-3 max-w-xl mx-auto">
                <input
                  id="spelling-input"
                  type="text"
                  autocomplete="off"
                  autocorrect="off"
                  autocapitalize="off"
                  spellcheck="false"
                  value="${(s.typedAnswer || '').replace(/"/g, '&quot;')}"
                  ${s.isAnswered ? 'disabled' : ''}
                  onkeydown="if(event.key === 'Enter'){ event.preventDefault(); if(!quizSession.isAnswered) submitSpellingAnswer(); else nextQuizQuestion(); }"
                  placeholder="${isSpelling ? '영어 스펠링을 입력하세요...' : '정답을 직접 입력하세요...'}"
                  class="flex-1 px-6 py-4 rounded-2xl border-2 text-2xl font-extrabold text-center tracking-widest focus:outline-none ${
                    s.isAnswered
                      ? (isCorrect ? 'bg-emerald-50 border-emerald-500 text-emerald-800' : 'bg-rose-50 border-rose-500 text-rose-800')
                      : 'bg-white border-skyNote-300 focus:border-skyNote-600 text-slate-900'
                  }"
                />
                ${!s.isAnswered ? `
                  <button onclick="submitSpellingAnswer()" class="px-7 py-4 rounded-2xl bg-skyNote-600 hover:bg-skyNote-700 text-white font-extrabold text-xl shadow cursor-pointer shrink-0">
                    확인
                  </button>
                ` : ''}
              </div>
            </div>
          ` : `
            <div class="grid ${hasLongChoice ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'} ${q.subject === 'flags' && s.isAnswered ? 'gap-2.5 mb-4' : 'gap-4 mb-6'}">
              ${q.choices.map((choice, idx) => {
                let btnClass = 'bg-white border-2 border-skyNote-200 hover:border-skyNote-500 hover:bg-skyNote-50 text-slate-800';
                if (s.isAnswered) {
                  if (idx === q.answer) {
                    btnClass = 'bg-emerald-50 border-2 border-emerald-500 text-emerald-800 ring-2 ring-emerald-200';
                  } else if (idx === s.selected && idx !== q.answer) {
                    btnClass = 'bg-rose-50 border-2 border-rose-500 text-rose-800';
                  } else {
                    btnClass = 'bg-slate-50 border-2 border-slate-200 text-slate-400';
                  }
                }
                const compactChoice = q.subject === 'flags' && s.isAnswered;
                return `
                  <button onclick="selectQuizChoice(${idx})" ${s.isAnswered ? 'disabled' : ''} class="q-choice w-full ${compactChoice ? 'p-3 rounded-xl gap-3 text-base' : 'p-5 rounded-2xl gap-4'} text-left flex items-center transition shadow-sm ${btnClass} ${s.isAnswered ? 'cursor-default' : 'cursor-pointer'}">
                    <span class="${compactChoice ? 'w-8 h-8 rounded-lg text-sm' : 'w-10 h-10 rounded-xl text-lg'} bg-skyNote-100 text-skyNote-700 flex items-center justify-center font-extrabold shrink-0">${idx + 1}</span>
                    <span>${choice}</span>
                  </button>
                `;
              }).join('')}
            </div>
          `}

          ${s.isAnswered ? `
            <div class="${q.subject === 'flags' ? 'p-4 rounded-2xl border-2 mb-4' : 'p-6 rounded-2xl border-2 mb-6'} ${isCorrect ? 'bg-emerald-50 border-emerald-300 text-emerald-900' : 'bg-rose-50 border-rose-300 text-rose-900'}">
              <div class="${q.subject === 'flags' ? 'text-lg font-extrabold mb-1' : 'text-xl font-extrabold mb-1.5'}">
                ${isCorrect
                  ? (q.isDelayedRetry ? '⭕ 재도전 정답! 완벽하게 만회했어요!' : '⭕ 정답이에요! 아주 정확해요!')
                  : (isTextInput
                      ? `❌ 아쉬워요! 정답은 [${q.correctText}]예요. (입력: ${s.typedAnswer || '빈칸'})`
                      : `❌ 아쉬워요! 정답은 [${q.answer + 1}번 · ${q.choices[q.answer]}]예요.`)}
              </div>
              ${q.subject === 'flags' ? getFlagMemoryHookHtml(q) : ''}
              <div class="flex items-center justify-between gap-2.5 flex-wrap">
                <div class="q-explain flex-1 min-w-[220px] ${q.subject === 'flags' ? 'text-sm leading-snug' : ''}">${q.explain}</div>
                ${q.subject === 'flags' ? `
                  <div class="flex items-center gap-2 flex-wrap shrink-0">
                    <button type="button" onclick="markMapLinkOpened()"
                      class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                        s.mapOpened
                          ? 'bg-emerald-600 text-white border border-emerald-700'
                          : 'bg-skyNote-600 hover:bg-skyNote-700 text-white shadow-sm ring-2 ring-amber-300'
                      }">
                      <span>🗺️ 지도 보기${s.mustOpenMap ? ' (필수 확인)' : ''}</span>
                      <span>${s.mapOpened ? '✅' : ''}</span>
                    </button>
                    <a href="${getGoogleMapsUrlForQuestion(q)}" target="_blank" rel="noopener noreferrer" onclick="markMapLinkOpened()"
                      class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-extrabold transition">
                      <span>새 탭 지도 ↗</span>
                    </a>
                  </div>
                ` : ''}
              </div>
              ${q.subject === 'flags' && (s.mapOpened || !s.mustOpenMap) ? `
                <div class="mt-2.5 p-2.5 rounded-2xl bg-white/95 border border-slate-200">
                  <div class="flex items-center justify-between gap-2 flex-wrap mb-1.5">
                    <span class="text-xs font-extrabold text-slate-700">🛰️ 지도 위치 · <b>${dailyText(getFlagMapQuery(q))}</b></span>
                    <span class="text-[11px] font-bold text-slate-400">안 보이면 '새 탭 지도 ↗' 클릭</span>
                  </div>
                  <iframe
                    src="${getGoogleMapsEmbedUrlForQuestion(q)}"
                    loading="lazy"
                    referrerpolicy="no-referrer-when-downgrade"
                    class="w-full h-[380px] sm:h-[420px] rounded-xl border border-slate-200 bg-slate-100">
                  </iframe>
                </div>
              ` : ''}
              ${s.mustOpenMap && !s.mapOpened ? `
                <div class="text-xs font-extrabold text-amber-800 mt-2.5">
                  📍 틀린 나라예요! <b>지도 보기</b> 버튼으로 지도를 확인한 뒤 대륙을 한 번 골라 보세요.
                </div>
              ` : ''}
              ${s.mustOpenMap && s.mapOpened && !s.recallCompleted ? (() => {
                const { choices } = getFlagRecallChoices(q);
                return `
                  <div class="mt-3 p-4 rounded-2xl bg-amber-50 border-2 border-amber-300">
                    <div class="text-sm font-extrabold text-amber-900 mb-2.5">🧠 1탭 인출 확인 · 이 나라는 어느 대륙에 있을까요?</div>
                    <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      ${choices.map(ct => `
                        <button type="button" onclick="answerFlagContinentRecall('${ct}')" class="px-3 py-2.5 rounded-xl bg-white hover:bg-amber-100 border-2 border-amber-300 text-slate-800 text-sm font-extrabold cursor-pointer transition">
                          ${ct}
                        </button>
                      `).join('')}
                    </div>
                  </div>
                `;
              })() : ''}
              ${!isCorrect && !q.isDelayedRetry ? `<div class="text-sm font-extrabold text-amber-700 mt-2">🔁 이 문제는 몇 문제 뒤에 다시 나와요. 그때 맞히면 정답 처리됩니다!</div>` : ''}
            </div>

            ${s.mustCopyAnswer && !s.copyCompleted ? `
              <div class="p-5 rounded-2xl bg-amber-50 border-2 border-amber-300 mb-5">
                <div class="text-base font-extrabold text-amber-800 mb-2">✍️ 기억에 남도록 정답 [${q.correctText}]을(를) 한 번 따라 써 주세요!</div>
                <div class="flex gap-2 max-w-lg">
                  <input
                    id="copy-answer-input"
                    type="text"
                    autocomplete="off"
                    autocorrect="off"
                    autocapitalize="off"
                    spellcheck="false"
                    onkeydown="if(event.key === 'Enter'){ event.preventDefault(); submitCopyAnswer(); }"
                    placeholder="${q.correctText}"
                    class="flex-1 px-4 py-2.5 rounded-xl border-2 border-amber-300 focus:border-amber-500 focus:outline-none text-lg font-extrabold"
                  />
                  <button onclick="submitCopyAnswer()" class="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-base cursor-pointer shrink-0">확인</button>
                </div>
              </div>
            ` : ''}

            <div class="flex items-center justify-end gap-3 flex-wrap">
              <button id="quiz-next-btn" onclick="nextQuizQuestion()" ${(s.mustCopyAnswer && !s.copyCompleted) || (s.mustOpenMap && (!s.mapOpened || !s.recallCompleted)) || (Date.now() - (s.answeredAt || 0) < 1500) ? 'disabled' : ''} class="px-8 py-3.5 rounded-2xl bg-skyNote-600 hover:bg-skyNote-700 disabled:opacity-45 disabled:cursor-not-allowed text-white font-extrabold text-lg shadow cursor-pointer transition">
                ${s.index + 1 < total ? '다음 문제 (Enter) →' : '결과 확인하기 (Enter) ✓'}
              </button>
            </div>
          ` : `
            <div class="text-right text-sm font-bold text-slate-400">
              ${isTextInput ? '정답을 입력하고 Enter 키를 누르세요' : '키보드 숫자 1~4로 바로 선택할 수 있어요'}
            </div>
          `}
        </section>
      `;
      if (isTextInput && !s.isAnswered) {
        setTimeout(() => {
          const inp = document.getElementById('spelling-input');
          if (inp) inp.focus();
        }, 30);
      } else if (s.isAnswered && s.mustCopyAnswer && !s.copyCompleted) {
        setTimeout(() => {
          const inp = document.getElementById('copy-answer-input');
          if (inp) inp.focus();
        }, 30);
      }
      if (s.isAnswered && !(s.mustCopyAnswer && !s.copyCompleted) && !(s.mustOpenMap && (!s.mapOpened || !s.recallCompleted))) {
        const remainMs = Math.max(0, 1500 - (Date.now() - (s.answeredAt || 0)));
        if (remainMs > 0) {
          setTimeout(() => {
            const btn = document.getElementById('quiz-next-btn');
            if (btn && quizSession && quizSession.isAnswered && !(quizSession.mustCopyAnswer && !quizSession.copyCompleted) && !(quizSession.mustOpenMap && !quizSession.mapOpened)) {
              btn.disabled = false;
            }
          }, remainMs + 30);
        }
      }
    }

    const FLAG_RECALL_CONTINENTS = ['아시아', '유럽', '아프리카', '북미·남미', '오세아니아'];

    function getFlagCountryMeta(q) {
      if (!q || !q.countryCode || !Array.isArray(window.COUNTRIES_DATA)) return null;
      return window.COUNTRIES_DATA.find(c => String(c.code || '').toLowerCase() === String(q.countryCode).toLowerCase()) || null;
    }

    function getFlagMapQuery(q) {
      if (!q) return '';
      const found = getFlagCountryMeta(q);
      if (found) {
        return String(found.nameKo || found.nameEn || '').trim();
      }
      if (typeof q.answer === 'number' && Array.isArray(q.choices) && q.choices[q.answer]) {
        return String(q.choices[q.answer]);
      }
      return String(q.question || '');
    }

    function getGoogleMapsUrlForQuestion(q) {
      const query = getFlagMapQuery(q);
      return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
    }

    function getGoogleMapsEmbedUrlForQuestion(q) {
      const query = getFlagMapQuery(q);
      return `https://www.google.com/maps?q=${encodeURIComponent(query)}&z=4&output=embed`;
    }

    function getFlagMemoryHookHtml(q) {
      const found = getFlagCountryMeta(q);
      if (!found) return '';
      const loc = found.continent ? `${found.continent}` : '';
      const cap = found.capitalKo ? `${found.capitalRole || '수도'} ${found.capitalKo}` : '';
      const desc = String(found.flagDesc || '').trim();
      const hookParts = [loc, cap, desc].filter(Boolean);
      return `<div class="mb-1.5 px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/70 text-amber-200 text-xs font-extrabold">💡 한 줄 기억 고리 · ${dailyText(hookParts.join(' · '))}</div>`;
    }

    function getFlagRecallChoices(q) {
      const found = getFlagCountryMeta(q);
      const answerCont = (found && FLAG_RECALL_CONTINENTS.includes(found.continent))
        ? found.continent
        : '아시아';
      const others = FLAG_RECALL_CONTINENTS.filter(c => c !== answerCont);
      const pickedOthers = others.slice(0, 3);
      return { answerCont, choices: [...pickedOthers.slice(0, 2), answerCont, ...pickedOthers.slice(2)].slice(0, 4) };
    }

    function markMapLinkOpened() {
      const s = quizSession;
      if (!s || !s.isAnswered) return;
      s.mapOpened = true;
      const q = s.questions[s.index];
      if (s.responses && s.responses.has(q)) {
        s.responses.get(q).mapOpened = true;
      }
      renderStage();
    }

    function answerFlagContinentRecall(chosenCont) {
      const s = quizSession;
      if (!s || !s.isAnswered) return;
      const q = s.questions[s.index];
      const { answerCont } = getFlagRecallChoices(q);
      if (chosenCont === answerCont) {
        s.recallCompleted = true;
        if (s.responses && s.responses.has(q)) {
          s.responses.get(q).recallCompleted = true;
        }
        showToast(`🎯 맞아요! [${answerCont}]에 있어요!`, 'green');
        renderStage();
      } else {
        showToast(`다시 한 번 골라 봐요! (${chosenCont} 말고 다른 대륙이에요)`, 'amber');
      }
    }

    function dailyText(value) {
      return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    }

    function evidenceSentences(q) {
      return (q.passage || '').match(/[^.!?]+[.!?]+|[^.!?]+$/g)?.map(t => t.trim()).filter(Boolean) || [];
    }

    function chooseEvidence(i) {
      const s = quizSession;
      const q = s.questions[s.index];
      const found = evidenceSentences(q)[i]?.includes(q.evidence);
      if (found) s.responses.get(q).foundEvidence = true;
      showToast(found ? '맞아요! 이 문장이 답의 근거예요.' : '답을 뒷받침하는 단서가 있는 문장을 다시 찾아봐요.', found ? 'green' : 'amber');
      renderStage();
    }

    function revealMathHint() {
      const s = quizSession;
      const q = s.questions[s.index];
      s.hintLevels ||= new Map();
      s.hintLevels.set(q, Math.min(q.hints.length, (s.hintLevels.get(q) || 0) + 1));
      renderStage();
    }

    function scheduleDelayedRetry(s, q) {
      if (q.isDelayedRetry) return;
      const retryClone = {
        ...q,
        isDelayedRetry: true,
        originalIndex: s.index,
      };
      if (!q.inputType && Array.isArray(q.choices) && q.choices.length > 1 && typeof q.answer === 'number') {
        const mixed = shuffleChoices(q.choices, q.answer);
        retryClone.choices = mixed.choices;
        retryClone.answer = mixed.answer;
      }
      const insertAt = Math.min(s.index + 4, s.questions.length);
      s.questions.splice(insertAt, 0, retryClone);
    }


    // Each question object is unique within this session, including inserted retries.
    function jumpToQuizQuestion(targetIdx) {
      const s = quizSession;
      if (!s || s.completed) return;
      s.index = Math.max(0, Math.min(s.questions.length - 1, targetIdx));
      const q = s.questions[s.index];
      const saved = s.responses?.get(q);
      s.selected = saved?.selected ?? null;
      s.typedAnswer = saved?.typedAnswer || '';
      s.isAnswered = Boolean(saved);
      s.showHint = Boolean(saved?.showHint);
      s.isRetrying = false;
      s.mustCopyAnswer = Boolean(saved?.mustCopyAnswer);
      s.copyCompleted = saved?.copyCompleted ?? true;
      s.mustOpenMap = Boolean(saved?.mustOpenMap);
      s.mapOpened = saved?.mapOpened ?? !s.mustOpenMap;
      s.recallCompleted = saved?.recallCompleted ?? !s.mustOpenMap;
      s.answeredAt = saved?.answeredAt || 0;
      s.questionShownAt = s.isAnswered ? 0 : Date.now();
      renderStage();
    }

    function handleQuizAnswerResult(s, q, isCorrect) {
      s.responses ||= new Map();
      if (s.responses.has(q)) return;
      s.answeredAt = Date.now();
      const baseShownAt = s.questionShownAt || s.answeredAt;
      const elapsedMs = Math.max(0, s.answeredAt - baseShownAt);
      const isTextInput = q.inputType === 'spelling' || q.inputType === 'hanja_text';
      const pickedWrongAnswer = !isCorrect
        ? (isTextInput
            ? (s.typedAnswer || '(빈칸)')
            : (typeof s.selected === 'number' && Array.isArray(q.choices) && q.choices[s.selected] != null
                ? `${s.selected + 1}번 · ${q.choices[s.selected]}`
                : '(미선택)'))
        : null;

      s.responses.set(q, {selected:s.selected, typedAnswer:s.typedAnswer, showHint:s.showHint,
        mustCopyAnswer:s.mustCopyAnswer, copyCompleted:s.copyCompleted, mustOpenMap:s.mustOpenMap, mapOpened:s.mapOpened, recallCompleted:s.recallCompleted, answeredAt:s.answeredAt, isCorrect});
      if (q.isDelayedRetry) {
        if (isCorrect && s.mode === 'wrong' && q.wrongNoteId) markWrongNoteCorrect(q.wrongNoteId);
        saveState();
        return;
      }
      if (isCorrect) {
        s.mustOpenMap = false;
        s.mapOpened = false;
        s.recallCompleted = true;
        s.responses.get(q).mustOpenMap = false;
        s.responses.get(q).recallCompleted = true;
        s.firstTryCorrectCount++;
        if (s.mode === 'wrong' && q.wrongNoteId) markWrongNoteCorrect(q.wrongNoteId);
      } else {
        s.wrongIndices.add(q);
        if (q.subject === 'flags') {
          s.mustOpenMap = true;
          s.mapOpened = false;
          s.recallCompleted = false;
          s.responses.get(q).mustOpenMap = true;
          s.responses.get(q).mapOpened = false;
          s.responses.get(q).recallCompleted = false;
        }
        scheduleDelayedRetry(s, q);
      }
      recordSolvedProgress(q, isCorrect, !isCorrect ? { pickedWrongAnswer, elapsedMs } : null);
    }

    function submitSpellingAnswer() {
      const s = quizSession;
      if (!s || s.isAnswered) return;
      const inp = document.getElementById('spelling-input');
      const typed = inp ? inp.value.trim() : '';
      if (!typed) {
        showToast('정답을 먼저 입력해 주세요!', 'amber');
        if (inp) inp.focus();
        return;
      }
      const q = s.questions[s.index];
      s.typedAnswer = typed;
      s.isAnswered = true;
      const norm = (str) => String(str || '').replace(/\s+/g, '').toLowerCase();
      const accepted = (q.acceptAnswers && q.acceptAnswers.length > 0) ? q.acceptAnswers : [q.correctText];
      const isCorrect = accepted.some(ans => norm(typed) === norm(ans));
      s.mustCopyAnswer = !isCorrect;
      s.copyCompleted = isCorrect;
      handleQuizAnswerResult(s, q, isCorrect);
      renderStage();
    }

    function submitCopyAnswer() {
      const s = quizSession;
      if (!s || !s.mustCopyAnswer || s.copyCompleted) return;
      const q = s.questions[s.index];
      const inp = document.getElementById('copy-answer-input');
      const typed = inp ? inp.value.trim() : '';
      const norm = (str) => String(str || '').replace(/\s+/g, '').toLowerCase();
      const accepted = (q.acceptAnswers && q.acceptAnswers.length > 0) ? q.acceptAnswers : [q.correctText];
      if (accepted.some(ans => norm(typed) === norm(ans))) {
        s.copyCompleted = true;
        s.responses.get(q).copyCompleted = true;
        showToast('✅ 정확하게 따라 썼어요! 이제 다음 문제로 갈 수 있어요.', 'green');
        renderStage();
      } else {
        showToast(`정답 [${q.correctText}]을(를) 정확히 따라 써 주세요!`, 'rose');
        if (inp) { inp.value = ''; inp.focus(); }
      }
    }

    function selectQuizChoice(choiceIdx) {
      const s = quizSession;
      if (!s || s.isAnswered) return;
      const q = s.questions[s.index];
      s.selected = choiceIdx;
      s.isAnswered = true;
      s.mustCopyAnswer = false;
      s.copyCompleted = true;
      const isCorrect = choiceIdx === q.answer;
      handleQuizAnswerResult(s, q, isCorrect);
      renderStage();
    }

    function nextQuizQuestion() {
      const s = quizSession;
      if (!s || !s.isAnswered) return;
      if (s.mustCopyAnswer && !s.copyCompleted) {
        showToast('정답을 한 번 따라 써야 다음 문제로 넘어갈 수 있어요!', 'amber');
        return;
      }
      if (s.mustOpenMap && !s.mapOpened) {
        showToast('틀린 문제예요! 지도 보기를 눌러 위치를 먼저 확인해 주세요.', 'amber');
        return;
      }
      if (s.mustOpenMap && s.mapOpened && !s.recallCompleted) {
        showToast('지도를 본 뒤 아래 대륙 1탭 인출 퀴즈를 맞혀야 다음 문제로 갈 수 있어요!', 'amber');
        return;
      }
      if (Date.now() - (s.answeredAt || 0) < 1500) return;

      if (s.index + 1 < s.questions.length) {
        jumpToQuizQuestion(s.index + 1);
      } else {
        completeCurrentQuizSession(false);
      }
    }

    function completeCurrentQuizSession(timedOut = false) {
      const s = quizSession;
      if (!s || s.completed) return;
      if (!timedOut) {
        const pending = s.questions.findIndex(q => {
          const r = s.responses?.get(q);
          return !r || (r.mustCopyAnswer && !r.copyCompleted) || (r.mustOpenMap && (!r.mapOpened || !r.recallCompleted));
        });
        if (pending >= 0) {
          jumpToQuizQuestion(pending);
          showToast('아직 마치지 않은 문제로 이동했어요.', 'amber');
          return;
        }
      }
      stopMockTimer();
      s.timedOut = Boolean(timedOut);
      if (true) {
        s.completed = true;
        const baseTotal = s.questions.filter(q => !q.isDelayedRetry).length || s.questions.length;
        const submitted = s.questions.filter(q => !q.isDelayedRetry && s.responses?.has(q)).length;
        const accuracy = baseTotal > 0 ? (s.firstTryCorrectCount / baseTotal) : 0;
        const scorePct = Math.min(100, Math.round(accuracy * 100));

        // C1: 세션 정답률 80% 이상이면 미복습 오답 여부와 무관하게 카드팩 지급
        if (accuracy >= 0.8) {
          const earned = grantPacksForCompletedQuestions(submitted);
          s.earnedPacks = earned;
          s.blockedByWrong = false;
          s.blockedReason = '';
        } else {
          state.totalSolved += submitted;
          saveState();
          s.earnedPacks = 0;
          s.blockedByWrong = true;
          s.blockedReason = `정답률이 ${scorePct}%예요. 80% 이상 맞히면 카드팩이 지급돼요!`;
        }

        // 오늘의 5종 데일리 미션 완료 처리 (5종 올클리어 시 +1팩 보상, 지난날도 5종 올클리어 시 +1팩 증정)
        if (s.dailyModKey && submitted === baseTotal) {
          const targetD = s.dailyTargetDate || s.studyDate || getTodayKey();
          const gotAllBonus = markDailyModuleDone(s.dailyModKey, targetD);
          s.dailyAllBonusPack = gotAllBonus ? 1 : 0;
          const meta = DAILY_MODULE_META.find(m => m.key === s.dailyModKey);
          if (gotAllBonus) {
            showToast('🎉 오늘의 데일리 미션 5종 올클리어! 보너스 카드팩 +1팩을 받았어요! 🎁', 'amber');
          } else if (s.dailyModKey === 'news') {
            showToast('📰 오늘의 어린이 신문 완료! 이제 모든 과목을 풀 수 있어요!', 'green');
          } else {
            showToast(`${meta ? meta.icon + ' ' + meta.label : '오늘의 미션'} 완료! 5종 모두 끝내면 +1팩!`, 'green');
          }
        }

        // 오답노트 보너스: 하루 1회 제한 + 당일 새로 생긴 오답 제외
        s.wrongReviewBonusPack = 0;
        const todayKey = getTodayKey();
        if (
          s.mode === 'wrong' &&
          (s.startedWithOldUnreviewedCount || 0) > 0 &&
          getUnreviewedWrongCount() === 0 &&
          state.wrongBonusClaimedDate !== todayKey
        ) {
          state.packs += 1;
          state.wrongBonusClaimedDate = todayKey;
          s.wrongReviewBonusPack = 1;
          saveState();
          showToast('🎉 오답노트 복습 완료! 오늘의 보너스 카드팩 +1팩을 받았어요!', 'amber');
        }

        // 5과목 라운드 완료 처리: 정답률 80% 이상일 때만 인정 (한국사는 자유 모드 현행 유지)
        if (accuracy >= 0.8) {
          if (s.mode === 'practice') {
            recordHanjaSubClear('practice');
          } else if (s.mode === 'idiom') {
            recordHanjaSubClear('idiom');
          } else if (['mock112', 'mock113', 'virtualMock', 'focus'].includes(s.mode)) {
            markSectionCompleted('hanja');
          } else if (s.mode === 'english') {
            recordEnglishSubClear('WORDS');
          } else if (s.mode === 'korean') {
            markSectionCompleted('korean');
          } else if (s.mode === 'flags') {
            markSectionCompleted('social');

          }
        }

        if (s.mode === 'mock112' || s.mode === 'mock113' || s.mode === 'virtualMock') {
          if (accuracy >= 0.8) {
            state.packs += 2;
            s.earnedPacks = (s.earnedPacks || 0) + 2;
            saveState();
          }
          const score = scorePct;
          const prev = state.mockRecords[s.mode] || { bestScore: 0, attempts: 0 };
          state.mockRecords[s.mode] = {
            bestScore: Math.max(prev.bestScore, score),
            lastScore: score,
            attempts: (prev.attempts || 0) + 1,
            date: new Date().toLocaleDateString('ko-KR'),
          };
          saveState();
        }
        if (state.autoBackupOnFinish) exportBackup(true);
        renderStage();
      }
    }


