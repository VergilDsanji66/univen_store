import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faGoogle, faMicrosoft, faApple } from "@fortawesome/free-brands-svg-icons";
import { faSpinner } from "@fortawesome/free-solid-svg-icons";
import './Login.css'

import {
  doSignInWithEmailAndPassword,
  doCreateUserWithEmailAndPassword,
  doSigninWithGoogle,
  // doSendEmailVerification, // use if you want email verification
} from "../../../firebase/services/firebaseFunction";

export default function Login() {
  const navigate = useNavigate();

  const [mode, setMode] = useState("signin");
  const [loading, setLoading] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState(null);

  // sign-in
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // sign-up
  const [studentNo, setStudentNo] = useState("");
  const [studentEmail, setStudentEmail] = useState("");
  const [onCampus, setOnCampus] = useState(true);
  const [residence, setResidence] = useState("");
  const [phone, setPhone] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [signupConfirm, setSignupConfirm] = useState("");
  const [errors, setErrors] = useState({});

  const validateSignup = () => {
    const e = {};
    if (!studentNo.trim()) e.studentNo = "Student number is required";
    if (!studentEmail.trim()) e.studentEmail = "Student email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(studentEmail)) e.studentEmail = "Enter a valid email";
    if (onCampus && !residence.trim()) e.residence = "Residence is required for on-campus students";
    if (!phone.trim()) e.phone = "Phone number is required";
    else if (!/^\+?\d{7,15}$/.test(phone.replace(/\s+/g, ""))) e.phone = "Enter a valid phone number";
    if (whatsapp && !/^\+?\d{7,15}$/.test(whatsapp.replace(/\s+/g, ""))) e.whatsapp = "Enter a valid WhatsApp number";
    if (!signupPassword || signupPassword.length < 8) e.signupPassword = "Password must be at least 8 characters";
    if (signupConfirm !== signupPassword) e.signupConfirm = "Passwords do not match";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmitSignIn = async (ev) => {
    ev.preventDefault();
    setMsg(null);
    setSubmitting(true);
    try {
      await doSignInWithEmailAndPassword(email.trim(), password);
      navigate("/profile"); // ✅ redirect
    } catch (err) {
      setMsg(err.message || "Failed to sign in.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitSignUp = async (ev) => {
    ev.preventDefault();
    setMsg(null);
    if (!validateSignup()) return;
    setSubmitting(true);
    try {
      await doCreateUserWithEmailAndPassword(studentEmail.trim(), signupPassword);
      // await doSendEmailVerification(); // optional if you want verification first
      navigate("/profile"); // ✅ go straight to profile (or show message & keep them on page)
    } catch (err) {
      setMsg(err.message || "Failed to create account.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    if (loading || submitting) return;
    setLoading("google");
    setMsg(null);
    try {
      await doSigninWithGoogle();
      navigate("/profile"); // ✅ redirect
    } catch (err) {
      setMsg(err.message || "Google sign-in failed.");
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card" role="dialog" aria-labelledby="loginTitle" aria-describedby="loginDesc">
        <div className="login-brand">
          <div className="brand-dot" />
          <h1 id="loginTitle">{mode === "signin" ? "Welcome back" : "Create your account"}</h1>
          <p id="loginDesc">{mode === "signin" ? "Sign in to continue" : "Fill in your details to get started"}</p>
        </div>

        <div className="mode-toggle" aria-live="polite">
          {mode === "signin" ? (
            <>
              <span>Don’t have an account?</span>
              <button type="button" className="btn link" onClick={() => setMode("signup")}>
                Sign up
              </button>
            </>
          ) : (
            <>
              <span>Already have an account?</span>
              <button type="button" className="btn link" onClick={() => setMode("signin")}>
                Sign in
              </button>
            </>
          )}
        </div>

        {msg && <div className="notice" role="status">{msg}</div>}

        {mode === "signin" ? (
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
              {submitting ? "Signing in…" : "Sign in"}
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
                <input type="checkbox" checked={onCampus} onChange={(e) => setOnCampus(e.target.checked)} />
                <span className="slider" />
              </label>
              <span className="toggle-label">{onCampus ? "On-campus" : "Off-campus"}</span>
            </div>

            <label className="field">
              <span>{onCampus ? "Residence" : "Residence (optional if off-campus)"}</span>
              <input
                type="text"
                placeholder={onCampus ? "e.g. Riverside Residence" : "e.g. Address / Area"}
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
              {submitting ? "Creating account…" : "Sign up"}
            </button>
          </form>
        )}

        <div className="divider"><span>or</span></div>

        <div className="btn-stack">
          <button
            type="button"
            className="btn social google"
            onClick={handleGoogle}
            disabled={!!loading || submitting}
          >
            <span className="btn-icon">
              {loading === "google" ? (
                <FontAwesomeIcon icon={faSpinner} spin />
              ) : (
                <FontAwesomeIcon icon={faGoogle} />
              )}
            </span>
            <span className="btn-label">
              {mode === "signin" ? "Continue with Google" : "Sign up with Google"}
            </span>
          </button>

          <button type="button" className="btn social microsoft" disabled>
            <span className="btn-icon"><FontAwesomeIcon icon={faMicrosoft} /></span>
            <span className="btn-label">{mode === "signin" ? "Continue with Microsoft" : "Sign up with Microsoft"}</span>
          </button>

          <button type="button" className="btn social apple" disabled>
            <span className="btn-icon"><FontAwesomeIcon icon={faApple} /></span>
            <span className="btn-label">{mode === "signin" ? "Continue with Apple" : "Sign up with Apple"}</span>
          </button>
        </div>

        <p className="fineprint">
          By continuing you agree to our <a href="#terms">Terms</a> and <a href="#privacy">Privacy Policy</a>.
        </p>
      </div>
    </div>
  );
}
