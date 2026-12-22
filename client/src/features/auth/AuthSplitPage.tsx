import { Mail } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { extractApiError } from '../../api/client';
import { Footer } from '../../components/Footer';
import { Button, Input } from '../../components/ui';
import { useAuth } from './AuthContext';
import './auth-split.css';

interface FieldErrors {
  name?: string;
  email?: string;
  password?: string;
}

export function AuthSplitPage({ initialMode = 'signin' }: { initialMode?: 'signin' | 'signup' }) {
  const navigate = useNavigate();
  const { login, register } = useAuth();

  const [isSignUp, setIsSignUp] = useState(initialMode === 'signup');

  useEffect(() => {
    setIsSignUp(initialMode === 'signup');
  }, [initialMode]);

  // Sign In state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginFieldErrors, setLoginFieldErrors] = useState<FieldErrors>({});
  const [loginFormError, setLoginFormError] = useState('');
  const [loginSubmitting, setLoginSubmitting] = useState(false);

  // Sign Up state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regFieldErrors, setRegFieldErrors] = useState<FieldErrors>({});
  const [regFormError, setRegFormError] = useState('');
  const [regSubmitting, setRegSubmitting] = useState(false);

  const toggleMode = (nextSignUp: boolean) => {
    setIsSignUp(nextSignUp);
    setLoginFormError('');
    setRegFormError('');
    window.history.replaceState(null, '', nextSignUp ? '/register' : '/login');
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoginFormError('');
    const errors: FieldErrors = {};
    if (!loginEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(loginEmail.trim())) {
      errors.email = 'Enter a valid email address.';
    }
    if (!loginPassword) {
      errors.password = 'Password is required.';
    }
    setLoginFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setLoginSubmitting(true);
    try {
      await login({ email: loginEmail.trim(), password: loginPassword });
      navigate('/', { replace: true });
    } catch (err) {
      setLoginFormError(extractApiError(err, 'Unable to sign in. Please check your credentials.'));
    } finally {
      setLoginSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setRegFormError('');
    const errors: FieldErrors = {};
    if (regName.trim().length < 2) {
      errors.name = 'Name must be at least 2 characters.';
    }
    if (!regEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail.trim())) {
      errors.email = 'Enter a valid email address.';
    }
    if (regPassword.length < 8 || !/[A-Za-z]/.test(regPassword) || !/\d/.test(regPassword)) {
      errors.password = 'Use at least 8 characters with one letter and one number.';
    }
    setRegFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setRegSubmitting(true);
    try {
      await register({ name: regName.trim(), email: regEmail.trim(), password: regPassword });
      navigate('/', { replace: true });
    } catch (err) {
      setRegFormError(extractApiError(err, 'Unable to create account.'));
    } finally {
      setRegSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-10">
        <div className="mb-5 flex items-center justify-center">
        <Link
          to="/"
          aria-label="Back to BoxTracker home"
          className="inline-flex items-center transition-opacity hover:opacity-80"
        >
          <img
            src="/boxtracker-logo.jpg"
            alt="BoxTracker"
            className="h-8 w-auto object-contain mix-blend-multiply sm:h-9"
          />
          <span className="sr-only">BoxTracker</span>
        </Link>
      </div>

      {/* Mobile Mode Switcher (< md) */}
      <div className="mb-4 flex w-full max-w-md rounded-md border border-border bg-surface p-1 md:hidden">
        <button
          type="button"
          aria-label="Switch to sign in view"
          onClick={() => toggleMode(false)}
          className={`flex-1 rounded py-1.5 text-xs font-medium transition-colors ${
            !isSignUp ? 'bg-accent text-white' : 'text-ink-secondary hover:text-ink'
          }`}
        >
          Sign In
        </button>
        <button
          type="button"
          aria-label="Switch to create account view"
          onClick={() => toggleMode(true)}
          className={`flex-1 rounded py-1.5 text-xs font-medium transition-colors ${
            isSignUp ? 'bg-accent text-white' : 'text-ink-secondary hover:text-ink'
          }`}
        >
          Create Account
        </button>
      </div>

      <div className={`bt-auth-card ${isSignUp ? 'is-signup' : ''}`}>
        {/* Sign In Form Panel */}
        <div
          data-testid="signin-panel"
          aria-hidden={isSignUp}
          className={`bt-auth-form bt-auth-form--signin flex flex-col justify-center p-6 sm:p-10 ${
            isSignUp ? 'hidden md:flex' : 'flex'
          }`}
        >
          <div className="mx-auto w-full max-w-xs">
            <h1 className="text-lg font-semibold tracking-tight text-ink">Welcome back</h1>
            <p className="mt-1 text-xs text-ink-muted">
              Sign in to track outreach and inspect recipient engagement.
            </p>

            {loginFormError && (
              <div
                role="alert"
                className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
              >
                {loginFormError}
              </div>
            )}

            <form onSubmit={handleLoginSubmit} noValidate className="mt-5 space-y-4">
              <Input
                label="Work email"
                type="email"
                name="email"
                autoComplete="email"
                placeholder="you@company.com"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                error={loginFieldErrors.email}
              />
              <Input
                label="Password"
                type="password"
                name="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                error={loginFieldErrors.password}
              />
              <Button type="submit" loading={loginSubmitting} className="w-full">
                Sign in
              </Button>
            </form>
          </div>
        </div>

        {/* Sign Up Form Panel */}
        <div
          data-testid="signup-panel"
          aria-hidden={!isSignUp}
          className={`bt-auth-form bt-auth-form--signup flex flex-col justify-center p-6 sm:p-10 ${
            isSignUp ? 'flex' : 'hidden md:flex'
          }`}
        >
          <div className="mx-auto w-full max-w-xs">
            <h1 className="text-lg font-semibold tracking-tight text-ink">Create your account</h1>
            <p className="mt-1 text-xs text-ink-muted">
              Start tracking emails and analyzing engagement in minutes.
            </p>

            {regFormError && (
              <div
                role="alert"
                className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
              >
                {regFormError}
              </div>
            )}

            <form onSubmit={handleRegisterSubmit} noValidate className="mt-5 space-y-3.5">
              <Input
                label="Full name"
                type="text"
                name="name"
                autoComplete="name"
                placeholder="Jane Doe"
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                error={regFieldErrors.name}
              />
              <Input
                label="Work email"
                type="email"
                name="email"
                autoComplete="email"
                placeholder="you@company.com"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                error={regFieldErrors.email}
              />
              <Input
                label="Password"
                type="password"
                name="password"
                autoComplete="new-password"
                placeholder="Minimum 8 characters"
                hint="Include at least one letter and one number."
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                error={regFieldErrors.password}
              />
              <Button type="submit" loading={regSubmitting} className="w-full">
                Create account
              </Button>
            </form>
          </div>
        </div>

        {/* Sliding Overlay Panel (Desktop / Tablet) */}
        <div className="bt-auth-overlay-wrap hidden md:block">
          <div className="bt-auth-overlay-panel flex flex-col items-center justify-between px-8 py-12 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-white">
              <Mail className="h-5 w-5" aria-hidden="true" />
            </div>

            {isSignUp ? (
              <div className="space-y-3">
                <h2 className="text-lg font-semibold text-white">Already have an account?</h2>
                <p className="text-xs leading-relaxed text-gray-300">
                  Sign in to view your tracked emails, recipient timelines, and AI outreach drafts.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <h2 className="text-lg font-semibold text-white">New to BoxTracker?</h2>
                <p className="text-xs leading-relaxed text-gray-300">
                  Connect Gmail via OAuth, track opens &amp; clicks accurately, and write better follow-ups.
                </p>
              </div>
            )}

            <button
              type="button"
              aria-label={isSignUp ? 'Switch to sign in panel' : 'Switch to sign up panel'}
              onClick={() => toggleMode(!isSignUp)}
              className="rounded-md border border-white/40 bg-transparent px-6 py-2 text-xs font-semibold uppercase tracking-wide text-white transition-colors hover:border-white hover:bg-white/10"
            >
              {isSignUp ? 'Sign In' : 'Sign Up'}
            </button>
          </div>
        </div>
      </div>
      </div>

      <Footer />
    </div>
  );
}
