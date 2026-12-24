import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
pages = json.loads((ROOT / "tools/english-ocr.json").read_text(encoding="utf-8"))
appendix_data = json.loads((ROOT / "tools/english-appendix-ocr.json").read_text(encoding="utf-8")) if (ROOT / "tools/english-appendix-ocr.json").exists() else []
page_map = {page["page"]: page["rows"] for page in pages}

def clean(text):
    return re.sub(r"\s+", " ", text).strip()

def page_lines(number):
    return [clean(row["text"]) for row in page_map.get(number, []) if clean(row["text"]) and not re.fullmatch(r"[•·\s]*\d+[•·\s]*", clean(row["text"]))]

def lines_between(start, end):
    return [line for page in range(start, end + 1) for line in page_lines(page)]

def parse_entries(start, end, kind):
    entries = []
    for page_number in range(start, end + 1):
        rows = page_map.get(page_number, [])
        for column in ["left", "right"]:
            selected = [row for row in rows if (row["x"] < 0.48) == (column == "left")]
            selected.sort(key=lambda row: -row["y"])
            current = None
            for row in selected:
                text = clean(row["text"])
                is_term = bool(re.search(r"[A-Za-z]", text)) and not bool(re.search(r"[\u4e00-\u9fff]", text)) and len(text) <= 42
                if is_term and not re.fullmatch(r"[A-Z]|ad\.|vt\.|vi\.|n\.|a\.|art\.|prep\.|pron\.", text):
                    if current and current["meaning"]:
                        entries.append(current)
                    current = {"term": text, "meaning": "", "page": page_number, "kind": kind}
                elif current:
                    current["meaning"] = (current["meaning"] + " " + text).strip()
            if current and current["meaning"]:
                entries.append(current)
    unique = []
    seen = set()
    for entry in entries:
        key = (entry["term"].lower(), entry["meaning"])
        if key not in seen and len(entry["meaning"]) > 1:
            seen.add(key)
            unique.append(entry)
    return unique

vocabulary = parse_entries(92, 286, "word")
phrases = parse_entries(287, 309, "phrase")
all_terms = vocabulary + phrases
sample_text = " ".join(lines_between(10, 91)).lower()
for entry in all_terms:
    term = entry["term"].lower()
    entry["sampleCount"] = len(re.findall(r"(?<![a-z])" + re.escape(term) + r"(?![a-z])", sample_text)) if len(term) > 2 else 0
    entry["priority"] = entry["sampleCount"] > 0
vocabulary.sort(key=lambda entry: (-entry["sampleCount"], entry["term"].lower()))
phrases.sort(key=lambda entry: (-entry["sampleCount"], entry["term"].lower()))

sample_meta = [
    {"id": "sample-1", "title": "样卷一", "questionStart": 10, "questionEnd": 33, "answerStart": 34, "answerEnd": 36},
    {"id": "sample-2", "title": "样卷二", "questionStart": 37, "questionEnd": 60, "answerStart": 61, "answerEnd": 63},
    {"id": "sample-3", "title": "样卷三", "questionStart": 64, "questionEnd": 88, "answerStart": 89, "answerEnd": 91}
]

def find_marker(lines, number):
    patterns = [re.compile(rf"（{number}）"), re.compile(rf"\({number}\)")]
    for index, line in enumerate(lines):
        if any(pattern.search(line) for pattern in patterns):
            return index
    return -1

def option_group(lines):
    joined = " ".join(lines)
    matches = list(re.finditer(r"(?<![A-Za-z])([A-D])[.、]\s*", joined))
    if len(matches) < 4:
        return None
    matches = matches[:4]
    if [match.group(1) for match in matches] != ["A", "B", "C", "D"]:
        return None
    options = []
    for index, match in enumerate(matches):
        end = matches[index + 1].start() if index + 1 < len(matches) else len(joined)
        options.append(joined[match.end():end].strip())
    return options

def answers_for(start, end):
    text = " ".join(lines_between(start, end))
    answers = {}
    for match in re.finditer(r"[（(](\d{1,2})[）)]\s*([A-D])", text):
        answers[int(match.group(1))] = match.group(2)
    for match in re.finditer(r"[（(](\d{1,2})[）)]\s*([^（）()]+?)(?=\s*[（(]\d{1,2}[）)]|$)", text):
        number = int(match.group(1))
        if number >= 56:
            answers[number] = match.group(2).strip()
    return answers

