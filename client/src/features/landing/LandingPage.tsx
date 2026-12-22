import {
  ArrowRight,
  BarChart3,
  ChevronDown,
  Eye,
  MousePointerClick,
  Sparkles,
  Zap
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Footer } from '../../components/Footer';
import { Button } from '../../components/ui';
import './landing.css';

const FEATURES = [
  {
    icon: Eye,
    title: 'Real-Time Open Tracking',
    description:
      'Know the exact moment a recipient opens your email with lightweight, reliable pixel tracking.'
  },
  {
    icon: MousePointerClick,
    title: 'Link & Click Analytics',
    description:
      'See which links get attention and understand recipient engagement across every campaign.'
  },
  {
    icon: Sparkles,
    title: 'AI Writing & Follow-Ups',
    description:
      'Draft sharper outreach, rewrite tone, analyze sentiment, and generate timely follow-ups with AI.'
  }
];

export function LandingPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center">
            <img
              src="/boxtracker-logo.jpg"
              alt="BoxTracker"
              className="h-6 w-auto object-contain mix-blend-multiply"
            />
            <span className="sr-only">BoxTracker</span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="rounded-lg px-3 py-2 text-sm font-medium text-ink-secondary transition hover:bg-canvas hover:text-ink"
            >
              Sign in
            </Link>
            <Button size="sm" onClick={() => navigate('/login')}>
              Try Now
              <ArrowRight className="ml-1.5 h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main>
        {/* Centered Slogan Hero */}
        <section className="bt-dot-grid relative flex min-h-[calc(100vh-65px)] flex-col items-center justify-center overflow-hidden px-4 py-14 text-center sm:px-6">
          {/* Soft Animated Ambient Shapes */}
          <div
            aria-hidden="true"
            className="bt-orb pointer-events-none absolute -left-24 top-16 h-72 w-72 rounded-full bg-accent/10 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="bt-orb-delayed pointer-events-none absolute -right-24 bottom-16 h-80 w-80 rounded-full bg-indigo-400/10 blur-3xl"
          />

          <div className="relative z-10 mx-auto flex max-w-3xl flex-col items-center">
            <div className="bt-animate-fade-up mb-6 inline-flex items-center gap-2 rounded-full border border-accent/20 bg-accent-soft px-4 py-1.5 text-xs font-semibold tracking-wide text-accent shadow-sm">
              <Sparkles className="h-3.5 w-3.5" />
              AI-Powered Email Intelligence
            </div>

            <h1 className="bt-animate-fade-up bt-delay-1 bt-slogan-font text-4xl font-bold tracking-tight text-ink sm:text-6xl sm:leading-[1.12]">
              See beyond the{' '}
              <span className="relative inline-block">
                <span className="bt-slogan-accent font-semibold">send button.</span>
                <span
                  aria-hidden="true"
                  className="bt-underline-sweep absolute -bottom-1 left-0 h-1 w-full rounded-full bg-accent/30"
                />
              </span>
            </h1>

            <p className="bt-animate-fade-up bt-delay-2 mt-5 max-w-xl text-lg text-ink-secondary sm:text-xl">
              AI-assisted email tracking and analytics.
            </p>

            <div className="bt-animate-fade-up bt-delay-3 mt-9 flex flex-wrap items-center justify-center gap-3.5">
              <Button
                size="lg"
                className="group shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                onClick={() => navigate('/login')}
              >
                Try BoxTracker
                <ArrowRight className="ml-2 h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Button>
              <Button
                variant="secondary"
                size="lg"
                className="transition-all duration-200 hover:-translate-y-0.5"
                onClick={() => navigate('/register')}
              >
                Create Free Account
              </Button>
            </div>

            {/* Subtle Animated Feature Pills */}
            <div className="bt-animate-fade-up bt-delay-4 mt-10 flex flex-wrap items-center justify-center gap-2.5 text-xs font-medium text-ink-secondary">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-1.5 shadow-sm">
                <Eye className="h-3.5 w-3.5 text-accent" />
                Live Open Alerts
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-1.5 shadow-sm">
                <MousePointerClick className="h-3.5 w-3.5 text-accent" />
                Click Analytics
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-1.5 shadow-sm">
                <Sparkles className="h-3.5 w-3.5 text-accent" />
                AI Follow-Ups
              </span>
            </div>
          </div>

          <a
            href="#details"
            className="bt-scroll-cue absolute bottom-6 inline-flex flex-col items-center gap-1 text-xs font-medium text-ink-muted transition hover:text-ink"
          >
            <span>Explore features</span>
            <ChevronDown className="h-4 w-4" />
          </a>
        </section>

        {/* Product Overview & Features */}
        <section id="details" className="border-t border-border bg-surface py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            {/* Live Engagement Preview Card */}
            <div className="mx-auto max-w-3xl rounded-2xl border border-border bg-canvas p-6 shadow-sm transition-shadow duration-300 hover:shadow-md">
              <div className="flex items-center justify-between border-b border-border pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft text-accent">
                    <BarChart3 className="h-4 w-4" />
                  </span>
                  <span className="text-sm font-semibold text-ink">
                    Live Engagement & AI Insights
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                  <Zap className="h-3 w-3" />
                  Real-time
                </span>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-border bg-surface p-4">
                  <p className="text-xs text-ink-muted">Open Rate</p>
                  <p className="mt-1 text-2xl font-bold text-ink">74.2%</p>
                </div>
                <div className="rounded-xl border border-border bg-surface p-4">
                  <p className="text-xs text-ink-muted">Link Clicks</p>
                  <p className="mt-1 text-2xl font-bold text-ink">128</p>
                </div>
                <div className="rounded-xl border border-border bg-surface p-4">
                  <p className="text-xs text-ink-muted">AI Score</p>
                  <p className="mt-1 text-2xl font-bold text-accent">92/100</p>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-accent/15 bg-accent-soft/60 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-accent">
                  <Sparkles className="h-3.5 w-3.5" />
                  AI Follow-Up Suggestion
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
                  Recipient opened your proposal 3 times in the last hour. Now is an ideal time to
                  send a short follow-up.
                </p>
              </div>
            </div>

            {/* Features Grid */}
            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={feature.title}
                    className="rounded-xl border border-border bg-canvas p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-sm"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-soft text-accent">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h2 className="mt-4 text-base font-semibold text-ink">{feature.title}</h2>
                    <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                      {feature.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
