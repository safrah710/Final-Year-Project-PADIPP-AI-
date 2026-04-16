"""
Flask API for Adaptive Difficulty ML Model
Exposes REST endpoints for the Node.js backend to call
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
from adaptive_model import AdaptiveDifficultyModel
import os
import json

app = Flask(__name__)
CORS(app)  # Enable CORS for Express backend

# Initialize model
model = AdaptiveDifficultyModel()

# Load pre-trained model if exists, otherwise train new one
MODEL_PATH = 'models/adaptive_difficulty_model.pkl'

if os.path.exists(MODEL_PATH):
    print("Loading pre-trained model...")
    model.load_model(MODEL_PATH)
else:
    print("No pre-trained model found. Training new model...")
    model.train_model()
    model.save_model(MODEL_PATH)

@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'model_trained': model.is_trained,
        'version': '1.0.0'
    })

@app.route('/predict', methods=['POST'])
def predict_difficulty():
    """
    Predict next difficulty level for a student
    
    Expected JSON body:
    {
        "recent_10_accuracy": 85.0,
        "recent_5_accuracy": 90.0,
        "avg_time_per_question": 45.0,
        "time_trend": 0.1,
        "correct_streak": 3,
        "wrong_streak": 0,
        "topic_accuracy": 80.0,
        "questions_attempted": 15,
        "current_difficulty": "Medium",
        "difficulty_success_rate": 85.0,
        "accuracy_variance": 0.15,
        "time_variance": 0.12
    }
    """
    try:
        student_data = request.json
        
        # Validate required fields
        required_fields = [
            'recent_10_accuracy', 'recent_5_accuracy', 'avg_time_per_question',
            'current_difficulty', 'questions_attempted'
        ]
        
        missing_fields = [field for field in required_fields if field not in student_data]
        if missing_fields:
            return jsonify({
                'error': f'Missing required fields: {", ".join(missing_fields)}'
            }), 400
        
        # Get prediction
        prediction = model.predict_next_difficulty(student_data, use_ensemble=True)
        
        return jsonify({
            'success': True,
            'prediction': prediction
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/train', methods=['POST'])
def train_model():
    """
    Train/retrain the model with new data
    
    Expected JSON body:
    {
        "training_data": [...] // Array of student performance records
    }
    """
    try:
        data = request.json
        training_data = data.get('training_data')
        
        if not training_data:
            return jsonify({
                'error': 'No training data provided'
            }), 400
        
        # Convert to DataFrame and train
        import pandas as pd
        df = pd.DataFrame(training_data)
        
        metrics = model.train_model(training_data=df)
        model.save_model(MODEL_PATH)
        
        return jsonify({
            'success': True,
            'message': 'Model trained successfully',
            'metrics': metrics
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/batch-predict', methods=['POST'])
def batch_predict():
    """
    Predict difficulty for multiple students at once
    
    Expected JSON body:
    {
        "students": [
            {student_data_1},
            {student_data_2},
            ...
        ]
    }
    """
    try:
        data = request.json
        students = data.get('students', [])
        
        if not students:
            return jsonify({
                'error': 'No student data provided'
            }), 400
        
        predictions = []
        for student_data in students:
            prediction = model.predict_next_difficulty(student_data, use_ensemble=True)
            predictions.append({
                'student_id': student_data.get('student_id', 'unknown'),
                'prediction': prediction
            })
        
        return jsonify({
            'success': True,
            'predictions': predictions
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/model-info', methods=['GET'])
def model_info():
    """Get information about the current model"""
    return jsonify({
        'model_type': 'Ensemble (Random Forest + Gradient Boosting + Neural Network)',
        'is_trained': model.is_trained,
        'features': [
            'Overall accuracy (last 10)',
            'Recent accuracy (last 5)',
            'Average time per question',
            'Time trend',
            'Correct streak',
            'Wrong streak',
            'Topic accuracy',
            'Questions attempted',
            'Current difficulty',
            'Difficulty success rate',
            'Consistency score',
            'Speed consistency'
        ],
        'output_classes': ['Easy', 'Medium', 'Hard'],
        'version': '1.0.0'
    })

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5001))
    print(f"\n{'='*60}")
    print(f"Starting Flask ML API Server on port {port}")
    print(f"Model Status: {'Trained' if model.is_trained else 'Not Trained'}")
    print(f"{'='*60}\n")
    
    app.run(host='0.0.0.0', port=port, debug=True)