samples = []
issues = []
for meta in sample_meta:
    lines = lines_between(meta["questionStart"], meta["questionEnd"])
    answers = answers_for(meta["answerStart"], meta["answerEnd"])
    answer_fixes = {
        "样卷一": {7: "C"},
        "样卷二": {7: "D"},
        "样卷三": {7: "D", 24: "A", 56: "to"}
    }
    answers.update(answer_fixes.get(meta["title"], {}))
    questions = []
    for number in range(1, 76):
        index = find_marker(lines, number)
        if index < 0:
            issues.append(f"{meta['title']} 第{number}题未找到")
            continue
        answer = answers.get(number)
        if number <= 55:
            group = None
            if number <= 10:
                for start in range(max(0, index - 2), max(0, index - 22), -1):
                    group = option_group(lines[start:index])
                    if group:
                        break
            elif 46 <= number <= 55:
                marker_indexes = [line_index for line_index, line in enumerate(lines) if re.search(rf"（{number}）|\({number}\)", line)]
                option_index = marker_indexes[-1] if marker_indexes else index
                next_indexes = [line_index for line_index, line in enumerate(lines) if re.search(rf"（{number + 1}）|\({number + 1}\)", line)] if number < 55 else []
                next_index = next_indexes[-1] if next_indexes else len(lines)
                group = option_group(lines[option_index:next_index])
            else:
                next_index = find_marker(lines, number + 1) if number < 55 else min(len(lines), index + 30)
                if next_index < 0:
                    next_index = min(len(lines), index + 30)
                group = option_group(lines[index + 1:next_index])
            if not group or not answer or answer not in "ABCD":
                if answer:
                    questions.append({
                        "id": f"{meta['id']}-q{number}",
                        "number": number,
                        "type": "text",
                        "question": f"第{number}空（填写A、B、C或D）：{' '.join(lines[max(0, index - 1):index + 2])}",
                        "answerText": answer,
                        "explanation": f"正确答案：{answer}。"
                    })
                else:
                    issues.append(f"{meta['title']} 第{number}题选项或答案提取失败")
                continue
            answer_index = "ABCD".index(answer)
            context = lines[index]
            if 11 <= number <= 45:
                next_index = find_marker(lines, number + 1) if number < 45 else min(len(lines), index + 40)
                if next_index < 0:
                    next_index = min(len(lines), index + 40)
                segment = " ".join(lines[index:next_index])
                option_start = re.search(r"(?<![A-Za-z])A[.、]\s*", segment)
                if option_start:
                    context = segment[:option_start.start()].strip()
            questions.append({
                "id": f"{meta['id']}-q{number}",
                "number": number,
                "type": "choice",
                "question": context,
                "options": group,
                "answer": answer_index,
                "explanation": f"正确答案：{'ABCD'[answer_index]}。"
            })
        else:
            if not answer:
                issues.append(f"{meta['title']} 第{number}题答案提取失败")
                continue
            questions.append({
                "id": f"{meta['id']}-q{number}",
                "number": number,
                "type": "text",
                "question": f"第{number}空：{' '.join(lines[max(0, index - 1):index + 2])}",
                "answerText": answer,
                "explanation": f"参考答案：{answer}"
            })
    question_text = "\n".join(lines)
    answer_text = "\n".join(lines_between(meta["answerStart"], meta["answerEnd"]))
    translation_prompt = ""
    writing_prompt = ""
    translation_answer = ""
    writing_answer = ""
    translation_match = re.search(r"Part VI Translation(.*?)Part V.. Writing", question_text, re.S | re.I)
    writing_match = re.search(r"Part V.. Writing(.*)$", question_text, re.S | re.I)
    if translation_match:
        translation_prompt = translation_match.group(1).strip()
    if writing_match:
        writing_prompt = writing_match.group(1).strip()
    answer_translation = re.search(r"Part VI Translation(.*?)Part V.. Writing", answer_text, re.S | re.I)
    answer_writing = re.search(r"Part V.. Writing(.*)$", answer_text, re.S | re.I)
    if answer_translation:
        translation_answer = answer_translation.group(1).strip()
    if answer_writing:
        writing_answer = answer_writing.group(1).strip()
    samples.append({**meta, "questions": questions, "translation": {"prompt": translation_prompt, "answer": translation_answer}, "writing": {"prompt": writing_prompt, "answer": writing_answer}})

def appendix_rows(start, end):
    result = []
    for page_number in range(start, end + 1):
        page = next((page for page in appendix_data if page["page"] == page_number), None)
        if page:
            result.extend([{**row, "page": page_number} for row in page["rows"]])
    return result

def grouped_rows(start, end):
    groups = {}
    for row in appendix_rows(start, end):
        page = next(page for page in appendix_data if page["page"] == row["page"])
        key = (row["page"], round(row["y"], 1))
        groups.setdefault(key, []).append(row)
    return [sorted(group, key=lambda row: row["x"]) for _, group in sorted(groups.items(), key=lambda item: (item[0][0], -item[0][1]))]

