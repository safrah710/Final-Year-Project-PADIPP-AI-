import React from 'react'
import { useState, useEffect } from 'react'
import axios from 'axios'
import AdaptivePractice from './AdaptivePractice';

const API_URL = 'http://localhost:3000/Ass';

const api = axios.create({ baseURL: API_URL });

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
  };
  const cls = variants[variant?.toLowerCase()] || 'bg-gray-100 text-gray-700';
  return <span className={`px-3 py-1 rounded-full text-xs font-semibold ${cls}`}>{children}</span>;
};

const StudentComp = ({ user }) => {
  const [activeTab, setActiveTab] = useState('practice');

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex gap-4 mb-8 border-b-2 border-gray-200">
        {['practice', 'tests', 'performance','generate' , 'adaptive practice'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-8 py-4 bg-transparent border-none cursor-pointer text-base capitalize transition-all border-b-[3px] -mb-[2px]
              ${activeTab === tab
                ? 'text-indigo-500 border-indigo-500'
                : 'text-gray-500 border-transparent hover:text-gray-800'
              }`}
          >
            {tab === 'performance' ? 'My Performance' : tab}
          </button>
        ))}
      </div>

      <div>
        {activeTab === 'practice' && <Practice />}
        {activeTab === 'generate' && <Gen_questions />}
        {activeTab === 'tests' && <TestList />}
        {activeTab === 'performance' && <Performance />}
        {activeTab === 'adaptive practice' && <AdaptivePractice />}
      </div>
    </div>
  );
};

function Practice() {

  const [topics, setTopics] = useState([]);
  const [selectedTopic, setSelectedTopic] = useState('');
  const [selectedDifficulty, setSelectedDifficulty] = useState('Easy');
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [showResults, setShowResults] = useState(false);

  useEffect(() => { fetchTopics(); }, []);

  const fetchTopics = async () => {
    try { const { data } = await api.get('/topics'); setTopics(data); } catch (err) { console.error(err); }
  };

  const startPractice = async () => {
    try {
      const { data } = await api.get('/questions', { params: { topic: selectedTopic, difficulty: selectedDifficulty, limit: 10 } });
      setQuestions(data);
      setCurrentIndex(0);
      setAnswers(new Array(data.length).fill(null));
      setShowResults(false);
    } catch (err) { alert('Error fetching questions'); }
  };

  const handleAnswer = (answerIndex) => {
    const newAnswers = [...answers];
    newAnswers[currentIndex] = answerIndex;
    setAnswers(newAnswers);
  };

  const handleSubmit = async () => {
    const attemptData = {
      practiceMode: true,
      topic: selectedTopic,
      difficulty: selectedDifficulty,
      answers: questions.map((q, i) => ({ question: q._id, selectedAnswer: answers[i], isCorrect: answers[i] === q.correctAnswer })),
      totalQuestions: questions.length,
      timeTaken: 0
    };
    try { await api.post('/attempts', attemptData); setShowResults(true); } catch (err) { alert('Error submitting answers'); }
  };

  if (questions.length === 0) {
    return (
      <div className="bg-white p-8 rounded-xl shadow-md">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">Practice Mode</h2>
        <div className="flex flex-col gap-4 max-w-sm mx-auto mt-8">
          <select
            value={selectedTopic}
            onChange={e => setSelectedTopic(e.target.value)}
            className="px-4 py-3 border border-gray-300 rounded-md text-base focus:outline-none focus:border-indigo-500"
          >
            <option value="">Select Topic</option>
            {topics.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          <select
            value={selectedDifficulty}
            onChange={e => setSelectedDifficulty(e.target.value)}
            className="px-4 py-3 border border-gray-300 rounded-md text-base focus:outline-none focus:border-indigo-500"
          >
            <option>Easy</option><option>Medium</option><option>Hard</option>
          </select>
          <button
            onClick={startPractice}
            disabled={!selectedTopic}
            className="px-4 py-3 bg-indigo-500 hover:bg-indigo-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-md text-base transition-colors cursor-pointer"
          >
            Start Practice
          </button>
        </div>
      </div>
    );
  }

  if (showResults) {
    const score = answers.filter((a, i) => a === questions[i].correctAnswer).length;
    return (
      <div className="bg-white p-8 rounded-xl shadow-md max-w-4xl mx-auto">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">Practice Results</h2>
        <div className="text-center p-8 bg-gradient-to-br from-indigo-500 to-purple-700 text-white rounded-xl mb-8">
          <h3 className="text-4xl font-bold mb-2">Score: {score}/{questions.length}</h3>
          <p className="text-base opacity-90">Accuracy: {((score / questions.length) * 100).toFixed(2)}%</p>
        </div>
        <div className="flex flex-col gap-6 mb-8">
          {questions.map((q, i) => (
            <div key={i} className="border border-gray-200 p-6 rounded-lg">
              <p className="font-medium text-gray-800 mb-4">{i + 1}. {q.question}</p>
              <div className="flex flex-col gap-2 my-4">
                {q.options.map((opt, oi) => (
                  <div
                    key={oi}
                    className={`p-4 border rounded-md text-sm
                      ${oi === q.correctAnswer ? 'bg-green-100 border-green-500' :
                        oi === answers[i] && oi !== q.correctAnswer ? 'bg-red-100 border-red-500' :
                        'border-gray-200'}`}
                  >
                    {opt}
                  </div>
                ))}
              </div>
              {q.explanation && (
                <p className="mt-4 p-4 bg-blue-50 border-l-4 border-blue-400 text-gray-700 text-sm">
                  💡 {q.explanation}
                </p>
              )}
            </div>
          ))}
        </div>
        <button
          onClick={() => { setQuestions([]); setShowResults(false); }}
          className="px-6 py-3 bg-indigo-500 hover:bg-indigo-600 text-white rounded-md cursor-pointer transition-colors"
        >
          Back to Practice
        </button>
      </div>
    );
  }

  const currentQ = questions[currentIndex];

  return (
    <div className="bg-white p-8 rounded-xl shadow-md max-w-3xl mx-auto">
      <div className="flex justify-between items-center mb-8 pb-4 border-b-2 border-gray-200">
        <h3 className="text-lg font-semibold text-gray-800">Question {currentIndex + 1} of {questions.length}</h3>
        <Badge variant={currentQ.difficulty.toLowerCase()}>{currentQ.difficulty}</Badge>
      </div>

      <p className="text-gray-700 text-base mb-6">{currentQ.question}</p>

      <div className="flex flex-col gap-4 my-8">
        {currentQ.options.map((opt, i) => (
          <button
            key={i}
            onClick={() => handleAnswer(i)}
            className={`p-5 text-left rounded-md border-2 text-base transition-all cursor-pointer
              ${answers[currentIndex] === i
                ? 'bg-indigo-500 text-white border-indigo-500'
                : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100 hover:border-indigo-400'
              }`}
          >
            {opt}
          </button>
        ))}
      </div>

      <div className="flex justify-between mt-8">
        <button
          onClick={() => setCurrentIndex(currentIndex - 1)}
          disabled={currentIndex === 0}
          className="px-6 py-3 bg-indigo-500 hover:bg-indigo-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-md cursor-pointer transition-colors"
        >
          Previous
        </button>
        {currentIndex < questions.length - 1 ? (
          <button
            onClick={() => setCurrentIndex(currentIndex + 1)}
            className="px-6 py-3 bg-indigo-500 hover:bg-indigo-600 text-white rounded-md cursor-pointer transition-colors"
          >
            Next
          </button>
        ) : (
          <button
            onClick={handleSubmit}
            className="px-6 py-3 bg-green-500 hover:bg-green-600 text-white rounded-md cursor-pointer transition-colors"
          >
            Submit
          </button>
        )}
      </div>
    </div>
  );
}


function Gen_questions() {


  const [topics, setTopics] = useState([]);
  const [selectedTopic, setSelectedTopic] = useState('');
  const [selectedDifficulty, setSelectedDifficulty] = useState('Easy');
  const [selectedCount, setSelectedCount] = useState(0);


  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [showResults, setShowResults] = useState(false);

  useEffect(() => { fetchTopics(); }, []);

  const fetchTopics = async () => {
    try { const { data } = await api.get('/topics'); setTopics(data); } catch (err) { console.error(err); }
  };

  const startPractice = async () => {
    try {
      const { data } = await api.post('/student_questions/generate', { params: { topic: selectedTopic, difficulty: selectedDifficulty, count: selectedCount } });
      console.log(data)
      setQuestions(data);
      setCurrentIndex(0);
      setAnswers(new Array(data.length).fill(null));
      setShowResults(false);
    } catch (err) { alert('Error fetching questions'); }
  };

  const handleAnswer = (answerIndex) => {
    const newAnswers = [...answers];
    newAnswers[currentIndex] = answerIndex;
    setAnswers(newAnswers);
  };

  const handleSubmit = async () => {
    const attemptData = {
      practiceMode: true,
      topic: selectedTopic,
      difficulty: selectedDifficulty,
      answers: questions.map((q, i) => ({ question: q._id, selectedAnswer: answers[i], isCorrect: answers[i] === q.correctAnswer })),
      totalQuestions: questions.length,
      timeTaken: 0
    };
    try { await api.post('/attempts', attemptData); setShowResults(true); } catch (err) { alert('Error submitting answers'); }
  };

  if (questions.length === 0) {
    return (
      <div className="bg-white p-8 rounded-xl shadow-md">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">Generate Questions and Practice </h2>
        <div className="flex flex-col gap-4 max-w-sm mx-auto mt-8">
          <select
            value={selectedTopic}
            onChange={e => setSelectedTopic(e.target.value)}
            className="px-4 py-3 border border-gray-300 rounded-md text-base focus:outline-none focus:border-indigo-500"
          >
            <option value="">Select Topic</option>
            {topics.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          <select
            value={selectedDifficulty}
            onChange={e => setSelectedDifficulty(e.target.value)}
            className="px-4 py-3 border border-gray-300 rounded-md text-base focus:outline-none focus:border-indigo-500"
          >
            <option>Easy</option><option>Medium</option><option>Hard</option>
          </select>
          <input
            value={selectedCount}
            type='number'
            onChange={e => setSelectedCount(e.target.value)}
            className="px-4 py-3 border border-gray-300 rounded-md text-base focus:outline-none focus:border-indigo-500"
          >
            
          </input>
          <button
            onClick={startPractice}
            disabled={!selectedTopic}
            className="px-4 py-3 bg-indigo-500 hover:bg-indigo-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-md text-base transition-colors cursor-pointer"
          >
            Generate & Practice
          </button>
        </div>
      </div>
    );
  }

  if (showResults) {
    const score = answers.filter((a, i) => a === questions[i].correctAnswer).length;
    return (
      <div className="bg-white p-8 rounded-xl shadow-md max-w-4xl mx-auto">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">Practice Results</h2>
        <div className="text-center p-8 bg-gradient-to-br from-indigo-500 to-purple-700 text-white rounded-xl mb-8">
          <h3 className="text-4xl font-bold mb-2">Score: {score}/{questions.length}</h3>
          <p className="text-base opacity-90">Accuracy: {((score / questions.length) * 100).toFixed(2)}%</p>
        </div>
        <div className="flex flex-col gap-6 mb-8">
          {questions.map((q, i) => (
            <div key={i} className="border border-gray-200 p-6 rounded-lg">
              <p className="font-medium text-gray-800 mb-4">{i + 1}. {q.question}</p>
              <div className="flex flex-col gap-2 my-4">
                {q.options.map((opt, oi) => (
                  <div
                    key={oi}
                    className={`p-4 border rounded-md text-sm
                      ${oi === q.correctAnswer ? 'bg-green-100 border-green-500' :
                        oi === answers[i] && oi !== q.correctAnswer ? 'bg-red-100 border-red-500' :
                        'border-gray-200'}`}
                  >
                    {opt}
                  </div>
                ))}
              </div>
              {q.explanation && (
                <p className="mt-4 p-4 bg-blue-50 border-l-4 border-blue-400 text-gray-700 text-sm">
                  💡 {q.explanation}
                </p>
              )}
            </div>
          ))}
        </div>
        <button
          onClick={() => { setQuestions([]); setShowResults(false); }}
          className="px-6 py-3 bg-indigo-500 hover:bg-indigo-600 text-white rounded-md cursor-pointer transition-colors"
        >
          Back to Practice
        </button>
      </div>
    );
  }

  const currentQ = questions[currentIndex];

  return (
    <div className="bg-white p-8 rounded-xl shadow-md max-w-3xl mx-auto">
      <div className="flex justify-between items-center mb-8 pb-4 border-b-2 border-gray-200">
        <h3 className="text-lg font-semibold text-gray-800">Question {currentIndex + 1} of {questions.length}</h3>
        <Badge variant={currentQ.difficulty.toLowerCase()}>{currentQ.difficulty}</Badge>
      </div>

      <p className="text-gray-700 text-base mb-6">{currentQ.question}</p>

      <div className="flex flex-col gap-4 my-8">
        {currentQ.options.map((opt, i) => (
          <button
            key={i}
            onClick={() => handleAnswer(i)}
            className={`p-5 text-left rounded-md border-2 text-base transition-all cursor-pointer
              ${answers[currentIndex] === i
                ? 'bg-indigo-500 text-white border-indigo-500'
                : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100 hover:border-indigo-400'
              }`}
          >
            {opt}
          </button>
        ))}
      </div>

      <div className="flex justify-between mt-8">
        <button
          onClick={() => setCurrentIndex(currentIndex - 1)}
          disabled={currentIndex === 0}
          className="px-6 py-3 bg-indigo-500 hover:bg-indigo-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-md cursor-pointer transition-colors"
        >
          Previous
        </button>
        {currentIndex < questions.length - 1 ? (
          <button
            onClick={() => setCurrentIndex(currentIndex + 1)}
            className="px-6 py-3 bg-indigo-500 hover:bg-indigo-600 text-white rounded-md cursor-pointer transition-colors"
          >
            Next
          </button>
        ) : (
          <button
            onClick={handleSubmit}
            className="px-6 py-3 bg-green-500 hover:bg-green-600 text-white rounded-md cursor-pointer transition-colors"
          >
            Submit
          </button>
        )}
      </div>
    </div>
  );
}

// function TestList() {
//   const [tests, setTests] = useState([]);
//   useEffect(() => { fetchTests(); }, []);

//   const fetchTests = async () => {
//     try { const { data } = await api.get('/tests'); setTests(data); } catch (err) { console.error(err); }
//   };

//   return (
//     <div className="bg-white p-8 rounded-xl shadow-md">
//       <h2 className="text-2xl font-bold text-gray-800 mb-6">Available Tests</h2>
//       <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-6 mt-8">
//         {tests.map(test => (
//           <div key={test._id} className="border border-gray-200 p-6 rounded-lg hover:shadow-md transition-shadow">
//             <h3 className="text-gray-800 font-semibold text-lg mb-2">{test.title}</h3>
//             <p className="text-gray-500 mb-4">{test.description}</p>
//             <div className="flex gap-4 text-gray-500 text-sm mb-4">
//               <span>📝 {test.questions.length} Questions</span>
//               <span>⏱️ {test.duration} minutes</span>
//             </div>
//             <button className="px-5 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-md cursor-pointer transition-colors">
//               Start Test
//             </button>
//           </div>
//         ))}
//       </div>
//     </div>
//   );
// }
function TestList() {
  const [tests, setTests] = useState([]);
  const [selectedTest, setSelectedTest] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [showResults, setShowResults] = useState(false);

  // ✅ TIMER STATE
  const [timeLeft, setTimeLeft] = useState(0);

  useEffect(() => {
    fetchTests();
  }, []);

  const fetchTests = async () => {
    try {
      const { data } = await api.get('/tests');
      setTests(data);
    } catch (err) {
      console.error(err);
    }
  };

  // ✅ START TEST
  const startTest = async (testId) => {
    try {
      const { data } = await api.get(`/tests/${testId}`);

      setSelectedTest(data);
      setQuestions(data.questions || []);
      setAnswers(new Array(data.questions?.length || 0).fill(null));
      setCurrentIndex(0);
      setShowResults(false);

      // ✅ START TIMER (minutes → seconds)
      setTimeLeft((data.duration || 1) * 60);

    } catch (err) {
      console.error(err);
      alert('Error loading test');
    }
  };

  // ✅ TIMER COUNTDOWN
  useEffect(() => {
    if (timeLeft <= 0 || questions.length === 0) return;

    const timer = setInterval(() => {
      setTimeLeft(prev => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, questions]);

  // ✅ AUTO SUBMIT WHEN TIME ENDS
  useEffect(() => {
    if (timeLeft === 0 && questions.length > 0 && !showResults) {
      handleSubmit();
    }
  }, [timeLeft]);

  // ✅ HANDLE ANSWER
  const handleAnswer = (index) => {
    const updated = [...answers];
    updated[currentIndex] = index;
    setAnswers(updated);
  };

  // ✅ SUBMIT TEST
  const handleSubmit = async () => {
    const attemptData = {
      practiceMode: false,
      testId: selectedTest?._id,
      answers: questions.map((q, i) => ({
        question: q._id,
        selectedAnswer: answers[i],
        isCorrect: answers[i] === q.correctAnswer
      })),
      totalQuestions: questions.length,
      timeTaken: selectedTest?.duration * 60 - timeLeft // ✅ actual time
    };

    try {
      await api.post('/attempts', attemptData);
      setShowResults(true);
    } catch (err) {
      console.error(err);
      alert('Submit failed');
    }
  };

  // ✅ SCORE
  const calculateScore = () => {
    return answers.filter((a, i) => {
      return questions[i] && a === questions[i].correctAnswer;
    }).length;
  };

  // ================= RESULT SCREEN =================
  if (showResults && questions.length > 0) {
    const score = calculateScore();

    return (
      <div className="bg-white p-8 rounded-xl shadow-md max-w-3xl mx-auto">
        <h2 className="text-2xl font-bold mb-6">Test Result</h2>

        <div className="text-center mb-6">
          <h3 className="text-3xl font-bold">
            {score} / {questions.length}
          </h3>
          <p className="text-gray-500">
            Accuracy: {((score / questions.length) * 100).toFixed(2)}%
          </p>
        </div>

        <button
          onClick={() => {
            setSelectedTest(null);
            setQuestions([]);
            setAnswers([]);
            setCurrentIndex(0);
            setShowResults(false);
            setTimeLeft(0);
          }}
          className="px-6 py-3 bg-indigo-500 text-white rounded"
        >
          Back to Tests
        </button>
      </div>
    );
  }

  // ================= QUESTION SCREEN =================
  if (questions.length > 0) {
    const q = questions[currentIndex];
    if (!q) return null;

    return (
      <div className="bg-white p-8 rounded-xl shadow-md max-w-3xl mx-auto">

        {/* ✅ HEADER WITH TIMER */}
        <div className="flex justify-between mb-6">
          <h3 className="font-semibold">
            Question {currentIndex + 1} / {questions.length}
          </h3>

          <span className="text-red-500 font-bold text-lg">
            ⏱️ {Math.floor(timeLeft / 60)}:
            {(timeLeft % 60).toString().padStart(2, '0')}
          </span>
        </div>

        <p className="mb-6 text-gray-700">{q.question}</p>

        <div className="flex flex-col gap-3">
          {q.options.map((opt, i) => (
            <button
              key={i}
              onClick={() => handleAnswer(i)}
              className={`p-4 border rounded text-left
                ${
                  answers[currentIndex] === i
                    ? 'bg-indigo-500 text-white'
                    : 'bg-gray-50'
                }
              `}
            >
              {opt}
            </button>
          ))}
        </div>

        <div className="flex justify-between mt-6">
          <button
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex(currentIndex - 1)}
            className="px-4 py-2 bg-gray-300 rounded"
          >
            Prev
          </button>

          {currentIndex < questions.length - 1 ? (
            <button
              onClick={() => setCurrentIndex(currentIndex + 1)}
              className="px-4 py-2 bg-indigo-500 text-white rounded"
            >
              Next
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              className="px-4 py-2 bg-green-500 text-white rounded"
            >
              Submit
            </button>
          )}
        </div>
      </div>
    );
  }

  // ================= TEST LIST =================
  return (
    <div className="bg-white p-8 rounded-xl shadow-md">
      <h2 className="text-2xl font-bold mb-6">Available Tests</h2>

      <div className="grid gap-6">
        {tests.map((test) => (
          <div key={test._id} className="border p-6 rounded">
            <h3 className="font-bold text-lg">{test.title}</h3>
            <p className="text-gray-500">{test.description}</p>

            <div className="mt-3 text-sm text-gray-500">
              {test.questions?.length || 0} Questions • {test.duration} mins
            </div>

            <button
              onClick={() => startTest(test._id)}
              className="mt-4 px-4 py-2 bg-indigo-500 text-white rounded"
            >
              Start Test
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function Performance() {
  const [performance, setPerformance] = useState(null);
  const [attempts, setAttempts] = useState([]);

  useEffect(() => { fetchPerformance(); fetchAttempts(); }, []);

  const fetchPerformance = async () => {
    try { const { data } = await api.get('/performance'); setPerformance(data); } catch (err) { console.error(err); }
  };
  const fetchAttempts = async () => {
    try { const { data } = await api.get('/attempts'); setAttempts(data); } catch (err) { console.error(err); }
  };

  if (!performance) return <div className="p-8 text-gray-500">Loading...</div>;

  return (
    <div className="bg-white p-8 rounded-xl shadow-md">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">My Performance</h2>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-6 mb-8">
        {[
          { value: performance.readinessLevel, label: 'Readiness Level' },
          { value: `${performance.predictedScore?.toFixed(2)}%`, label: 'Predicted Score' },
          { value: attempts.length, label: 'Total Attempts' },
        ].map(({ value, label }) => (
          <div key={label} className="bg-gradient-to-br from-indigo-500 to-purple-700 text-white p-8 rounded-xl text-center">
            <h3 className="text-4xl font-bold mb-2">{value}</h3>
            <p className="text-base opacity-90">{label}</p>
          </div>
        ))}
      </div>

      {performance.recommendedTopics?.length > 0 && (
        <div className="bg-gray-50 p-6 rounded-lg mb-8">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Recommended Topics to Practice</h3>
          <div className="flex flex-wrap gap-2">
            {performance.recommendedTopics.map(topic => (
              <span key={topic} className="px-3 py-1 bg-gray-200 text-gray-700 rounded-full text-xs font-semibold">{topic}</span>
            ))}
          </div>
        </div>
      )}

      <h3 className="text-lg font-semibold text-gray-800 mb-4">Topic-wise Performance</h3>
      <div className="overflow-x-auto mb-8">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              {['Topic', 'Attempted', 'Correct', 'Accuracy'].map(h => (
                <th key={h} className="p-4 text-left border-b border-gray-200 bg-gray-50 font-semibold text-gray-800">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {performance.topicPerformance?.map(tp => (
              <tr key={tp.topic} className="hover:bg-gray-50">
                <td className="p-4 border-b border-gray-200">{tp.topic}</td>
                <td className="p-4 border-b border-gray-200">{tp.attempted}</td>
                <td className="p-4 border-b border-gray-200">{tp.correct}</td>
                <td className="p-4 border-b border-gray-200">
                  <Badge variant={tp.accuracy >= 70 ? 'easy' : tp.accuracy >= 50 ? 'medium' : 'hard'}>
                    {tp.accuracy.toFixed(2)}%
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 className="text-lg font-semibold text-gray-800 mb-4">Recent Attempts</h3>
      <div className="flex flex-col gap-4">
        {attempts.slice(0, 5).map(attempt => (
          <div key={attempt._id} className="flex justify-between items-center p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow flex-wrap gap-2">
            <div>
              <strong>{attempt.practiceMode ? 'Practice' : 'Test'}</strong>
              {attempt.topic && <span className="text-gray-500"> - {attempt.topic}</span>}
            </div>
            <div className="text-gray-700">Score: {attempt.score.toFixed(2)}%</div>
            <div className="text-gray-500 text-sm">{new Date(attempt.completedAt).toLocaleDateString()}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default StudentComp