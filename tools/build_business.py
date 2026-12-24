import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
text = (ROOT / "tools/business-ocr.txt").read_text(encoding="utf-8")
pages = {}
for match in re.finditer(r"===== PAGE (\d+) =====\n(.*?)(?=\n===== PAGE|\Z)", text, re.S):
    pages[int(match.group(1))] = match.group(2)

chapters_meta = [
    ("管理学原理", "管理的历史发展", 4, 7), ("管理学原理", "组织管理原理", 8, 13), ("管理学原理", "企业和企业制度", 14, 15),
    ("管理学原理", "决策", 16, 18), ("管理学原理", "计划与控制", 19, 21), ("管理学原理", "组织", 22, 29),
    ("管理学原理", "人员配置", 30, 32), ("管理学原理", "激励", 33, 36), ("管理学原理", "领导", 37, 40),
    ("管理学原理", "组织文化", 41, 41), ("管理学原理", "变革与发展过程管理", 42, 46),
    ("企业战略", "战略管理理论", 47, 51), ("企业战略", "企业战略态势分析——外部环境分析", 52, 55),
    ("企业战略", "企业内部环境与资源均衡分析", 56, 62), ("企业战略", "企业业务层竞争战略", 63, 72),
    ("企业战略", "企业公司层战略与管理", 73, 80), ("企业战略", "全球市场竞争战略", 81, 86),
    ("企业战略", "战略控制与组织结构", 87, 101),
    ("市场营销", "市场营销导论", 102, 107), ("市场营销", "企业战略计划过程与市场营销管理过程", 108, 114),
    ("市场营销", "市场营销环境分析", 115, 117), ("市场营销", "市场购买行为分析", 118, 122),
    ("市场营销", "市场竞争战略", 123, 124), ("市场营销", "产品策略", 125, 136),
    ("市场营销", "定价策略", 137, 143), ("市场营销", "分销策略", 144, 148), ("市场营销", "促销策略", 149, 158),
    ("财务管理", "财务管理的基本理论", 159, 162), ("财务管理", "财务管理的价值观念", 163, 167),
    ("财务管理", "财务分析", 168, 172), ("财务管理", "企业筹资方式", 173, 177),
    ("财务管理", "企业筹资决策", 178, 184), ("财务管理", "企业投资决策", 185, 191),
    ("财务管理", "股利分配决策", 192, 195), ("财务管理", "企业并购财务管理", 196, 197),
    ("财务管理", "国际财务管理", 198, 201)
]

noise = re.compile(r"人大商学|22\s*级|秋季班|赵晶|^\d+$|^[!！。\s]*$|核心内容|◎")
keywords_pattern = re.compile(r"名词解释|简答题|简答|论述|概念|是指|定义|包括|阶段|要素|公式|原则|功能|特点|作用|分类|类型|优点|缺点|程序|过程|形式|方法|战略|理论")
heading = re.compile(r"^(第[一二三四五六七八九十]+[章节]|\d+[、.．]|[一二三四五六七八九十]+[、.．]|（[一二三四五六七八九十]+）|\([一二三四五六七八九十]+\))")

def clean(line):
    line = re.sub(r"\s+", " ", line).strip()
    line = line.replace("沩", "为").replace("險", "院").replace("人太", "人大")
    line = re.sub(r"[Pp]\s*\d+", "", line)
    line = re.sub(r"—\d{4}年真题.*$", "", line)
    return line.strip(" …⋯\t")

def lines_for(start, end):
    result = []
    for page in range(start, end + 1):
        for raw in pages.get(page, "").splitlines():
            line = clean(raw)
            if line and not noise.search(line):
                result.append(line)
    return result

def chunks_for(start, end):
    lines = lines_for(start, end)
    chunks = []
    current = []
    for line in lines:
        is_start = bool(keywords_pattern.search(line) and (heading.match(line) or len(current) == 0))
        if is_start and current:
            chunks.append(current)
            current = []
        current.append(line)
        if sum(len(item) for item in current) > 750:
            chunks.append(current)
            current = []
    if current:
        chunks.append(current)
    output = []
    for chunk in chunks:
        content = " ".join(chunk).strip()
        if len(content) >= 25 and keywords_pattern.search(content):
            output.append(content)
    return output

def make_title(content, chapter_title, index):
    first = re.split(r"[。；;]", content)[0]
    first = re.sub(r"^第[一二三四五六七八九十]+[章节]", "", first)
    first = re.sub(r"^[一二三四五六七八九十\d]+[、.．]", "", first).strip()
    first = re.sub(r"[（(].*?(名词解释|简答题?|论述).*?[）)]", "", first)
    if len(first) > 32:
        first = first[:32] + "…"
    return first or f"{chapter_title}考点{index}"

def keywords_for(content, title):
    candidates = re.findall(r"“([^”]{2,16})”", content)
    if not candidates:
        enum_match = re.search(r"(?:包括|分为|包括以下|主要有)[:：]?([^。]{4,100})", content)
        if enum_match:
            candidates = [part.strip() for part in re.split(r"[、，,；;]", enum_match.group(1)) if 2 <= len(part.strip()) <= 16]
    if not candidates:
        short_title = re.sub(r"[：:].*$", "", title).replace("…", "")
        short_title = re.sub(r"^(简述|论述|说明|比较|分析|试述|什么是|为何|为什么|如何)", "", short_title).strip(" ：:，,")
        if 2 <= len(short_title) <= 16:
            candidates = [short_title]
    return list(dict.fromkeys(candidates))[:5]

