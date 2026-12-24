(() => {
  "use strict";

  const STORAGE_KEY = "master-study-game-v1";
  const RANKS = ["新手学员", "知识学徒", "考点猎手", "通关达人", "申硕先锋"];
  const $ = selector => document.querySelector(selector);
  let state = { xp: 0, combo: 0, bestCombo: 0, answered: {}, bossWins: [] };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved) state = { ...state, ...saved, answered: saved.answered || {}, bossWins: saved.bossWins || [] };
  } catch {}

  let bossQuestions = [];
  let bossPosition = 0;
  let bossHealth = 0;
  let bossAnswered = false;

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
  }
  function level() { return Math.min(RANKS.length, Math.floor(state.xp / 100) + 1); }
  function subjectName() {
    try {
      const main = JSON.parse(localStorage.getItem("master-study-direct-v1"));
      return main?.subject === "english" ? "英语" : "工商管理";
    } catch { return "工商管理"; }
  }
  function currentSubject() { return subjectName() === "英语" ? "english" : "business"; }

  function createHud() {
    const header = $(".study-header");
    if (!header) return;
    const hud = document.createElement("section");
    hud.className = "game-hud";
    hud.innerHTML = `<div class="game-player"><span class="game-level" id="game-level">Lv.1</span><div><strong id="game-rank">新手学员</strong><div class="game-xp-track"><span id="game-xp-bar"></span></div><small id="game-xp-text">0 / 100 XP</small></div></div><div class="game-record"><span id="game-combo">连击 0</span><span id="game-best">最佳 0</span><button class="boss-button" id="start-boss">Boss挑战</button></div>`;
    header.insertAdjacentElement("afterend", hud);

    const dialog = document.createElement("dialog");
    dialog.className = "boss-dialog";
    dialog.id = "boss-dialog";
    dialog.innerHTML = `<div id="boss-content"></div>`;
    document.body.appendChild(dialog);
    $("#start-boss").addEventListener("click", startBoss);
    dialog.addEventListener("click", event => {
      if (event.target === dialog) dialog.close();
    });
    updateHud();
  }

  function updateHud() {
    const currentLevel = level();
    $("#game-level").textContent = `Lv.${currentLevel}`;
    $("#game-rank").textContent = RANKS[currentLevel - 1];
    $("#game-xp-text").textContent = `${state.xp % 100} / 100 XP`;
    $("#game-xp-bar").style.width = `${state.xp % 100}%`;
    $("#game-combo").textContent = `连击 ${state.combo}`;
    $("#game-best").textContent = `最佳 ${state.bestCombo}`;
  }

  function celebrate(correct) {
    const toast = document.createElement("div");
    toast.className = `game-toast ${correct ? "correct" : "gentle"}`;
    toast.textContent = correct ? (state.combo >= 3 ? `答对了，${state.combo}连击！` : "答对了，能量增加！") : "没关系，看会这题再继续。";
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 1700);
    if (!correct) return;
    const burst = document.createElement("div");
    burst.className = "star-burst";
    for (let index = 0; index < 7; index += 1) {
      const star = document.createElement("i");
      star.style.setProperty("--star-index", index);
      burst.appendChild(star);
    }
    document.body.appendChild(burst);
    setTimeout(() => burst.remove(), 750);
  }

  window.gameReward = function gameReward({ id, correct }) {
    if (correct) {
      if (!state.answered[id]) {
        state.answered[id] = true;
        state.xp += 10;
      }
      state.combo += 1;
      state.bestCombo = Math.max(state.bestCombo, state.combo);
    } else {
      state.combo = 0;
    }
    save();
    updateHud();
    celebrate(correct);
  };

  function allQuestions() {
    const subject = currentSubject();
    return (window.COURSE_DATA?.[subject]?.lessons || []).flatMap(lesson => lesson.steps.filter(step => step.type === "question").map(question => ({ ...question, lesson: lesson.title })));
  }

  function startBoss() {
    const questions = allQuestions();
    if (!questions.length) return;
    const unanswered = questions.filter(question => !state.answered[`${currentSubject()}:${question.id}`]);
    const pool = unanswered.length >= 5 ? unanswered : questions;
    bossQuestions = [...pool].sort(() => Math.random() - 0.5).slice(0, 5);
    bossPosition = 0;
    bossHealth = 0;
    bossAnswered = false;
    renderBossQuestion();
    $("#boss-dialog").showModal();
  }

  function renderBossQuestion() {
    const question = bossQuestions[bossPosition];
    bossAnswered = false;
    $("#boss-content").innerHTML = `<div class="boss-heading"><span>阶段 Boss</span><button class="boss-close" data-boss-close aria-label="关闭">×</button></div><div class="boss-health"><span>已获能量 ${bossHealth} / 5</span><div><i style="width:${bossHealth * 20}%"></i></div></div><p class="boss-lesson">${escapeHtml(question.lesson)}</p><p class="question-text">${escapeHtml(question.question)}</p><div class="options">${question.options.map((option, index) => `<button class="option-button" data-boss-option="${index}"><span class="option-letter">${"ABCD"[index]}</span><span>${escapeHtml(option)}</span></button>`).join("")}</div><div id="boss-feedback"></div>`;
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>'"]/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[char]));
  }

  function answerBoss(index) {
    if (bossAnswered) return;
    bossAnswered = true;
    const question = bossQuestions[bossPosition];
    const correct = index === question.answer;
    if (correct) bossHealth += 1;
    window.gameReward({ id: `${currentSubject()}:${question.id}`, correct });
    $("#boss-feedback").innerHTML = `<div class="feedback ${correct ? "correct" : "wrong"}"><strong>${correct ? "命中，能量 +1" : "这题没有命中，看完再继续"}</strong>${escapeHtml(question.explanation)}</div><button class="primary-action" id="boss-next">${bossPosition === 4 ? "查看战果" : "下一题"}</button>`;
  }

  function finishBoss() {
    const perfect = bossHealth === 5;
    const won = bossHealth >= 3;
    if (won) {
      state.xp += perfect ? 50 : 30;
      state.bossWins.push({ subject: currentSubject(), health: bossHealth, time: Date.now() });
    }
    save();
    updateHud();
    $("#boss-content").innerHTML = `<div class="completion"><div class="completion-mark">✓</div><h2>${perfect ? "完美通关" : won ? "成功通关" : "完成挑战"}</h2><p>本轮获得 ${bossHealth} / 5 点能量${won ? `，额外奖励 ${perfect ? 50 : 30} XP` : "。可以再挑战一次，没有失败惩罚"}。</p><button class="primary-action" id="boss-retry">再挑战一次</button><button class="secondary-action" id="boss-finish">回到学习</button></div>`;
    if (won) celebrate(true);
  }

  document.addEventListener("click", event => {
    const option = event.target.closest("[data-boss-option]");
    if (option) {
      answerBoss(Number(option.dataset.bossOption));
      return;
    }
    if (event.target.closest("#boss-next")) {
      if (bossPosition === 4) finishBoss();
      else {
        bossPosition += 1;
        renderBossQuestion();
      }
      return;
    }
    if (event.target.closest("#boss-retry")) {
      startBoss();
      return;
    }
    if (event.target.closest("#boss-finish") || event.target.closest("[data-boss-close]")) {
      $("#boss-dialog").close();
    }
  });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", createHud);
  else createHud();
})();
