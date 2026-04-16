import mongoose from "mongoose";

const questionPaperSchema = new mongoose.Schema({
  dept: String,
  subjectname: String,
  exam: String,
  year: Number,
  pdfUrl: String,
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const QuestionPaper = mongoose.model("QuestionPaper", questionPaperSchema);

export default QuestionPaper;