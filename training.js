(() => {
  "use strict";

  const BUSINESS = window.BUSINESS_FULL;
  const ENGLISH = window.ENGLISH_FULL;
  const STORAGE_KEY = "master-study-training-v1";
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  let mode = "business";
  let businessView = "knowledge";
  let chapterIndex = 0;
  let objectiveIndex = 0;
  let subjectiveIndex = 0;
  let sampleIndex = 0;
  let samplePart = "all";
  let sampleQuestionIndex = 0;
  let vocabularyType = "vocabulary";
  let vocabularyOrder = "priority";
  let vocabularyIndex = 0;
  let writingView = "business";

  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; } catch { saved = {}; }
  const trainingState = {
    answers: saved.answers || {},
    texts: saved.texts || {},
    vocabularyKnown: saved.vocabularyKnown || {}
  };
  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(trainingState)); } catch {}
  }
  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>'"]/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[char]));
  }
  function normalize(value) { return String(value || "").toLowerCase().replace(/[\s。，,．.；;：:（）()“”"']/g, ""); }
  function setSelectValue(selector, value) {
    const element = $(selector);
    if (element) element.value = value;
  }
  function optionLetters(index) { return ["A", "B", "C", "D"][index]; }
  function countLabel(element, label) { element.innerHTML = `<span class="training-count">${escapeHtml(label)}</span>`; }

  window.renderTraining = function renderTraining() {
    $$("[data-training-mode]").forEach(button => button.classList.toggle("active", button.dataset.trainingMode === mode));
    if (mode === "business") renderBusiness();
    if (mode === "samples") renderSamples();
    if (mode === "vocabulary") renderVocabulary();
    if (mode === "writing") renderWriting();
  };

  function renderBusiness() {
    const chapter = BUSINESS.chapters[chapterIndex];
    const objectives = BUSINESS.objectives.filter(question => question.chapter === chapter.title);
    const subjects = BUSINESS.subjects.filter(question => question.chapter === chapter.title);
    $("#training-title").textContent = "工商章节训练";
    $("#training-summary").textContent = `共36章、${BUSINESS.objectives.length}道客观题、${BUSINESS.subjects.length}道主观题`;
    const objective = objectives[Math.min(objectiveIndex, Math.max(0, objectives.length - 1))];
    const subjective = subjects[Math.min(subjectiveIndex, Math.max(0, subjects.length - 1))];
    $("#training-content").innerHTML = `<div class="training-toolbar"><select id="chapter-select" aria-label="选择章节">${BUSINESS.chapters.map((item, index) => `<option value="${index}" ${index === chapterIndex ? "selected" : ""}>第${index + 1}章 ${escapeHtml(item.title)}</option>`).join("")}</select><span>${escapeHtml(chapter.module)}</span></div>
      <div class="training-subtabs">${[["knowledge", "章节知识"], ["objective", `选择题 ${objectives.length}`], ["subjective", `主观题 ${subjects.length}`]].map(([value, label]) => `<button class="${businessView === value ? "active" : ""}" data-business-view="${value}">${label}</button>`).join("")}</div>
      <div id="business-body"></div>`;
    setSelectValue("#chapter-select", String(chapterIndex));

    if (businessView === "knowledge") {
      $("#business-body").innerHTML = `<div class="training-count">本章${chapter.knowledge.length}个考点</div>${chapter.knowledge.map((item, index) => `<details class="course-details"><summary><span class="course-number">${String(index + 1).padStart(2, "0")}</span><span class="course-summary-text"><strong>${escapeHtml(item.title)}</strong><small>${item.keywords.map(escapeHtml).join(" / ")}</small></span></summary><div class="course-body"><article class="learned-item"><p>${escapeHtml(item.answer)}</p></article></div></details>`).join("")}<details class="raw-chapter"><summary>查看本章完整内容</summary><pre>${escapeHtml(chapter.rawText)}</pre></details>`;
      return;
    }
    if (businessView === "objective") {
      if (!objective) {
        $("#business-body").innerHTML = `<div class="empty-learned">本章选择题已整理到其他章节训练中。</div>`;
        return;
      }
      $("#business-body").innerHTML = questionCard(objective, "business", objectiveIndex, objectives.length);
      return;
    }
    if (!subjective) {
      $("#business-body").innerHTML = `<div class="empty-learned">本章没有单独的主观题，请切换其他章节。</div>`;
      return;
    }
    $("#business-body").innerHTML = subjectiveCard(subjective, subjectiveIndex, subjects.length);
  }

  function questionCard(question, prefix, index, total) {
    const answer = trainingState.answers[question.id];
    return `<div class="training-question"><div class="training-count">${prefix === "business" ? escapeHtml(question.chapter) : escapeHtml(question.questionPart || "样卷")} · 第${index + 1} / ${total}题</div><p class="question-text">${escapeHtml(question.question)}</p><div class="options">${question.options.map((option, optionIndex) => {
      let className = "option-button";
      if (answer && optionIndex === question.answer) className += " correct";
      if (answer && optionIndex === answer.selected && optionIndex !== question.answer) className += " wrong";
      return `<button class="${className}" data-choice-prefix="${prefix}" data-choice-id="${question.id}" data-option="${optionIndex}" ${answer ? "disabled" : ""}><span class="option-letter">${optionLetters(optionIndex)}</span><span>${escapeHtml(option)}</span></button>`;
    }).join("")}</div>${answer ? `<div class="feedback ${answer.correct ? "correct" : "wrong"}"><strong>${answer.correct ? "答对了" : "这题再记一下"}</strong>${escapeHtml(question.explanation)}</div><button class="primary-action" data-next-question="${prefix}">下一题</button>` : ""}</div>`;
  }

  function subjectiveCard(question, index, total) {
    const checked = trainingState.answers[question.id];
    const text = trainingState.texts[question.id] || "";
    return `<div class="training-question"><div class="training-count">主观题 · 第${index + 1} / ${total}题</div><p class="question-text">${escapeHtml(question.question)}</p><md-outlined-text-field type="textarea" class="training-textarea" id="subjective-input" rows="7" placeholder="先自己写出答案，再检查得分点" value="${escapeHtml(text)}"></md-outlined-text-field><button class="primary-action" id="check-subjective" data-subjective-id="${question.id}">检查得分点</button><div id="subjective-result">${checked ? subjectiveResult(question, text) : ""}</div></div>`;
  }

  function subjectiveResult(question, text) {
    const input = normalize(text);
    const matched = question.keywords.filter(keyword => input.includes(normalize(keyword)));
    const missing = question.keywords.filter(keyword => !input.includes(normalize(keyword)));
    return `<div class="keyword-result"><strong>已覆盖 ${matched.length} / ${question.keywords.length} 个得分关键词</strong>${matched.length ? `<p>已写出：${matched.map(escapeHtml).join("、")}</p>` : ""}${missing.length ? `<p>需要补充：${missing.map(escapeHtml).join("、")}</p>` : ""}<details class="model-answer"><summary>对照完整答案</summary><p>${escapeHtml(question.answer)}</p></details></div>`;
  }

  function currentSampleQuestions() {
    const sample = ENGLISH.samples[sampleIndex];
    return sample.questions.filter(question => {
      if (samplePart === "all") return true;
      if (samplePart === "oral") return question.number <= 10;
      if (samplePart === "vocabulary") return question.number >= 11 && question.number <= 20;
      if (samplePart === "reading") return question.number >= 21 && question.number <= 45;
      if (samplePart === "cloze") return question.number >= 46 && question.number <= 55;
      return question.number >= 56;
    }).map(question => ({ ...question, questionPart: sample.title }));
  }

  function renderSamples() {
    const sample = ENGLISH.samples[sampleIndex];
    const questions = currentSampleQuestions();
    const question = questions[Math.min(sampleQuestionIndex, questions.length - 1)];
    $("#training-title").textContent = "英语样卷训练";
    $("#training-summary").textContent = `3套样卷，共225题；每套均含翻译与写作`;
    $("#training-content").innerHTML = `<div class="training-toolbar"><select id="sample-select" aria-label="选择样卷">${ENGLISH.samples.map((item, index) => `<option value="${index}" ${index === sampleIndex ? "selected" : ""}>${escapeHtml(item.title)}</option>`).join("")}</select><select id="sample-part" aria-label="选择题型">${[["all", "全部题型"], ["oral", "口语交际"], ["vocabulary", "词汇"], ["reading", "阅读理解"], ["cloze", "完形填空"], ["completion", "短文完成"]].map(([value, label]) => `<option value="${value}" ${value === samplePart ? "selected" : ""}>${label}</option>`).join("")}</select></div><div id="sample-body"></div><div class="recent-papers"><strong>近年真题整卷</strong><a href="https://tk.100xuexi.com/DigitalLibrary/show.aspx?id=3581" target="_blank" rel="noopener">英语真题</a><a href="https://szw.100xuexi.com/Tk/4995.html" target="_blank" rel="noopener">工商真题</a></div>`;
    setSelectValue("#sample-select", String(sampleIndex));
    setSelectValue("#sample-part", samplePart);
    if (question.type === "choice") {
      $("#sample-body").innerHTML = questionCard(question, "sample", sampleQuestionIndex, questions.length);
    } else {
      const checked = trainingState.answers[question.id];
      const text = trainingState.texts[question.id] || "";
      $("#sample-body").innerHTML = `<div class="training-question"><div class="training-count">${escapeHtml(sample.title)} · 第${sampleQuestionIndex + 1} / ${questions.length}题</div><p class="question-text">${escapeHtml(question.question)}</p><input class="text-answer" id="sample-text-answer" value="${escapeHtml(text)}" placeholder="写出答案"><button class="primary-action" id="check-sample-text" data-sample-text-id="${question.id}">检查答案</button>${checked ? `<div class="feedback ${checked.correct ? "correct" : "wrong"}"><strong>${checked.correct ? "答对了" : "对照答案"}</strong>${escapeHtml(question.explanation)}</div><button class="primary-action" data-next-question="sample">下一题</button>` : ""}</div>`;
    }
  }

  function vocabularyItems() {
    let items = ENGLISH[vocabularyType];
    if (vocabularyOrder === "unlearned") items = items.filter(item => !trainingState.vocabularyKnown[`${item.kind}:${item.term}`]);
    return items;
  }

  function renderVocabulary() {
    const items = vocabularyItems();
    const item = items[Math.min(vocabularyIndex, Math.max(0, items.length - 1))];
    $("#training-title").textContent = "词汇与词组";
    $("#training-summary").textContent = `当前列表${items.length}个条目；另有单词${ENGLISH.vocabulary.length}个、词组${ENGLISH.phrases.length}个及大纲附录内容`;
    $("#training-content").innerHTML = `<div class="training-toolbar"><select id="vocabulary-type"><option value="vocabulary" ${vocabularyType === "vocabulary" ? "selected" : ""}>单词</option><option value="phrases" ${vocabularyType === "phrases" ? "selected" : ""}>词组</option><option value="irregular" ${vocabularyType === "irregular" ? "selected" : ""}>不规则动词</option><option value="affixes" ${vocabularyType === "affixes" ? "selected" : ""}>常用词缀</option><option value="abbreviations" ${vocabularyType === "abbreviations" ? "selected" : ""}>常用缩略语</option><option value="countries" ${vocabularyType === "countries" ? "selected" : ""}>国家与城市</option></select><select id="vocabulary-order"><option value="priority" ${vocabularyOrder === "priority" ? "selected" : ""}>样卷高频优先</option><option value="all" ${vocabularyOrder === "all" ? "selected" : ""}>完整顺序</option><option value="unlearned" ${vocabularyOrder === "unlearned" ? "selected" : ""}>只看未掌握</option></select></div><div id="vocabulary-body"></div>`;
    if (!item) {
      setSelectValue("#vocabulary-type", vocabularyType);
      setSelectValue("#vocabulary-order", vocabularyOrder);
      $("#vocabulary-body").innerHTML = `<div class="empty-learned">这一组已经全部标记为掌握。</div>`;
      return;
    }
    const key = `${item.kind}:${item.term}`;
    setSelectValue("#vocabulary-type", vocabularyType);
    setSelectValue("#vocabulary-order", vocabularyOrder);
    $("#vocabulary-body").innerHTML = `<div class="vocab-card"><div class="training-count">第${vocabularyIndex + 1} / ${items.length}个 ${item.priority ? "· 样卷出现" : ""}</div><h2>${escapeHtml(item.term)}</h2><div id="vocab-meaning" class="vocab-meaning" hidden>${escapeHtml(item.meaning)}</div><button class="secondary-action" id="show-vocab">显示释义</button><div class="vocab-actions"><button data-vocab-rating="known">认识</button><button data-vocab-rating="unknown">还不熟</button></div></div><details class="raw-chapter"><summary>查看完整词表内容</summary><pre>${escapeHtml(ENGLISH.appendixText)}</pre></details>`;
  }

  function renderWriting() {
    $("#training-title").textContent = "主观表达与写作";
    $("#training-summary").textContent = `工商主观题${BUSINESS.subjects.length}道，英语翻译与写作各3篇`;
    $("#training-content").innerHTML = `<div class="training-subtabs">${[["business", "工商主观题"], ["translation", "英译汉"], ["englishWriting", "英语写作"]].map(([value, label]) => `<button class="${writingView === value ? "active" : ""}" data-writing-view="${value}">${label}</button>`).join("")}</div><div id="writing-body"></div>`;
    if (writingView === "business") {
      const question = BUSINESS.subjects[subjectiveIndex];
      $("#writing-body").innerHTML = subjectiveCard(question, subjectiveIndex, BUSINESS.subjects.length);
      return;
    }
    const sample = ENGLISH.samples[sampleIndex];
    const task = writingView === "translation" ? sample.translation : sample.writing;
    const id = `${sample.id}-${writingView}`;
    const answer = trainingState.answers[id];
    const text = trainingState.texts[id] || "";
    $("#writing-body").innerHTML = `<div class="training-toolbar"><select id="writing-sample-select">${ENGLISH.samples.map((item, index) => `<option value="${index}" ${index === sampleIndex ? "selected" : ""}>${escapeHtml(item.title)}</option>`).join("")}</select></div><div class="training-question"><div class="training-count">${writingView === "translation" ? "英译汉" : "不少于150词"}</div><pre class="writing-prompt">${escapeHtml(task.prompt)}</pre><md-outlined-text-field type="textarea" class="training-textarea" id="english-writing-input" rows="10" placeholder="在这里完成作答" value="${escapeHtml(text)}"></md-outlined-text-field><div class="writing-stats" id="writing-stats"></div><button class="primary-action" id="check-english-writing" data-writing-id="${id}">对照参考答案</button>${answer ? `<details class="model-answer" open><summary>参考答案</summary><pre>${escapeHtml(task.answer)}</pre></details>` : ""}</div>`;
    setSelectValue("#writing-sample-select", String(sampleIndex));
    updateWritingStats(text);
  }

  function updateWritingStats(text) {
    const stats = $("#writing-stats");
    if (!stats) return;
    if (writingView !== "englishWriting") {
      stats.textContent = "";
      return;
    }
    const count = String(text).match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g)?.length || 0;
    stats.textContent = `当前约 ${count} 词${count >= 150 ? "，已达到篇幅要求" : "，目标不少于150词"}`;
  }

  $("#training-tabs").addEventListener("click", event => {
    const button = event.target.closest("[data-training-mode]");
    if (!button) return;
    mode = button.dataset.trainingMode;
    window.renderTraining();
  });
  $("#training-content").addEventListener("click", event => {
    const businessButton = event.target.closest("[data-business-view]");
    if (businessButton) {
      businessView = businessButton.dataset.businessView;
      window.renderTraining();
      return;
    }
    const choice = event.target.closest("[data-choice-id]");
    if (choice) {
      const id = choice.dataset.choiceId;
      if (trainingState.answers[id]) return;
      const question = choice.dataset.choicePrefix === "business"
        ? BUSINESS.objectives.find(item => item.id === id)
        : ENGLISH.samples.flatMap(sample => sample.questions).find(item => item.id === id);
      const selected = Number(choice.dataset.option);
      trainingState.answers[id] = { selected, correct: selected === question.answer };
      save();
      if (window.gameReward) window.gameReward({ id: `training:${id}`, correct: selected === question.answer });
      window.renderTraining();
      return;
    }
    const next = event.target.closest("[data-next-question]");
    if (next) {
      if (next.dataset.nextQuestion === "business") objectiveIndex += 1;
      else sampleQuestionIndex += 1;
      window.renderTraining();
      return;
    }
    const subjective = event.target.closest("[data-subjective-id]");
    if (subjective) {
      const id = subjective.dataset.subjectiveId;
      const text = $("#subjective-input").value;
      trainingState.texts[id] = text;
      trainingState.answers[id] = { checked: true };
      save();
      const question = BUSINESS.subjects.find(item => item.id === id);
      const input = normalize(text);
      const allCovered = question.keywords.every(keyword => input.includes(normalize(keyword)));
      if (window.gameReward) window.gameReward({ id: `training:${id}`, correct: allCovered });
      window.renderTraining();
      return;
    }
    const sampleText = event.target.closest("[data-sample-text-id]");
    if (sampleText) {
      const id = sampleText.dataset.sampleTextId;
      const question = ENGLISH.samples.flatMap(sample => sample.questions).find(item => item.id === id);
      const text = $("#sample-text-answer").value;
      trainingState.texts[id] = text;
      trainingState.answers[id] = { correct: normalize(text) === normalize(question.answerText) };
      save();
      if (window.gameReward) window.gameReward({ id: `training:${id}`, correct: normalize(text) === normalize(question.answerText) });
      window.renderTraining();
      return;
    }
    if (event.target.closest("#show-vocab")) {
      $("#vocab-meaning").hidden = false;
      event.target.hidden = true;
      return;
    }
    const rating = event.target.closest("[data-vocab-rating]");
    if (rating) {
      const items = vocabularyItems();
      const item = items[Math.min(vocabularyIndex, items.length - 1)];
      if (item) trainingState.vocabularyKnown[`${item.kind}:${item.term}`] = rating.dataset.vocabRating === "known";
      vocabularyIndex += 1;
      save();
      window.renderTraining();
      return;
    }
    const writingButton = event.target.closest("[data-writing-view]");
    if (writingButton) {
      writingView = writingButton.dataset.writingView;
      window.renderTraining();
      return;
    }
    const writing = event.target.closest("[data-writing-id]");
    if (writing) {
      const id = writing.dataset.writingId;
      trainingState.texts[id] = $("#english-writing-input").value;
      trainingState.answers[id] = { checked: true };
      save();
      window.renderTraining();
    }
  });

  $("#training-content").addEventListener("change", event => {
    const supportedIds = ["chapter-select", "sample-select", "sample-part", "vocabulary-type", "vocabulary-order", "writing-sample-select"];
    if (!supportedIds.includes(event.target.id)) return;
    if (event.target.id === "chapter-select") {
      chapterIndex = Number(event.target.value);
      objectiveIndex = 0;
      subjectiveIndex = 0;
    }
    if (event.target.id === "sample-select") {
      sampleIndex = Number(event.target.value);
      sampleQuestionIndex = 0;
    }
    if (event.target.id === "sample-part") {
      samplePart = event.target.value;
      sampleQuestionIndex = 0;
    }
    if (event.target.id === "vocabulary-type") {
      vocabularyType = event.target.value;
      vocabularyIndex = 0;
    }
    if (event.target.id === "vocabulary-order") {
      vocabularyOrder = event.target.value;
      vocabularyIndex = 0;
    }
    if (event.target.id === "writing-sample-select") sampleIndex = Number(event.target.value);
    window.renderTraining();
  });
  $("#training-content").addEventListener("input", event => {
    if (event.target.id === "english-writing-input") updateWritingStats(event.target.value);
  });
})();
