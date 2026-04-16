import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.neural_network import MLPClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, classification_report
import joblib
import json
from datetime import datetime

class AdaptiveDifficultyModel:
    def __init__(self):
        self.rf_model = RandomForestClassifier(
            n_estimators=100,
            max_depth=10,
            random_state=42,
            class_weight='balanced'
        )
        
        self.gb_model = GradientBoostingClassifier(
            n_estimators=100,
            learning_rate=0.1,
            max_depth=5,
            random_state=42
        )
        
        self.nn_model = MLPClassifier(
            hidden_layer_sizes=(64, 32, 16),
            activation='relu',
            solver='adam',
            max_iter=500,
            random_state=42,
            early_stopping=True
        )
        
        self.scaler = StandardScaler()
        self.difficulty_map = {'Easy': 0, 'Medium': 1, 'Hard': 2}
        self.reverse_difficulty_map = {0: 'Easy', 1: 'Medium', 2: 'Hard'}
        self.is_trained = False
        
    def extract_features(self, student_data):
        
        features = []
        
        # 1. Overall accuracy (last 10 questions)
        recent_10 = student_data.get('recent_10_accuracy', 50.0)
        features.append(recent_10 / 100.0)
        
        # 2. Recent accuracy (last 5 questions)
        recent_5 = student_data.get('recent_5_accuracy', 50.0)
        features.append(recent_5 / 100.0)
        
        # 3. Average time per question (normalized by difficulty)
        avg_time = student_data.get('avg_time_per_question', 60.0)
        current_diff = student_data.get('current_difficulty', 'Medium')
        expected_time = {'Easy': 45, 'Medium': 60, 'Hard': 90}[current_diff]
        normalized_time = min(avg_time / expected_time, 2.0)  # Cap at 2x
        features.append(normalized_time)
        
        # 4. Time trend (positive = getting faster)
        time_trend = student_data.get('time_trend', 0.0)  # -1 to 1
        features.append(time_trend)
        
        # 5. Correct streak
        correct_streak = min(student_data.get('correct_streak', 0), 10) / 10.0
        features.append(correct_streak)
        
        # 6. Wrong streak
        wrong_streak = min(student_data.get('wrong_streak', 0), 5) / 5.0
        features.append(wrong_streak)
        
        # 7. Topic accuracy
        topic_accuracy = student_data.get('topic_accuracy', 50.0) / 100.0
        features.append(topic_accuracy)
        
        # 8. Questions attempted in topic (normalized)
        questions_attempted = min(student_data.get('questions_attempted', 0), 50) / 50.0
        features.append(questions_attempted)
        
        # 9. Current difficulty level (one-hot encoded)
        current_diff_encoded = self.difficulty_map.get(current_diff, 1) / 2.0
        features.append(current_diff_encoded)
        
        # 10. Success rate at current difficulty
        diff_success_rate = student_data.get('difficulty_success_rate', 50.0) / 100.0
        features.append(diff_success_rate)
        
        # 11. Consistency score (1 - variance)
        consistency = 1.0 - min(student_data.get('accuracy_variance', 0.2), 1.0)
        features.append(consistency)
        
        # 12. Speed consistency
        speed_consistency = 1.0 - min(student_data.get('time_variance', 0.2), 1.0)
        features.append(speed_consistency)
        
        return np.array(features).reshape(1, -1)
    
    def train_model(self, training_data_path=None, training_data=None):
  
        
        if training_data_path:
            df = pd.read_csv(training_data_path)
        elif training_data is not None:
            df = training_data
        else:
            # Generate synthetic training data if none provided
            df = self._generate_synthetic_data(1000)
        
        # Extract features
        X = []
        y = []
        
        for _, row in df.iterrows():
            student_data = row.to_dict()
            features = self.extract_features(student_data)
            X.append(features[0])
            
            # Target: optimal next difficulty
            next_difficulty = student_data.get('optimal_next_difficulty', 'Medium')
            y.append(self.difficulty_map[next_difficulty])
        
        X = np.array(X)
        y = np.array(y)
        
        # Split data
        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.2, random_state=42, stratify=y
        )

        X_train_scaled = self.scaler.fit_transform(X_train)
        X_test_scaled = self.scaler.transform(X_test)
        
        print("Training Random Forest...")
        self.rf_model.fit(X_train_scaled, y_train)
        rf_pred = self.rf_model.predict(X_test_scaled)
        rf_accuracy = accuracy_score(y_test, rf_pred)
        print(f"Random Forest Accuracy: {rf_accuracy:.3f}")
        
        print("\nTraining Gradient Boosting...")
        self.gb_model.fit(X_train_scaled, y_train)
        gb_pred = self.gb_model.predict(X_test_scaled)
        gb_accuracy = accuracy_score(y_test, gb_pred)
        print(f"Gradient Boosting Accuracy: {gb_accuracy:.3f}")
        
        print("\nTraining Neural Network...")
        self.nn_model.fit(X_train_scaled, y_train)
        nn_pred = self.nn_model.predict(X_test_scaled)
        nn_accuracy = accuracy_score(y_test, nn_pred)
        print(f"Neural Network Accuracy: {nn_accuracy:.3f}")
        
        print("\n" + "="*50)
        print("CLASSIFICATION REPORT (Neural Network)")
        print("="*50)
        print(classification_report(y_test, nn_pred, 
              target_names=['Easy', 'Medium', 'Hard']))
        
        self.is_trained = True
        
        return {
            'rf_accuracy': rf_accuracy,
            'gb_accuracy': gb_accuracy,
            'nn_accuracy': nn_accuracy
        }
    
    def predict_next_difficulty(self, student_data, use_ensemble=True):
        
        if not self.is_trained:
            print("Warning: Model not trained. Using rule-based fallback.")
            return self._rule_based_prediction(student_data)
        
        features = self.extract_features(student_data)
        features_scaled = self.scaler.transform(features)
        
        if use_ensemble:
            # Get predictions from all models
            rf_pred = self.rf_model.predict(features_scaled)[0]
            rf_proba = self.rf_model.predict_proba(features_scaled)[0]
            
            gb_pred = self.gb_model.predict(features_scaled)[0]
            gb_proba = self.gb_model.predict_proba(features_scaled)[0]
            
            nn_pred = self.nn_model.predict(features_scaled)[0]
            nn_proba = self.nn_model.predict_proba(features_scaled)[0]
            
            # Weighted ensemble voting
            ensemble_proba = (0.35 * rf_proba + 0.35 * gb_proba + 0.30 * nn_proba)
            final_prediction = np.argmax(ensemble_proba)
            confidence = ensemble_proba[final_prediction] * 100
            
            # Get individual model predictions for analysis
            model_predictions = {
                'random_forest': self.reverse_difficulty_map[rf_pred],
                'gradient_boosting': self.reverse_difficulty_map[gb_pred],
                'neural_network': self.reverse_difficulty_map[nn_pred]
            }
        else:
            # Use only Neural Network
            nn_pred = self.nn_model.predict(features_scaled)[0]
            nn_proba = self.nn_model.predict_proba(features_scaled)[0]
            final_prediction = nn_pred
            confidence = nn_proba[final_prediction] * 100
            model_predictions = None
        
        # Apply smoothing to prevent drastic jumps
        current_diff = student_data.get('current_difficulty', 'Medium')
        smoothed_prediction = self._apply_smoothing(
            current_diff, 
            self.reverse_difficulty_map[final_prediction],
            student_data.get('questions_attempted', 0)
        )
        
        # Generate explanation
        explanation = self._generate_explanation(student_data, smoothed_prediction)
        
        return {
            'recommended_difficulty': smoothed_prediction,
            'confidence': round(confidence, 2),
            'raw_prediction': self.reverse_difficulty_map[final_prediction],
            'probabilities': {
                'Easy': round(ensemble_proba[0] * 100, 2) if use_ensemble else round(nn_proba[0] * 100, 2),
                'Medium': round(ensemble_proba[1] * 100, 2) if use_ensemble else round(nn_proba[1] * 100, 2),
                'Hard': round(ensemble_proba[2] * 100, 2) if use_ensemble else round(nn_proba[2] * 100, 2)
            },
            'model_predictions': model_predictions,
            'explanation': explanation,
            'should_change': smoothed_prediction != current_diff
        }
    
    def _apply_smoothing(self, current_diff, predicted_diff, questions_attempted):
        """Prevent rapid difficulty changes"""
        
        # Need at least 3 questions before changing difficulty
        if questions_attempted < 3:
            return current_diff
        
        diff_order = {'Easy': 0, 'Medium': 1, 'Hard': 2}
        current_level = diff_order[current_diff]
        predicted_level = diff_order[predicted_diff]
        
        # Don't jump more than 1 level
        if abs(predicted_level - current_level) > 1:
            if predicted_level > current_level:
                return 'Medium'
            else:
                return 'Medium'
        
        return predicted_diff
    
    def _generate_explanation(self, student_data, prediction):
        """Generate human-readable explanation for prediction"""
        
        reasons = []
        
        # Accuracy analysis
        recent_accuracy = student_data.get('recent_5_accuracy', 50)
        if recent_accuracy >= 80:
            reasons.append(f"High accuracy ({recent_accuracy}%)")
        elif recent_accuracy <= 40:
            reasons.append(f"Lower accuracy ({recent_accuracy}%)")
        
        # Speed analysis
        avg_time = student_data.get('avg_time_per_question', 60)
        current_diff = student_data.get('current_difficulty', 'Medium')
        expected_time = {'Easy': 45, 'Medium': 60, 'Hard': 90}[current_diff]
        
        if avg_time < expected_time * 0.8:
            reasons.append("Fast response time")
        elif avg_time > expected_time * 1.3:
            reasons.append("Taking more time to answer")
        
        # Streak analysis
        correct_streak = student_data.get('correct_streak', 0)
        wrong_streak = student_data.get('wrong_streak', 0)
        
        if correct_streak >= 3:
            reasons.append(f"On a {correct_streak} question streak")
        if wrong_streak >= 2:
            reasons.append(f"{wrong_streak} recent mistakes")
        
        # Topic mastery
        topic_accuracy = student_data.get('topic_accuracy', 50)
        if topic_accuracy >= 75:
            reasons.append("Strong topic mastery")
        elif topic_accuracy <= 45:
            reasons.append("Building topic knowledge")
        
        if prediction == 'Hard':
            reasons.append("Ready for challenging questions")
        elif prediction == 'Easy':
            reasons.append("Consolidating fundamentals")
        
        return " | ".join(reasons) if reasons else "Maintaining current level"
    
    def _rule_based_prediction(self, student_data):
        """Fallback rule-based prediction when model is not trained"""
        
        recent_accuracy = student_data.get('recent_5_accuracy', 50)
        correct_streak = student_data.get('correct_streak', 0)
        wrong_streak = student_data.get('wrong_streak', 0)
        current_diff = student_data.get('current_difficulty', 'Medium')
        
        score = recent_accuracy
        if correct_streak >= 3:
            score += 15
        if wrong_streak >= 2:
            score -= 15
        
        if score >= 75:
            prediction = 'Hard'
        elif score >= 45:
            prediction = 'Medium'
        else:
            prediction = 'Easy'
        
        prediction = self._apply_smoothing(
            current_diff, prediction, 
            student_data.get('questions_attempted', 0)
        )
        
        return {
            'recommended_difficulty': prediction,
            'confidence': 70.0,
            'raw_prediction': prediction,
            'probabilities': {'Easy': 33.33, 'Medium': 33.33, 'Hard': 33.33},
            'model_predictions': None,
            'explanation': 'Rule-based prediction (model not trained)',
            'should_change': prediction != current_diff
        }
    
    def _generate_synthetic_data(self, n_samples):
        """Generate synthetic training data for model initialization"""
        
        np.random.seed(42)
        data = []
        
        for _ in range(n_samples):
            # Generate realistic student performance data
            overall_skill = np.random.beta(3, 3)  # Bell curve around 0.5
            
            recent_10_acc = np.clip(overall_skill * 100 + np.random.normal(0, 10), 0, 100)
            recent_5_acc = np.clip(recent_10_acc + np.random.normal(0, 15), 0, 100)
            
            current_diff = np.random.choice(['Easy', 'Medium', 'Hard'])
            expected_time = {'Easy': 45, 'Medium': 60, 'Hard': 90}[current_diff]
            avg_time = expected_time * np.random.uniform(0.7, 1.5)
            
            time_trend = np.random.uniform(-0.3, 0.3)
            correct_streak = np.random.poisson(2) if recent_5_acc > 60 else 0
            wrong_streak = np.random.poisson(1) if recent_5_acc < 50 else 0
            
            topic_accuracy = np.clip(overall_skill * 100 + np.random.normal(0, 15), 0, 100)
            questions_attempted = np.random.randint(5, 50)
            diff_success_rate = np.clip(recent_10_acc + np.random.normal(0, 10), 0, 100)
            
            accuracy_variance = np.random.uniform(0.05, 0.3)
            time_variance = np.random.uniform(0.05, 0.3)
            
            # Determine optimal next difficulty based on rules
            performance_score = (
                recent_5_acc * 0.4 + 
                topic_accuracy * 0.3 + 
                diff_success_rate * 0.3
            )
            
            if correct_streak >= 4:
                performance_score += 10
            if wrong_streak >= 3:
                performance_score -= 15
            if avg_time < expected_time * 0.8:
                performance_score += 5
            
            if performance_score >= 75:
                optimal_diff = 'Hard'
            elif performance_score >= 50:
                optimal_diff = 'Medium'
            else:
                optimal_diff = 'Easy'
            
            data.append({
                'recent_10_accuracy': recent_10_acc,
                'recent_5_accuracy': recent_5_acc,
                'avg_time_per_question': avg_time,
                'time_trend': time_trend,
                'correct_streak': correct_streak,
                'wrong_streak': wrong_streak,
                'topic_accuracy': topic_accuracy,
                'questions_attempted': questions_attempted,
                'current_difficulty': current_diff,
                'difficulty_success_rate': diff_success_rate,
                'accuracy_variance': accuracy_variance,
                'time_variance': time_variance,
                'optimal_next_difficulty': optimal_diff
            })
        
        return pd.DataFrame(data)
    
    def save_model(self, path='models/adaptive_difficulty_model.pkl'):
        """Save trained model to disk"""
        import os
        os.makedirs(os.path.dirname(path), exist_ok=True)
        
        model_data = {
            'rf_model': self.rf_model,
            'gb_model': self.gb_model,
            'nn_model': self.nn_model,
            'scaler': self.scaler,
            'is_trained': self.is_trained
        }
        joblib.dump(model_data, path)
        print(f"Model saved to {path}")
    
    def load_model(self, path='models/adaptive_difficulty_model.pkl'):
        """Load trained model from disk"""
        model_data = joblib.load(path)
        self.rf_model = model_data['rf_model']
        self.gb_model = model_data['gb_model']
        self.nn_model = model_data['nn_model']
        self.scaler = model_data['scaler']
        self.is_trained = model_data['is_trained']
        print(f"Model loaded from {path}")


