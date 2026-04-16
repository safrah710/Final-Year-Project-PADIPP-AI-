import mlService from "./MLservice.js";
import Test from "../Model/Test.js";
import User from "../Model/User.js";
import Question from "../Model/Question.js";
import Attempt from "../Model/Attempt.js";
import Performance from "../Model/performance.js";
import bcrypt from "bcrypt";         
import jwt from "jsonwebtoken";     
import 'dotenv/config.js';

// if Node < 18
// import fetch from "node-fetch";

const JWT_SECRET = process.env.JWT_SECRET|| "your-secret-key";
// app.post('/api/auth/register' 
const reg=  async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({ name, email, password: hashedPassword, role: role || 'student' });
    await user.save();

    // Create performance record for students
    if (user.role === 'student') {
      await Performance.create({ student: user._id });
    }

    const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET);
    res.status(201).json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}

// app.post('/api/auth/login'

const login= async (req, res) => {
  try {
    const { email, password } = req.body;
    
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET);
    res.json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};



// app.post('/api/questions', authenticateToken, isAdmin
  
const question= async (req, res) => {
  try {
    const question = new Question(req.body);
    await question.save();
    res.status(201).json(question);
  } catch (error) {
    res.status(500).json({ message: 'Error creating question', error: error.message });
  }
}

// app.get('/api/questions', authenticateToken
  const getquestion=async (req, res) => {
  try {
    const { topic, difficulty, type, limit } = req.query;
    const filter = {};
    
    if (topic) filter.topic = topic;
    if (difficulty) filter.difficulty = difficulty;
    if (type) filter.type = type;

    let query = Question.find(filter);
    if (limit) query = query.limit(parseInt(limit));
    
    const questions = await query;
    res.json(questions);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching questions', error: error.message });
  }
}

// app.put('/api/questions/:id', authenticateToken, isAdmin
const put=async (req, res) => {
  try {
    const question = await Question.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(question);
  } catch (error) {
    res.status(500).json({ message: 'Error updating question', error: error.message });
  }
}

// app.delete('/api/questions/:id', authenticateToken, isAdmin
  
  const deletequestion=async (req, res) => {
  try {
    await Question.findByIdAndDelete(req.params.id);
    res.json({ message: 'Question deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting question', error: error.message });
  }
}

// app.post('/api/student_questions/generate', authenticateToken

