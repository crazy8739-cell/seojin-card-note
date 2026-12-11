// 9-1B. 영어 홈 · 스펠 빌더
// [자동 분리] 이 파일은 순서가 중요합니다: HTML의 <script src> 순서를 바꾸지 마세요.
    // ---------- 9-1B. 영어 통합 홈 (영어 단어 + 스펠 빌더) ----------
    let englishSubTab = 'WORDS'; // 'WORDS' | 'SPELLBUILDER'
    let englishCatFilter = 'ALL';
    let englishModeFilter = 'MIX'; // 'MIX' (4유형 혼합) | 'SPELLING' (스펠링 직접 입력 집중)
    function renderEnglishHome(root) {
      const learnedEng = ENGLISH_WORDS.filter(w => isMasteredStat(state.englishStats?.[w.word])).length;
      const allWords = getSpellBuilderWordsPool();
      const pool4Plus = allWords.filter(w => String(w.word || '').trim().length >= 4);
      const promotedCount = Object.values(state.englishStats || {}).filter(st => st?.spellBuild?.promotedToSpelling).length;
      const ttsOk = isEnglishTtsAvailable();
      const cats = ['ALL', '음식·생활', '동물·자연', '학교·사람', '신체·장소', '탈것·시간', '동사·행동', '형용사·우주'];

      root.innerHTML = `
        <section class="bg-white rounded-3xl border-2 border-teal-200 p-8 shadow-sm">
          <div class="flex items-start justify-between flex-wrap gap-4 mb-6">
            <div>
              <span class="inline-block px-3 py-1 rounded-full bg-teal-100 text-teal-700 text-xs font-extrabold mb-2">영어 통합 학습 · 단어 퀴즈 & 스펠 빌더</span>
              ${renderSectionLockBanner('english')}
              ${englishSubTab === 'WORDS' ? getEnglishOrderNoticeHtml('WORDS') : getEnglishOrderNoticeHtml('SPELLBUILDER')}
              <h2 class="text-3xl font-extrabold text-slate-800">🔤 영어 학습 (단어 · 스펠 빌더)</h2>
              <p class="text-base font-bold text-slate-500 mt-1">영어 단어 퀴즈와 글자 타일 조립(스펠 빌더)을 한곳에서 선택해 공부해요!</p>
            </div>
            <div class="bg-teal-50 border border-teal-200 rounded-2xl px-5 py-3 text-right">
              <div class="text-xs font-extrabold text-teal-600">익힌 단어 · 빌더 풀</div>
              <div class="text-2xl font-extrabold text-slate-800">${learnedEng}/${ENGLISH_WORDS.length} · ${pool4Plus.length}단어</div>
            </div>
          </div>

          <!-- 영어 학습 방식 전환 탭 -->
          <div class="grid grid-cols-2 gap-3 mb-6 p-1.5 rounded-2xl bg-slate-100 border border-slate-200">
            <button onclick="englishSubTab='WORDS'; renderStage();" class="py-3.5 px-4 rounded-xl text-base font-extrabold transition cursor-pointer ${
              englishSubTab === 'WORDS'
                ? 'bg-teal-600 text-white shadow-md'
                : 'text-slate-600 hover:bg-white/70'
            }">📝 영어 단어 연습 (객관식 · 받아쓰기)</button>
            <button onclick="englishSubTab='SPELLBUILDER'; renderStage();" class="py-3.5 px-4 rounded-xl text-base font-extrabold transition cursor-pointer ${
              englishSubTab === 'SPELLBUILDER'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-600 hover:bg-white/70'
            }">🧩 스펠 빌더 (4글자↑ 전체 랜덤 · ${pool4Plus.length}단어)</button>
          </div>

          ${englishSubTab === 'WORDS' ? `
            <div class="mb-5">
              <div class="text-xs font-extrabold text-slate-400 mb-2">문제 방식 선택</div>
              <div class="flex flex-wrap gap-2">
                <button onclick="englishModeFilter='MIX'; renderStage();" class="px-4 py-2 rounded-full text-sm font-extrabold border-2 cursor-pointer transition ${
                  englishModeFilter === 'MIX' ? 'bg-skyNote-600 border-skyNote-600 text-white shadow-sm' : 'bg-skyNote-50 border-skyNote-200 text-skyNote-700 hover:bg-skyNote-100'
                }">🧩 4가지 유형 골고루 (객관식 + 스펠링 입력)</button>
                <button onclick="englishModeFilter='SPELLING'; renderStage();" class="px-4 py-2 rounded-full text-sm font-extrabold border-2 cursor-pointer transition ${
                  englishModeFilter === 'SPELLING' ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm' : 'bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100'
                }">✍️ 스펠링 받아쓰기만 집중 (직접 타이핑)</button>
              </div>
            </div>

            <div class="mb-6">
              <div class="text-xs font-extrabold text-slate-400 mb-2">주제 선택</div>
              <div class="flex flex-wrap gap-2">
                ${cats.map(c => `
                  <button onclick="englishCatFilter='${c}'; renderStage();" class="px-4 py-2 rounded-full text-sm font-extrabold border-2 cursor-pointer transition ${
                    englishCatFilter === c ? 'bg-teal-600 border-teal-600 text-white shadow-sm' : 'bg-teal-50 border-teal-200 text-teal-700 hover:bg-teal-100'
                  }">${c === 'ALL' ? `전체 주제 (${ENGLISH_WORDS.length}단어)` : c}</button>
                `).join('')}
              </div>
            </div>

            <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-7">
              ${[5, 10, 15, 20].map(n => `
                <button onclick="startEnglishSession(${n})" class="group p-6 rounded-3xl bg-gradient-to-b from-teal-50 to-white border-2 border-teal-200 hover:border-teal-500 hover:shadow-lg transition text-center cursor-pointer">
                  <div class="text-4xl font-extrabold text-teal-600 group-hover:scale-110 transition mb-2">${n}문제</div>
                  <div class="text-sm font-extrabold text-amber-600">🎁 ${n >= QUESTIONS_PER_PACK ? `🎁 +${Math.floor(n / QUESTIONS_PER_PACK)}팩 지급` : `📈 누적 +${n}/${QUESTIONS_PER_PACK} 진행`}</div>
                  <div class="text-xs font-bold text-slate-400 mt-1">${englishModeFilter === 'SPELLING' ? '스펠링 직접 입력' : '객관식+스펠링 혼합'}</div>
                </button>
              `).join('')}
            </div>

            <div class="bg-teal-50/70 rounded-2xl p-5 border border-teal-100">
              <div class="font-extrabold text-slate-700 mb-2">💡 영어 단어 학습 팁</div>
              <ul class="text-sm font-bold text-slate-600 space-y-1.5">
                <li>• 스펠링 받아쓰기에서는 <b>영어 알파벳을 한 글자씩 정확히 입력</b>하고 Enter를 누르면 채점돼요.</li>
                <li>• <b>🔊 영어 발음 듣기</b> 버튼으로 발음을 듣고, 어려우면 <b>첫 글자 힌트</b>를 열어볼 수 있어요.</li>
                <li>• 덜 만난 단어부터 먼저 출제되며, 틀린 단어는 <b>오답노트</b>에 자동으로 모여요.</li>
              </ul>
            </div>
          ` : `
            ${!ttsOk ? `
              <div class="mb-5 p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 text-amber-800 text-sm font-extrabold">
                🔇 소리가 안 나요: 현재 기기에 영어 음성(en-US)이 설정되어 있지 않아요. <b>'듣고 뜻 보기'</b> 모드로 진행하거나 기기 음성 설정을 확인해 주세요.
              </div>
            ` : ''}

            <div class="mb-6 flex flex-wrap items-center gap-3">
              <button onclick="sbSelectedMode='LISTEN_ONLY'; renderStage();" class="px-5 py-3 rounded-2xl text-base font-extrabold border-2 cursor-pointer transition ${
                sbSelectedMode === 'LISTEN_ONLY' ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm' : 'bg-indigo-50 border-indigo-200 text-indigo-700'
              }">👂 듣기만 (뜻 숨김)</button>
              <button onclick="sbSelectedMode='WITH_MEAN'; renderStage();" class="px-5 py-3 rounded-2xl text-base font-extrabold border-2 cursor-pointer transition ${
                sbSelectedMode === 'WITH_MEAN' ? 'bg-teal-600 border-teal-600 text-white shadow-sm' : 'bg-teal-50 border-teal-200 text-teal-700'
              }">👀 듣고 뜻 보기</button>
              <button onclick="sbLv4SyllableMode=!sbLv4SyllableMode; renderStage();" class="px-5 py-3 rounded-2xl text-base font-extrabold border-2 cursor-pointer transition ${
                sbLv4SyllableMode ? 'bg-amber-500 border-amber-500 text-white shadow-sm' : 'bg-amber-50 border-amber-200 text-amber-700'
              }">🔤 긴 단어 음절 타일: ${sbLv4SyllableMode ? 'ON (ap-ple)' : 'OFF (한 글자씩)'}</button>
            </div>

            <button onclick="startSpellBuilderSession(5)" class="w-full py-6 rounded-3xl bg-gradient-to-r from-indigo-500 to-skyNote-500 hover:from-indigo-600 hover:to-skyNote-600 text-white font-extrabold text-2xl shadow-lg hover:shadow-xl transition cursor-pointer mb-6">
              🚀 스펠 빌더 5문제 시작하기! (4글자↑ 전체 랜덤 · 📈 누적 +5/25)
            </button>

            <div class="bg-indigo-50/70 rounded-2xl p-5 border border-indigo-100">
              <div class="font-extrabold text-slate-700 mb-2">💡 스펠 빌더 규칙 (스펠링 승급 ${promotedCount}단어)</div>
              <ul class="text-sm font-bold text-slate-600 space-y-1.5">
                <li>• 쉬운 3글자 단어는 제외하고, <b>4글자 이상 전체 ${pool4Plus.length}단어</b>에서 무작위로 출제돼요.</li>
                <li>• 소리를 듣고 알파벳 타일을 순서대로 눌러 단어를 조립하세요.</li>
                <li>• 스펠 빌더에서 맞힌 단어는 <b>영어 단어 받아쓰기</b>에도 우선 등장해요!</li>
              </ul>
            </div>
          `}
        </section>
      `;
    }

    function startEnglishSession(count) {
      if (isSectionLocked('english')) {
        const rem = getRemainingSections().map(k => SECTION_META[k].label).join(', ');
        showToast(`🔒 이번 라운드 [영어] 완료! 남은 섹션(${rem})을 먼저 풀어 주세요.`, 'amber');
        return;
      }
      if (!canStartEnglishSubMode('WORDS')) {
        showToast('🔒 이번 라운드 영어는 [스펠 빌더]를 먼저 클리어해야 해요!', 'amber');
        return;
      }
      const questions = generateEnglishQuestions(count, englishCatFilter, englishModeFilter);
      const catLabel = englishCatFilter === 'ALL' ? '전체' : englishCatFilter;
      const modeLabel = englishModeFilter === 'SPELLING' ? '스펠링 받아쓰기' : '영어 단어';
      quizSession = {
        mode: 'english',
        title: `${modeLabel} · ${catLabel} (${count}문제)`,
        questions,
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

    // ---------- 9-1B2. 영어 스펠 빌더 (소리 듣고 글자 타일 눌러 단어 만들기) ----------
    let spellBuilderSession = null;
    let sbSelectedLevel = 1;
    let sbSelectedMode = 'LISTEN_ONLY'; // 'LISTEN_ONLY' | 'WITH_MEAN'
    let sbLv4SyllableMode = true;       // Lv4 음절 단위 타일 모드

    function getSpellBuilderLevelInfo(lv) {
      const map = {
        1: { title: 'Lv 1 · 기초 3글자', desc: 'cat, dog, sun 등 3글자 단어 · 정답 글자만 섞어서 제공' },
        2: { title: 'Lv 2 · 4~5글자 + 묶음', desc: 'book, apple, sheep 등 · 방해 글자 2개 · sh/ch/th 묶음 타일' },
        3: { title: 'Lv 3 · 6~7글자 도전', desc: 'teacher, morning 등 · 방해 글자 3개 추가' },
        4: { title: 'Lv 4 · 8글자+ / 초4 어휘', desc: 'library, beautiful 등 · 음절 단위 타일 모드 지원' },
      };
      return map[lv] || map[1];
    }

    function tokenizeWordForSpellBuilder(item, lv, useSyllables) {
      const w = String(item.word || '').toLowerCase().trim();
      if (lv === 4 && useSyllables && Array.isArray(item.syllables) && item.syllables.length >= 2) {
        return item.syllables.map(s => String(s).toLowerCase());
      }
      if (lv === 2) {
        // sh / ch / th 묶음 타일 허용
        const tokens = [];
        let i = 0;
        while (i < w.length) {
          const pair = w.slice(i, i + 2);
          if (pair === 'sh' || pair === 'ch' || pair === 'th') {
            tokens.push(pair);
            i += 2;
          } else {
            tokens.push(w[i]);
            i += 1;
          }
        }
        return tokens;
      }
      return Array.from(w);
    }

    function buildTilesForQuestion(item, lv, useSyllables) {
      const answerTokens = tokenizeWordForSpellBuilder(item, lv, useSyllables);
      const distractorCount = lv === 1 ? 0 : lv === 2 ? 2 : 3;
      const distractors = [];

      if (lv === 4 && useSyllables && answerTokens.length >= 2) {
        const dummySyls = ['er', 'ing', 'le', 'on', 'ar', 'en', 'ti', 'ma', 'ra', 'to', 'li', 'po'];
        const pool = shuffle(dummySyls.filter(s => !answerTokens.includes(s)));
        distractors.push(...pool.slice(0, 2));
      } else {
        const alphabet = 'abcdefghijklmnopqrstuvwxyz';
        const usedSet = new Set(answerTokens);
        const candidates = shuffle(Array.from(alphabet).filter(ch => !usedSet.has(ch)));
        distractors.push(...candidates.slice(0, distractorCount));
      }

      const allTokens = shuffle([...answerTokens, ...distractors]);
      const tiles = allTokens.map((text, idx) => ({
        id: `sbt_${idx}_${Math.random().toString(36).slice(2, 6)}`,
        text,
        used: false,
      }));
      return { answerTokens, tiles };
    }

    function startSpellBuilderSession(count = 5, customWordList = null, wrongNoteMode = false) {
      if (!wrongNoteMode && isSectionLocked('english')) {
        const rem = getRemainingSections().map(k => SECTION_META[k].label).join(', ');
        showToast(`🔒 이번 라운드 [영어] 완료! 남은 섹션(${rem})을 먼저 풀어 주세요.`, 'amber');
        return;
      }
      if (!wrongNoteMode && !canStartEnglishSubMode('SPELLBUILDER')) {
        showToast('🔒 이번 라운드 영어는 [영어 단어 연습]을 먼저 클리어해야 해요!', 'amber');
        return;
      }
      const allWords = getSpellBuilderWordsPool();
      const pool4Plus = allWords.filter(w => String(w.word || '').trim().length >= 4);

      let chosen;
      if (Array.isArray(customWordList) && customWordList.length > 0) {
        chosen = shuffle(customWordList);
      } else {
        chosen = pickBalancedRandomItems(pool4Plus, state.englishStats, w => w.word, count, 'spellbuilder_4plus_all');
      }

      const questions = chosen.map((item, idx) => {
        const wLen = String(item.word || '').trim().length;
        const itemLv = item.level || (wLen <= 5 ? 2 : wLen <= 7 ? 3 : 4);
        const { answerTokens, tiles } = buildTilesForQuestion(item, itemLv, itemLv === 4 && sbLv4SyllableMode);
        return {
          ...item,
          qIdx: idx,
          level: itemLv,
          answerTokens,
          tiles,
          slots: answerTokens.map(() => null), // 각 슬롯에 들어간 tile 객체 참조
          wrongMask: answerTokens.map(() => false),
          attempts: 0,
          hintStage: 0,       // 0: 없음, 1: 뜻, 2: 첫글자, 3: 이모지
          usedHint: false,
          status: 'playing',  // 'playing' | 'correct' | 'revealed'
        };
      });

      spellBuilderSession = {
        level: 4,
        mode: sbSelectedMode,
        wrongNoteMode,
        title: wrongNoteMode ? '오답노트 스펠 빌더 복습' : `스펠 빌더 전체 랜덤 (${questions.length}문제)`,
        questions,
        index: 0,
        noHintCorrectCount: 0,
        totalCorrectCount: 0,
        completed: false,
        unlockedNextLevel: false,
        earnedPacks: 0,
        blockedByWrong: false,
      };
      renderStage();
      // 첫 문제 자동 발음
      if (questions[0]) {
        setTimeout(() => speakEnglishWord(questions[0].word, 0.9), 250);
      }
    }

    function sbPressTile(tileId) {
      const s = spellBuilderSession;
      if (!s || s.completed) return;
      const q = s.questions[s.index];
      if (!q || q.status !== 'playing') return;

      const tile = q.tiles.find(t => t.id === tileId && !t.used);
      if (!tile) return;
      const emptyIdx = q.slots.findIndex(sl => sl === null);
      if (emptyIdx === -1) return;

      tile.used = true;
      q.slots[emptyIdx] = tile;
      q.wrongMask[emptyIdx] = false;
      playSfx('flip');

      // 슬롯이 모두 차면 자동 판정
      if (q.slots.every(sl => sl !== null)) {
        evaluateSpellBuilderCurrent();
      } else {
        renderStage();
      }
    }

    function sbRemoveSlot(slotIdx) {
      const s = spellBuilderSession;
      if (!s || s.completed) return;
      const q = s.questions[s.index];
      if (!q || q.status !== 'playing') return;
      const tile = q.slots[slotIdx];
      if (!tile) return;
      tile.used = false;
      q.slots[slotIdx] = null;
      q.wrongMask[slotIdx] = false;
      renderStage();
    }

    function sbClearAllSlots() {
      const s = spellBuilderSession;
      if (!s || s.completed) return;
      const q = s.questions[s.index];
      if (!q || q.status !== 'playing') return;
      q.slots.forEach((tile, idx) => {
        if (tile) tile.used = false;
        q.slots[idx] = null;
        q.wrongMask[idx] = false;
      });
      renderStage();
    }

    function sbUseHint() {
      const s = spellBuilderSession;
      if (!s || s.completed) return;
      const q = s.questions[s.index];
      if (!q || q.status !== 'playing') return;

      // 힌트 단계: 1(한글 뜻) -> 2(첫 글자 공개) -> 3(그림 이모지)
      if (q.hintStage < 3) {
        q.hintStage += 1;
        // '듣고 뜻 보기' 모드면 1단계(뜻)를 건너뛰고 바로 2단계(첫 글자)로
        if (s.mode === 'WITH_MEAN' && q.hintStage === 1) {
          q.hintStage = 2;
        }
        q.usedHint = true;
        renderStage();
      }
    }

    function recordSpellBuilderStat(q, isCorrect) {
      if (!state.englishStats) state.englishStats = {};
      const cur = state.englishStats[q.word] || { seen: 0, correct: 0, wrong: 0, box: 1 };
      if (!(cur.seen > 0)) recordDailyNewItem('english');
      const isCleanCorrect = isCorrect && (q.attempts || 0) === 0 && !q.usedHint;
      const st = (isCleanCorrect || !isCorrect)
        ? updateLeitnerStat(cur, isCorrect)
        : { ...cur, seen: (cur.seen || 0) + 1, correct: (cur.correct || 0) + 1, lastSeenDate: getTodayKey() };

      if (!st.spellBuild) {
        st.spellBuild = { seen: 0, correct: 0, wrong: 0, hintUsed: 0, correctDates: [], promotedToSpelling: false };
      }
      const sb = st.spellBuild;
      sb.seen = (sb.seen || 0) + 1;
      if (q.usedHint) sb.hintUsed = (sb.hintUsed || 0) + 1;

      const today = getTodayKey();
      if (isCorrect) {
        sb.correct = (sb.correct || 0) + 1;
        if (isCleanCorrect) {
          if (!Array.isArray(sb.correctDates)) sb.correctDates = [];
          if (!sb.correctDates.includes(today)) sb.correctDates.push(today);
          if (sb.correctDates.length >= 2 && !sb.promotedToSpelling) {
            sb.promotedToSpelling = true;
            showToast(`🌟 '${q.word}' 스펠링 직접 입력 모드로 승급했어요!`, 'green');
          }
        }
      } else {
        sb.wrong = (sb.wrong || 0) + 1;
      }
      state.englishStats[q.word] = st;

      recordDailyActivity(isCorrect, isCorrect ? null : {
        key: `spellbuilder|${q.word}`,
        label: `스펠 빌더: ${q.word} (${q.mean})`,
        type: '스펠 빌더',
      });

      if (!isCorrect) {
        const exists = state.wrongNotes.find(w => w.inputType === 'spellbuilder' && w.engWord === q.word);
        if (exists) {
          exists.reviewed = false;
          exists.createdAt = new Date().toISOString();
        } else {
          state.wrongNotes.unshift({
            id: `wn_sb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            type: `🧩 스펠 빌더 (Lv ${q.level})`,
            engWord: q.word,
            inputType: 'spellbuilder',
            question: `소리를 듣고 '${q.mean}'에 맞는 영어 단어를 조립하세요.`,
            highlight: q.mean,
            speakText: q.word,
            correctText: q.word,
            choices: [q.word],
            answer: 0,
            explain: `'${q.word}' (${q.mean}) — 예문: ${(q.ex || '').replace('___', q.word)} (${q.exKo || ''})`,
            reviewed: false,
            createdAt: new Date().toISOString(),
          });
        }
      } else if (spellBuilderSession?.wrongNoteMode && q.wrongNoteId) {
        markWrongNoteCorrect(q.wrongNoteId);
      }
      saveState();
    }

    function evaluateSpellBuilderCurrent() {
      const s = spellBuilderSession;
      const q = s.questions[s.index];
      const typedTokens = q.slots.map(sl => sl ? sl.text : '');
      const isExact = typedTokens.join('') === q.answerTokens.join('');

      if (isExact) {
        q.status = 'correct';
        q.wrongMask = q.answerTokens.map(() => false);
        s.totalCorrectCount += 1;
        if (!q.usedHint) s.noHintCorrectCount += 1;
        playSfx('sr');
        recordSpellBuilderStat(q, true);
        renderStage();
        return;
      }

      // 오답 처리: 틀린 위치 빨간색 표시, 최대 3회 시도
      q.attempts += 1;
      q.wrongMask = q.answerTokens.map((ansTok, idx) => typedTokens[idx] !== ansTok);

      if (q.attempts >= 3) {
        q.status = 'revealed';
        recordSpellBuilderStat(q, false);
        showToast(`3회 틀려 정답 [${q.word}]을(를) 공개해요! 오답노트에 저장되었어요.`, 'rose');
      } else {
        showToast(`❌ 빨간색 글자 위치를 다시 확인해 보세요! (남은 기회 ${3 - q.attempts}번)`, 'amber');
      }
      renderStage();
    }

    function sbNextQuestion() {
      const s = spellBuilderSession;
      if (!s) return;
      if (s.index + 1 < s.questions.length) {
        s.index += 1;
        renderStage();
        const nextQ = s.questions[s.index];
        if (nextQ) setTimeout(() => speakEnglishWord(nextQ.word, 0.9), 220);
      } else {
        s.completed = true;
        const total = s.questions.length;
        const acc = total > 0 ? s.totalCorrectCount / total : 0;

        // 레벨 해금 판정: 10문제 중 8문제 이상 힌트 없이 정답
        if (!s.wrongNoteMode && total >= 10 && s.noHintCorrectCount >= 8) {
          const curUnlocked = state.spellBuilderUnlockedLevel || 1;
          if (s.level >= curUnlocked && curUnlocked < 4) {
            state.spellBuilderUnlockedLevel = curUnlocked + 1;
            s.unlockedNextLevel = true;
            playSfx('achieve');
            launchConfetti(false);
          }
        }

        if (acc >= 0.8) {
          s.earnedPacks = grantPacksForCompletedQuestions(total);
          s.blockedByWrong = false;
          if (!s.wrongNoteMode) {
            recordEnglishSubClear('SPELLBUILDER');
          }
        } else {
          state.totalSolved += total;
          s.earnedPacks = 0;
          s.blockedByWrong = true;
        }
        saveState();
        if (state.autoBackupOnFinish) exportBackup(true);
        renderStage();
      }
    }

    function renderSpellBuilderRunner(root) {
      const s = spellBuilderSession;
      if (s.completed) {
        const total = s.questions.length;
        const score = Math.round((s.totalCorrectCount / total) * 100);
        root.innerHTML = `
          <section class="bg-white rounded-3xl border-2 border-indigo-200 p-9 shadow-sm text-center">
            <div class="text-6xl mb-4">${score >= 80 ? '🎉' : '👏'}</div>
            <h2 class="text-3xl font-extrabold text-slate-800 mb-2">${s.title} 완료!</h2>
            <p class="text-lg font-bold text-slate-600 mb-4">
              총 <b>${total}문제</b> 중 정답 <b>${s.totalCorrectCount}문제</b> (${score}점) · 힌트 없이 정답 <b>${s.noHintCorrectCount}문제</b>
            </p>

            ${s.unlockedNextLevel ? `
              <div class="max-w-lg mx-auto mb-5 p-5 rounded-3xl bg-gradient-to-r from-indigo-50 to-purple-50 border-2 border-indigo-300 shadow-sm">
                <div class="text-2xl font-extrabold text-indigo-700 mb-1">🔓 Lv ${state.spellBuilderUnlockedLevel} 해금 완료!</div>
                <p class="text-sm font-bold text-indigo-600">힌트 없이 8문제 이상 맞혀서 다음 레벨이 열렸어요!</p>
              </div>
            ` : ''}

            ${s.blockedByWrong ? `
              <div class="max-w-lg mx-auto mb-6 p-4 rounded-2xl bg-rose-50 border-2 border-rose-300 text-rose-700 font-extrabold">
                💪 정답률 80% 이상이면 카드팩이 지급돼요! 다시 도전해 보세요.
              </div>
            ` : (s.earnedPacks > 0 ? `
              <div class="max-w-lg mx-auto mb-6 p-5 rounded-3xl bg-amber-50 border-2 border-amber-300 text-amber-800 font-extrabold text-xl">
                🎁 카드팩 +${s.earnedPacks}팩 획득!
              </div>
            ` : '')}

            <div class="flex flex-wrap gap-3 justify-center">
              ${state.packs > 0 && getUnreviewedWrongCount() === 0 ? `
                <button onclick="spellBuilderSession=null; switchTab('pack');" class="px-8 py-4 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-lg shadow cursor-pointer">
                  🎁 카드팩 열러 가기 (${state.packs}팩)
                </button>
              ` : ''}
              <button onclick="spellBuilderSession=null; renderStage();" class="px-8 py-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-lg cursor-pointer">
                스펠 빌더 홈으로
              </button>
            </div>
          </section>
        `;
        return;
      }

      const q = s.questions[s.index];
      const total = s.questions.length;
      const showMean = s.mode === 'WITH_MEAN' || q.hintStage >= 1 || q.status !== 'playing';
      const showFirstLetter = q.hintStage >= 2;
      const showEmoji = q.hintStage >= 3 || q.status !== 'playing';
      const filledEx = (q.ex || '').replace('___', `<b>${q.word}</b>`);
      const ttsOk = isEnglishTtsAvailable();

      root.innerHTML = `
        <section class="bg-white rounded-3xl border-2 border-indigo-200 p-7 lg:p-9 shadow-sm">
          <!-- 상단 바 -->
          <div class="flex items-center justify-between flex-wrap gap-3 mb-5">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="px-3.5 py-1.5 rounded-full bg-indigo-100 text-indigo-700 text-sm font-extrabold">${s.title}</span>
              <span class="px-3.5 py-1.5 rounded-full bg-slate-100 text-slate-600 text-sm font-extrabold">${q.cat || '영어'}</span>
              ${q.usedHint ? '<span class="px-3 py-1 rounded-full bg-amber-100 text-amber-700 text-xs font-extrabold">💡 힌트 사용됨</span>' : ''}
            </div>
            <div class="flex items-center gap-2.5">
              <span class="text-lg font-extrabold text-indigo-600">${s.index + 1} / ${total}</span>
              <button onclick="spellBuilderSession=null; renderStage();" class="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-sm font-extrabold cursor-pointer">나가기</button>
            </div>
          </div>

          <div class="w-full h-2.5 bg-indigo-100 rounded-full overflow-hidden mb-6">
            <div class="h-full bg-indigo-500 rounded-full transition-all duration-300" style="width: ${((s.index + 1) / total) * 100}%"></div>
          </div>

          <!-- 소리 재생 영역 -->
          <div class="text-center mb-6">
            <div class="flex items-center justify-center gap-3 flex-wrap mb-3">
              <button onclick="speakEnglishWord('${q.word.replace(/'/g, "\\'")}', 0.9)" class="px-7 py-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xl shadow-md cursor-pointer">
                🔊 단어 듣기
              </button>
              <button onclick="speakEnglishWord('${q.word.replace(/'/g, "\\'")}', 0.58)" class="px-6 py-4 rounded-2xl bg-skyNote-500 hover:bg-skyNote-600 text-white font-extrabold text-lg shadow-md cursor-pointer">
                🐢 느리게 듣기
              </button>
            </div>
            ${!ttsOk ? `<div class="text-xs font-extrabold text-amber-700">🔇 소리가 안 나요: 기기에서 영어 음성을 찾을 수 없어 힌트/뜻을 참고해 주세요.</div>` : ''}

            <div class="mt-3 flex items-center justify-center gap-3 flex-wrap min-h-[48px]">
              ${showEmoji ? `<span class="text-4xl">${q.emoji || '✨'}</span>` : ''}
              ${showMean ? `<span class="px-5 py-2 rounded-2xl bg-teal-50 border-2 border-teal-200 text-teal-800 text-2xl font-extrabold">${q.mean}</span>` : `<span class="text-sm font-bold text-slate-400">소리를 듣고 알파벳 타일을 눌러 단어를 완성하세요!</span>`}
              ${showFirstLetter && q.status === 'playing' ? `<span class="px-4 py-1.5 rounded-xl bg-amber-100 text-amber-800 text-base font-extrabold">첫 타일: ${q.answerTokens[0]}</span>` : ''}
            </div>
          </div>

          <!-- 빈 글자 슬롯 -->
          <div class="flex items-center justify-center gap-2.5 flex-wrap mb-6">
            ${q.slots.map((sl, idx) => {
              const isWrong = q.wrongMask[idx];
              const isCorrectDone = q.status === 'correct';
              const isRevealed = q.status === 'revealed';
              const displayTxt = isRevealed ? q.answerTokens[idx] : (sl ? sl.text : '');
              return `
                <button onclick="sbRemoveSlot(${idx})" ${q.status !== 'playing' ? 'disabled' : ''}
                  class="min-w-[62px] h-[72px] px-3 rounded-2xl border-4 text-3xl font-extrabold flex items-center justify-center transition ${
                    isCorrectDone
                      ? 'bg-emerald-100 border-emerald-500 text-emerald-800'
                      : isRevealed
                        ? 'bg-amber-100 border-amber-500 text-amber-900'
                        : isWrong
                          ? 'bg-rose-100 border-rose-500 text-rose-700 animate-pulse cursor-pointer'
                          : sl
                            ? 'bg-indigo-600 border-indigo-400 text-white hover:bg-rose-500 hover:border-rose-400 cursor-pointer shadow-sm'
                            : 'bg-slate-50 border-dashed border-slate-400 text-slate-400'
                  }">${displayTxt || '_'}</button>
              `;
            }).join('')}
          </div>

          ${q.status === 'playing' ? `
            <!-- 섞인 글자 타일 -->
            <div class="p-5 rounded-3xl bg-slate-50 border-2 border-slate-200 mb-5">
              <div class="flex items-center justify-center gap-3 flex-wrap">
                ${q.tiles.map(t => `
                  <button onclick="sbPressTile('${t.id}')" ${t.used ? 'disabled' : ''}
                    class="min-w-[64px] h-[68px] px-4 rounded-2xl border-2 text-3xl font-extrabold transition shadow-sm ${
                      t.used
                        ? 'bg-slate-200 border-slate-200 text-slate-300 opacity-40 cursor-default'
                        : 'bg-white border-indigo-300 hover:border-indigo-600 hover:bg-indigo-50 active:scale-95 text-slate-800 cursor-pointer'
                    }">${t.text}</button>
                `).join('')}
              </div>
            </div>

            <!-- 하단 조작 (힌트 / 전체 지우기) -->
            <div class="flex items-center justify-between flex-wrap gap-3">
              <button onclick="sbUseHint()" ${q.hintStage >= 3 ? 'disabled' : ''} class="px-5 py-3 rounded-2xl bg-amber-100 hover:bg-amber-200 disabled:opacity-40 text-amber-800 font-extrabold text-base cursor-pointer">
                💡 힌트 (${q.hintStage === 0 && s.mode === 'LISTEN_ONLY' ? '① 뜻 보기' : q.hintStage < 2 ? '② 첫 글자' : q.hintStage < 3 ? '③ 그림 보기' : '모두 사용'})
              </button>
              <button onclick="sbClearAllSlots()" class="px-5 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-base cursor-pointer">
                🧹 전체 지우기
              </button>
            </div>
          ` : `
            <!-- 정답 / 공개 피드백 + 예문 & 발음 듣기 -->
            <div class="p-6 rounded-3xl border-2 mb-6 ${q.status === 'correct' ? 'bg-emerald-50 border-emerald-300 text-emerald-900' : 'bg-rose-50 border-rose-300 text-rose-900'}">
              <div class="text-2xl font-extrabold mb-2">
                ${q.status === 'correct' ? `⭕ 정답이에요! [${q.word}] (${q.mean})` : `❌ 정답은 [${q.word}] (${q.mean})예요!`}
              </div>
              ${q.ex ? `
                <div class="p-4 rounded-2xl bg-white/80 border border-slate-200 mt-3 flex items-center justify-between flex-wrap gap-3">
                  <div>
                    <div class="text-lg font-extrabold text-slate-800">${filledEx}</div>
                    <div class="text-sm font-bold text-slate-500 mt-1">${q.exKo || ''}</div>
                  </div>
                  <button onclick="speakEnglishWord('${q.ex.replace('___', q.word).replace(/'/g, "\\'")}', 0.88)" class="px-4 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-600 text-white text-sm font-extrabold shadow cursor-pointer shrink-0">
                    🔊 예문 듣기
                  </button>
                </div>
              ` : ''}
            </div>
            <div class="flex justify-end">
              <button onclick="sbNextQuestion()" class="px-9 py-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xl shadow cursor-pointer">
                ${s.index + 1 < total ? '다음 문제 →' : '결과 확인하기 ✓'}
              </button>
            </div>
          `}
        </section>
      `;
    }

