// 0. 클라우드 자동 동기화 모듈 (Supabase REST API 연동 · 초기화/빈 데이터 덮어쓰기 원천 차단)
// PC · 안드로이드 태블릿 · 아이폰 간 진행상황 & 카드 앨범 자동 공유
(function initCloudSync() {
  const CLOUD_CONFIG = {
    url: 'https://gqzcbfjzalrvciqniexv.supabase.co',
    anonKey: 'sb_publishable_EAn0zo-Ml5Ct4MywKMn1VQ_WFIkxKdc',
    profileId: 'seojin_main_profile_v1',
  };

  let isSyncing = false;
  let hasPulledOnce = false;
  let lastSyncedHash = '';
  let pushDebounceTimer = null;

  function isCloudConfigured() {
    return Boolean(
      CLOUD_CONFIG.url &&
      CLOUD_CONFIG.url.startsWith('https://') &&
      CLOUD_CONFIG.anonKey &&
      CLOUD_CONFIG.anonKey.length > 15
    );
  }

  function getHeaders() {
    return {
      'Content-Type': 'application/json',
      'apikey': CLOUD_CONFIG.anonKey,
      'Authorization': `Bearer ${CLOUD_CONFIG.anonKey}`,
      'Prefer': 'resolution=merge-duplicates,return=minimal',
    };
  }

  function updateCloudStatusBadge(status, text) {
    const el = document.getElementById('cloud-sync-status-text');
    if (!el) return;
    el.textContent = text;
    el.className = status === 'ok'
      ? 'text-[11px] font-extrabold text-emerald-600'
      : status === 'err'
        ? 'text-[11px] font-extrabold text-rose-600'
        : 'text-[11px] font-extrabold text-skyNote-600';
  }

  function getTodayKeyFallback() {
    try {
      return typeof getTodayKey === 'function' ? getTodayKey() : new Date().toISOString().slice(0, 10);
    } catch {
      return new Date().toISOString().slice(0, 10);
    }
  }

  // 상태가 빈 초기 상태인지 실제 학습 기록이 있는지 판별하는 가중치 계산
  function getStateProgressWeight(stateObj, albumObj) {
    if (!stateObj || typeof stateObj !== 'object') return 0;
    const solved = Number(stateObj.totalSolved) || 0;
    const albumKinds = albumObj && typeof albumObj === 'object' ? Object.keys(albumObj).length : 0;
    const wrongCnt = Array.isArray(stateObj.wrongNotes) ? stateObj.wrongNotes.length : 0;
    const stamps = Number(stateObj.dailyExam?.stamps) || 0;
    const examHist = Array.isArray(stateObj.dailyExam?.history) ? stateObj.dailyExam.history.length : 0;
    const mockHist = Array.isArray(stateObj.dailyExam?.mockHistory) ? stateObj.dailyExam.mockHistory.length : 0;
    const hanjaSeen = Object.keys(stateObj.hanjaStats || {}).length;
    const engSeen = Object.keys(stateObj.englishStats || {}).length;
    const korSeen = Object.keys(stateObj.koreanStats || {}).length;
    const idiomSeen = Object.keys(stateObj.idiomStats || {}).length;
    const histSeen = Object.keys(stateObj.historyStats || {}).length;
    const flagSeen = Object.keys(stateObj.flagStats || {}).length;
    const dailyDates = Object.keys(stateObj.dailyModulesByDate || {}).length
      + (stateObj.dailyNewsCompletedDate ? 1 : 0)
      + Object.keys(stateObj.dailyModulesDone?.done || {}).filter((k) => stateObj.dailyModulesDone.done[k]).length;
    const vaultNotes = Array.isArray(stateObj.seojinVault?.notes) ? stateObj.seojinVault.notes.length : 0;
    const vaultFavs = Array.isArray(stateObj.seojinVault?.favoriteCardIds) ? stateObj.seojinVault.favoriteCardIds.length : 0;
    const vaultPin = stateObj.seojinVault?.pin ? 1 : 0;
    return (
      solved +
      albumKinds * 5 +
      wrongCnt +
      stamps * 10 +
      examHist * 5 +
      mockHist * 5 +
      hanjaSeen +
      engSeen +
      korSeen +
      idiomSeen +
      histSeen +
      flagSeen +
      dailyDates * 3 +
      vaultNotes +
      vaultFavs +
      vaultPin
    );
  }

  function computeDataHash(stateObj, albumObj) {
    try {
      const sCount = stateObj?.totalSolved || 0;
      const pCount = stateObj?.packs || 0;
      const wCount = Array.isArray(stateObj?.wrongNotes) ? stateObj.wrongNotes.length : 0;
      const aKeys = albumObj ? Object.keys(albumObj).length : 0;
      const ex = stateObj?.dailyExam || {};
      const stamps = ex.stamps || 0;
      const tickets = ex.tickets || 0;
      const sLogs = Array.isArray(ex.stickerLogs) ? ex.stickerLogs.length : 0;
      const giftId = ex.lastParentGift?.id || '';
      const todayKey = getTodayKeyFallback();
      const todayAct = stateObj?.activityLogs?.[todayKey];
      const actSig = todayAct ? `${(todayAct.events || []).length}_${todayAct.albumSec || 0}_${todayAct.vaultSec || 0}` : '0_0_0';
      const lim = stateObj?.albumLimit;
      const limSig = lim ? `${lim.enabled ? 1 : 0}_${lim.dailyLimitMin || 15}_${lim.extraMinToday || 0}_${lim.extraDate || ''}` : '';
      const vlt = stateObj?.seojinVault;
      const vltSig = vlt ? `${vlt.pinUpdatedAt || 0}_${(vlt.notes || []).length}_${(vlt.readNoteIds || []).length}_${(vlt.favoriteCardIds || []).length}_${vlt.favUpdatedAt || 0}` : '';
      const drl = stateObj?.dailyRoundLimit;
      const drlSig = drl ? `${drl.date || ''}_${drl.completed || 0}_${drl.extraToday || 0}_${drl.updatedAt || 0}` : '';
      const evo = stateObj?.cardEvo;
      const evoSig = evo ? `${evo.tickets || 0}_${evo.progress || 0}_${evo.totalEvolved || 0}_${evo.updatedAt || 0}` : '';
      const streakClaimedCnt = stateObj?.dailyStreakClaimed && typeof stateObj.dailyStreakClaimed === 'object'
        ? Object.keys(stateObj.dailyStreakClaimed).length
        : 0;
      const updated = stateObj?._updatedAt || 0;
      return `${sCount}:${pCount}:${wCount}:${aKeys}:${stamps}:${tickets}:${sLogs}:${giftId}:${actSig}:${limSig}:${vltSig}:${drlSig}:${evoSig}:${streakClaimedCnt}:${updated}`;
    } catch {
      return String(Date.now());
    }
  }

  function mergeAlbums(localAlbum, remoteAlbum) {
    const merged = { ...(remoteAlbum || {}) };
    for (const [id, card] of Object.entries(localAlbum || {})) {
      if (!merged[id]) {
        merged[id] = { ...card };
      } else {
        merged[id] = {
          ...merged[id],
          ...card,
          count: Math.max(merged[id].count || 1, card.count || 1),
          firstObtainedAt: merged[id].firstObtainedAt || card.firstObtainedAt,
          lastObtainedAt:
            (card.lastObtainedAt || '') > (merged[id].lastObtainedAt || '')
              ? card.lastObtainedAt
              : merged[id].lastObtainedAt,
        };
      }
    }
    return merged;
  }

  // 과목별 라이트너 학습 통계 스마트 병합 (어느 쪽이든 더 많이 공부한 기록 보존)
  function mergeLeitnerStatsMap(localMap, remoteMap) {
    const l = localMap && typeof localMap === 'object' ? localMap : {};
    const r = remoteMap && typeof remoteMap === 'object' ? remoteMap : {};
    const keys = new Set([...Object.keys(r), ...Object.keys(l)]);
    const merged = {};
    keys.forEach((k) => {
      const a = r[k];
      const b = l[k];
      if (!a) {
        merged[k] = { ...b };
        return;
      }
      if (!b) {
        merged[k] = { ...a };
        return;
      }
      const aDates = Array.isArray(a.correctDates) ? a.correctDates : [];
      const bDates = Array.isArray(b.correctDates) ? b.correctDates : [];
      const mergedDates = Array.from(new Set([...aDates, ...bDates])).sort();
      const bNewer = String(b.lastSeenDate || '') >= String(a.lastSeenDate || '');
      const base = bNewer ? { ...a, ...b } : { ...b, ...a };
      base.seen = Math.max(Number(a.seen) || 0, Number(b.seen) || 0);
      base.correct = Math.max(Number(a.correct) || 0, Number(b.correct) || 0);
      base.box = Math.max(Number(a.box) || 0, Number(b.box) || 0);
      if (mergedDates.length > 0) base.correctDates = mergedDates;
      merged[k] = base;
    });
    return merged;
  }

  function mergeDailyLogSmart(localLog, remoteLog) {
    const l = localLog && typeof localLog === 'object' ? localLog : {};
    const r = remoteLog && typeof remoteLog === 'object' ? remoteLog : {};
    const keys = new Set([...Object.keys(r), ...Object.keys(l)]);
    const merged = {};
    keys.forEach((dKey) => {
      const a = r[dKey] || {};
      const b = l[dKey] || {};
      merged[dKey] = {
        solved: Math.max(Number(a.solved) || 0, Number(b.solved) || 0),
        correct: Math.max(Number(a.correct) || 0, Number(b.correct) || 0),
        wrong: Math.max(Number(a.wrong) || 0, Number(b.wrong) || 0),
      };
    });
    return merged;
  }

  function mergeDailyModulesByDateSmart(localMap, remoteMap) {
    const l = localMap && typeof localMap === 'object' ? localMap : {};
    const r = remoteMap && typeof remoteMap === 'object' ? remoteMap : {};
    const keys = new Set([...Object.keys(r), ...Object.keys(l)]);
    const merged = {};
    keys.forEach((dKey) => {
      const a = r[dKey] && typeof r[dKey] === 'object' ? r[dKey] : {};
      const b = l[dKey] && typeof l[dKey] === 'object' ? l[dKey] : {};
      const dayObj = {};
      new Set([...Object.keys(a), ...Object.keys(b)]).forEach((mKey) => {
        if (a[mKey] || b[mKey]) dayObj[mKey] = true;
      });
      merged[dKey] = dayObj;
    });
    return merged;
  }

  function mergeGugudanStatsSmart(localG, remoteG) {
    const l = localG && typeof localG === 'object' ? localG : {};
    const r = remoteG && typeof remoteG === 'object' ? remoteG : {};
    const lPairs = l.pairStats && typeof l.pairStats === 'object' ? l.pairStats : {};
    const rPairs = r.pairStats && typeof r.pairStats === 'object' ? r.pairStats : {};
    const pairStats = {};
    new Set([...Object.keys(rPairs), ...Object.keys(lPairs)]).forEach((k) => {
      const a = rPairs[k];
      const b = lPairs[k];
      if (!a) pairStats[k] = { ...b };
      else if (!b) pairStats[k] = { ...a };
      else pairStats[k] = (Number(b.seen) || 0) >= (Number(a.seen) || 0) ? { ...b } : { ...a };
    });
    return {
      bestStreak: Math.max(Number(l.bestStreak) || 0, Number(r.bestStreak) || 0),
      totalSolved: Math.max(Number(l.totalSolved) || 0, Number(r.totalSolved) || 0),
      totalCorrect: Math.max(Number(l.totalCorrect) || 0, Number(r.totalCorrect) || 0),
      earnedPacks: Math.max(Number(l.earnedPacks) || 0, Number(r.earnedPacks) || 0),
      pairStats,
    };
  }

  // 시험 기록 배열 스마트 병합 (중복 제거 + 최신 날짜 우선)
  function mergeExamHistoryList(localArr, remoteArr, maxLen) {
    const map = new Map();
    const combined = [...(Array.isArray(remoteArr) ? remoteArr : []), ...(Array.isArray(localArr) ? localArr : [])];
    combined.forEach((item) => {
      if (!item || typeof item !== 'object') return;
      const key = `${item.date || ''}|${item.title || ''}|${item.score}|${item.correct}|${item.total}|${item.rangeLabel || ''}`;
      const existing = map.get(key);
      if (!existing || (!existing.analysis && item.analysis)) {
        map.set(key, item);
      }
    });
    return Array.from(map.values())
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
      .slice(0, maxLen);
  }

  // 칭찬스티커 · 응시권 · 시험 기록 스마트 병합 (PC ↔ 패드 동시 사용 시 유실 방지)
  function mergeDailyExamSmart(localEx, remoteEx) {
    if (!localEx && !remoteEx) return undefined;
    const l = localEx && typeof localEx === 'object' ? localEx : {};
    const r = remoteEx && typeof remoteEx === 'object' ? remoteEx : {};
    const merged = { ...l, ...r };

    // 1) 칭찬스티커 & 코멘트 로그 병합
    const lStampsAt = l.stampsUpdatedAt || 0;
    const rStampsAt = r.stampsUpdatedAt || 0;
    const lRemovedNewer = l.lastStickerAction === 'remove' && lStampsAt > rStampsAt;
    const rRemovedNewer = r.lastStickerAction === 'remove' && rStampsAt > lStampsAt;

    if (lRemovedNewer) {
      merged.stamps = l.stamps || 0;
      merged.stickerLogs = Array.isArray(l.stickerLogs) ? [...l.stickerLogs] : [];
      merged.stampsUpdatedAt = lStampsAt;
      merged.lastStickerAction = 'remove';
    } else if (rRemovedNewer) {
      merged.stamps = r.stamps || 0;
      merged.stickerLogs = Array.isArray(r.stickerLogs) ? [...r.stickerLogs] : [];
      merged.stampsUpdatedAt = rStampsAt;
      merged.lastStickerAction = 'remove';
    } else {
      const logMap = new Map();
      const allLogs = [
        ...(Array.isArray(l.stickerLogs) ? l.stickerLogs : []),
        ...(Array.isArray(r.stickerLogs) ? r.stickerLogs : []),
      ];
      allLogs.forEach((item) => {
        if (!item || typeof item.num !== 'number') return;
        const prev = logMap.get(item.num);
        if (!prev || (item.updatedAt || 0) >= (prev.updatedAt || 0)) {
          logMap.set(item.num, { ...item });
        }
      });
      const mergedLogs = Array.from(logMap.values()).sort((a, b) => a.num - b.num);
      merged.stickerLogs = mergedLogs;
      merged.stamps = Math.min(50, Math.max(l.stamps || 0, r.stamps || 0, mergedLogs.length));
      merged.stampsUpdatedAt = Math.max(lStampsAt, rStampsAt);
      merged.lastStickerAction = lStampsAt >= rStampsAt ? (l.lastStickerAction || '') : (r.lastStickerAction || '');
    }

    // 2) 시험 응시권 (마지막으로 부여/사용/회수한 시각 우선)
    const lTickAt = l.ticketsUpdatedAt || 0;
    const rTickAt = r.ticketsUpdatedAt || 0;
    if (lTickAt > rTickAt) {
      merged.tickets = l.tickets || 0;
      merged.ticketsUpdatedAt = lTickAt;
    } else if (rTickAt > lTickAt) {
      merged.tickets = r.tickets || 0;
      merged.ticketsUpdatedAt = rTickAt;
    } else {
      merged.tickets = Math.max(l.tickets || 0, r.tickets || 0);
      merged.ticketsUpdatedAt = Math.max(lTickAt, rTickAt);
    }

    // 3) 기준 점수 (최근 수정 시각 우선)
    const lPassAt = l.passScoreUpdatedAt || 0;
    const rPassAt = r.passScoreUpdatedAt || 0;
    if (lPassAt > rPassAt && typeof l.passScore === 'number') {
      merged.passScore = l.passScore;
      merged.passScoreUpdatedAt = lPassAt;
    } else if (typeof r.passScore === 'number') {
      merged.passScore = r.passScore;
      merged.passScoreUpdatedAt = Math.max(lPassAt, rPassAt);
    }

    // 4) 부모님 도착 선물 알림 (가장 최근 발송 건 유지)
    const lGiftAt = l.lastParentGift?.at || 0;
    const rGiftAt = r.lastParentGift?.at || 0;
    merged.lastParentGift = lGiftAt > rGiftAt ? l.lastParentGift : (r.lastParentGift || l.lastParentGift || null);

    // 5) 시험 성적 & 모의고사 분석 기록 통합
    merged.history = mergeExamHistoryList(l.history, r.history, 30);
    merged.mockHistory = mergeExamHistoryList(l.mockHistory, r.mockHistory, 20);
    merged.totalAttempts = Math.max(l.totalAttempts || 0, r.totalAttempts || 0, merged.history.length);

    return merged;
  }

  // 날짜별 활동 로그 & 카드 앨범 체류 시간 스마트 병합
  function mergeActivityLogsSmart(localLogs, remoteLogs) {
    if (!localLogs && !remoteLogs) return undefined;
    const lMap = localLogs && typeof localLogs === 'object' ? localLogs : {};
    const rMap = remoteLogs && typeof remoteLogs === 'object' ? remoteLogs : {};
    const allDates = Array.from(new Set([...Object.keys(lMap), ...Object.keys(rMap)])).sort().slice(-60);
    const result = {};

    allDates.forEach((dKey) => {
      const lDay = lMap[dKey] || {};
      const rDay = rMap[dKey] || {};

      const evMap = new Map();
      [...(Array.isArray(rDay.events) ? rDay.events : []), ...(Array.isArray(lDay.events) ? lDay.events : [])].forEach((ev) => {
        if (!ev || typeof ev !== 'object') return;
        const k = `${ev.time || ''}|${ev.subject || ''}|${ev.title || ''}|${ev.solved || 0}|${ev.correct ?? ''}|${ev.score ?? ''}`;
        if (!evMap.has(k)) evMap.set(k, ev);
      });
      const events = Array.from(evMap.values())
        .sort((a, b) => String(b.time || '').localeCompare(String(a.time || '')))
        .slice(0, 80);

      const sesMap = new Map();
      [...(Array.isArray(rDay.albumSessions) ? rDay.albumSessions : []), ...(Array.isArray(lDay.albumSessions) ? lDay.albumSessions : [])].forEach((s) => {
        if (!s || typeof s !== 'object') return;
        const k = `${s.startTime || ''}|${s.endTime || ''}|${s.sec || 0}`;
        if (!sesMap.has(k)) sesMap.set(k, s);
      });
      const albumSessions = Array.from(sesMap.values())
        .sort((a, b) => String(b.startTime || '').localeCompare(String(a.startTime || '')))
        .slice(0, 40);

      const sumSessionsSec = albumSessions.reduce((acc, s) => acc + (Number(s.sec) || 0), 0);
      const albumSec = Math.max(Number(lDay.albumSec) || 0, Number(rDay.albumSec) || 0, sumSessionsSec);

      const vSesMap = new Map();
      [...(Array.isArray(rDay.vaultSessions) ? rDay.vaultSessions : []), ...(Array.isArray(lDay.vaultSessions) ? lDay.vaultSessions : [])].forEach((s) => {
        if (!s || typeof s !== 'object') return;
        const k = `${s.startTime || ''}|${s.endTime || ''}|${s.sec || 0}`;
        if (!vSesMap.has(k)) vSesMap.set(k, s);
      });
      const vaultSessions = Array.from(vSesMap.values())
        .sort((a, b) => String(b.startTime || '').localeCompare(String(a.startTime || '')))
        .slice(0, 40);

      const sumVaultSessionsSec = vaultSessions.reduce((acc, s) => acc + (Number(s.sec) || 0), 0);
      const vaultSec = Math.max(Number(lDay.vaultSec) || 0, Number(rDay.vaultSec) || 0, sumVaultSessionsSec);

      result[dKey] = { events, albumSec, albumSessions, vaultSec, vaultSessions };
    });

    return result;
  }

  // 카드 앨범 구경 시간 제한 설정 병합 (최신 설정 우선)
  function mergeAlbumLimitSmart(localLim, remoteLim) {
    if (!localLim && !remoteLim) return undefined;
    const lAt = localLim?.updatedAt || 0;
    const rAt = remoteLim?.updatedAt || 0;
    return lAt > rAt ? { ...localLim } : { ...(remoteLim || localLim) };
  }

  // 서진이 비밀 금고 스마트 병합 (읽고 없앤 쪽지 부활 방지 + PIN/최애 카드 최신 우선)
  function mergeSeojinVaultSmart(localV, remoteV) {
    if (!localV && !remoteV) return undefined;
    const l = localV && typeof localV === 'object' ? localV : {};
    const r = remoteV && typeof remoteV === 'object' ? remoteV : {};

    const readSet = new Set([
      ...(Array.isArray(l.readNoteIds) ? l.readNoteIds : []),
      ...(Array.isArray(r.readNoteIds) ? r.readNoteIds : []),
    ]);

    const noteMap = new Map();
    [...(Array.isArray(r.notes) ? r.notes : []), ...(Array.isArray(l.notes) ? l.notes : [])].forEach((n) => {
      if (!n || !n.id || readSet.has(n.id)) return;
      if (!noteMap.has(n.id)) noteMap.set(n.id, { ...n });
    });
    const notes = Array.from(noteMap.values())
      .sort((a, b) => (b.at || 0) - (a.at || 0))
      .slice(0, 50);

    const lPinAt = l.pinUpdatedAt || 0;
    const rPinAt = r.pinUpdatedAt || 0;
    const pin = lPinAt > rPinAt ? (l.pin || r.pin || '') : (r.pin || l.pin || '');

    const lFavAt = l.favUpdatedAt || 0;
    const rFavAt = r.favUpdatedAt || 0;
    const favoriteCardIds = lFavAt > rFavAt
      ? (Array.isArray(l.favoriteCardIds) ? [...l.favoriteCardIds] : [])
      : (Array.isArray(r.favoriteCardIds) ? [...r.favoriteCardIds] : (Array.isArray(l.favoriteCardIds) ? [...l.favoriteCardIds] : []));

    return {
      pin,
      pinUpdatedAt: Math.max(lPinAt, rPinAt),
      notes,
      readNoteIds: Array.from(readSet).slice(-200),
      favoriteCardIds,
      favUpdatedAt: Math.max(lFavAt, rFavAt),
    };
  }

  // 하루 5과목 라운드 한도 & 부모님 +1라운드 해제 스마트 병합
  function mergeDailyRoundLimitSmart(localDrl, remoteDrl) {
    if (!localDrl && !remoteDrl) return undefined;
    const l = localDrl && typeof localDrl === 'object' ? localDrl : null;
    const r = remoteDrl && typeof remoteDrl === 'object' ? remoteDrl : null;
    if (!l) return { ...r };
    if (!r) return { ...l };
    const lDate = String(l.date || '');
    const rDate = String(r.date || '');
    if (lDate > rDate) return { ...l };
    if (rDate > lDate) return { ...r };
    return {
      date: lDate || rDate,
      completed: Math.max(Number(l.completed) || 0, Number(r.completed) || 0),
      baseLimit: (l.updatedAt || 0) >= (r.updatedAt || 0) ? (Number(l.baseLimit) || 5) : (Number(r.baseLimit) || 5),
      extraToday: Math.max(Number(l.extraToday) || 0, Number(r.extraToday) || 0),
      updatedAt: Math.max(Number(l.updatedAt) || 0, Number(r.updatedAt) || 0),
    };
  }

  // 포켓몬 카드 진화권 · 에너지 · 진화 기록 스마트 병합
  function mergeCardEvoSmart(localEvo, remoteEvo) {
    if (!localEvo && !remoteEvo) return undefined;
    const l = localEvo && typeof localEvo === 'object' ? localEvo : {};
    const r = remoteEvo && typeof remoteEvo === 'object' ? remoteEvo : {};
    const preferLocal = (l.updatedAt || 0) >= (r.updatedAt || 0);
    const histMap = new Map();
    [...(Array.isArray(r.history) ? r.history : []), ...(Array.isArray(l.history) ? l.history : [])].forEach((h) => {
      if (!h || !h.at) return;
      histMap.set(`${h.at}_${h.toId || ''}`, h);
    });
    const history = Array.from(histMap.values()).sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, 30);
    return {
      tickets: preferLocal ? (Number(l.tickets) || 0) : (Number(r.tickets) || 0),
      progress: preferLocal ? (Number(l.progress) || 0) : (Number(r.progress) || 0),
      totalEvolved: Math.max(Number(l.totalEvolved) || 0, Number(r.totalEvolved) || 0, history.length),
      history,
      updatedAt: Math.max(Number(l.updatedAt) || 0, Number(r.updatedAt) || 0),
    };
  }

  function mergeStatesSmart(localState, remoteState, remoteUpdatedFallback, forcePreferRemote, localAlbum, remoteAlbum) {
    const l = localState && typeof localState === 'object' ? localState : {};
    const r = remoteState && typeof remoteState === 'object' ? remoteState : {};
    const localUpdated = l._updatedAt || 0;
    const remoteUpdated = r._updatedAt || remoteUpdatedFallback || 0;
    const localSolved = Number(l.totalSolved) || 0;
    const remoteSolved = Number(r.totalSolved) || 0;

    const localWeight = getStateProgressWeight(l, localAlbum);
    const remoteWeight = getStateProgressWeight(r, remoteAlbum);

    // 핵심 안전장치: 빈 데이터(weight === 0)가 실제 학습 기록(weight > 0)을 절대 덮어쓰지 못하도록 차단
    let preferRemoteBase;
    if (localWeight > 0 && remoteWeight === 0) {
      preferRemoteBase = false;
    } else if (localWeight === 0 && remoteWeight > 0) {
      preferRemoteBase = true;
    } else if (remoteSolved !== localSolved) {
      preferRemoteBase = remoteSolved > localSolved;
    } else {
      preferRemoteBase = Boolean(forcePreferRemote) || remoteUpdated >= localUpdated;
    }

    const initial = typeof createInitialState === 'function' ? createInitialState() : {};
    const nextState = preferRemoteBase
      ? { ...initial, ...l, ...r }
      : { ...initial, ...r, ...l };

    // 누적 수치 & 과목별 통계 스마트 병합 (어느 기기에서 풀었든 기록 유실 0%)
    nextState.totalSolved = Math.max(localSolved, remoteSolved);
    nextState.cycleRounds = Math.max(Number(l.cycleRounds) || 0, Number(r.cycleRounds) || 0);
    nextState.hanjaStats = mergeLeitnerStatsMap(l.hanjaStats, r.hanjaStats);
    nextState.englishStats = mergeLeitnerStatsMap(l.englishStats, r.englishStats);
    nextState.koreanStats = mergeLeitnerStatsMap(l.koreanStats, r.koreanStats);
    nextState.idiomStats = mergeLeitnerStatsMap(l.idiomStats, r.idiomStats);
    nextState.historyStats = mergeLeitnerStatsMap(l.historyStats, r.historyStats);
    nextState.flagStats = mergeLeitnerStatsMap(l.flagStats, r.flagStats);
    nextState.gugudanStats = mergeGugudanStatsSmart(l.gugudanStats, r.gugudanStats);
    nextState.dailyLog = mergeDailyLogSmart(l.dailyLog, r.dailyLog);
    nextState.dailyModulesByDate = mergeDailyModulesByDateSmart(l.dailyModulesByDate, r.dailyModulesByDate);

    // 오늘의 데일리 5종 완료 현황 병합 (같은 날짜면 완료한 과목 합집합)
    if (l.dailyModulesDone?.date && r.dailyModulesDone?.date && l.dailyModulesDone.date === r.dailyModulesDone.date) {
      const mergedDone = {};
      new Set([
        ...Object.keys(r.dailyModulesDone.done || {}),
        ...Object.keys(l.dailyModulesDone.done || {}),
      ]).forEach((k) => {
        if (r.dailyModulesDone.done?.[k] || l.dailyModulesDone.done?.[k]) mergedDone[k] = true;
      });
      nextState.dailyModulesDone = { date: l.dailyModulesDone.date, done: mergedDone };
    }

    if (String(l.dailyNewsCompletedDate || '') > String(nextState.dailyNewsCompletedDate || '')) {
      nextState.dailyNewsCompletedDate = l.dailyNewsCompletedDate;
    }
    if (String(r.dailyNewsCompletedDate || '') > String(nextState.dailyNewsCompletedDate || '')) {
      nextState.dailyNewsCompletedDate = r.dailyNewsCompletedDate;
    }

    // 업적 · 지난날 보상 · 데일리 연속 보상 수령 기록 양쪽 합집합 병합
    nextState.claimedAchievements = {
      ...(r.claimedAchievements && typeof r.claimedAchievements === 'object' ? r.claimedAchievements : {}),
      ...(l.claimedAchievements && typeof l.claimedAchievements === 'object' ? l.claimedAchievements : {}),
    };
    nextState.dailyMissedBonusClaimedDates = {
      ...(r.dailyMissedBonusClaimedDates && typeof r.dailyMissedBonusClaimedDates === 'object' ? r.dailyMissedBonusClaimedDates : {}),
      ...(l.dailyMissedBonusClaimedDates && typeof l.dailyMissedBonusClaimedDates === 'object' ? l.dailyMissedBonusClaimedDates : {}),
    };
    nextState.dailyStreakClaimed = {
      ...(r.dailyStreakClaimed && typeof r.dailyStreakClaimed === 'object' ? r.dailyStreakClaimed : {}),
      ...(l.dailyStreakClaimed && typeof l.dailyStreakClaimed === 'object' ? l.dailyStreakClaimed : {}),
    };

    // 핵심 공유 데이터 스마트 병합
    const mergedExam = mergeDailyExamSmart(l.dailyExam, r.dailyExam);
    if (mergedExam) nextState.dailyExam = mergedExam;

    const mergedLogs = mergeActivityLogsSmart(l.activityLogs, r.activityLogs);
    if (mergedLogs) nextState.activityLogs = mergedLogs;

    const mergedLimit = mergeAlbumLimitSmart(l.albumLimit, r.albumLimit);
    if (mergedLimit) nextState.albumLimit = mergedLimit;

    const mergedVault = mergeSeojinVaultSmart(l.seojinVault, r.seojinVault);
    if (mergedVault) nextState.seojinVault = mergedVault;

    const mergedRoundLim = mergeDailyRoundLimitSmart(l.dailyRoundLimit, r.dailyRoundLimit);
    if (mergedRoundLim) nextState.dailyRoundLimit = mergedRoundLim;

    const mergedEvo = mergeCardEvoSmart(l.cardEvo, r.cardEvo);
    if (mergedEvo) nextState.cardEvo = mergedEvo;

    nextState._updatedAt = Math.max(localUpdated, remoteUpdated);
    return nextState;
  }

  async function pullFromCloud(silent = false) {
    if (!isCloudConfigured() || isSyncing) return false;
    isSyncing = true;
    updateCloudStatusBadge('wait', '☁️ 클라우드 확인 중...');
    try {
      const endpoint = `${CLOUD_CONFIG.url.replace(/\/$/, '')}/rest/v1/seojin_sync?id=eq.${encodeURIComponent(CLOUD_CONFIG.profileId)}&select=*`;
      const res = await fetch(endpoint, { method: 'GET', headers: getHeaders() });
      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        throw new Error(`HTTP ${res.status} ${errText}`);
      }
      const rows = await res.json();
      if (!Array.isArray(rows) || rows.length === 0) {
        hasPulledOnce = true;
        updateCloudStatusBadge('wait', '☁️ 클라우드 데이터 없음 (올리기 필요)');
        if (!silent && typeof showToast === 'function') {
          showToast('ℹ️ 아직 클라우드에 저장된 데이터가 없어요. PC에서 [지금 올리기]를 먼저 눌러 주세요!', 'amber');
        }
        return false;
      }

      const remote = rows[0];
      const remoteState = remote.state_data || {};
      const remoteAlbum = remote.album_data || {};
      const remoteUpdatedFallback = new Date(remote.updated_at || 0).getTime() || 0;

      const localAlbum = typeof loadAlbum === 'function' ? loadAlbum() : {};
      const mergedAlbum = mergeAlbums(localAlbum, remoteAlbum);
      if (typeof ALBUM_STORAGE_KEY !== 'undefined') {
        localStorage.setItem(ALBUM_STORAGE_KEY, JSON.stringify(mergedAlbum));
      }

      let shouldPushBackMerged = false;
      if (typeof state === 'object' && state) {
        const remoteHashBefore = computeDataHash(remoteState, remoteAlbum);
        const nextState = mergeStatesSmart(state, remoteState, remoteUpdatedFallback, !silent, localAlbum, remoteAlbum);
        Object.assign(state, nextState);
        if (typeof STATE_STORAGE_KEY !== 'undefined') {
          localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(state));
        }
        const mergedHashAfter = computeDataHash(state, mergedAlbum);
        const mergedWeight = getStateProgressWeight(state, mergedAlbum);
        if (mergedWeight > 0 && mergedHashAfter !== remoteHashBefore) {
          shouldPushBackMerged = true;
        }
      }

      hasPulledOnce = true;
      lastSyncedHash = computeDataHash(typeof state !== 'undefined' ? state : {}, mergedAlbum);
      if (typeof updateSidebarUI === 'function') updateSidebarUI();
      if (typeof renderStage === 'function') renderStage();
      updateCloudStatusBadge('ok', '☁️ 클라우드 동기화 완료');
      if (!silent && typeof showToast === 'function') {
        showToast('☁️ 최신 학습 기록과 카드 앨범을 스마트 병합해 불러왔어요!', 'green');
      }

      try {
        window.dispatchEvent(new CustomEvent('seojin:cloud-synced', { detail: { silent } }));
      } catch {}

      if (shouldPushBackMerged) {
        setTimeout(() => pushToCloud(false), 1500);
      }
      return true;
    } catch (err) {
      console.warn('[CloudSync] 불러오기 실패:', err);
      updateCloudStatusBadge('err', `⚠️ 불러오기 오류 (${err.message || '연결 확인'})`);
      if (!silent && typeof showToast === 'function') {
        showToast(`⚠️ 클라우드 불러오기 실패: ${err.message || '연결 확인'}`, 'rose');
      }
      return false;
    } finally {
      isSyncing = false;
    }
  }

  async function executePush(force = false, allowEmpty = false) {
    if (!isCloudConfigured() || isSyncing) return false;
    const stateObj = typeof state !== 'undefined' ? state : {};
    const albumObj = typeof loadAlbum === 'function' ? loadAlbum() : {};
    const localWeight = getStateProgressWeight(stateObj, albumObj);

    // 안전장치 1: 빈 초기 상태로는 클라우드를 절대 덮어쓰지 못하도록 차단
    if (!allowEmpty && localWeight === 0) {
      if (force && typeof showToast === 'function') {
        showToast('🛡️ 현재 기기에 학습 기록이 없어 클라우드 덮어쓰기를 차단했어요. 먼저 [📥 불러오기]를 눌러 주세요!', 'amber');
      }
      return false;
    }

    // 안전장치 2: 최초 클라우드 불러오기(Pull)가 끝나기 전에는 자동 업로드 금지
    if (!force && !hasPulledOnce) {
      return false;
    }

    const curHash = computeDataHash(stateObj, albumObj);
    if (!force && curHash === lastSyncedHash) return true;

    isSyncing = true;
    updateCloudStatusBadge('wait', '☁️ 클라우드 저장 중...');
    try {
      const endpoint = `${CLOUD_CONFIG.url.replace(/\/$/, '')}/rest/v1/seojin_sync`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          id: CLOUD_CONFIG.profileId,
          state_data: stateObj,
          album_data: albumObj,
          updated_at: new Date().toISOString(),
        }),
      });
      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        throw new Error(`HTTP ${res.status} ${errText}`);
      }
      hasPulledOnce = true;
      lastSyncedHash = curHash;
      updateCloudStatusBadge('ok', '☁️ 클라우드 동기화 완료');
      if (force && typeof showToast === 'function') {
        showToast('☁️ 현재 진행상황을 클라우드에 저장했어요!', 'green');
      }
      return true;
    } catch (err) {
      console.warn('[CloudSync] 업로드 실패:', err);
      updateCloudStatusBadge('err', `⚠️ 동기화 오류 (${err.message || '연결 확인'})`);
      if (force && typeof showToast === 'function') {
        showToast(`⚠️ 클라우드 저장 실패: ${err.message || 'Supabase 테이블 확인 필요'}`, 'rose');
      }
      return false;
    } finally {
      isSyncing = false;
    }
  }

  function pushToCloud(force = false, allowEmpty = false) {
    if (!isCloudConfigured()) return;
    if (force) {
      clearTimeout(pushDebounceTimer);
      executePush(true, allowEmpty);
      return;
    }
    clearTimeout(pushDebounceTimer);
    pushDebounceTimer = setTimeout(() => executePush(false, allowEmpty), 1200);
  }

  function injectCloudSyncWidget() {
    if (document.getElementById('cloud-sync-widget')) return;
    const poolStatus = document.getElementById('sidebar-pool-status');
    const container = poolStatus ? poolStatus.closest('div')?.parentElement : null;
    if (!container) return;

    const box = document.createElement('div');
    box.id = 'cloud-sync-widget';
    box.className = 'mb-2 p-2 rounded-xl bg-skyNote-50/90 border border-skyNote-200';
    box.innerHTML = `
      <div class="flex items-center justify-between mb-1.5">
        <span id="cloud-sync-status-text" class="text-[11px] font-extrabold text-skyNote-600">☁️ 클라우드 연결 대기중...</span>
      </div>
      <div class="grid grid-cols-2 gap-1.5">
        <button type="button" onclick="window.CloudSync.push(true)"
          class="py-1 rounded-lg bg-skyNote-600 hover:bg-skyNote-700 text-white text-[11px] font-extrabold cursor-pointer transition">
          ☁️ 지금 올리기
        </button>
        <button type="button" onclick="window.CloudSync.pull(false)"
          class="py-1 rounded-lg bg-white hover:bg-skyNote-100 border border-skyNote-300 text-skyNote-700 text-[11px] font-extrabold cursor-pointer transition">
          📥 불러오기
        </button>
      </div>
    `;
    container.insertBefore(box, container.firstChild);
  }

  window.CloudSync = {
    isConfigured: isCloudConfigured,
    pull: pullFromCloud,
    push: pushToCloud,
    hasPulledOnce: () => hasPulledOnce,
  };

  window.addEventListener('load', () => {
    injectCloudSyncWidget();
    setTimeout(() => pullFromCloud(true), 200);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      pullFromCloud(true);
    }
  });
})();
