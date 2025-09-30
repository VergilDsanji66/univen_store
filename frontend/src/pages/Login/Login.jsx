import React, { useState } from 'react';
import './Login.css';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faGoogle, faMicrosoft, faApple } from '@fortawesome/free-brands-svg-icons';
import { faSpinner } from '@fortawesome/free-solid-svg-icons';
import { doSignInWithEmailAndPassword } from '../../../firebase/services/firebaseFunction'

const Login = () => {
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [loading, setLoading] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Sign-in state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Sign-up state
  const [studentNo, setStudentNo] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [onCampus, setOnCampus] = useState(true);
  const [residence, setResidence] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupConfirm, setSignupConfirm] = useState('');
  const [errors, setErrors] = useState({});

  const fakeSocialAuth = async (provider) => {
    if (loading) return;
    setLoading(provider);
    try {
      await new Promise((r) => setTimeout(r, 1200));
      console.log(`${mode === 'signin' ? 'Sign in' : 'Sign up'} with ${provider.toUpperCase()}`);
    } finally {
      setLoading(null);
    }
  };

  const validateSignup = () => {
    const e = {};
    if (!studentNo.trim()) e.studentNo = 'Student number is required';
    if (!studentEmail.trim()) e.studentEmail = 'Student email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(studentEmail)) e.studentEmail = 'Enter a valid email';
    if (onCampus && !residence.trim()) e.residence = 'Residence is required for on-campus students';
    if (!phone.trim()) e.phone = 'Phone number is required';
    else if (!/^\+?\d{7,15}$/.test(phone.replace(/\s+/g, ''))) e.phone = 'Enter a valid phone number';
    if (whatsapp && !/^\+?\d{7,15}$/.test(whatsapp.replace(/\s+/g, ''))) e.whatsapp = 'Enter a valid WhatsApp number';
    if (!signupPassword || signupPassword.length < 8) e.signupPassword = 'Password must be at least 8 characters';
    if (signupConfirm !== signupPassword) e.signupConfirm = 'Passwords do not match';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmitSignIn = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await new Promise((r) => setTimeout(r, 900));
      console.log('Sign in:', { email, password });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitSignUp = async (e) => {
    e.preventDefault();
    if (!validateSignup()) return;
    setSubmitting(true);
    try {
      await new Promise((r) => setTimeout(r, 1100));
      console.log('Sign up:', {
        studentNo,
        studentEmail,
        onCampus,
        residence,
        phone,
        whatsapp,
        password: signupPassword,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card" role="dialog" aria-labelledby="loginTitle" aria-describedby="loginDesc">
        <div className="login-brand">
          <div className="brand-dot" />
          <h1 id="loginTitle">{mode === 'signin' ? 'Welcome back' : 'Create your account'}</h1>
          <p id="loginDesc">
            {mode === 'signin' ? 'Sign in to continue' : 'Fill in your details to get started'}
          </p>
        </div>

        {/* Mode toggle */}
        <div className="mode-toggle" aria-live="polite">
          {mode === 'signin' ? (
            <>
              <span>Don’t have an account?</span>
              <button type="button" className="btn link" onClick={() => setMode('signup')}>
                Sign up
              </button>
            </>
          ) : (
            <>
              <span>Already have an account?</span>
              <button type="button" className="btn link" onClick={() => setMode('signin')}>
                Sign in
              </button>
            </>
          )}
        </div>

        {/* Forms */}
        {mode === 'signin' ? (
          <form className="login-form" onSubmit={handleSubmitSignIn} noValidate>
            <label className="field">
              <span>Email</span>
              <input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </label>
            <label className="field">
              <span>Password</span>
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </label>
            <button type="submit" className="btn primary" disabled={!!loading || submitting}>
              {submitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        ) : (
          <form className="login-form" onSubmit={handleSubmitSignUp} noValidate>
            <div className="grid-2">
              <label className="field">
                <span>Student number</span>
                <input
                  type="text"
                  placeholder="e.g. 28000001"
                  value={studentNo}
                  onChange={(e) => setStudentNo(e.target.value)}
                  required
                  aria-invalid={!!errors.studentNo}
                />
                {errors.studentNo && <em className="error">{errors.studentNo}</em>}
              </label>
              <label className="field">
                <span>Student email</span>
                <input
                  type="email"
                  placeholder="e.g. 28000001@univen.ac.za"
                  value={studentEmail}
                  onChange={(e) => setStudentEmail(e.target.value)}
                  required
                  aria-invalid={!!errors.studentEmail}
                />
                {errors.studentEmail && <em className="error">{errors.studentEmail}</em>}
              </label>
            </div>

            <div className="toggle-row">
              <span>Residence type</span>
              <label className="switch">
                <input
                  type="checkbox"
                  checked={onCampus}
                  onChange={(e) => setOnCampus(e.target.checked)}
                />
                <span className="slider" />
              </label>
              <span className="toggle-label">{onCampus ? 'On-campus' : 'Off-campus'}</span>
            </div>

            <label className="field">
              <span>{onCampus ? 'Residence' : 'Residence (optional if off-campus)'}</span>
              <input
                type="text"
                placeholder={onCampus ? 'e.g. Riverside Residence' : 'e.g. Address / Area'}
                value={residence}
                onChange={(e) => setResidence(e.target.value)}
                required={onCampus}
                aria-invalid={!!errors.residence}
              />
              {errors.residence && <em className="error">{errors.residence}</em>}
            </label>

            <div className="grid-2">
              <label className="field">
                <span>Phone number</span>
                <input
                  type="tel"
                  inputMode="tel"
                  placeholder="+27 82 123 4567"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                  aria-invalid={!!errors.phone}
                />
                {errors.phone && <em className="error">{errors.phone}</em>}
              </label>

              <label className="field">
                <span>WhatsApp number (optional)</span>
                <input
                  type="tel"
                  inputMode="tel"
                  placeholder="+27 82 987 6543"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  aria-invalid={!!errors.whatsapp}
                />
                {errors.whatsapp && <em className="error">{errors.whatsapp}</em>}
              </label>
            </div>

            <div className="grid-2">
              <label className="field">
                <span>Password</span>
                <input
                  type="password"
                  placeholder="At least 8 characters"
                  value={signupPassword}
                  onChange={(e) => setSignupPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                  aria-invalid={!!errors.signupPassword}
                />
                {errors.signupPassword && <em className="error">{errors.signupPassword}</em>}
              </label>

              <label className="field">
                <span>Retype password</span>
                <input
                  type="password"
                  placeholder="Re-enter your password"
                  value={signupConfirm}
                  onChange={(e) => setSignupConfirm(e.target.value)}
                  autoComplete="new-password"
                  required
                  aria-invalid={!!errors.signupConfirm}
                />
                {errors.signupConfirm && <em className="error">{errors.signupConfirm}</em>}
              </label>
            </div>

            <button type="submit" className="btn primary" disabled={!!loading || submitting}>
              {submitting ? 'Creating account…' : 'Sign up'}
            </button>
          </form>
        )}

        <div className="divider">
          <span>or</span>
        </div>

        {/* Social auth buttons */}
        <div className="btn-stack">
          <button
            type="button"
            className="btn social google"
            onClick={() => fakeSocialAuth('google')}
            disabled={!!loading || submitting}
          >
            <span className="btn-icon">
              {loading === 'google' ? <FontAwesomeIcon icon={faSpinner} spin /> : <FontAwesomeIcon icon={faGoogle} />}
            </span>
            <span className="btn-label">
              {mode === 'signin' ? 'Continue with Google' : 'Sign up with Google'}
            </span>
          </button>

          <button
            type="button"
            className="btn social microsoft"
            onClick={() => fakeSocialAuth('microsoft')}
            disabled={!!loading || submitting}
          >
            <span className="btn-icon">
              {loading === 'microsoft' ? <FontAwesomeIcon icon={faSpinner} spin /> : <FontAwesomeIcon icon={faMicrosoft} />}
            </span>
            <span className="btn-label">
              {mode === 'signin' ? 'Continue with Microsoft' : 'Sign up with Microsoft'}
            </span>
          </button>

          <button
            type="button"
            className="btn social apple"
            onClick={() => fakeSocialAuth('apple')}
            disabled={!!loading || submitting}
          >
            <span className="btn-icon">
              {loading === 'apple' ? <FontAwesomeIcon icon={faSpinner} spin /> : <FontAwesomeIcon icon={faApple} />}
            </span>
            <span className="btn-label">
              {mode === 'signin' ? 'Continue with Apple' : 'Sign up with Apple'}
            </span>
          </button>
        </div>

        <p className="fineprint">
          By continuing you agree to our <a href="#terms">Terms</a> and <a href="#privacy">Privacy Policy</a>.
        </p>
      </div>
    </div>
  );
};

export default Login;
