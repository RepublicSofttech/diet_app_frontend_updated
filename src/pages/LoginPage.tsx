import { useState, type FormEvent } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const from = (location.state as { from?: Location })?.from?.pathname || "/";
  if (isAuthenticated) return <Navigate to={from} replace />;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password.trim()) { setError("Please fill in all fields"); return; }
    setIsSubmitting(true);
    try { await login({ email, password }); }
    catch (err) { setError(err instanceof Error ? err.message : "Login failed"); }
    finally { setIsSubmitting(false); }
  };

  return (
    <div className="login-page">
      <div className="login-bg"><div className="bg-orb bg-orb-1" /><div className="bg-orb bg-orb-2" /><div className="bg-orb bg-orb-3" /></div>
      <div className="login-container">
        <div className="login-brand">
          <div className="brand-content">
            <div className="brand-logo">
              <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
                <rect width="48" height="48" rx="12" fill="currentColor" />
                <path d="M14 24L20 30L34 16" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <h1 className="brand-title">Welcome back</h1>
            <p className="brand-subtitle">Sign in to access your dashboard, manage your workspace, and continue where you left off.</p>
            <div className="brand-features">
              <div className="feature-item"><span className="feature-icon">◈</span><span>Secure token-based authentication</span></div>
              <div className="feature-item"><span className="feature-icon">◈</span><span>Persistent sessions across visits</span></div>
              <div className="feature-item"><span className="feature-icon">◈</span><span>Role-based access control</span></div>
            </div>
          </div>
        </div>
        <div className="login-form-panel">
          <div className="form-wrapper">
            <div className="form-header"><h2>Sign in</h2><p>Enter your credentials to continue</p></div>
            {error && (
              <div className="error-banner">
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><circle cx="9" cy="9" r="8" stroke="currentColor" strokeWidth="1.5" /><path d="M9 5.5V9.5M9 12V12.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
                <span>{error}</span>
              </div>
            )}
            <form onSubmit={handleSubmit} className="login-form">
              <div className="input-group">
                <label htmlFor="email">Email address</label>
                <div className="input-wrapper">
                  <svg className="input-icon" width="18" height="18" viewBox="0 0 18 18" fill="none"><rect x="1.5" y="3.5" width="15" height="11" rx="2" stroke="currentColor" strokeWidth="1.3" /><path d="M1.5 5.5L9 10.5L16.5 5.5" stroke="currentColor" strokeWidth="1.3" /></svg>
                  <input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" autoFocus disabled={isSubmitting} />
                </div>
              </div>
              <div className="input-group">
                <label htmlFor="password">Password</label>
                <div className="input-wrapper">
                  <svg className="input-icon" width="18" height="18" viewBox="0 0 18 18" fill="none"><rect x="3" y="8" width="12" height="8" rx="2" stroke="currentColor" strokeWidth="1.3" /><path d="M5.5 8V5.5a3.5 3.5 0 117 0V8" stroke="currentColor" strokeWidth="1.3" /></svg>
                  <input id="password" type={showPassword ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" autoComplete="current-password" disabled={isSubmitting} />
                  <button type="button" className="password-toggle" onClick={() => setShowPassword(!showPassword)} tabIndex={-1}>
                    <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d={showPassword ? "M2 2L16 16M7.5 7.59A2 2 0 0010.41 10.5M3.2 6.5C2.2 7.5 1.5 8.6 1.5 9s2.5 5.5 7.5 5.5c1 0 1.9-.2 2.7-.5M14.8 11.5c1-1 1.7-2.1 1.7-2.5S14 3.5 9 3.5c-1 0-1.9.2-2.7.5" : "M1.5 9S4.5 3.5 9 3.5 16.5 9 16.5 9 13.5 14.5 9 14.5 1.5 9 1.5 9z"} stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />{!showPassword && <circle cx="9" cy="9" r="2" stroke="currentColor" strokeWidth="1.3" />}</svg>
                  </button>
                </div>
              </div>
              <button type="submit" className="submit-btn" disabled={isSubmitting}>
                {isSubmitting ? <span className="btn-loading"><span className="spinner" />Signing in...</span> : "Sign in"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
