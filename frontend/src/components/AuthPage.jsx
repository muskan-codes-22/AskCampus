import React, { useState } from 'react';
import {
  GraduationCap,
  ArrowRight,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Lock,
  Mail,
  User,
  Eye,
  EyeOff,
  ArrowLeft,
  Sun,
  Moon,
} from 'lucide-react';
import { useAuth } from '../AuthContext';

export default function AuthPage({ initialMode = 'login', onBack, onSuccess }) {
  const [isLogin, setIsLogin] = useState(initialMode === 'login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  const { signIn, signUp } = useAuth();

  // Dark mode toggle in auth page header
  const [darkMode, setDarkMode] = useState(() => {
    try {
      const saved = localStorage.getItem('campusai_theme');
      if (saved) return saved === 'dark';
      return document.documentElement.classList.contains('dark');
    } catch {
      return false;
    }
  });

  const toggleTheme = () => {
    const nextDark = !darkMode;
    setDarkMode(nextDark);
    try {
      if (nextDark) {
        document.documentElement.classList.add('dark');
        localStorage.setItem('campusai_theme', 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('campusai_theme', 'light');
      }
    } catch (_) {}
  };

  const validateForm = () => {
    const cleanEmail = email.trim().toLowerCase();

    // Check college domain (@krmu.edu.in)
    if (!cleanEmail.endsWith('@krmu.edu.in')) {
      setError('Please use your college email (@krmu.edu.in)');
      return false;
    }

    if (!isLogin && !fullName.trim()) {
      setError('Please enter your full name.');
      return false;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return false;
    }

    if (!isLogin && password !== confirmPassword) {
      setError('Passwords do not match. Please re-enter.');
      return false;
    }

    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');

    if (!validateForm()) return;

    setLoading(true);
    const cleanEmail = email.trim().toLowerCase();

    try {
      if (isLogin) {
        // Sign in existing user
        await signIn(cleanEmail, password);
        if (onSuccess) onSuccess();
      } else {
        // Sign up new student
        const result = await signUp(fullName.trim(), cleanEmail, password);

        if (result?.session) {
          // Auto-confirm enabled in Supabase -> proceed directly into the app
          if (onSuccess) onSuccess();
        } else {
          // Email confirmation required
          setInfoMessage('Account created! Please check your college email to confirm your account.');
        }
      }
    } catch (err) {
      const msg = err.message || '';
      console.warn('Auth request failed:', msg);

      if (
        msg.includes('Invalid login credentials') ||
        msg.includes('invalid_grant') ||
        msg.includes('Invalid email or password')
      ) {
        setError('Invalid email or password. Please verify your credentials.');
      } else if (
        msg.includes('User already registered') ||
        msg.includes('user_already_exists')
      ) {
        setError('This email is already registered. Please switch to Log in.');
      } else if (msg.includes('Database error saving new user')) {
        setError(
          'University registration restricted: Only authorized college email addresses (@krmu.edu.in) can create an account.'
        );
      } else {
        setError(msg || 'Authentication failed. Please check your network and try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page-root">
      {/* Top Navbar Header */}
      <header className="auth-header">
        <div className="auth-header-container">
          <button
            type="button"
            className="auth-back-btn"
            onClick={onBack}
            aria-label="Back to home"
          >
            <ArrowLeft size={16} />
            <span>Back to Home</span>
          </button>

          <div className="auth-brand" onClick={onBack} style={{ cursor: 'pointer' }}>
            <div className="auth-brand-icon">
              <GraduationCap size={20} color="#ffffff" />
            </div>
            <span className="auth-brand-name">CampusAI</span>
          </div>

          <button
            type="button"
            className="auth-theme-toggle"
            onClick={toggleTheme}
            aria-label="Toggle visual theme"
          >
            {darkMode ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        </div>
      </header>

      {/* Main Form Center Card */}
      <main className="auth-main">
        <div className="auth-card-container">
          <div className="auth-card">
            {/* Header info */}
            <div className="auth-card-head">
              <div className="auth-badge">KRMU Academic Portal</div>
              <h1 className="auth-title">
                {isLogin ? 'Welcome back to CampusAI' : 'Create your student account'}
              </h1>
              <p className="auth-subtitle">
                {isLogin
                  ? 'Sign in with your university credentials to access your course knowledge base.'
                  : 'Join with your college email (@krmu.edu.in) to query lecture notes and exams.'}
              </p>
            </div>

            {/* Mode Switcher Tabs */}
            <div className="auth-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={isLogin}
                className={`auth-tab-btn ${isLogin ? 'active' : ''}`}
                onClick={() => {
                  setIsLogin(true);
                  setError('');
                  setInfoMessage('');
                }}
              >
                Log In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={!isLogin}
                className={`auth-tab-btn ${!isLogin ? 'active' : ''}`}
                onClick={() => {
                  setIsLogin(false);
                  setError('');
                  setInfoMessage('');
                }}
              >
                Sign Up
              </button>
            </div>

            {/* Error & Info Alerts */}
            {error && (
              <div className="auth-alert error" role="alert">
                <AlertCircle size={17} className="auth-alert-icon" />
                <span className="auth-alert-text">{error}</span>
              </div>
            )}

            {infoMessage && (
              <div className="auth-alert info" role="status">
                <CheckCircle2 size={17} className="auth-alert-icon" />
                <span className="auth-alert-text">{infoMessage}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="auth-form" noValidate>
              {!isLogin && (
                <div className="auth-field">
                  <label htmlFor="auth-fullname">Full Name</label>
                  <div className="auth-input-wrapper">
                    <User size={16} className="auth-field-icon" />
                    <input
                      id="auth-fullname"
                      type="text"
                      placeholder="e.g. Rahul Sharma"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                      autoComplete="name"
                    />
                  </div>
                </div>
              )}

              <div className="auth-field">
                <label htmlFor="auth-email">College Email</label>
                <div className="auth-input-wrapper">
                  <Mail size={16} className="auth-field-icon" />
                  <input
                    id="auth-email"
                    type="email"
                    placeholder="student@krmu.edu.in"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                  />
                </div>
                <span className="auth-field-hint">Must end with @krmu.edu.in</span>
              </div>

              <div className="auth-field">
                <label htmlFor="auth-password">Password</label>
                <div className="auth-input-wrapper">
                  <Lock size={16} className="auth-field-icon" />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="At least 8 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoComplete={isLogin ? 'current-password' : 'new-password'}
                  />
                  <button
                    type="button"
                    className="auth-password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {!isLogin && (
                <div className="auth-field">
                  <label htmlFor="auth-confirm-password">Confirm Password</label>
                  <div className="auth-input-wrapper">
                    <Lock size={16} className="auth-field-icon" />
                    <input
                      id="auth-confirm-password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      placeholder="Re-enter your password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      className="auth-password-toggle"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                    >
                      {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="auth-submit-btn"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 size={16} className="spin-icon" />
                    <span>{isLogin ? 'Signing in...' : 'Creating student account...'}</span>
                  </>
                ) : (
                  <>
                    <span>{isLogin ? 'Sign In' : 'Create Account'}</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>

            {/* Footer switcher note */}
            <div className="auth-card-footer">
              {isLogin ? (
                <p>
                  Don't have an account yet?{' '}
                  <button
                    type="button"
                    className="auth-link-btn"
                    onClick={() => {
                      setIsLogin(false);
                      setError('');
                      setInfoMessage('');
                    }}
                  >
                    Sign up with your college email
                  </button>
                </p>
              ) : (
                <p>
                  Already have an account?{' '}
                  <button
                    type="button"
                    className="auth-link-btn"
                    onClick={() => {
                      setIsLogin(true);
                      setError('');
                      setInfoMessage('');
                    }}
                  >
                    Sign in here
                  </button>
                </p>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