const gen_question = async (req, res) => {
  try {
    const { topic, difficulty, count } = req.body.params;

    console.log(req.body);

    // 🔥 Step 1: Topic Mapping
    let finalTopics = [];

    if (topic.toLowerCase() === "technical") {
      finalTopics = [
        "Computer Networks",
        "OOPS",
        "DBMS",
        "Cyber Security",
        "Cloud Computing",
        "MongoDB",
        "MySQL"
      ];
    } 
    else if (topic.toLowerCase() === "aptitude") {
      finalTopics = [
        "Quantitative Aptitude",
        "Logical Reasoning",
        "Verbal Ability"
      ];
    } 
    else {
      finalTopics = [topic]; // normal case
    }

    // 🔥 Step 2: Distribute Questions
    const questionsPerTopic = Math.ceil(count / finalTopics.length);

    // 🔥 Step 3: API Call
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.GROQ_API_KEY}`
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          {
            role: 'system',
            content: 'You are an expert at creating multiple choice questions. Return ONLY valid JSON arrays, no markdown, no extra text.'
          },
          {
            role: 'user',
            content: `Generate ${count} ${difficulty} level MCQ questions.

Each of these topics should have approximately ${questionsPerTopic} questions:
${finalTopics.join(", ")}

Return this exact JSON structure:
[{"question": "text", "options": ["A", "B", "C", "D"], "correctAnswer": 0, "explanation": "text"}]`
          }
        ],
        temperature: 0.7,
        max_tokens: 2000
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`Groq API Error: ${errorData.error?.message || 'Unknown error'}`);
    }

    const data = await response.json();

    let rawText = data.choices[0].message.content;

    // 🔥 Step 4: Clean AI Response
    rawText = rawText
      .replace(/```json\n?/g, '')
      .replace(/```\n?/g, '')
      .trim();

    let generatedQuestions;

    try {
      generatedQuestions = JSON.parse(rawText);
    } catch (err) {
      // fallback extraction
      const jsonMatch = rawText.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        generatedQuestions = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("AI returned invalid JSON: " + rawText.substring(0, 200));
      }
    }

    // 🔥 Step 5: Validation
    if (!Array.isArray(generatedQuestions) || generatedQuestions.length === 0) {
      throw new Error("Invalid questions format");
    }

    // 🔥 Step 6: Attach Metadata
    const finalQuestion = generatedQuestions.map(q => ({
      ...q,
      difficulty,
      topic
    }));

    console.log(finalQuestion);

    res.json(finalQuestion);

  } catch (error) {
    console.error('Question generation error:', error);
    res.status(500).json({
      message: "Error generating questions",
      error: error.message
    });
  }
};

// app.post('/api/questions/generate', authenticateToken
  
  const generate_question1=async (req, res) => {
  console.log(process.env.GROQ_API_KEY);
  
  try {
    const { topic, difficulty, count } = req.body;

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.GROQ_API_KEY}`
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          {
            role: 'system',
            content: 'You are an expert at creating multiple choice questions. Return ONLY valid JSON arrays, no markdown, no extra text.'
          },
          {
            role: 'user',
            content: `Generate ${count} ${difficulty} level MCQ questions on "${topic}".
Return this exact JSON structure:
[{"question": "text", "options": ["A", "B", "C", "D"], "correctAnswer": 0, "explanation": "text"}]`
          }
        ],
        temperature: 0.7,
        max_tokens: 2000
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`Groq API Error: ${errorData.error?.message || 'Unknown error'}`);
    }

    const data = await response.json();

    console.log(data)
    let rawText = data.choices[0].message.content;

    
    rawText = rawText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();

    let generatedQuestions;
    try {
      generatedQuestions = JSON.parse(rawText);
    } catch (err) {
      
      const jsonMatch = rawText.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        generatedQuestions = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("AI returned invalid JSON: " + rawText.substring(0, 200));
      }
    }

    
    if (!Array.isArray(generatedQuestions) || generatedQuestions.length === 0) {
      throw new Error("Invalid questions format");
    }

    
    const savedQuestions = await Promise.all(
      generatedQuestions.map(q =>
        Question.create({
          ...q,
          topic,
          difficulty,
          type: "technical",
          isAIGenerated: true
        })
      )
    );

    res.json(savedQuestions);

  } catch (error) {
    console.error('Question generation error:', error);
    res.status(500).json({
      message: "Error generating questions",
      error: error.message
    });
  }
}

// app.post('/api/tests', authenticateToken, isAdmin, 
  
  const test_post=async (req, res) => {
  try {
    const test = new Test({ ...req.body, createdBy: req.user.id });
    await test.save();
    res.status(201).json(test);
  } catch (error) {
    res.status(500).json({ message: 'Error creating test', error: error.message });
  }
}

// app.get('/api/tests', authenticateToken,
  
  const test_get=async (req, res) => {
  try {
    const tests = await Test.find().populate('questions');
    res.json(tests);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching tests', error: error.message });
  }
}
// DELETE TEST (Admin only)
const test_delete = async (req, res) => {
  try {
    const testId = req.params.id;

    // check role
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin only.' });
    }

    const deletedTest = await Test.findByIdAndDelete(testId);

    if (!deletedTest) {
      return res.status(404).json({ message: 'Test not found' });
    }

    res.json({ message: 'Test deleted successfully' });

  } catch (error) {
    res.status(500).json({ message: 'Error deleting test', error: error.message });
  }
};

// app.get('/api/tests/:id', authenticateToken, 
  
  const test_get_id=async (req, res) => {
  try {
    const test = await Test.findById(req.params.id).populate('questions');
    res.json(test);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching test', error: error.message });
  }
}