def column_rows(start, end, ranges):
    columns = [[] for _ in ranges]
    for page_number in range(start, end + 1):
        for row in appendix_rows(page_number, page_number):
            text = clean(row["text"])
            for index, (minimum, maximum) in enumerate(ranges):
                if minimum <= row["x"] < maximum:
                    columns[index].append({"text": text, "page": page_number, "y": row["y"]})
                    break
    for column in columns:
        column.sort(key=lambda row: -row["y"])
    return columns

def nearest_row(row, column):
    if not column:
        return None
    return min(column, key=lambda candidate: abs(candidate["y"] - row["y"]))

irregular = []
for page_number in range(310, 315):
    columns = column_rows(page_number, page_number, [(0, 0.32), (0.32, 0.60), (0.60, 1)])
    for base in columns[0]:
        past = nearest_row(base, columns[1])
        participle = nearest_row(base, columns[2])
        if past and participle and abs(past["y"] - base["y"]) < 0.03 and abs(participle["y"] - base["y"]) < 0.03:
            forms = [base["text"], past["text"], participle["text"]]
            if all(re.fullmatch(r"[A-Za-z/() .-]+", text) for text in forms):
                irregular.append({"term": forms[0], "meaning": f"{forms[1]} / {forms[2]}", "page": page_number, "kind": "irregular", "priority": False, "sampleCount": 0})

affixes = []
for page_number in range(315, 319):
    rows = sorted(appendix_rows(page_number, page_number), key=lambda row: (-row["y"], row["x"]))
    current = None
    for row in rows:
        text = clean(row["text"])
        if re.search(r"[（(]?\d+[）)]|常用前缀|常用后缀|名词后缀|形容词后缀|动词后缀|副词后缀", text):
            if current:
                affixes.append(current)
                current = None
            continue
        if "-" in text and not re.fullmatch(r"[A-Za-z ,，。；;]+", text):
            if current:
                affixes.append(current)
            current = {"term": text, "meaning": "", "page": page_number, "kind": "affix", "priority": False, "sampleCount": 0}
        elif current:
            current["meaning"] = (current["meaning"] + " " + text).strip()
    if current:
        affixes.append(current)
for item in affixes:
    item["meaning"] = item["meaning"] or "常用词缀及构词示例"

abbreviations = []
for page_number in range(322, 325):
    columns = column_rows(page_number, page_number, [(0, 0.28), (0.28, 0.65), (0.65, 1)])
    for base in columns[0]:
        full = nearest_row(base, columns[1])
        meaning = nearest_row(base, columns[2])
        if full and re.search(r"[A-Za-z]", base["text"]):
            meaning_text = full["text"] + (f"；{meaning['text']}" if meaning and abs(meaning["y"] - base["y"]) < 0.025 else "")
            abbreviations.append({"term": base["text"], "meaning": meaning_text, "page": page_number, "kind": "abbreviation", "priority": False, "sampleCount": 0})

countries = []
for page_number in range(325, 328):
    columns = column_rows(page_number, page_number, [(0, 0.36), (0.36, 0.65), (0.65, 1)])
    for base in columns[0]:
        capital = nearest_row(base, columns[1])
        country = base["text"]
        capital_rows = []
        if capital:
            for row in columns[1]:
                if row["y"] > capital["y"] + 0.001 or capital["y"] - row["y"] > 0.025:
                    continue
                if row is capital or not re.search(r"[A-Za-z]", row["text"]):
                    capital_rows.append(row)
                elif row["y"] < capital["y"] - 0.001:
                    break
        capital_text = " ".join(row["text"] for row in capital_rows) if capital_rows else ""
        city = nearest_row(base, columns[2])
        city_text = city["text"] if city and abs(city["y"] - base["y"]) < 0.015 and city["text"] != "主要城市" else ""
        if re.search(r"[A-Za-z]", country) and country not in ["Country", "Capital", "Major/Cities"]:
            countries.append({"term": country, "meaning": f"首都：{capital_text}；主要城市：{city_text}", "page": page_number, "kind": "country", "priority": False, "sampleCount": 0})

supplement_text = "\n".join(clean(row["text"]) for row in sorted(appendix_rows(310, 327), key=lambda row: (row["page"], -row["y"], row["x"])))
output = {"samples": samples, "vocabulary": vocabulary, "phrases": phrases, "irregular": irregular, "affixes": affixes, "abbreviations": abbreviations, "countries": countries, "appendixText": "\n".join(lines_between(92, 309)) + "\n" + supplement_text, "issues": issues}
(ROOT / "english-full.js").write_text("window.ENGLISH_FULL = " + json.dumps(output, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
print(json.dumps({
    "samples": [dict(title=sample["title"], questions=len(sample["questions"])) for sample in samples],
    "vocabulary": len(vocabulary),
    "phrases": len(phrases),
    "priorityVocabulary": sum(entry["priority"] for entry in vocabulary),
    "issues": issues[:30],
    "issueCount": len(issues)
}, ensure_ascii=False))
