import React, { useState, useEffect } from 'react';
import axios from 'axios';
import AdminDashboard from './AdminDashboard';
import StudentComp from './StudentComp';
import { useNavigate } from 'react-router-dom'
const API_URL = 'http://localhost:3000/Ass';

const Login = () => {
  const [user, setUser] = useState(null);
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'student'
  });
  const [error, setError] = useState('');
  let navigate=useNavigate();

  // 🔄 Auto login (like App.jsx)
  useEffect(() => {
    const token = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');

    if (token && savedUser) {
      setUser(JSON.parse(savedUser));
    }
  }, []);

  // 🔓 Logout
  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  // 🔐 Login/Register
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      const endpoint = isLogin ? '/login' : '/register';
      const { data } = await axios.post(`${API_URL}${endpoint}`, formData);

      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setUser(data.user);

    } catch (err) {
      setError(err.response?.data?.message || 'An error occurred');
    }
  };

  // 🔥 IF USER LOGGED IN → SHOW DASHBOARD
  if (user) {
    return (
      <div className="min-h-screen bg-gray-100">
  <nav className="bg-gray-800 text-white px-8 py-4 flex justify-between items-center shadow-md">
    
    <h1 className="text-2xl font-bold">Placement Prep System</h1>

    {/* Right Side */}
    <div className="flex items-center gap-4">
      <span className="text-sm text-gray-300">
        Welcome, {user.name} ({user.role})
      </span>

      <button
        className="px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-md"
        onClick={() => navigate('/Dashboard')}
      >
        Question Portal
      </button>

      <button
        onClick={handleLogout}
        className="px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-md"
      >
        Logout
      </button>
    </div>

  </nav>

  {user.role === 'admin' ? (
    <AdminDashboard user={user} />
  ) : (
    <StudentComp user={user} />
  )}
</div>
    );
  }

  // 🔐 LOGIN UI
  return (
    <div className="flex justify-center items-center min-h-screen bg-gradient-to-br from-indigo-500 to-purple-700">
      <div className="bg-white p-8 rounded-xl shadow-2xl w-full max-w-md">
        <h2 className="text-2xl font-bold text-center text-gray-800 mb-6">
          {isLogin ? 'Login' : 'Register'}
        </h2>

        {error && (
          <div className="bg-red-50 text-red-700 px-4 py-3 rounded-md mb-4 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {!isLogin && (
            <input
              type="text"
              placeholder="Name"
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              required
              className="px-4 py-3 border rounded-md"
            />
          )}

          <input
            type="email"
            placeholder="Email"
            value={formData.email}
            onChange={e => setFormData({ ...formData, email: e.target.value })}
            required
            className="px-4 py-3 border rounded-md"
          />

          <input
            type="password"
            placeholder="Password"
            value={formData.password}
            onChange={e => setFormData({ ...formData, password: e.target.value })}
            required
            className="px-4 py-3 border rounded-md"
          />

          {!isLogin && (
            <select
              value={formData.role}
              onChange={e => setFormData({ ...formData, role: e.target.value })}
              className="px-4 py-3 border rounded-md"
            >
              <option value="student">Student</option>
              <option value="admin">Admin</option>
            </select>
          )}

          <button
            type="submit"
            className="px-6 py-3 bg-indigo-500 text-white rounded-md"
          >
            {isLogin ? 'Login' : 'Register'}
          </button>
        </form>

        <p className="text-center mt-4 text-sm">
          {isLogin ? "Don't have an account? " : "Already have an account? "}
          <button
            onClick={() => setIsLogin(!isLogin)}
            className="text-indigo-500 underline"
          >
            {isLogin ? 'Register' : 'Login'}
          </button>
        </p>
      </div>
    </div>
  );
};

export default Login;