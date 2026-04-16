import os
import pandas as pd
import joblib
from sklearn.model_selection import train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report

# Get current file directory
base_dir = os.path.dirname(os.path.abspath(__file__))

# Correct CSV path
csv_path = os.path.join(base_dir, "bloom_dataset.csv")

# Load dataset
df = pd.read_csv(csv_path)

# Features and labels
X = df["Question"]
y = df["Bloom_Level"]

# Train-test split
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42
)

# TF-IDF Vectorizer
vectorizer = TfidfVectorizer(stop_words="english")
X_train_vec = vectorizer.fit_transform(X_train)
X_test_vec = vectorizer.transform(X_test)

# Train Model
model = LogisticRegression(max_iter=2000)
model.fit(X_train_vec, y_train)

# Evaluate
y_pred = model.predict(X_test_vec)

print("\nModel Performance:\n")
print(classification_report(y_test, y_pred))

# Save model and vectorizer inside same folder
model_path = os.path.join(base_dir, "bloom_model.pkl")
vectorizer_path = os.path.join(base_dir, "bloom_vectorizer.pkl")

joblib.dump(model, model_path)
joblib.dump(vectorizer, vectorizer_path)

print("\nBloom model & vectorizer saved successfully!")
