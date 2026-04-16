import axios from 'axios';
class MLService {
  constructor() {
    this.apiClient = axios.create({
      baseURL: process.env.ML_API_URL || 'http://localhost:5001',
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json'
      }
    });
  }

  async checkHealth() {
    try {
      const response = await this.apiClient.get('/health');
      return response.data;
    } catch (error) {
      console.error('ML Service health check failed:', error.message);
      return { status: 'unhealthy', error: error.message };
    }
  }

  async predictDifficulty(studentMetrics) {
    try {
      const response = await this.apiClient.post('/predict', studentMetrics);
      return response.data;
    } catch (error) {
      console.error('ML prediction failed:', error.message);
      return this.fallbackPrediction(studentMetrics);
    }
  }

  async batchPredict(studentsData) {
    try {
      const response = await this.apiClient.post('/batch-predict', {
        students: studentsData
      });
      return response.data;
    } catch (error) {
      console.error('Batch prediction failed:', error.message);
      throw error;
    }
  }

  fallbackPrediction(metrics) {
    const { recent_5_accuracy, correct_streak, wrong_streak, current_difficulty } = metrics;

    let score = recent_5_accuracy || 50;
    if (correct_streak >= 3) score += 15;
    if (wrong_streak >= 2) score -= 15;

    let prediction;
    if (score >= 75) prediction = 'Hard';
    else if (score >= 45) prediction = 'Medium';
    else prediction = 'Easy';

    return {
      success: true,
      prediction: {
        recommended_difficulty: prediction,
        confidence: 65.0,
        explanation: 'Rule-based fallback (ML service unavailable)',
        should_change: prediction !== current_difficulty,
        probabilities: {
          Easy: 33.33,
          Medium: 33.33,
          Hard: 33.33
        }
      }
    };
  }

  calculateStudentMetrics(attempts, currentTopic = null) {
    if (!attempts || attempts.length === 0) {
      return this.getDefaultMetrics();
    }

    const sortedAttempts = [...attempts].sort(
      (a, b) => new Date(b.completedAt) - new Date(a.completedAt)
    );

    const recentAttempts = sortedAttempts.slice(0, 10);
    const last5Attempts = sortedAttempts.slice(0, 5);

    const recent10Accuracy = this.calculateAverageAccuracy(recentAttempts);
    const recent5Accuracy = this.calculateAverageAccuracy(last5Attempts);

    const avgTimePerQuestion = this.calculateAverageTime(recentAttempts);
    const timeTrend = this.calculateTimeTrend(recentAttempts);

    const { correctStreak, wrongStreak } = this.calculateStreaks(sortedAttempts);

    let topicAccuracy = recent10Accuracy;
    let questionsAttempted = recentAttempts.reduce((sum, a) => sum + a.totalQuestions, 0);

    if (currentTopic) {
      const topicAttempts = sortedAttempts.filter(a => a.topic === currentTopic);
      if (topicAttempts.length > 0) {
        topicAccuracy = this.calculateAverageAccuracy(topicAttempts);
        questionsAttempted = topicAttempts.reduce((sum, a) => sum + a.totalQuestions, 0);
      }
    }

    const lastAttempt = sortedAttempts[0];
    const currentDifficulty = lastAttempt.difficulty || 'Medium';

    const difficultyAttempts = sortedAttempts.filter(
      a => a.difficulty === currentDifficulty
    );
    const difficultySuccessRate = this.calculateAverageAccuracy(difficultyAttempts);

    const accuracyVariance = this.calculateVariance(
      recentAttempts.map(a => (a.score / a.totalQuestions) * 100)
    );
    const timeVariance = this.calculateVariance(
      recentAttempts.map(a => a.timeTaken / a.totalQuestions)
    );

    return {
      recent_10_accuracy: recent10Accuracy,
      recent_5_accuracy: recent5Accuracy,
      avg_time_per_question: avgTimePerQuestion,
      time_trend: timeTrend,
      correct_streak: correctStreak,
      wrong_streak: wrongStreak,
      topic_accuracy: topicAccuracy,
      questions_attempted: questionsAttempted,
      current_difficulty: currentDifficulty,
      difficulty_success_rate: difficultySuccessRate,
      accuracy_variance: accuracyVariance / 100,
      time_variance: timeVariance / 100
    };
  }

  calculateAverageAccuracy(attempts) {
    if (attempts.length === 0) return 50.0;

    const totalCorrect = attempts.reduce((sum, a) => {
      const correct = a.answers.filter(ans => ans.isCorrect).length;
      return sum + correct;
    }, 0);

    const totalQuestions = attempts.reduce((sum, a) => sum + a.totalQuestions, 0);

    return totalQuestions > 0 ? (totalCorrect / totalQuestions) * 100 : 50.0;
  }

  calculateAverageTime(attempts) {
    if (attempts.length === 0) return 60.0;

    const totalTime = attempts.reduce((sum, a) => sum + a.timeTaken, 0);
    const totalQuestions = attempts.reduce((sum, a) => sum + a.totalQuestions, 0);

    return totalQuestions > 0 ? totalTime / totalQuestions : 60.0;
  }

  calculateTimeTrend(attempts) {
    if (attempts.length < 2) return 0.0;

    const recentAvg = this.calculateAverageTime(attempts.slice(0, 3));
    const olderAvg = this.calculateAverageTime(attempts.slice(3, 6));

    if (olderAvg === 0) return 0.0;

    const trend = (olderAvg - recentAvg) / olderAvg;
    return Math.max(-1, Math.min(1, trend));
  }

  calculateStreaks(attempts) {
    let correctStreak = 0;
    let wrongStreak = 0;

    for (const attempt of attempts) {
      const allCorrect = attempt.answers.every(a => a.isCorrect);
      const allWrong = attempt.answers.every(a => !a.isCorrect);

      if (allCorrect) {
        correctStreak++;
        wrongStreak = 0;
      } else if (allWrong) {
        wrongStreak++;
        correctStreak = 0;
      } else {
        break;
      }
    }

    return { correctStreak, wrongStreak };
  }

  calculateVariance(values) {
    if (values.length === 0) return 0;

    const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
    const squaredDiffs = values.map(val => Math.pow(val - mean, 2));
    const variance = squaredDiffs.reduce((sum, val) => sum + val, 0) / values.length;

    return Math.sqrt(variance);
  }

  getDefaultMetrics() {
    return {
      recent_10_accuracy: 50.0,
      recent_5_accuracy: 50.0,
      avg_time_per_question: 60.0,
      time_trend: 0.0,
      correct_streak: 0,
      wrong_streak: 0,
      topic_accuracy: 50.0,
      questions_attempted: 0,
      current_difficulty: 'Easy',
      difficulty_success_rate: 50.0,
      accuracy_variance: 0.2,
      time_variance: 0.2
    };
  }
}

// ✅ ES Module export
const mlService = new MLService();
export default mlService;