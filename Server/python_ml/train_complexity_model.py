import os
import pandas as pd
import joblib
from sklearn.model_selection import train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report

base_dir = os.path.dirname(os.path.abspath(__file__))
data_path = os.path.join(base_dir, "complexity_dataset.csv")

df = pd.read_csv(data_path)

df = df.dropna()
df["Question"] = df["Question"].astype(str)
df["Marks"] = df["Marks"].astype(int)
df["Level"] = df["Level"].astype(int)

# Combine question + marks as feature
df["Combined"] = df["Question"] + " Marks:" + df["Marks"].astype(str)

X = df["Combined"]
y = df["Level"]

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42
)

vectorizer = TfidfVectorizer(stop_words="english")
X_train_vec = vectorizer.fit_transform(X_train)
X_test_vec = vectorizer.transform(X_test)

model = RandomForestClassifier(n_estimators=200, random_state=42)
model.fit(X_train_vec, y_train)
print(model.accuracy())

y_pred = model.predict(X_test_vec)
print(classification_report(y_test, y_pred))


joblib.dump(model, os.path.join(base_dir, "complexity_model.pkl"))
joblib.dump(vectorizer, os.path.join(base_dir, "complexity_vectorizer.pkl"))

print("✅ Complexity model trained and saved successfully!")
