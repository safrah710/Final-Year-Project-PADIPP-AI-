import mongoose from "mongoose";

  const questionSchema = new mongoose.Schema({
    question: { type: String, required: true },
    options: [{ type: String, required: true }],
    correctAnswer: { type: Number, required: true },
    topic: { type: String, required: true },
    difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], required: true },
    type: { type: String, enum: ['aptitude', 'technical'], required: true },
    explanation: String,
    createdBy: { type: String, default: 'admin' },
    isAIGenerated: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now }
  });
  

const Question= mongoose.model("Question", questionSchema);
export default Question;