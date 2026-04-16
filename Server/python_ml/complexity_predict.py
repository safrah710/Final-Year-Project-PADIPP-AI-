import sys
import json
import joblib
import os

base_dir = os.path.dirname(os.path.abspath(__file__))

model = joblib.load(os.path.join(base_dir, "complexity_model.pkl"))
vectorizer = joblib.load(os.path.join(base_dir, "complexity_vectorizer.pkl"))

data = json.loads(sys.stdin.read())
questions = data["questions"]

results = []

for q in questions:
    combined = q["text"] + " Marks:" + str(q["marks"])

    vec = vectorizer.transform([combined])
    prediction = model.predict(vec)[0]
    proba = model.predict_proba(vec)[0]
    confidence = round(max(proba) * 100, 2)

    # Hybrid rule (realistic improvement)
    if q["marks"] <= 2:
        prediction = 0
        confidence = 95.0

    label_map = {0: "Easy", 1: "Medium", 2: "Hard"}

    # Predict time based on level
    time_map = {0: 2, 1: 8, 2: 25}

    results.append({
        "difficulty": label_map[prediction],
        "confidence": confidence,
        "time": time_map[prediction]
    })

print(json.dumps({"results": results}))
