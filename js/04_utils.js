// 4. 유틸리티 · 토스트 · 모달
// [자동 분리] 이 파일은 순서가 중요합니다: HTML의 <script src> 순서를 바꾸지 마세요.
    /*************************************************************************
     * 4. 유틸리티 & 토스트 / 모달
     *************************************************************************/
    function shuffle(arr) {
      const copy = [...arr];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    }

    function shuffleChoices(choices, answerIdx) {
      const indexed = choices.map((text, idx) => ({ text, isAnswer: idx === answerIdx }));
      const shuffled = shuffle(indexed);
      return {
        choices: shuffled.map(x => x.text),
        answer: shuffled.findIndex(x => x.isAnswer),
      };
    }

    function pickDistractors(target, pool, count, keyFn) {
      const targetKey = keyFn(target);
      const sameGroup = [];
      const restGroup = [];
      for (const item of pool) {
        if (keyFn(item) === targetKey) continue;
        const matchCat = Boolean(target.cat && item.cat === target.cat);
        const matchHanja = Boolean(target.level && (item.level === target.level || (target.eum && item.eum === target.eum)));
        if (matchCat || matchHanja) sameGroup.push(item);
        else restGroup.push(item);
      }
      const ordered = [...shuffle(sameGroup), ...shuffle(restGroup)];
      const picked = [];
      const seen = new Set([targetKey]);
      for (const c of ordered) {
        const k = keyFn(c);
        if (!seen.has(k)) {
          seen.add(k);
          picked.push(c);
          if (picked.length === count) break;
        }
      }
      return picked;
    }

    function showToast(msg, color = 'sky') {
      const container = document.getElementById('toast-container');
      const palette = {
        sky: 'bg-skyNote-600 text-white',
        green: 'bg-emerald-600 text-white',
        amber: 'bg-amber-500 text-white',
        rose: 'bg-rose-600 text-white',
      };
      const el = document.createElement('div');
      el.className = `${palette[color] || palette.sky} px-5 py-3 rounded-2xl font-extrabold text-sm shadow-lg animate-pop`;
      el.textContent = msg;
      container.appendChild(el);
      setTimeout(() => {
        el.style.opacity = '0';
        el.style.transition = 'opacity 0.3s';
        setTimeout(() => el.remove(), 300);
      }, 2600);
    }

    function openModal(html) {
      const modal = document.getElementById('app-modal');
      const box = document.getElementById('app-modal-box');
      box.innerHTML = html;
      modal.classList.remove('hidden');
      modal.classList.add('flex');
    }

    function closeModal() {
      const modal = document.getElementById('app-modal');
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }

