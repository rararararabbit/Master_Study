(() => {
  const learn = (title, text, points, example, page) => ({ type: "learn", title, text, points, example, page });
  const quiz = (id, question, options, answer, explanation, page) => ({ type: "question", id, question, options, answer, explanation, page });
  const lesson = (id, title, page, steps) => ({ id, title, page, steps });

  window.COURSE_DATA.english.lessons.push(
    lesson("g09", "冠词、名词与代词", 6, [
      learn("冠词先看特指还是泛指", "a/an 常表示泛指，the 常表示特指、双方都知道的对象或上文再次提到的事物。泛指复数或不可数概念时不随便加 the。", ["a/an：泛指一个", "the：特指或再次提到", "复数和不可数概念注意零冠词"], "I bought a book. The book is about management. 第一次用a，再次提到用the。", 6),
      quiz("g09-q1", "I read ___ article yesterday. ___ article was about leadership. 空格依次应填：", ["a / The", "an / The", "an / An", "the / A"], 1, "article以元音音素开头，首次提到用an；再次提到用the。", 6),
      learn("代词要与指代对象一致", "代词的数、格和指代对象要一致。主格作主语，宾格作宾语，形容词性物主代词修饰名词，反身代词强调或回指主语。", ["主格与宾格", "单复数一致", "物主代词与反身代词"], "The company improved its service. 中its指代the company，不能误用it。", 6),
      quiz("g09-q2", "The manager asked the employees to finish ___ tasks on time.", ["they", "them", "their", "theirs"], 2, "tasks是名词，前面需要形容词性物主代词their。", 6)
    ]),
    lesson("g10", "形容词、副词与比较结构", 6, [
      learn("比较级注意比较对象", "比较级用于两者比较，最高级用于三者或以上的范围。比较对象要属于同一类，不能出现逻辑不一致。", ["比较级：两者", "最高级：三者或以上", "比较对象要一致"], "This method is more efficient than the old one. 比较两种方法。", 6),
      quiz("g10-q1", "This approach is ___ than the previous one.", ["efficient", "more efficient", "most efficient", "the most efficient"], 1, "句中有than，使用比较级more efficient。", 6),
      learn("同级与倍数表达", "as...as表示同级比较，否定时常用not as/so...as。倍数表达要放在比较结构之前，避免语序混乱。", ["as...as：同级比较", "not as/so...as：不如", "倍数放在比较结构前"], "This room is twice as large as that one. 表示这间是另一间的两倍大。", 6),
      quiz("g10-q2", "The new system is ___ the old one.", ["twice as fast as", "twice faster as", "as twice fast as", "as fast twice as"], 0, "倍数twice放在as...as结构之前。", 6)
    ]),
    lesson("g11", "介词与连词", 6, [
      learn("介词看固定搭配和逻辑", "介词除了表示时间地点，也大量出现在固定搭配中。先识别搭配，再判断时间、地点、原因、方式等关系。", ["固定搭配", "时间地点", "原因方式", "不要逐词硬译"], "depend on表示依赖，be responsible for表示对……负责。", 6),
      quiz("g11-q1", "The success of the project depends ___ careful planning.", ["on", "at", "in", "for"], 0, "depend on是固定搭配，表示取决于、依赖于。", 6),
      learn("连词决定句子逻辑", "连词不仅起连接作用，还决定原因、结果、转折、条件和让步等逻辑。先理解前后句，再选择连词。", ["because/so：因果", "although/however：转折让步", "if/unless：条件"], "Although the task was difficult, the team finished it. 前后是让步关系。", 6),
      quiz("g11-q2", "___ it was raining, the event continued as planned.", ["Because", "Although", "Unless", "Since"], 1, "下雨与活动继续构成让步关系，用Although。", 6)
    ]),
    lesson("g12", "主谓一致", 6, [
      learn("先找真正的主语", "主谓一致看主语中心词，不被介词短语或插入成分干扰。集合名词、不定代词和并列主语需要分别判断。", ["找主语中心词", "介词短语不影响主语", "注意单复数概念"], "The quality of the products is important. 中心词是quality，所以用is。", 6),
      quiz("g12-q1", "The number of students in this class ___ increasing.", ["is", "are", "were", "have"], 0, "The number of表示“……的数量”，通常按单数处理。", 6),
      learn("并列与不定代词", "and连接的并列主语通常用复数，但表示同一整体时用单数。everyone、someone、each等通常按单数处理。", ["and通常用复数", "同一整体可用单数", "everyone/each通常用单数"], "Each of the answers is correct. 每个答案都用is。", 6),
      quiz("g12-q2", "Each of the participants ___ received the material.", ["have", "has", "are", "were"], 1, "Each of...通常按单数处理，所以用has。", 6)
    ]),
    lesson("g13", "情态动词", 6, [
      learn("情态动词表达不同语气", "can表示能力或可能，must表示必须或较强推测，should表示建议，may/might表示可能或许可。情态动词后通常接动词原形。", ["能力与可能", "义务与建议", "后接动词原形"], "You should review the notes. 中should后接原形review。", 6),
      quiz("g13-q1", "You ___ finish the task before Friday. 表示“应该”：", ["should", "should to", "must to", "can to"], 0, "should表示建议，且后直接接动词原形finish。", 6),
      learn("情态动词加完成式", "must have done表示对过去的肯定推测，should have done表示本应做却未做，could have done表示本来可以做。", ["must have done：肯定推测", "should have done：本应做", "could have done：本可以做"], "He must have left. 表示他肯定已经离开了。", 6),
      quiz("g13-q2", "You look tired. You ___ have stayed up late last night.", ["must", "should", "can", "would"], 0, "must have done用于对过去情况的肯定推测。", 6)
    ]),
    lesson("g14", "虚拟语气", 6, [
      learn("if条件句看与事实的距离", "与现在事实相反时，if从句常用过去式，主句用would/could/might加动词原形。与过去事实相反时，从句用had done，主句用would have done。", ["现在相反：过去式 + would do", "过去相反：had done + would have done", "注意时间"], "If I had more time, I would read more. 表示现在时间不够。", 6),
      quiz("g14-q1", "If I ___ more time, I would finish this book today.", ["have", "had", "have had", "would have"], 1, "与现在事实相反，if从句用过去式had。", 6),
      learn("建议、要求后的虚拟", "suggest、require、recommend等表示建议或要求时，从句常用(should)加动词原形，should可以省略。注意不是过去式。", ["suggest/require/recommend", "从句用(should) do", "should可省略"], "The teacher suggested that he read the passage again. 建议重读。", 6),
      quiz("g14-q2", "The manager recommended that the plan ___ revised.", ["is", "was", "be", "were"], 2, "recommend后的从句用(should) be，should可省略。", 6)
    ]),
    lesson("g15", "倒装结构", 6, [
      learn("否定词位于句首要倒装", "never、seldom、hardly、not only等否定或半否定成分位于句首时，主句通常需要部分倒装，即把助动词、情态动词或be动词放在主语前。", ["否定或半否定词位于句首", "助动词放在主语前", "检查是否已有助动词"], "Never have I seen such a result. 中have放在I之前。", 6),
      quiz("g15-q1", "Seldom ___ such an interesting lecture.", ["I have heard", "have I heard", "I had heard", "do I heard"], 1, "seldom位于句首，使用部分倒装have I heard。", 6),
      learn("not only...but also的倒装", "not only位于句首并连接分句时，not only所在分句通常倒装，but also后面的分句保持正常语序。", ["not only分句倒装", "but also分句正常", "不要两个分句都倒装"], "Not only did he finish the work, but he also helped others.", 6),
      quiz("g15-q2", "Not only ___ the report, but she also presented it to the team.", ["she wrote", "did she write", "she has written", "she had written"], 1, "not only位于句首，后接部分倒装did she write。", 6)
    ]),
    lesson("g16", "强调句与it用法", 6, [
      learn("强调句的基本结构", "It is/was + 被强调部分 + that/who + 其余部分。去掉It is/was和that后，句子通常仍应完整成立。", ["It is/was...that...", "强调主语、宾语或状语", "去掉结构检查句子"], "It was the manager who solved the problem. 强调解决问题的人。", 6),
      quiz("g16-q1", "It was in 2010 ___ the company was founded.", ["when", "that", "which", "where"], 1, "强调时间状语in 2010，使用that。", 6),
      learn("it还可以作形式主语或形式宾语", "it作形式主语时，真正主语常是不定式、动名词或从句。作形式宾语时，真正宾语放到后面。", ["形式主语", "形式宾语", "真正内容后置"], "It is important to review regularly. 真正主语是to review regularly。", 6),
      quiz("g16-q2", "It is important ___ the questions carefully.", ["read", "reading", "to read", "readed"], 2, "It作形式主语，真正主语用不定式to read。", 6)
    ]),
    lesson("g17", "非谓语进阶", 6, [
      learn("非谓语看逻辑主语和主被动", "选择to do、doing或done时，要看动作目的、主动进行或被动完成。逻辑主语不一致时，句子容易产生悬垂结构。", ["to do：目的或将来", "doing：主动或进行", "done：被动或完成"], "Seen from the outside, the building looks modern. 建筑物被看，用done。", 6),
      quiz("g17-q1", "___ from the outside, the building looks modern.", ["See", "Seeing", "Seen", "To see"], 2, "the building与see是被动关系，用过去分词Seen。", 6),
      learn("独立主格与复合结构", "非谓语的逻辑主语与主句主语不一致时，可以使用独立主格或加上自己的逻辑主语，避免让修饰对象错误。", ["逻辑主语要一致", "不一致时补出主语", "检查悬垂分词"], "Weather permitting, we will go out. 天气是permit的逻辑主语。", 6),
      quiz("g17-q2", "___ permitting, we will start the project tomorrow.", ["Weather", "We", "It", "The project"], 0, "Weather permitting是独立主格，表示如果天气允许。", 6)
    ]),
    lesson("g18", "复合句与逻辑关系", 6, [
      learn("先判断从句类型", "名词性从句在句中作主语、宾语或表语；定语从句修饰名词；状语从句表示时间、原因、条件、让步等逻辑。", ["名词性从句看句子成分", "定语从句看修饰对象", "状语从句看逻辑关系"], "What matters is whether the method works. 中whether引导表语从句。", 6),
      quiz("g18-q1", "___ the method works is still uncertain.", ["Whether", "Which", "Where", "When"], 0, "Whether...works整体作主语，表示方法是否有效。", 6),
      learn("关系词同时承担成分", "选择关系词时既要看先行词，也要看关系词在从句中的成分。that、which、who可作主语或宾语，where、when、why作状语。", ["先行词是什么", "从句缺什么成分", "不要只看中文意思"], "The book that I bought yesterday is useful. that在从句中作bought的宾语。", 6),
      quiz("g18-q2", "The reason ___ the project failed is still unclear.", ["which", "who", "why", "what"], 2, "the reason why...表示……的原因，why在从句中作原因状语。", 6)
    ]),
    lesson("g19", "阅读中的语法检查", 7, [
      learn("长句先找连接词和谓语", "面对长句，先找连接词和各分句谓语，再判断主从关系。不要一开始就把所有修饰语都译出来。", ["连接词分组", "每个分句找谓语", "最后补修饰信息"], "When the meeting ended, the manager left. 先识别When引导的时间从句。", 7),
      quiz("g19-q1", "When the meeting ended, the manager left. 主句谓语是：", ["ended", "left", "meeting", "manager"], 1, "主句是the manager left，谓语是left。", 7),
      learn("选项要检查语法和范围", "阅读选项时，除了词义，还要检查单复数、时态、比较对象和范围词。all、only、never等词经常改变选项边界。", ["时态和单复数", "比较对象", "范围词不能扩大或缩小"], "原文是some，选项改成all通常范围扩大。", 7),
      quiz("g19-q2", "原文为“Some employees prefer flexible hours.”哪项最符合？", ["All employees prefer flexible hours.", "Some employees like flexible working time.", "No employees want flexible hours.", "Employees never like flexibility."], 1, "some保持部分范围，prefer与like在此意义接近。", 7)
    ]),
    lesson("g20", "写作中的语法检查", 8, [
      learn("写完先检查谓语和句子完整性", "每个完整句子都要有合适谓语，避免句子残缺或两个独立句只用逗号连接。长句宁可拆开，也不要堆叠。", ["检查谓语", "避免句子残缺", "避免逗号粘连"], "I like reading. It helps me relax. 两个完整句分开写更清楚。", 8),
      quiz("g20-q1", "下列哪句语法最完整？", ["Because I was tired.", "I was tired, so I went home early.", "I was tired, I went home early, I slept.", "I tired, went home, slept."], 1, "so连接两个完整分句，主语和谓语完整，逻辑也清楚。", 8),
      learn("检查时态、主谓和词性", "写作完成后，按“谓语—主谓一致—时态—词性—拼写”的顺序检查。不要只检查单词是否认识。", ["谓语与主谓一致", "时态一致", "词性和拼写"], "He goes to work every day. 一般现在时第三人称单数用goes。", 8),
      quiz("g20-q2", "下列哪句正确？", ["He go to work every day.", "He goes to work every day.", "He going to work every day.", "He to go to work every day."], 1, "主语he为第三人称单数，一般现在时用goes。", 8)
    ])
  );
})();