chapters = []
all_knowledge = []
for chapter_index, (module, title, start, end) in enumerate(chapters_meta, 1):
    raw_lines = lines_for(start, end)
    raw_text = "\n".join(raw_lines)
    chunks = chunks_for(start, end)
    knowledge = []
    for index, content in enumerate(chunks, 1):
        item_title = make_title(content, title, index)
        item = {
            "id": f"chapter-{chapter_index}-k{index}",
            "title": item_title,
            "answer": content,
            "keywords": keywords_for(content, item_title)
        }
        knowledge.append(item)
        all_knowledge.append({"module": module, "chapter": title, **item})
    chapters.append({
        "id": f"chapter-{chapter_index}",
        "index": chapter_index,
        "module": module,
        "title": title,
        "page": start,
        "endPage": end,
        "rawText": raw_text,
        "knowledge": knowledge
    })

def parse_subject_parts(item):
    content = item["answer"]
    kind = "名词解释" if "名词解释" in content else "简答或论述" if re.search(r"简答题|简答|论述", content) else ""
    if not kind:
        return []
    results = []
    for part in re.split(r"(?=\d+、)", content):
        part = part.strip()
        if not re.match(r"\d+、", part):
            continue
        body = re.sub(r"^\d+、", "", part).strip()
        if len(body) < 20:
            continue
        first = re.split(r"[。；]", body)[0].strip()
        if kind == "名词解释":
            term = re.split(r"是指|是由|是|由|美国|通过|认为|主张|指|包括", body, maxsplit=1)[0].strip(" ：:，,")
            term = term.split(" ")[0]
            if not (2 <= len(term) <= 32) or re.search(r"名词解释|简答题", term):
                continue
            question = f"名词解释：{term}"
            keywords = [term] + keywords_for(body, term)
        else:
            first = re.split(r"[（(]1[）)]", first, maxsplit=1)[0].strip()
            if not re.match(r"简述|论述|说明|比较|分析|试述|什么是|为何|为什么|如何|简述一下", first) or len(first) > 90:
                continue
            question = first.rstrip("。")
            keywords = keywords_for(body, question)
        if not keywords:
            listed = re.findall(r"[（(]\d+[）)]\s*([^（）()]{2,24})", body)
            keywords = [value.strip(" ，,。") for value in listed if 2 <= len(value.strip()) <= 24][:5]
        if kind != "名词解释":
            listed = re.findall(r"[（(]\d+[）)]\s*([^（）()]{2,24})", body)
            listed = [value.strip(" ，,。") for value in listed if 2 <= len(value.strip()) <= 24][:5]
            if listed:
                keywords = listed
        results.append({
            "id": "",
            "module": item["module"],
            "chapter": item["chapter"],
            "question": question,
            "answer": body,
            "keywords": list(dict.fromkeys(keywords))[:6]
        })
    return results

subjects = []
for item in all_knowledge:
    for subject in parse_subject_parts(item):
        subject["id"] = f"subjective-{len(subjects) + 1}"
        subjects.append(subject)

for item in all_knowledge:
    if len(subjects) >= 110:
        break
    title = item["title"].strip()
    if len(title) <= 32 and not title.endswith("…") and len(item["answer"]) >= 40:
        subjects.append({
            "id": f"subjective-{len(subjects) + 1}",
            "module": item["module"],
            "chapter": item["chapter"],
            "question": f"简述“{title}”的主要要点。",
            "answer": item["answer"],
            "keywords": item["keywords"] or [item["chapter"]]
        })

objectives = []
for item in all_knowledge:
    if not item["keywords"]:
        continue
    keyword = item["keywords"][0]
    answer_text = item["answer"]
    if keyword not in answer_text:
        continue
    question = answer_text.replace(keyword, "____", 1)
    if len(question) > 450:
        question = question[:450] + "…"
    distractors = []
    for other in all_knowledge:
        if other["module"] == item["module"]:
            for candidate in other["keywords"]:
                if candidate != keyword and candidate not in distractors:
                    distractors.append(candidate)
                if len(distractors) >= 3:
                    break
        if len(distractors) >= 3:
            break
    if len(distractors) < 3:
        continue
    correct_index = (len(objectives) * 3) % 4
    options = distractors[:3]
    options.insert(correct_index, keyword)
    objectives.append({
        "id": f"objective-{len(objectives) + 1}",
        "module": item["module"],
        "chapter": item["chapter"],
        "question": question,
        "options": options,
        "answer": correct_index,
        "explanation": item["answer"]
    })
    if len(objectives) >= 300:
        break

output = {
    "chapters": chapters,
    "objectives": objectives,
    "subjects": subjects[:110]
}
(ROOT / "business-full.js").write_text("window.BUSINESS_FULL = " + json.dumps(output, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
print(json.dumps({
    "chapters": len(chapters),
    "knowledge": len(all_knowledge),
    "objectives": len(objectives),
    "subjects": len(subjects[:110]),
    "rawCharacters": sum(len(chapter["rawText"]) for chapter in chapters)
}, ensure_ascii=False))
