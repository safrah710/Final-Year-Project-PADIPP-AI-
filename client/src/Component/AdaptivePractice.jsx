// AdaptivePractice.jsx - Adaptive Practice Component with Tailwind CSS
import React, { useState, useEffect } from 'react';
import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:3000/Ass'
});

api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

function AdaptivePractice() {
  const [topics, setTopics] = useState([]);
  const [selectedTopic, setSelectedTopic] = useState('');
  const [adaptiveInfo, setAdaptiveInfo] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [showResults, setShowResults] = useState(false);
  const [loading, setLoading] = useState(false);
  const [mlHealth, setMlHealth] = useState(null);
  const [startTime, setStartTime] = useState(null);

  useEffect(() => {
    fetchTopics();
    checkMLHealth();
  }, []);

  const checkMLHealth = async () => {
    try {
      const { data } = await api.get('/ml/health');
      setMlHealth(data);
    } catch (err) {
      console.error('ML service check failed:', err);
      setMlHealth({ status: 'unavailable' });
    }
  };

  const fetchTopics = async () => {
    try {
      const { data } = await api.get('/topics');
      setTopics(data);
    } catch (err) {
      console.error('Error fetching topics:', err);
    }
  };

  const startAdaptivePractice = async () => {
    setLoading(true);
    try {
      const { data } = await api.post('/practice', { 
        topic: selectedTopic 
      });
      
      setQuestions(data.questions);
      setAdaptiveInfo(data.adaptive_info);
      setCurrentIndex(0);
      setAnswers(new Array(data.questions.length).fill(null));
      setShowResults(false);
      setStartTime(Date.now());
    } catch (err) {
      alert('Error starting adaptive practice: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAnswer = (answerIndex) => {
    const newAnswers = [...answers];
    newAnswers[currentIndex] = answerIndex;
    setAnswers(newAnswers);
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const handleSubmit = async () => {
    const timeTaken = Math.floor((Date.now() - startTime) / 1000);
    
    const attemptData = {
      practiceMode: true,
      topic: selectedTopic,
      difficulty: adaptiveInfo.recommended_difficulty,
      answers: questions.map((q, i) => ({
        question: q._id,
        selectedAnswer: answers[i],
        isCorrect: answers[i] === q.correctAnswer
      })),
      totalQuestions: questions.length,
      timeTaken: timeTaken
    };

    try {
      const { data } = await api.post('/attempts', attemptData);
      setShowResults(true);
      
      // Show next recommendation
      if (data.next_recommendation) {
        setTimeout(() => {
          alert(
            `Next Recommendation:\n` +
            `Difficulty: ${data.next_recommendation.difficulty}\n` +
            `Confidence: ${data.next_recommendation.confidence}%\n` +
            `Reason: ${data.next_recommendation.explanation}`
          );
        }, 1000);
      }
    } catch (err) {
      alert('Error submitting answers');
    }
  };

  if (questions.length === 0) {
    return (
      <div className="max-w-4xl mx-auto">
        {/* Header Section */}
        <div className="text-center mb-8">
         
          <p className="text-lg text-gray-600">
            Our AI will automatically select the perfect difficulty level for you!
          </p>
          
          {/* ML Status Badge */}
          {mlHealth && (
            <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full mt-4 ${
              mlHealth.status === 'healthy' 
                ? 'bg-green-100 text-green-800' 
                : 'bg-yellow-100 text-yellow-800'
            }`}>
              <span className="text-xl">🔮</span>
              <span className="font-semibold">
                ML Model: {mlHealth.status === 'healthy' ? '✓ Active' : '⚠ Fallback Mode'}
              </span>
            </div>
          )}
        </div>

        {/* Setup Card */}
        <div className="bg-white rounded-xl shadow-lg p-8">
          <div className="max-w-md mx-auto space-y-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Select Topic
              </label>
              <select 
                value={selectedTopic} 
                onChange={e => setSelectedTopic(e.target.value)}
                disabled={loading}
                className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:border-purple-500 focus:ring-2 focus:ring-purple-200 transition-all disabled:bg-gray-100 disabled:cursor-not-allowed"
              >
                <option value="">Choose a topic...</option>
                {topics.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            
            <button 
              onClick={startAdaptivePractice} 
              disabled={!selectedTopic || loading}
              className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-bold py-4 px-6 rounded-lg hover:from-purple-700 hover:to-indigo-700 transform hover:scale-105 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-2 shadow-lg"
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span>Analyzing Your Level...</span>
                </>
              ) : (
                <>
                  <span className="text-xl">🚀</span>
                  <span>Start Adaptive Practice</span>
                </>
              )}
            </button>
          </div>

          {/* Info Box */}
    
        </div>
      </div>
    );
  }

  if (showResults) {
    const score = answers.filter((a, i) => a === questions[i].correctAnswer).length;
    const percentage = ((score / questions.length) * 100).toFixed(2);
    
    return (
      <div className="max-w-5xl mx-auto">
        <h2 className="text-3xl font-bold text-gray-800 mb-6">Practice Results</h2>
        
 
        {adaptiveInfo && (
          <div className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl shadow-xl p-6 mb-6">
            <h3 className="text-2xl font-bold mb-4 flex items-center gap-2">
              <span>🎯</span>
              Adaptive Difficulty: {adaptiveInfo.recommended_difficulty}
            </h3>
            
            {/* Confidence Bar */}
            <div className="mb-4">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-semibold opacity-90">AI Confidence:</span>
                <span className="text-sm font-bold">{adaptiveInfo.confidence}%</span>
              </div>
              <div className="w-full bg-white bg-opacity-20 rounded-full h-3 overflow-hidden">
                <div 
                  className="bg-white h-full rounded-full transition-all duration-1000 ease-out flex items-center justify-end pr-2"
                  style={{ width: `${adaptiveInfo.confidence}%` }}
                >
                </div>
              </div>
            </div>

            {/* Explanation */}
            <div className="bg-white bg-opacity-10 rounded-lg p-4 backdrop-blur-sm">
              <p className="text-sm flex items-start gap-2">
                <span className="text-lg">💡</span>
                <span>{adaptiveInfo.explanation}</span>
              </p>
            </div>
          </div>
        )}

        {/* Score Display */}
        <div className="bg-white rounded-xl shadow-lg p-8 mb-6 text-center">
          <div className="inline-block">
            <div className="text-6xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-indigo-600 mb-2">
              {score}/{questions.length}
            </div>
            <div className="text-2xl text-gray-600 font-semibold">
              Accuracy: {percentage}%
            </div>
          </div>
        </div>
        
        {/* Review Section */}
        <div className="space-y-4 mb-6">
          {questions.map((q, i) => {
            const userAnswer = answers[i];
            const isCorrect = userAnswer === q.correctAnswer;
            
            return (
              <div key={i} className="bg-white rounded-xl shadow-md p-6 border-l-4 border-gray-300 hover:shadow-lg transition-shadow">
                <p className="text-lg font-semibold text-gray-800 mb-4">
                  {i + 1}. {q.question}
                </p>
                
                <div className="space-y-2 mb-4">
                  {q.options.map((opt, oi) => {
                    let bgColor = 'bg-gray-50';
                    let borderColor = 'border-gray-200';
                    let textColor = 'text-gray-700';
                    
                    if (oi === q.correctAnswer) {
                      bgColor = 'bg-green-50';
                      borderColor = 'border-green-500';
                      textColor = 'text-green-800';
                    } else if (oi === userAnswer && !isCorrect) {
                      bgColor = 'bg-red-50';
                      borderColor = 'border-red-500';
                      textColor = 'text-red-800';
                    }
                    
                    return (
                      <div 
                        key={oi} 
                        className={`${bgColor} ${textColor} border-2 ${borderColor} rounded-lg p-3 font-medium`}
                      >
                        {opt}
                        {oi === q.correctAnswer && (
                          <span className="ml-2 text-green-600">✓</span>
                        )}
                        {oi === userAnswer && !isCorrect && (
                          <span className="ml-2 text-red-600">✗</span>
                        )}
                      </div>
                    );
                  })}
                </div>
                
                {q.explanation && (
                  <div className="bg-blue-50 border-l-4 border-blue-500 rounded p-4">
                    <p className="text-sm text-blue-900 flex items-start gap-2">
                      <span className="text-lg">💡</span>
                      <span>{q.explanation}</span>
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        
        <button 
          onClick={() => {
            setQuestions([]);
            setShowResults(false);
            setAdaptiveInfo(null);
          }}
          className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-bold py-4 px-6 rounded-lg hover:from-purple-700 hover:to-indigo-700 transform hover:scale-105 transition-all duration-200 shadow-lg"
        >
          Try Another Topic
        </button>
      </div>
    );
  }

  const currentQ = questions[currentIndex];

  return (
    <div className="max-w-4xl mx-auto">
      {/* Adaptive Banner */}
      {adaptiveInfo && (
        <div className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl p-4 mb-6 shadow-lg">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <span className="text-3xl">🎯</span>
              <div>
                <div className="font-bold text-lg">
                  AI Selected: {adaptiveInfo.recommended_difficulty}
                </div>
                <div className="text-sm opacity-90">
                  Based on your performance
                </div>
              </div>
            </div>
            <div className="bg-white bg-opacity-20 px-4 py-2 rounded-full backdrop-blur-sm">
              <span className="font-semibold">Confidence: {adaptiveInfo.confidence}%</span>
            </div>
          </div>
        </div>
      )}

      {/* Quiz Card */}
      <div className="bg-white rounded-xl shadow-lg p-8">
        {/* Header */}
        <div className="flex justify-between items-center pb-4 mb-6 border-b-2 border-gray-200">
          <h3 className="text-2xl font-bold text-gray-800">
            Question {currentIndex + 1} of {questions.length}
          </h3>
          <span className={`px-4 py-2 rounded-full font-semibold text-sm ${
            currentQ.difficulty === 'Easy' 
              ? 'bg-green-100 text-green-800' 
              : currentQ.difficulty === 'Medium'
              ? 'bg-yellow-100 text-yellow-800'
              : 'bg-red-100 text-red-800'
          }`}>
            {currentQ.difficulty}
          </span>
        </div>
        
        {/* Question */}
        <p className="text-xl text-gray-800 mb-8 leading-relaxed">
          {currentQ.question}
        </p>
        
        {/* Options */}
        <div className="space-y-3 mb-8">
          {currentQ.options.map((opt, i) => (
            <button
              key={i}
              onClick={() => handleAnswer(i)}
              className={`w-full text-left p-4 rounded-lg border-2 transition-all duration-200 ${
                answers[currentIndex] === i
                  ? 'bg-purple-50 border-purple-500 text-purple-900 font-semibold shadow-md'
                  : 'bg-gray-50 border-gray-300 text-gray-700 hover:bg-gray-100 hover:border-gray-400'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                  answers[currentIndex] === i
                    ? 'border-purple-500 bg-purple-500'
                    : 'border-gray-400'
                }`}>
                  {answers[currentIndex] === i && (
                    <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  )}
                </div>
                <span>{opt}</span>
              </div>
            </button>
          ))}
        </div>
        
        {/* Navigation */}
        <div className="flex justify-between items-center gap-4">
          <button 
            onClick={handlePrevious} 
            disabled={currentIndex === 0}
            className="px-6 py-3 bg-gray-200 text-gray-700 font-semibold rounded-lg hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            ← Previous
          </button>
          
          {currentIndex < questions.length - 1 ? (
            <button 
              onClick={handleNext}
              className="px-6 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-semibold rounded-lg hover:from-purple-700 hover:to-indigo-700 transition-all shadow-md"
            >
              Next →
            </button>
          ) : (
            <button 
              onClick={handleSubmit}
              className="px-8 py-3 bg-gradient-to-r from-green-500 to-green-600 text-white font-bold rounded-lg hover:from-green-600 hover:to-green-700 transition-all shadow-lg"
            >
              Submit Test
            </button>
          )}
        </div>
      </div>

      {/* Progress Indicator */}
      <div className="mt-6">
        <div className="flex justify-between items-center mb-2 text-sm text-gray-600">
          <span>Progress</span>
          <span>{Math.round(((currentIndex + 1) / questions.length) * 100)}%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
          <div 
            className="bg-gradient-to-r from-purple-600 to-indigo-600 h-full transition-all duration-300"
            style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
          ></div>
        </div>
      </div>
    </div>
  );
}

export default AdaptivePractice;