  import mongoose from "mongoose";
  const attemptSchema = new mongoose.Schema({
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    test: { type: mongoose.Schema.Types.ObjectId, ref: 'Test' },
    practiceMode: { type: Boolean, default: false },
    topic: String,
    difficulty: String,
    answers: [{
      question: { type: mongoose.Schema.Types.ObjectId, ref: 'Question' },
      selectedAnswer: Number,
      isCorrect: Boolean
    }],
    score: Number,
    totalQuestions: Number,
    timeTaken: Number, 
    completedAt: { type: Date, default: Date.now }
  });

const Attempt = mongoose.model("Attempt",  attemptSchema);

export default Attempt;