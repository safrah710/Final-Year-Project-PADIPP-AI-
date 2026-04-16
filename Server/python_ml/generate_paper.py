import sys
import json
import random
import re
import os
import numpy as np
import pytesseract
from pdf2image import convert_from_path
import cv2

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.cluster import KMeans
TESSERACT_PATH = r"C:\Program Files\Tesseract-OCR\tesseract.exe"
POPPLER_PATH   = r"C:\poppler\poppler-25.12.0\Library\bin"
pytesseract.pytesseract.tesseract_cmd = TESSERACT_PATH


PATTERNS = {
    "CAT1": {"A": {"marks": 2,  "count": 10}, "B": {"marks": 11, "count": 5}},
    "CAT2": {"A": {"marks": 2,  "count": 10}, "B": {"marks": 11, "count": 5}},
    "SEM":  {"A": {"marks": 2,  "count": 10}, "B": {"marks": 16, "count": 5}},
}
def extract_text_ocr(pdf_path):
    if not os.path.exists(pdf_path):
        raise FileNotFoundError(f"PDF not found: {pdf_path}")
    if not os.path.exists(TESSERACT_PATH):
        raise FileNotFoundError(f"Tesseract not found: {TESSERACT_PATH}")
    if not os.path.exists(POPPLER_PATH):
        raise FileNotFoundError(f"Poppler not found: {POPPLER_PATH}")

    text = ""
    images = convert_from_path(pdf_path, dpi=300, poppler_path=POPPLER_PATH)

    for img in images:
        img = np.array(img)

        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        gray = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)[1]

        ocr_txt = pytesseract.image_to_string(gray, config="--oem 3 --psm 6")
        text += ocr_txt + "\n"

    return text
def clean_ocr_text(text: str) -> str:
    text = text.replace("\r", "\n")
    text = re.sub(r"engg\s*tree\.?\s*com", " ", text, flags=re.I)
    text = re.sub(r"downloaded\s+from.*", " ", text, flags=re.I)
    text = re.sub(r"for\s+more\s+visit\s+our\s+website.*", " ", text, flags=re.I)
    text = re.sub(r"B\.E\.\/B\.Tech\..*", " ", text, flags=re.I)
    text = re.sub(r"DEGREE EXAMINATIONS.*", " ", text, flags=re.I)
    text = re.sub(r"Time\s*:\s*.*", " ", text, flags=re.I)
    text = re.sub(r"Maximum\s*:\s*\d+\s*marks.*", " ", text, flags=re.I)
    text = re.sub(r"Answer\s+ALL\s+questions.*", " ", text, flags=re.I)
    text = re.sub(r"\(\s*\d+\s*x\s*\d+\s*=\s*\d+\s*marks?\s*\)", " ", text, flags=re.I)
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{2,}", "\n", text)
    return text.strip()


def split_double_numbers(text: str) -> str:
    return re.sub(r"(\b\d{1,2}\s*[\).])\s+(\d{1,2}\s*[\).])", r"\1\n\2", text)


