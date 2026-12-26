import type { ReactElement } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthSplitPage } from '../src/features/auth/AuthSplitPage';
import { LandingPage } from '../src/features/landing/LandingPage';
import { AppShell } from '../src/layouts/AppShell';
import { Button, Input, EmptyState, ErrorState, LoadingState } from '../src/components/ui';

vi.mock('../src/features/auth/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'u1', name: 'Jatin Pathak', email: 'jatin@example.com' },
    isAuthenticated: true,
    isBootstrapping: false,
    login: vi.fn().mockResolvedValue({}),
    register: vi.fn().mockResolvedValue({}),
    logout: vi.fn().mockResolvedValue({})
  })
}));

function renderWithProviders(ui: ReactElement, initialEntries = ['/']) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe('BoxTracker Frontend UI & Navigation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders AuthSplitPage with Sign In and Sign Up panels and validates empty submit', async () => {
    renderWithProviders(<AuthSplitPage initialMode="signin" />, ['/login']);

    const signinPanel = screen.getByTestId('signin-panel');
    expect(signinPanel).toBeInTheDocument();
    expect(screen.getByTestId('signup-panel')).toBeInTheDocument();

    const signInBtn = within(signinPanel).getByRole('button', { name: /sign in/i });
    fireEvent.click(signInBtn);

    await waitFor(() => {
      expect(screen.getByText(/enter a valid email address/i)).toBeInTheDocument();
    });
  });

  it('renders AppShell with top navigation bar and main workspace links', () => {
    renderWithProviders(
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/" element={<div>Workspace Content</div>} />
        </Route>
      </Routes>
    );

    expect(screen.getByRole('navigation', { name: /main navigation/i })).toBeInTheDocument();
    expect(screen.getByText('BoxTracker')).toBeInTheDocument();
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Tracked Emails')).toBeInTheDocument();
    expect(screen.getByText('AI Assistant')).toBeInTheDocument();
    expect(screen.getByText('Profile')).toBeInTheDocument();
    expect(screen.queryByText('Settings')).not.toBeInTheDocument();
    expect(screen.queryByText('Analytics')).not.toBeInTheDocument();
    expect(screen.queryByText('Connected Accounts')).not.toBeInTheDocument();
    expect(screen.getByText('Workspace Content')).toBeInTheDocument();
    expect(screen.getByText('BoxTracker — See beyond the send button.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /jatin pathak on linkedin/i })).toBeInTheDocument();
  });

  it('renders reusable UI primitives (Button, Input, EmptyState, ErrorState, LoadingState)', () => {
    render(
      <div>
        <Button>Send Email</Button>
        <Input label="Subject" placeholder="Q1 Update" error="Required" />
        <EmptyState title="No emails yet" description="Send your first email." />
        <ErrorState title="Failed to load" message="Network error" />
        <LoadingState label="Loading BoxTracker..." />
        <LoadingState variant="envelope" label="Loading Landing..." />
      </div>
    );

    expect(screen.getByRole('button', { name: 'Send Email' })).toBeInTheDocument();
    expect(screen.getByText('Required')).toBeInTheDocument();
    expect(screen.getByText('No emails yet')).toBeInTheDocument();
    expect(screen.getByText('Failed to load')).toBeInTheDocument();
    const statuses = screen.getAllByRole('status');
    expect(statuses[0]).toHaveTextContent('Loading BoxTracker...');
    expect(statuses[1]).toHaveTextContent('Loading Landing...');
  });

  it('renders LandingPage with slogan and navigates to /login when Try BoxTracker is clicked', () => {
    renderWithProviders(
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<div>Login Destination</div>} />
      </Routes>,
      ['/']
    );

    expect(
      screen.getByRole('heading', { name: /see beyond the send button\./i })
    ).toBeInTheDocument();
    expect(screen.getByText('AI-assisted email tracking and analytics.')).toBeInTheDocument();
    expect(screen.getByAltText('BoxTracker')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /try boxtracker/i }));
    expect(screen.getByText('Login Destination')).toBeInTheDocument();
  });

  it('redirects to landing page when logo is clicked on AuthSplitPage', () => {
    renderWithProviders(
      <Routes>
        <Route path="/" element={<div>Landing Destination</div>} />
        <Route path="/login" element={<AuthSplitPage initialMode="signin" />} />
      </Routes>,
      ['/login']
    );

    fireEvent.click(screen.getByRole('link', { name: /back to boxtracker home/i }));
    expect(screen.getByText('Landing Destination')).toBeInTheDocument();
  });
});
