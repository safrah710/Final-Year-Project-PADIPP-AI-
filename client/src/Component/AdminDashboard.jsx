import React from 'react'
import { useState, useEffect } from 'react';
import axios from 'axios'

const API_URL = 'http://localhost:3000/Ass';

const api = axios.create({
  baseURL: API_URL
});

api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

const Badge = ({ children, variant = '' }) => {
  const variants = {
    easy: 'bg-green-100 text-green-800',
    medium: 'bg-yellow-100 text-yellow-800',
    hard: 'bg-red-100 text-red-800',
    ai: 'bg-blue-100 text-blue-800',
    beginner: 'bg-green-100 text-green-800',
    intermediate: 'bg-yellow-100 text-yellow-800',
    advanced: 'bg-blue-100 text-blue-800',
    expert: 'bg-cyan-100 text-cyan-800',
  };
  const cls = variants[variant?.toLowerCase()] || 'bg-gray-100 text-gray-700';
  return (
    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${cls}`}>
      {children}
    </span>
  );
};

const AdminDashboard = ({ user }) => {
  const [activeTab, setActiveTab] = useState('questions');

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex gap-4 mb-8 border-b-2 border-gray-200">
        {['questions', 'tests', 'analytics'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-8 py-4 bg-transparent border-none cursor-pointer text-base capitalize transition-all border-b-[3px] -mb-[2px]
              ${activeTab === tab
                ? 'text-indigo-500 border-indigo-500'
                : 'text-gray-500 border-transparent hover:text-gray-800'
              }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div>
        {activeTab === 'questions' && <QuestionManager />}
        {activeTab === 'tests' && <TestManager />}
        {activeTab === 'analytics' && <Analytics />}
      </div>
    </div>
  );
};

function QuestionManager() {
  const [questions, setQuestions] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [formData, setFormData] = useState({
    question: '',
    options: ['', '', '', ''],
    correctAnswer: 0,
    topic: '',
    difficulty: 'Easy',
    type: 'technical',
    explanation: ''
  });

  useEffect(() => { fetchQuestions(); }, []);

  const fetchQuestions = async () => {
    try {
      const { data } = await api.get('/questions');
      setQuestions(data);
    } catch (err) {
      console.error('Error fetching questions:', err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingQuestion) {
        await api.put(`/questions/${editingQuestion._id}`, formData);
      } else {
        await api.post('/questions', formData);
      }
      fetchQuestions();
      resetForm();
    } catch (err) {
      alert('Error saving question');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure?')) {
      try {
        await api.delete(`/questions/${id}`);
        fetchQuestions();
      } catch (err) {
        alert('Error deleting question');
      }
    }
  };

  const handleEdit = (question) => {
    setEditingQuestion(question);
    setFormData(question);
    setShowForm(true);
  };

  const resetForm = () => {
    setFormData({ question: '', options: ['', '', '', ''], correctAnswer: 0, topic: '', difficulty: 'Easy', type: 'technical', explanation: '' });
    setEditingQuestion(null);
    setShowForm(false);
  };

  const handleGenerateAI = async () => {
    const topic = prompt('Enter topic:(Technical/Aptitude)');
    const difficulty = prompt('Enter difficulty (Easy/Medium/Hard):');
    const count = prompt('Enter number of questions like 5 or 10 etc.:', '5');
    if (topic && difficulty && count) {
      try {
        await api.post('/questions/generate', { topic, difficulty, count: parseInt(count) });
        alert('Questions generated successfully!');
        fetchQuestions();
      } catch (err) {
        alert('Error generating questions. Make sure OPENAI_API_KEY is set.');
      }
    }
  };

  const inputCls = "px-3 py-2 border border-gray-300 rounded-md text-base font-[inherit] focus:outline-none focus:border-indigo-500";

  return (
    <div className="bg-white p-8 rounded-xl shadow-md">
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-2xl font-bold text-gray-800">Question Bank ({questions.length})</h2>
        <div className="flex gap-2">
          <button
            onClick={handleGenerateAI}
            className="px-5 py-2 bg-gray-400 hover:bg-gray-500 text-white rounded-md text-base transition-colors cursor-pointer"
          >
            Generate with AI
          </button>
          <button
            onClick={() => setShowForm(true)}
            className="px-5 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-md text-base transition-colors cursor-pointer"
          >
            Add Question
          </button>
        </div>
        </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50">
          <div className="bg-white p-8 rounded-xl w-[90%] max-w-xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold text-gray-800 mb-6">{editingQuestion ? 'Edit' : 'Add'} Question</h3>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <textarea
                placeholder="Question"
                value={formData.question}
                onChange={e => setFormData({...formData, question: e.target.value})}
                required
                className={`${inputCls} min-h-24 resize-y`}
              />
              {formData.options.map((opt, i) => (
                <input
                  key={i}
                  placeholder={`Option ${i + 1}`}
                  value={opt}
                  onChange={e => {
                    const newOpts = [...formData.options];
                    newOpts[i] = e.target.value;
                    setFormData({...formData, options: newOpts});
                  }}
                  required
                  className={inputCls}
                />
              ))}
              <select value={formData.correctAnswer} onChange={e => setFormData({...formData, correctAnswer: parseInt(e.target.value)})} className={inputCls}>
                {['Option 1','Option 2','Option 3','Option 4'].map((o, i) => <option key={i} value={i}>{o}</option>)}
              </select>
              <input placeholder="Topic (e.g., Arrays, Time and Work)" value={formData.topic} onChange={e => setFormData({...formData, topic: e.target.value})} required className={inputCls} />
              <select value={formData.difficulty} onChange={e => setFormData({...formData, difficulty: e.target.value})} className={inputCls}>
                <option>Easy</option><option>Medium</option><option>Hard</option>
              </select>
              <select value={formData.type} onChange={e => setFormData({...formData, type: e.target.value})} className={inputCls}>
                <option value="technical">Technical</option><option value="aptitude">Aptitude</option>
              </select>
              <textarea placeholder="Explanation (optional)" value={formData.explanation} onChange={e => setFormData({...formData, explanation: e.target.value})} className={`${inputCls} min-h-24 resize-y`} />
              <div className="flex gap-4 justify-end mt-2">
                <button type="submit" className="px-5 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-md cursor-pointer transition-colors">Save</button>
                <button type="button" onClick={resetForm} className="px-5 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-md cursor-pointer transition-colors">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-4">
        {questions.map(q => (
          <div key={q._id} className="border border-gray-200 p-6 rounded-lg hover:shadow-md transition-shadow">
            <div className="flex gap-2 mb-4 flex-wrap">
              <Badge variant={q.difficulty.toLowerCase()}>{q.difficulty}</Badge>
              <Badge>{q.topic}</Badge>
              <Badge>{q.type}</Badge>
              {q.isAIGenerated && <Badge variant="ai">AI</Badge>}
            </div>
            <p className="text-gray-700 text-base mb-4">{q.question}</p>
            <div className="flex gap-2">
              <button onClick={() => handleEdit(q)} className="px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-md text-sm cursor-pointer transition-colors">Edit</button>
              <button onClick={() => handleDelete(q._id)} className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-md text-sm cursor-pointer transition-colors">Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function TestManager({ user }) {
  const sagfeee = JSON.parse(localStorage.getItem('user'));

  const [tests, setTests] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [showForm, setShowForm] = useState(false);

  // ✅ NEW: difficulty filter
  const [selectedDifficulty, setSelectedDifficulty] = useState("All");

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    questions: [],
    duration: 60,
    topics: [],
    difficulty: 'Medium'
  });

  useEffect(() => {
    fetchTests();
    fetchQuestions();
  }, []);

  const fetchTests = async () => {
    try {
      const { data } = await api.get('/tests');
      setTests(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchQuestions = async () => {
    try {
      const { data } = await api.get('/questions');
      setQuestions(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this test?")) return;

    try {
      await api.delete(`/tests/${id}`);
      fetchTests();
    } catch (err) {
      console.error(err);
      alert("Error deleting test");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/tests', formData);
      fetchTests();
      setShowForm(false);
      setFormData({
        title: '',
        description: '',
        questions: [],
        duration: 60,
        topics: [],
        difficulty: 'Medium'
      });
    } catch (err) {
      alert('Error creating test');
    }
  };

  const toggleQuestion = (qId) => {
    const newQuestions = formData.questions.includes(qId)
      ? formData.questions.filter(id => id !== qId)
      : [...formData.questions, qId];

    setFormData({ ...formData, questions: newQuestions });
  };

  // ✅ STEP 1: Apply difficulty filter
  const filteredQuestions = selectedDifficulty === "All"
    ? questions
    : questions.filter(q => q.difficulty === selectedDifficulty);

  // ✅ STEP 2: Split by topic AFTER filtering
  const technicalQuestions = filteredQuestions.filter(
    q => q.topic?.toLowerCase() === "technical"
  );

  const aptitudeQuestions = filteredQuestions.filter(
    q => q.topic?.toLowerCase() === "aptitude"
  );

  const inputCls =
    "px-3 py-2 border border-gray-300 rounded-md text-base font-[inherit] focus:outline-none focus:border-indigo-500";

  return (
    <div className="bg-white p-8 rounded-xl shadow-md">
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-2xl font-bold text-gray-800">
          Tests ({tests.length})
        </h2>

        <button
          onClick={() => setShowForm(true)}
          className="px-5 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-md"
        >
          Create Test
        </button>
      </div>

      {/* ================= FORM ================= */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50">
          <div className="bg-white p-8 rounded-xl w-[90%] max-w-4xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold text-gray-800 mb-6">
              Create Test
            </h3>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">

              <input
                placeholder="Test Title"
                value={formData.title}
                onChange={(e) =>
                  setFormData({ ...formData, title: e.target.value })
                }
                required
                className={inputCls}
              />

              <textarea
                placeholder="Description"
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                className={`${inputCls} min-h-24`}
              />

              <input
                type="number"
                placeholder="Duration (minutes)"
                value={formData.duration}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    duration: parseInt(e.target.value),
                  })
                }
                required
                className={inputCls}
              />

              {/* ✅ NEW: Difficulty Filter Dropdown */}
              <div>
                <label className="text-sm text-gray-600 mr-2">
                  Filter by Difficulty:
                </label>

                <select
                  value={selectedDifficulty}
                  onChange={(e) => setSelectedDifficulty(e.target.value)}
                  className={inputCls}
                >
                  <option value="All">All</option>
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>

              {/* ================= QUESTIONS ================= */}

              <h4 className="font-semibold text-gray-700">
                Technical Questions ({technicalQuestions.length})
              </h4>

              <div className="max-h-72 overflow-y-auto border border-gray-300 rounded-md p-4 mb-4">
                {technicalQuestions.length === 0 ? (
                  <p className="text-sm text-gray-400">No questions</p>
                ) : (
                  technicalQuestions.map((q) => (
                    <div key={q._id} className="flex gap-3 items-start py-3 border-b last:border-0">
                      <input
                        type="checkbox"
                        checked={formData.questions.includes(q._id)}
                        onChange={() => toggleQuestion(q._id)}
                      />
                      <span className="text-sm text-gray-700">
                        {q.question.substring(0, 60)}... ({q.difficulty})
                      </span>
                    </div>
                  ))
                )}
              </div>

              <h4 className="font-semibold text-gray-700">
                Aptitude Questions ({aptitudeQuestions.length})
              </h4>

              <div className="max-h-72 overflow-y-auto border border-gray-300 rounded-md p-4">
                {aptitudeQuestions.length === 0 ? (
                  <p className="text-sm text-gray-400">No questions</p>
                ) : (
                  aptitudeQuestions.map((q) => (
                    <div key={q._id} className="flex gap-3 items-start py-3 border-b last:border-0">
                      <input
                        type="checkbox"
                        checked={formData.questions.includes(q._id)}
                        onChange={() => toggleQuestion(q._id)}
                      />
                      <span className="text-sm text-gray-700">
                        {q.question.substring(0, 60)}... ({q.difficulty})
                      </span>
                    </div>
                  ))
                )}
              </div>

              {/* ================= BUTTONS ================= */}

              <div className="flex gap-4 justify-end mt-2">
                <button className="px-5 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-md">
                  Create Test
                </button>

                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-5 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-md"
                >
                  Cancel
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* ================= TEST LIST ================= */}

      <div className="flex flex-col gap-4">
        {tests.map((test) => (
          <div key={test._id} className="border border-gray-200 p-6 rounded-lg hover:shadow-md">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-gray-800 font-semibold text-lg mb-2">
                  {test.title}
                </h3>
                <p className="text-gray-500 mb-4">
                  {test.description}
                </p>
                <div className="flex gap-4 text-gray-500 text-sm">
                  <span>Questions: {test.questions.length}</span>
                  <span>Duration: {test.duration} min</span>
                </div>
              </div>

              {sagfeee?.role === "admin" && (
                <button
                  onClick={() => handleDelete(test._id)}
                  className="px-3 py-1 bg-red-500 text-white rounded-md text-sm"
                >
                  Delete
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Analytics() {
  const [overview, setOverview] = useState(null);
  const [students, setStudents] = useState([]);

  useEffect(() => { fetchAnalytics(); }, []);

  const fetchAnalytics = async () => {
    try {
      const { data: overviewData } = await api.get('/analytics/overview');
      const { data: studentData } = await api.get('/analytics/students');
      setOverview(overviewData);
      setStudents(studentData);
    } catch (err) { console.error(err); }
  };

  return (
    <div className="bg-white p-8 rounded-xl shadow-md">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Analytics Dashboard</h2>

      {overview && (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-6 mb-8">
          {[
            { value: overview.totalStudents, label: 'Total Students' },
            { value: overview.totalQuestions, label: 'Total Questions' },
            { value: overview.totalTests, label: 'Total Tests' },
            { value: overview.totalAttempts, label: 'Total Attempts' },
          ].map(({ value, label }) => (
            <div key={label} className="bg-gradient-to-br from-indigo-500 to-purple-700 text-white p-8 rounded-xl text-center">
              <h3 className="text-5xl font-bold mb-2">{value}</h3>
              <p className="text-base opacity-90">{label}</p>
            </div>
          ))}
        </div>
      )}

      <h3 className="text-lg font-semibold text-gray-800 mb-4">Student Performance</h3>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              {['Name', 'Email', 'Readiness Level', 'Predicted Score'].map(h => (
                <th key={h} className="p-4 text-left border-b border-gray-200 bg-gray-50 font-semibold text-gray-800">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {students.map(student => (
              <tr key={student.id} className="hover:bg-gray-50">
                <td className="p-4 border-b border-gray-200">{student.name}</td>
                <td className="p-4 border-b border-gray-200">{student.email}</td>
                <td className="p-4 border-b border-gray-200">
                  <Badge variant={student.readinessLevel.toLowerCase()}>{student.readinessLevel}</Badge>
                </td>
                <td className="p-4 border-b border-gray-200">{student.predictedScore.toFixed(2)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default AdminDashboard