def remove_diagram_noise(text: str) -> str:
    text = re.sub(r"[^\x00-\x7F]+", " ", text)
    text = re.sub(r"[~`@#$%^&*_+=<>|\\]{2,}", " ", text)
    text = re.sub(r"\b\d{1,3}\s+\d{4,}\b", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text
def clean_question_text(q: str) -> str:
    q = remove_diagram_noise(q)
    q = re.sub(r"\(\s*\d+\s*marks?\s*\)", "", q, flags=re.I)
    q = re.sub(r"\[\s*\d+\s*marks?\s*\]", "", q, flags=re.I)
    q = re.sub(r"\(\s*\d{1,2}\s*\)", "", q)
    q = re.sub(r"[\.\-–]\s*\d{1,2}\s*$", "", q)

    q = re.sub(r"\(\s*or\s*\)", "", q, flags=re.I)
    q = re.sub(r"\bor\b", "", q, flags=re.I)
    q = re.sub(r"\(\s*[a-d]\s*\)", "", q, flags=re.I)
    q = re.sub(r"\b[a-d]\s*[\)\.:-]\s*", "", q, flags=re.I)
    q = re.sub(r"\s+", " ", q).strip()
    return q
def parse_questions_by_part(text: str):
    text = clean_ocr_text(text)
    text = split_double_numbers(text)
    text = re.sub(r"(PART\s*[-–—]?\s*[A-C])", r"\n\1\n", text, flags=re.I)
    lines = [l.strip() for l in text.split("\n") if l.strip()]
    def remove_front_list_index(line: str) -> str:
        return re.sub(
            r"^\s*\d{1,3}\s*[\).]\s+(?=\d{1,3}\s*[\.\)]?\s*\(?[a-c]\)?)",
            "",
            line,
            flags=re.I
        )

    header_skip = re.compile(
        r"(university|engineering|college|department|faculty|semester|exam|examination|"
        r"degree|b\.e|b\.tech|regulation|subject\s*code|subject\s*name|qp\s*code)",
        re.I
    )

    parts = {"A": [], "B": [], "C": []}
    part = None
    buf = ""
    q_start = re.compile(
        r"^\s*(\d{1,3})(?:\.\d{1,2})?\s*(?:[\).:-]|\(?\s*[a-c]\s*\)?)",
        re.I
    )
    only_sub = re.compile(
        r"^\s*\(?\s*([a-c])\s*\)?\s*[\).:-]\s*(.+)$",
        re.I
    )

    last_b_qno = None 

    for raw in lines:
        line = remove_front_list_index(raw)
        low = line.lower().strip()
        if header_skip.search(low):
            continue
        if re.search(r"(time\s*:|maximum\s*:|instructions|answer\s+all)", low):
            continue
        if re.search(r"\bmarks\s*:\s*\d+", low):
            continue
        if re.match(r"^part\s*[-–—]?\s*a", low):
            if buf and part:
                parts[part].append(buf.strip())
            part, buf = "A", ""
            continue

        if re.match(r"^part\s*[-–—]?\s*b", low):
            if buf and part:
                parts[part].append(buf.strip())
            part, buf = "B", ""
            continue

        if re.match(r"^part\s*[-–—]?\s*c", low):
            if buf and part:
                parts[part].append(buf.strip())
            part, buf = "C", ""
            continue

        if part is None and q_start.match(line):
            part = "A"

        mnum = re.match(r"^\s*(\d{1,3})", line)
        if part == "A" and mnum and int(mnum.group(1)) >= 11:
            if buf:
                parts["A"].append(buf.strip())
            part, buf = "B", ""

        msub = only_sub.match(line)
        if part == "B" and msub and last_b_qno is not None:
            sub = msub.group(1).lower()
            content = msub.group(2).strip()

        
            rebuilt = f"{last_b_qno} {sub}) {content}"

            if buf:
                parts["B"].append(buf.strip())
            buf = rebuilt
            continue

  
        if q_start.match(line):
     
            if buf and part:
                parts[part].append(buf.strip())

            buf = line

            
            if part == "B":
                m = re.match(r"^\s*(\d{1,3})", line)
                if m:
                    last_b_qno = int(m.group(1))
        else:
            
            if buf:
                buf += " " + line

    
    if buf and part:
        parts[part].append(buf.strip())


    for p in ["A", "B", "C"]:
        cleaned = []
        for q in parts[p]:
            q = clean_question_text(q)

       
            q = re.sub(r"^\s*\d{1,3}(?:\.\d{1,2})?\s*[\).:-]?\s*", "", q)
            q = q.strip()

            if len(q.split()) >= 4:
                cleaned.append(q)

        parts[p] = cleaned

    return parts


def remove_similar(questions, threshold=0.80):
    if len(questions) <= 1:
        return questions

    vect = TfidfVectorizer(stop_words="english")
    X = vect.fit_transform(questions)
    sim = cosine_similarity(X)

    selected = []
    removed = set()

    for i in range(len(questions)):
        if i in removed:
            continue
        selected.append(questions[i])
        for j in range(i + 1, len(questions)):
            if sim[i][j] >= threshold:
                removed.add(j)
    return selected



def cluster_questions(questions, k=4):
    if len(questions) == 0:
        return {}

    if len(questions) < k:
        return {0: questions}

    vect = TfidfVectorizer(stop_words="english")
    X = vect.fit_transform(questions)

    model = KMeans(n_clusters=k, random_state=42, n_init=10)
    labels = model.fit_predict(X)

    clusters = {}
    for q, lab in zip(questions, labels):
        clusters.setdefault(int(lab), []).append(q)

    for cid in clusters:
        random.shuffle(clusters[cid])

    return clusters


def round_robin(clusters, needed):
    result = []
    if not clusters:
        return result

    ids = list(clusters.keys())
    random.shuffle(ids)

    while len(result) < needed:
        added = False
        for cid in ids:
            if clusters[cid]:
                result.append(clusters[cid].pop(0))
                added = True
                if len(result) == needed:
                    break
        if not added:
            break

    return result



def generate_paper(parts, exam):
    if exam not in PATTERNS:
        exam = "CAT2"

    pattern = PATTERNS[exam]
    A_marks = pattern["A"]["marks"]
    B_marks = pattern["B"]["marks"]

    partA_pool = remove_similar(parts.get("A", []), threshold=0.85)
    partB_pool = remove_similar(parts.get("B", []), threshold=0.85)


    partA_clusters = cluster_questions(partA_pool, k=4)
    partB_clusters = cluster_questions(partB_pool, k=4)

   
    partA = round_robin(partA_clusters, pattern["A"]["count"])


    needed_B_pairs = pattern["B"]["count"]
    needed_B_questions = needed_B_pairs * 2

    partB = round_robin(partB_clusters, needed_B_questions)

    
    while len(partB) < needed_B_questions and partB_pool:
        partB.append(random.choice(partB_pool))

    
    partA_out = []
    for i, q in enumerate(partA):
        partA_out.append({"qno": i + 1, "question": q, "marks": A_marks})

   
    startB = len(partA_out) + 1
    partB_out = []

    for i in range(needed_B_pairs):
        idx = i * 2
        qa = partB[idx] if idx < len(partB) else "----"
        qb = partB[idx + 1] if idx + 1 < len(partB) else "----"

        partB_out.append({
            "qno": startB + i,
            "a": qa,
            "b": qb,
            "marks": B_marks
        })

    return {"exam": exam, "partA": partA_out, "partB": partB_out}



def main():
    if len(sys.argv) < 3:
        print(json.dumps({"error": "Usage: python generate_paper.py <EXAM> <PDF1> <PDF2> ..."}))
        return

    exam = sys.argv[1]
    pdfs = sys.argv[2:]

    merged_parts = {"A": [], "B": [], "C": []}

    for pdf in pdfs:
        raw = extract_text_ocr(pdf)
        parts = parse_questions_by_part(raw)
        merged_parts["A"].extend(parts["A"])
        merged_parts["B"].extend(parts["B"])
        merged_parts["C"].extend(parts["C"])

    paper = generate_paper(merged_parts, exam)
    print(json.dumps(paper, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
