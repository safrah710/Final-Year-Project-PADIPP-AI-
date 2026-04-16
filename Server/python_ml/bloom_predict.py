import os
import sys
import json
import joblib

# Get base directory

base_dir = os.path.dirname(os.path.abspath(__file__))

# Load model and vectorizer

model_path = os.path.join(base_dir, "bloom_model.pkl")
vectorizer_path = os.path.join(base_dir, "bloom_vectorizer.pkl")

model = joblib.load(model_path)
vectorizer = joblib.load(vectorizer_path)

def main():
    try:
        input_data = json.loads(sys.stdin.read())
        questions = input_data.get("questions", [])
        results = []
        for q in questions:
            vec = vectorizer.transform([q])
            pred = model.predict(vec)[0]
            prob = model.predict_proba(vec).max()

            results.append({
                "question": q,
                "bloom": pred,
                "confidence": round(prob * 100, 2)
            })

        print(json.dumps({"results": results}, ensure_ascii=False))

    except Exception as e:
        print(json.dumps({"error": str(e)}))

if __name__ == "__main__":
    main()
