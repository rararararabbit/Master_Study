(() => {
  "use strict";

  const DATA = window.COURSE_DATA;
  const STORAGE_KEY = "master-study-direct-v1";
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];

  function dateKey(date = new Date()) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  }
  function freshState() {
    return { subject: "business", startDate: dateKey(), sessions: {}, completed: { business: [], english: [] }, learnedSteps: { business: [], english: [] }, reviewStates: {} };
  }
  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (!saved || !DATA[saved.subject]) return freshState();
      return {
        ...freshState(),
        ...saved,
        sessions: saved.sessions || {},
        completed: { business: saved.completed?.business || [], english: saved.completed?.english || [] },
        learnedSteps: { business: saved.learnedSteps?.business || [], english: saved.learnedSteps?.english || [] },
        reviewStates: saved.reviewStates || {}
      };
    } catch {
      return freshState();
    }
  }

  let state = loadState();
  let libraryTab = "all";
  let activeView = "learn";

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
  }
  function subjectData() { return DATA[state.subject]; }
  function lessonIndex(session) { return subjectData().lessons.findIndex(lesson => lesson.id === session.lessonId); }
  function currentLesson() {
    const session = state.sessions[state.subject];
    return subjectData().lessons[lessonIndex(session)];
  }
  function allQuestions() {
    return subjectData().lessons.flatMap(lesson => lesson.steps.filter(step => step.type === "question"));
  }
  function questionById(id) { return allQuestions().find(question => question.id === id); }
  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>'"]/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[char]));
  }

  function switchAppView(view) {
    activeView = view;
    $$(".app-view").forEach(section => { section.hidden = section.id !== `view-${view}`; });
    $$("[data-app-view]").forEach(button => {
      const active = button.dataset.appView === view;
      button.classList.toggle("active", active);
      if (active) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    });
    if (view === "learn") render();
    if (view === "library") renderLibrary();
    if (view === "training" && window.renderTraining) window.renderTraining();
    if (view === "plan") renderPlan();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function startLesson(index) {
    const lessons = subjectData().lessons;
    const safeIndex = Math.max(0, Math.min(index, lessons.length - 1));
    const lesson = lessons[safeIndex];
    const lessonQuestionIds = new Set(lesson.steps.filter(step => step.type === "question").map(step => step.id));
    const reviewIds = Object.entries(state.reviewStates)
      .filter(([id, review]) => review.subject === state.subject && review.dueLesson <= safeIndex && !lessonQuestionIds.has(id))
      .sort((a, b) => a[1].dueLesson - b[1].dueLesson)
      .slice(0, 2)
      .map(([id]) => id);
    state.sessions[state.subject] = {
      lessonId: lesson.id,
      reviewIds,
      wrongReviewIds: [],
      position: 0,
      answers: {},
      completed: false
    };
    saveState();
    switchAppView("learn");
  }

  function sessionSteps(session) {
    const lesson = currentLesson();
    const dueSteps = session.reviewIds.map(id => ({ ...questionById(id), review: true })).filter(step => step.id);
    const wrongSteps = session.wrongReviewIds.map(id => ({ ...questionById(id), review: true, retry: true })).filter(step => step.id);
    return [...dueSteps, ...lesson.steps, ...wrongSteps];
  }

  function render() {
    const session = state.sessions[state.subject];
    if (!session) {
      const completed = state.completed[state.subject];
      const firstIncomplete = subjectData().lessons.findIndex(lesson => !completed.includes(lesson.id));
      startLesson(firstIncomplete < 0 ? 0 : firstIncomplete);
      return;
    }
    const lesson = currentLesson();
    const lessons = subjectData().lessons;
    const index = lessonIndex(session);
    const steps = sessionSteps(session);
    if (session.position > steps.length) session.position = steps.length;

    $$(".subject-button").forEach(button => {
      const active = button.dataset.subject === state.subject;
      button.classList.toggle("active", active);
      button.setAttribute("aria-selected", String(active));
    });
    const select = $("#lesson-select");
    select.innerHTML = lessons.map((item, itemIndex) => `<option value="${itemIndex}" label="${state.completed[state.subject].includes(item.id) ? "✓ " : ""}第${itemIndex + 1}课 ${escapeHtml(item.title)}" ${itemIndex === index ? "selected" : ""}>${state.completed[state.subject].includes(item.id) ? "✓ " : ""}第${itemIndex + 1}课 ${escapeHtml(item.title)}</option>`).join("");
    select.value = String(index);
    $("#lesson-position").textContent = `第${index + 1} / ${lessons.length}课`;
    $("#lesson-title").textContent = lesson.title;
    $("#step-position").textContent = session.position >= steps.length ? "完成" : `${session.position + 1} / ${steps.length}`;
    $("#lesson-progress-bar").value = Math.min(1, session.position / steps.length);
    $("#previous-step").disabled = session.position === 0;

    if (session.position >= steps.length) {
      renderCompletion(steps);
      return;
    }
    const step = steps[session.position];
    if (step.type === "learn") renderLearn(step);
    else renderQuestion(step, session.position);
  }

  function renderLearn(step) {
    const exam = step.exam;
    const showPlain = exam.answer !== step.text;
    $("#step-card").innerHTML = `<span class="step-label">学一点</span>
      <h2>${escapeHtml(step.title)}</h2>
      <div class="exam-block">
        <span class="exam-label">${escapeHtml(exam.label)}</span>
        <p class="exam-answer">${escapeHtml(exam.answer)}</p>
        <strong class="keyword-title">必须写出的关键词</strong>
        <div class="keyword-list">${exam.keywords.map(keyword => `<span>${escapeHtml(keyword)}</span>`).join("")}</div>
      </div>
      ${showPlain ? `<div class="plain-section"><h3>通俗理解</h3><p>${escapeHtml(step.text)}</p></div>` : ""}
      <div class="answer-points"><strong>${escapeHtml(exam.pointsLabel || "相关答题要点")}</strong><ul class="point-list">${step.points.map(point => `<li>${escapeHtml(point)}</li>`).join("")}</ul></div>
      <div class="example-box"><strong>帮助理解（不是规范答案）</strong>${escapeHtml(step.example)}</div>
      <button class="primary-action" id="next-step">记住考试答案，做一题</button>`;
    $("#next-step").addEventListener("click", nextStep);
  }

  function renderQuestion(step, position) {
    const session = state.sessions[state.subject];
    const stepKey = `${step.review ? "review" : "new"}-${step.id}-${position}`;
    const answer = session.answers[stepKey];
    const letters = ["A", "B", "C", "D"];
    $("#step-card").innerHTML = `<span class="step-label">${step.retry ? "本课错题再练" : step.review ? "复习一下" : "马上做一题"}</span>
      ${step.review ? `<div class="review-banner">这道题之前见过，再答一次就能加强记忆。</div>` : ""}
      <p class="question-text">${escapeHtml(step.question)}</p>
      <div class="options">${step.options.map((option, index) => {
        let className = "option-button";
        if (answer && index === step.answer) className += " correct";
        if (answer && index === answer.selected && index !== step.answer) className += " wrong";
        return `<button class="${className}" data-option="${index}" ${answer ? "disabled" : ""}><span class="option-letter">${letters[index]}</span><span>${escapeHtml(option)}</span></button>`;
      }).join("")}</div>
      <div id="question-feedback">${answer ? feedbackHtml(step, answer.selected) : ""}</div>
      <div class="answer-actions">
        ${answer ? `<button class="primary-action" id="next-step">${session.position === sessionSteps(session).length - 1 ? "完成本课" : "继续"}</button>` : `<button class="skip-button" id="show-answer">不会，看解析</button>`}
      </div>`;
    $$("[data-option]").forEach(button => button.addEventListener("click", () => answerQuestion(step, stepKey, Number(button.dataset.option))));
    if (answer) $("#next-step").addEventListener("click", nextStep);
    else $("#show-answer").addEventListener("click", () => answerQuestion(step, stepKey, -1));
  }

  function feedbackHtml(step, selected) {
    const correct = selected === step.answer;
    return `<div class="feedback ${correct ? "correct" : "wrong"}"><strong>${correct ? "答对了" : "这题再记一下"}</strong>${escapeHtml(step.explanation)}</div>`;
  }

  function answerQuestion(step, stepKey, selected) {
    const session = state.sessions[state.subject];
    if (session.answers[stepKey]) return;
    const index = lessonIndex(session);
    const correct = selected === step.answer;
    session.answers[stepKey] = { selected, correct };
    state.reviewStates[step.id] = {
      subject: state.subject,
      dueLesson: index + (correct ? 3 : 1)
    };
    if (!correct && !step.review && !session.wrongReviewIds.includes(step.id)) {
      session.wrongReviewIds.push(step.id);
    }
    saveState();
    if (window.gameReward) window.gameReward({ id: `${state.subject}:${step.id}`, correct });
    render();
  }

  function markLearned(step) {
    if (step.type !== "learn") return;
    const key = `${currentLesson().id}:${currentLesson().steps.indexOf(step)}`;
    if (!state.learnedSteps[state.subject].includes(key)) {
      state.learnedSteps[state.subject].push(key);
    }
  }

  function nextStep() {
    const session = state.sessions[state.subject];
    markLearned(sessionSteps(session)[session.position]);
    session.position += 1;
    saveState();
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderCompletion(steps) {
    const session = state.sessions[state.subject];
    const lesson = currentLesson();
    const index = lessonIndex(session);
    if (!state.completed[state.subject].includes(lesson.id)) {
      state.completed[state.subject].push(lesson.id);
      saveState();
    }
    const answered = Object.values(session.answers);
    const correct = answered.filter(answer => answer.correct).length;
    const last = index === subjectData().lessons.length - 1;
    $("#step-card").innerHTML = `<div class="completion"><div class="completion-mark">✓</div><h2>本课完成</h2><p>本次答对 ${correct} / ${answered.length} 题。做错的题还会在后续课程中出现。</p><button class="primary-action" id="next-lesson">${last ? "回到第1课复习" : "继续下一课"}</button></div>`;
    $("#next-lesson").addEventListener("click", () => startLesson(last ? 0 : index + 1));
    $("#step-position").textContent = "完成";
    $("#lesson-progress-bar").value = 1;
  }

  function knowledgeGroups(filter = libraryTab) {
    const currentSession = state.sessions[state.subject];
    return subjectData().lessons.map((lesson, index) => {
      const complete = state.completed[state.subject].includes(lesson.id);
      const isCurrent = currentSession?.lessonId === lesson.id;
      const basePosition = isCurrent ? Math.max(0, currentSession.position - currentSession.reviewIds.length) : 0;
      const allSteps = lesson.steps.filter(step => step.type === "learn").map(step => {
        const stepIndex = lesson.steps.indexOf(step);
        const learned = complete || state.learnedSteps[state.subject].includes(`${lesson.id}:${stepIndex}`) || (isCurrent && stepIndex < basePosition);
        return { ...step, learned };
      });
      const steps = filter === "all" ? allSteps : allSteps.filter(step => step.learned === (filter === "learned"));
      return { lesson, index, steps, complete };
    }).filter(group => group.steps.length);
  }

  function renderLibrary() {
    const lessons = subjectData().lessons;
    const completed = state.completed[state.subject];
    const allGroups = knowledgeGroups("all");
    const learnedCount = allGroups.reduce((sum, group) => sum + group.steps.filter(step => step.learned).length, 0);
    const totalCount = allGroups.reduce((sum, group) => sum + group.steps.length, 0);
    const groups = knowledgeGroups();
    $("#library-title").textContent = `${subjectData().name} · 全部课程`;
    $("#library-summary").textContent = `共${lessons.length}课、${totalCount}个知识点；已学完${completed.length}课，已接触${learnedCount}个知识点`;
    $$("[data-library-tab]").forEach(button => {
      const active = button.dataset.libraryTab === libraryTab;
      button.classList.toggle("active", active);
      button.setAttribute("aria-selected", String(active));
    });

    $("#library-content").innerHTML = groups.length ? groups.map(group => {
      const { lesson, index, steps, complete } = group;
      const current = state.sessions[state.subject]?.lessonId === lesson.id && !complete;
      const learnCount = lesson.steps.filter(step => step.type === "learn").length;
      const questionCount = lesson.steps.filter(step => step.type === "question").length;
      const status = complete ? "已完成" : current ? "学习中" : "未开始";
      return `<details class="course-details" ${current ? "open" : ""}><summary><span class="course-number">${String(index + 1).padStart(2, "0")}</span><span class="course-summary-text"><strong>${escapeHtml(lesson.title)}</strong><small>${learnCount}个知识点 · ${questionCount}道题 · ${status}</small></span><span class="course-status ${complete ? "done" : current ? "current" : ""}">${status}</span></summary><div class="course-body">${steps.map(step => `<article class="learned-item"><div class="knowledge-heading"><h4>${escapeHtml(step.title)} · ${escapeHtml(step.exam.label)}</h4><span class="knowledge-state ${step.learned ? "learned" : ""}">${step.learned ? "已学" : "未学"}</span></div><p>${escapeHtml(step.exam.answer)}</p><div class="learned-keywords">关键词：${step.exam.keywords.map(escapeHtml).join(" / ")}</div></article>`).join("")}<button class="plan-link" data-course-start="${index}">${complete ? "重新学习本课" : "学习本课"}</button></div></details>`;
    }).join("") : `<div class="empty-learned">${libraryTab === "learned" ? "还没有已学知识。" : "所有知识都已接触过。"}</div>`;
  }

  function dateFromKey(key) {
    const [year, month, day] = key.split("-").map(Number);
    return new Date(year, month - 1, day, 12);
  }
  function addDays(key, amount) {
    const date = dateFromKey(key);
    date.setDate(date.getDate() + amount);
    return dateKey(date);
  }
  function shortDate(key) {
    const date = dateFromKey(key);
    return `${date.getMonth() + 1}月${date.getDate()}日`;
  }
  function currentPlanWeek() {
    const difference = Math.round((dateFromKey(dateKey()) - dateFromKey(state.startDate)) / 86400000);
    return Math.max(0, Math.min(19, Math.floor(difference / 7)));
  }
  function weekSchedule() {
    const businessNew = [[0, 1, 2], [3, 4, 5], [6, 7], [8, 9, 10], [11, 12], [13, 14, 15], [16, 17], [18, 19]];
    const reviewGroups = [[0, 4], [5, 9], [10, 14], [15, 19]];
    return Array.from({ length: 20 }, (_, week) => {
      const number = week + 1;
      if (week < 8) {
        return { phase: "8周速学", businessIndexes: businessNew[week], englishIndexes: [week], business: businessNew[week].map(index => `第${index + 1}课`).join("、"), english: `第${week + 1}课` };
      }
      if (week < 12) {
        const [start, end] = reviewGroups[week - 8];
        return { phase: "二轮回忆", businessIndexes: [start], englishIndexes: [(week - 8) * 2], business: `复习第${start + 1}—${end + 1}课：框架、名词解释与错题`, english: `复习第${(week - 8) * 2 + 1}—${(week - 8) * 2 + 2}课` };
      }
      if (week < 16) {
        const [start, end] = reviewGroups[week - 12];
        return { phase: "三轮真题", businessIndexes: [start], englishIndexes: [], business: `第${start + 1}—${end + 1}课真题与主观题输出`, english: ["样卷一与错题", "样卷二与错题", "样卷三与错题", "三套样卷错题回炉"][week - 12] };
      }
      const business = ["薄弱章节补修", "150分钟工商整卷模拟一", "高频错题与输出", "150分钟工商整卷模拟二"][week - 16];
      const english = ["150分钟英语整卷模拟一", "最弱题型补修", "150分钟英语整卷模拟二", "轻复习与考试节奏"][week - 16];
      return { phase: "模拟冲刺", businessIndexes: [], englishIndexes: [], business, english };
    });
  }

  function renderPlan() {
    const current = currentPlanWeek();
    const schedule = weekSchedule();
    $("#plan-summary").textContent = `${shortDate(state.startDate)}开始 · 当前第${current + 1}周 · 共20周`;
    $("#plan-content").innerHTML = schedule.map((week, index) => {
      const start = addDays(state.startDate, index * 7);
      const end = addDays(start, 6);
      const status = index === current ? "本周" : index < current ? "已到期" : "后续";
      return `<details class="plan-week ${index === current ? "current" : ""}" ${index === current ? "open" : ""}><summary><span class="plan-week-number">第${index + 1}周</span><span class="plan-week-title"><strong>${escapeHtml(week.phase)}</strong><small>${shortDate(start)}—${shortDate(end)}</small></span><span class="plan-status">${status}</span></summary><div class="plan-week-body"><div class="plan-subject"><strong>工商管理</strong><p>${escapeHtml(week.business)}</p>${week.businessIndexes.length ? `<button class="plan-link" data-plan-subject="business" data-plan-lesson="${week.businessIndexes[0]}">查看对应课程</button>` : ""}</div><div class="plan-subject"><strong>英语</strong><p>${escapeHtml(week.english)}</p>${week.englishIndexes.length ? `<button class="plan-link" data-plan-subject="english" data-plan-lesson="${week.englishIndexes[0]}">查看对应课程</button>` : ""}</div></div></details>`;
    }).join("");
  }

  $$(".subject-button").forEach(button => button.addEventListener("click", () => {
    state.subject = button.dataset.subject;
    saveState();
    render();
    if (activeView === "library") renderLibrary();
    if (activeView === "plan") renderPlan();
  }));
  $$("[data-app-view]").forEach(button => button.addEventListener("click", () => switchAppView(button.dataset.appView)));
  $$("[data-library-tab]").forEach(button => button.addEventListener("click", () => {
    libraryTab = button.dataset.libraryTab;
    renderLibrary();
  }));
  $("#library-content").addEventListener("click", event => {
    const course = event.target.closest("[data-course-start]");
    if (course) startLesson(Number(course.dataset.courseStart));
  });
  $("#plan-content").addEventListener("click", event => {
    const button = event.target.closest("[data-plan-lesson]");
    if (!button) return;
    state.subject = button.dataset.planSubject;
    saveState();
    startLesson(Number(button.dataset.planLesson));
  });
  $("#lesson-select").addEventListener("change", event => startLesson(Number(event.target.value)));
  $("#previous-step").addEventListener("click", () => {
    const session = state.sessions[state.subject];
    if (!session || session.position === 0) return;
    session.position -= 1;
    saveState();
    render();
  });

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
  }
  render();
})();
