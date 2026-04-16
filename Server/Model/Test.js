import mongoose from "mongoose";

const testSchema = new mongoose.Schema({
    title: { type: String, required: true },
    description: String,
    questions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Question' }],
    duration: { type: Number, required: true }, 
    topics: [String],
    difficulty: String,
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    createdAt: { type: Date, default: Date.now }
  });
const Test = mongoose.model('Test', testSchema);
  export default Test;