# Example usage and testing
if __name__ == "__main__":
    print("="*60)
    print("ADAPTIVE DIFFICULTY ML MODEL - TRAINING & TESTING")
    print("="*60)
    
    # Initialize model
    model = AdaptiveDifficultyModel()
    
    # Train model with synthetic data
    print("\n1. Training model with 1000 synthetic samples...")
    metrics = model.train_model()
    
    # Save model
    print("\n2. Saving model...")
    model.save_model()
    
    # Test predictions
    print("\n3. Testing predictions...")
    print("="*60)
    
    # Test case 1: High performer
    test_case_1 = {
        'recent_10_accuracy': 85.0,
        'recent_5_accuracy': 90.0,
        'avg_time_per_question': 40.0,
        'time_trend': 0.2,
        'correct_streak': 5,
        'wrong_streak': 0,
        'topic_accuracy': 80.0,
        'questions_attempted': 15,
        'current_difficulty': 'Medium',
        'difficulty_success_rate': 85.0,
        'accuracy_variance': 0.1,
        'time_variance': 0.15
    }
    
    print("\nTest Case 1: High Performer")
    print("-" * 60)
    prediction_1 = model.predict_next_difficulty(test_case_1)
    print(json.dumps(prediction_1, indent=2))
    
    # Test case 2: Struggling student
    test_case_2 = {
        'recent_10_accuracy': 35.0,
        'recent_5_accuracy': 30.0,
        'avg_time_per_question': 85.0,
        'time_trend': -0.1,
        'correct_streak': 0,
        'wrong_streak': 4,
        'topic_accuracy': 40.0,
        'questions_attempted': 12,
        'current_difficulty': 'Medium',
        'difficulty_success_rate': 35.0,
        'accuracy_variance': 0.25,
        'time_variance': 0.3
    }
    
    print("\nTest Case 2: Struggling Student")
    print("-" * 60)
    prediction_2 = model.predict_next_difficulty(test_case_2)
    print(json.dumps(prediction_2, indent=2))
    
    # Test case 3: Average performer
    test_case_3 = {
        'recent_10_accuracy': 60.0,
        'recent_5_accuracy': 65.0,
        'avg_time_per_question': 55.0,
        'time_trend': 0.0,
        'correct_streak': 2,
        'wrong_streak': 1,
        'topic_accuracy': 58.0,
        'questions_attempted': 20,
        'current_difficulty': 'Easy',
        'difficulty_success_rate': 62.0,
        'accuracy_variance': 0.18,
        'time_variance': 0.20
    }
    
    print("\nTest Case 3: Average Performer")
    print("-" * 60)
    prediction_3 = model.predict_next_difficulty(test_case_3)
    print(json.dumps(prediction_3, indent=2))
    
    print("\n" + "="*60)
    print("Training and testing completed successfully!")
    print("="*60)