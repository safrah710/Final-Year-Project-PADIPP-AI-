 import mongoose from "mongoose";

 const performanceSchema = new mongoose.Schema({
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    topicPerformance: [{
      topic: String,
      attempted: Number,
      correct: Number,
      accuracy: Number
    }],
    difficultyPerformance: [{
      difficulty: String,
      attempted: Number,
      correct: Number,
      accuracy: Number
    }],
    predictedScore: Number,
    readinessLevel: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced', 'Expert'] },
    recommendedTopics: [String],
    lastUpdated: { type: Date, default: Date.now }
  });
 const Performance = mongoose.model('Performance', performanceSchema);
 export default Performance;