// app.post('/api/attempts', authenticateToken, 
 const attempt_post=async (req, res) => {
  try {
    const attempt = new Attempt({ ...req.body, student: req.user.id });
    
    // Calculate score
    const correctAnswers = attempt.answers.filter(a => a.isCorrect).length;
    attempt.score = (correctAnswers / attempt.totalQuestions) * 100;
    
    await attempt.save();
    
    // Update performance
    await updatePerformance(req.user.id);
    
    // Get next difficulty recommendation
    const attempts = await Attempt.find({ student: req.user.id })
      .populate('answers.question')
      .sort({ completedAt: -1 })
      .limit(20);
    
    const metrics = mlService.calculateStudentMetrics(attempts, attempt.topic);
    const prediction = await mlService.predictDifficulty(metrics);
    
    res.status(201).json({
      attempt: attempt,
      next_recommendation: {
        difficulty: prediction.prediction.recommended_difficulty,
        confidence: prediction.prediction.confidence,
        explanation: prediction.prediction.explanation,
        should_change: prediction.prediction.should_change
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Error saving attempt', error: error.message });
  }
}

// app.get('/api/attempts', authenticateToken, 
  const attempt_get=async (req, res) => {
  try {
    const attempts = await Attempt.find({ student: req.user.id })
      .populate('test')
      .sort({ completedAt: -1 });
    res.json(attempts);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching attempts', error: error.message });
  }
  }


// app.get('/api/performance', authenticateToken, 
const performance = async (req, res) => {
  try {
    let performanceData = await Performance.findOne({ student: req.user.id });

    if (!performanceData) {
      performanceData = await Performance.create({ student: req.user.id });
    }

    res.json(performanceData);
  } catch (error) {
    res.status(500).json({
      message: 'Error fetching performance',
      error: error.message
    });
  }
};


async function updatePerformance(studentId) {
  const attempts = await Attempt.find({ student: studentId }).populate('answers.question');
  
  const topicMap = {};
  const difficultyMap = {};
  
  attempts.forEach(attempt => {
    attempt.answers.forEach(answer => {
      if (answer.question) {
        const topic = answer.question.topic;
        const difficulty = answer.question.difficulty;
        
        if (!topicMap[topic]) topicMap[topic] = { attempted: 0, correct: 0 };
        if (!difficultyMap[difficulty]) difficultyMap[difficulty] = { attempted: 0, correct: 0 };
        
        topicMap[topic].attempted++;
        difficultyMap[difficulty].attempted++;
        
        if (answer.isCorrect) {
          topicMap[topic].correct++;
          difficultyMap[difficulty].correct++;
        }
      }
    });
  });
  
  const topicPerformance = Object.entries(topicMap).map(([topic, data]) => ({
    topic,
    attempted: data.attempted,
    correct: data.correct,
    accuracy: (data.correct / data.attempted) * 100
  }));
  
  const difficultyPerformance = Object.entries(difficultyMap).map(([difficulty, data]) => ({
    difficulty,
    attempted: data.attempted,
    correct: data.correct,
    accuracy: (data.correct / data.attempted) * 100
  }));
  

  const avgAccuracy = topicPerformance.reduce((sum, t) => sum + t.accuracy, 0) / topicPerformance.length || 0;
  const predictedScore = Math.min(100, avgAccuracy + 5);
  
  let readinessLevel = 'Beginner';
  if (avgAccuracy >= 80) readinessLevel = 'Expert';
  else if (avgAccuracy >= 65) readinessLevel = 'Advanced';
  else if (avgAccuracy >= 45) readinessLevel = 'Intermediate';
  
  const recommendedTopics = topicPerformance
    .filter(t => t.accuracy < 60)
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, 3)
    .map(t => t.topic);
  
  await Performance.findOneAndUpdate(
    { student: studentId },
    {
      topicPerformance,
      difficultyPerformance,
      predictedScore,
      readinessLevel,
      recommendedTopics,
      lastUpdated: new Date()
    },
    { upsert: true, new: true }
  );
}


// app.get('/api/analytics/overview', authenticateToken, isAdmin, 
  const analytics_overview=async (req, res) => {
  try {
    const totalStudents = await User.countDocuments({ role: 'student' });
    const totalQuestions = await Question.countDocuments();
    const totalTests = await Test.countDocuments();
    const totalAttempts = await Attempt.countDocuments();
    
    res.json({ totalStudents, totalQuestions, totalTests, totalAttempts });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching analytics', error: error.message });
  }
}

// app.get('/api/analytics/students', authenticateToken, isAdmin, 
  const analytics_student=async (req, res) => {
  try {
    const students = await User.find({ role: 'student' });
    const performances = await Performance.find();
    
    const studentData = students.map(student => {
      const perf = performances.find(p => p.student.toString() === student._id.toString());
      return {
        id: student._id,
        name: student.name,
        email: student.email,
        readinessLevel: perf?.readinessLevel || 'N/A',
        predictedScore: perf?.predictedScore || 0
      };
    });
    
    res.json(studentData);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching student analytics', error: error.message });
  }
}


// app.get('/api/topics', authenticateToken, 
  const topic=async (req, res) => {
  try {
    const topics = await Question.distinct('topic');
    res.json(topics);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching topics', error: error.message });
  }
}

//Ml service


// app.get('/api/ml/health', 
const check_health=async (req, res) => {
  try {
    const health = await mlService.checkHealth();
    res.json(health);
  } catch (error) {
    res.status(500).json({ 
      status: 'error', 
      message: 'ML service unavailable',
      error: error.message 
    });
  }
}


// GET ADAPTIVE DIFFICULTY RECOMMENDATION


// app.get('/api/ml/adaptive-difficulty/:studentId', authenticateToken,
  const adaptive_difficulty= async (req, res) => {
  try {
    const studentId = req.params.studentId;
    const { topic } = req.query;

    // Verify student exists and user has access
    if (req.user.role !== 'admin' && req.user.id !== studentId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Get student's attempt history
    const attempts = await Attempt.find({ student: studentId })
      .populate('answers.question')
      .sort({ completedAt: -1 })
      .limit(20);

    if (attempts.length === 0) {
      return res.json({
        recommended_difficulty: 'Easy',
        confidence: 100,
        explanation: 'Starting with Easy difficulty (no history)',
        should_change: false,
        is_new_student: true
      });
    }

    // Calculate metrics
    const metrics = mlService.calculateStudentMetrics(attempts, topic);

    // Get ML prediction
    const prediction = await mlService.predictDifficulty(metrics);

    res.json({
      ...prediction.prediction,
      metrics: metrics,
      total_attempts: attempts.length
    });

  } catch (error) {
    console.error('Error getting adaptive difficulty:', error);
    res.status(500).json({ 
      message: 'Error calculating adaptive difficulty',
      error: error.message 
    });
  }
}



// app.post('/api/practice/adaptive', authenticateToken, 
  
  const practise=async (req, res) => {
  try {
    const { topic } = req.body;
    const studentId = req.user.id;

    console.log( studentId )

    if (!topic) {
      return res.status(400).json({ message: 'Topic is required' });
    }

    // Get student's attempt history
    const attempts = await Attempt.find({ student: studentId })
      .populate('answers.question')
      .sort({ completedAt: -1 })
      .limit(20);

    // Calculate metrics and get difficulty recommendation
    const metrics = mlService.calculateStudentMetrics(attempts, topic);
    const prediction = await mlService.predictDifficulty(metrics);

    const recommendedDifficulty = prediction.prediction.recommended_difficulty;

    // Fetch questions with recommended difficulty
    const questions = await Question.find({ 
      topic: topic,
      difficulty: recommendedDifficulty 
    }).limit(10);

    console.log( questions )

    res.json({
      questions: questions,
      adaptive_info: {
        recommended_difficulty: recommendedDifficulty,
        confidence: prediction.prediction.confidence,
        explanation: prediction.prediction.explanation,
        probabilities: prediction.prediction.probabilities
      },
      metrics: metrics
    });

  } catch (error) {
    console.error('Error in adaptive practice:', error);
    res.status(500).json({ 
      message: 'Error fetching adaptive questions',
      error: error.message 
    });
  }
}
// BATCH PREDICT FOR ADMIN DASHBOARD
// app.get('/api/ml/batch-predict', authenticateToken, isAdmin, 
const Batch_predict_dashboard=async (req, res) => {
  try {
    // Get all students
    const students = await User.find({ role: 'student' });
    
    const studentsData = await Promise.all(
      students.map(async (student) => {
        const attempts = await Attempt.find({ student: student._id })
          .populate('answers.question')
          .sort({ completedAt: -1 })
          .limit(20);
        
        const metrics = mlService.calculateStudentMetrics(attempts);
        
        return {
          student_id: student._id,
          student_name: student.name,
          student_email: student.email,
          ...metrics
        };
      })
    );

    // Get batch predictions
    const predictions = await mlService.batchPredict(studentsData);

    res.json(predictions);

  } catch (error) {
    console.error('Error in batch prediction:', error);
    res.status(500).json({ 
      message: 'Error calculating batch predictions',
      error: error.message 
    });
  }
}
// GET STUDENT READINESS ANALYSIS

// app.get('/api/ml/readiness/:studentId', authenticateToken, 
  const Student_Readiness=async (req, res) => {
  try {
    const studentId = req.params.studentId;

    // Verify access
    if (req.user.role !== 'admin' && req.user.id !== studentId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Get all topics the student has attempted
    const attempts = await Attempt.find({ student: studentId })
      .populate('answers.question')
      .sort({ completedAt: -1 });

    if (attempts.length === 0) {
      return res.json({
        overall_readiness: 'Beginner',
        topic_readiness: [],
        recommendation: 'Start with Easy difficulty to build foundation'
      });
    }

    // Get unique topics
    const topics = [...new Set(attempts.map(a => a.topic).filter(Boolean))];

    // Calculate readiness for each topic
    const topicReadiness = await Promise.all(
      topics.map(async (topic) => {
        const topicAttempts = attempts.filter(a => a.topic === topic);
        const metrics = mlService.calculateStudentMetrics(topicAttempts, topic);
        const prediction = await mlService.predictDifficulty(metrics);

        return {
          topic: topic,
          recommended_difficulty: prediction.prediction.recommended_difficulty,
          confidence: prediction.prediction.confidence,
          accuracy: metrics.topic_accuracy,
          attempts: topicAttempts.length
        };
      })
    );

    // Calculate overall readiness
    const avgAccuracy = topicReadiness.reduce((sum, t) => sum + t.accuracy, 0) / topicReadiness.length;
    
    let overallReadiness;
    if (avgAccuracy >= 80) overallReadiness = 'Expert';
    else if (avgAccuracy >= 65) overallReadiness = 'Advanced';
    else if (avgAccuracy >= 50) overallReadiness = 'Intermediate';
    else overallReadiness = 'Beginner';

    res.json({
      overall_readiness: overallReadiness,
      average_accuracy: avgAccuracy.toFixed(2),
      total_attempts: attempts.length,
      topic_readiness: topicReadiness,
      recommendation: generateRecommendation(overallReadiness, topicReadiness)
    });

  } catch (error) {
    console.error('Error calculating readiness:', error);
    res.status(500).json({ 
      message: 'Error calculating readiness',
      error: error.message 
    });
  }
}

function generateRecommendation(readiness, topicReadiness) {
  const weakTopics = topicReadiness.filter(t => t.accuracy < 60).slice(0, 3);
  
  if (readiness === 'Expert') {
    return 'Excellent performance! Focus on maintaining consistency across all topics.';
  } else if (readiness === 'Advanced') {
    return `Great progress! Consider practicing: ${weakTopics.map(t => t.topic).join(', ')}`;
  } else if (readiness === 'Intermediate') {
    return `Good foundation. Strengthen these topics: ${weakTopics.map(t => t.topic).join(', ')}`;
  } else {
    return 'Keep practicing! Start with Easy difficulty and gradually progress.';
  }
}
export default {
  reg,
  login,
  question,
  getquestion,
  put,
  deletequestion,
  gen_question,
  generate_question1,
  test_post,
  test_get,
  test_get_id,
  attempt_post,
  attempt_get,
  practise,
  performance,
  analytics_overview,
  analytics_student,
  topic,
  check_health,
  adaptive_difficulty,
  Batch_predict_dashboard,
  Student_Readiness,
  test_delete
};