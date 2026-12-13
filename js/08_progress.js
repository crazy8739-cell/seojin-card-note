// 8. 학습 진도 · 오답노트 · 팩 지급
// [자동 분리] 이 파일은 순서가 중요합니다: HTML의 <script src> 순서를 바꾸지 마세요.
    /*************************************************************************
     * 8. 학습 진도 / 오답노트 / 25문제당 1팩 지급 로직
     *************************************************************************/
    function dailyNoteFields(q) {
      if (!q.dailyKey) return {};
      const {dailyKey,dailyModule,subject,concept,passage,evidence,hints,reviewVariant,targetChar} = q;
      return {dailyKey,dailyModule,subject,concept,passage,evidence,hints,reviewVariant,targetChar};
    }

    function recordSolvedProgress(questionObj, isCorrect, wrongMeta = null) {
      const wrongLabel = questionObj.highlight
        ? `${questionObj.highlight} — ${questionObj.question}`
        : questionObj.question;
      recordDailyActivity(isCorrect, isCorrect ? null : {
        key: `${questionObj.type || ''}|${questionObj.highlight || ''}|${questionObj.question}`,
        label: wrongLabel,
        type: questionObj.type || '',
      });
      if (questionObj.char && HANJA_MAP[questionObj.char]) {
        if (!(state.hanjaStats[questionObj.char]?.seen > 0)) recordDailyNewItem('hanja');
        state.hanjaStats[questionObj.char] = updateLeitnerStat(state.hanjaStats[questionObj.char], isCorrect);
      }
      if (questionObj.engWord) {
        if (!state.englishStats) state.englishStats = {};
        if (!(state.englishStats[questionObj.engWord]?.seen > 0)) recordDailyNewItem('english');
        state.englishStats[questionObj.engWord] = updateLeitnerStat(state.englishStats[questionObj.engWord], isCorrect);
      }
      if (questionObj.dailyKey) {
        const key = questionObj.dailyKey;
        const stats = state.dailyLearning[questionObj.dailyModule] ||= {seen:0, correct:0, hinted:0};
        stats.seen++;
        if (isCorrect) stats.correct++;
        const hinted = Boolean(quizSession?.hintLevels?.get(questionObj));
        if (hinted) stats.hinted++;
        if (questionObj.dailyReviewKey && isCorrect && !hinted) {
          const oldNote = state.wrongNotes.find(n => n.dailyKey === key && !n.reviewed);
          if (oldNote) markWrongNoteCorrect(oldNote.id);
          delete state.dailyPending[key];
        } else if (!isCorrect || hinted) {
          const original = state.dailyPending[key]?.question || {...questionObj};
          state.dailyPending[key] = {question: original, nextDue: addDaysKey(1)};
        }
      }
      if (questionObj.korId) {
        if (!state.koreanStats) state.koreanStats = {};
        if (!(state.koreanStats[questionObj.korId]?.seen > 0)) recordDailyNewItem('korean');
        state.koreanStats[questionObj.korId] = updateLeitnerStat(state.koreanStats[questionObj.korId], isCorrect);
      }
      if (questionObj.idiomId) {
        if (!state.idiomStats) state.idiomStats = {};
        if (!(state.idiomStats[questionObj.idiomId]?.seen > 0)) recordDailyNewItem('idiom');
        state.idiomStats[questionObj.idiomId] = updateLeitnerStat(state.idiomStats[questionObj.idiomId], isCorrect);
      }
      if (questionObj.histId) {
        if (!state.historyStats) state.historyStats = {};
        if (!(state.historyStats[questionObj.histId]?.seen > 0)) recordDailyNewItem('history');
        state.historyStats[questionObj.histId] = updateLeitnerStat(state.historyStats[questionObj.histId], isCorrect);
      }
      const statFlagCode = questionObj.countryCode || questionObj.flagCode;
      if (statFlagCode) {
        if (!state.flagStats) state.flagStats = {};
        if (!(state.flagStats[statFlagCode]?.seen > 0)) recordDailyNewItem('flags');
        state.flagStats[statFlagCode] = updateLeitnerStat(state.flagStats[statFlagCode], isCorrect);
        state.flagStats[statFlagCode].lastSeen = getTodayKey();
      }

      if (!isCorrect) {
        const normSubBox = questionObj.subBox || null;
        const normHighlight = questionObj.highlight || null;
        const normType = questionObj.type || '';
        const normFlagCode = questionObj.flagCode || null;
        const normCountryCode = questionObj.countryCode || questionObj.flagCode || null;
        const durationMs = typeof wrongMeta?.elapsedMs === 'number' ? wrongMeta.elapsedMs : null;
        const wrongChoiceLabel = wrongMeta?.pickedWrongAnswer || null;
        const exists = state.wrongNotes.find(w =>
          w.question === questionObj.question &&
          (w.subBox || null) === normSubBox &&
          (w.highlight || null) === normHighlight &&
          (w.type || '') === normType &&
          (w.flagCode || null) === normFlagCode
        );
        if (exists) {
          if (questionObj.dailyKey) Object.assign(exists, dailyNoteFields(questionObj));
          exists.reviewed = false;
          exists.createdAt = new Date().toISOString();
          exists.choices = questionObj.choices;
          exists.answer = questionObj.answer;
          exists.lastWrongChoice = wrongChoiceLabel || exists.lastWrongChoice || null;
          exists.lastSolveDurationMs = durationMs ?? exists.lastSolveDurationMs ?? null;
          exists.engWord = exists.engWord || questionObj.engWord || null;
          exists.korId = exists.korId || questionObj.korId || null;
          exists.idiomId = exists.idiomId || questionObj.idiomId || null;
          exists.histId = exists.histId || questionObj.histId || null;
          exists.flagCode = exists.flagCode || normFlagCode;
          exists.countryCode = exists.countryCode || normCountryCode;
          exists.subject = exists.subject || questionObj.subject || null;
          exists.speakAfterAnswer = Boolean(questionObj.speakAfterAnswer);
        } else {
          state.wrongNotes.unshift({
            id: `wn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            ...dailyNoteFields(questionObj),
            type: normType,
            subject: questionObj.subject || null,
            char: questionObj.char || null,
            engWord: questionObj.engWord || null,
            korId: questionObj.korId || null,
            idiomId: questionObj.idiomId || null,
            histId: questionObj.histId || null,
            flagCode: normFlagCode,
            countryCode: normCountryCode,
            question: questionObj.question,
            highlight: normHighlight,
            subBox: normSubBox,
            inputType: questionObj.inputType || null,
            correctText: questionObj.correctText || null,
            acceptAnswers: questionObj.acceptAnswers || null,
            speakText: questionObj.speakText || null,
            speakAfterAnswer: Boolean(questionObj.speakAfterAnswer),
            choices: questionObj.choices,
            answer: questionObj.answer,
            explain: questionObj.explain,
            lastWrongChoice: wrongChoiceLabel,
            lastSolveDurationMs: durationMs,
            reviewed: false,
            createdAt: new Date().toISOString(),
          });
        }
      }
      saveState();
    }

    const QUESTIONS_PER_PACK = 25;       // 25문제당 카드팩 1개
    const GUGUDAN_STREAK_PER_PACK = 25;  // 구구단 25연속 정답 시 카드팩 1개

    function grantPacksForCompletedQuestions(solvedCount) {
      if (solvedCount <= 0) return 0;
      state.totalSolved += solvedCount;
      state.solvedSinceLastPack += solvedCount;
      let earned = 0;
      while (state.solvedSinceLastPack >= QUESTIONS_PER_PACK) {
        state.solvedSinceLastPack -= QUESTIONS_PER_PACK;
        state.packs += 1;
        earned += 1;
      }
      saveState();
      return earned;
    }

    function addSolvedAndMaybeReward(solvedCount, notifyPack = true) {
      const earned = grantPacksForCompletedQuestions(solvedCount);
      if (earned > 0 && notifyPack) {
        if (typeof playSfx === 'function') {
          try { playSfx('achieve'); } catch {}
        }
        if (typeof showToast === 'function') {
          showToast(`🎁 누적 ${QUESTIONS_PER_PACK}문제 달성! 포켓몬 카드팩 +${earned}팩 획득!`, 'amber');
        }
      }
      return earned;
    }
