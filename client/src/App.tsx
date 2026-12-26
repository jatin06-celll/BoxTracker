import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LoadingState } from './components/ui';
import { AIAssistantPage } from './features/ai-assistant/AIAssistantPage';
import { AuthProvider, useAuth } from './features/auth/AuthContext';
import { LoginPage } from './features/auth/LoginPage';
import { RegisterPage } from './features/auth/RegisterPage';
import { ProtectedRoute, PublicOnlyRoute } from './features/auth/RouteGuards';
import { ComposePage } from './features/composer/ComposePage';
import { DashboardPage } from './features/dashboard/DashboardPage';
import { LandingPage } from './features/landing/LandingPage';
import { SettingsPage } from './features/settings/SettingsPage';
import { TrackingPage } from './features/tracking/TrackingPage';
import { AppShell } from './layouts/AppShell';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false
    }
  }
});

function RootRoute() {
  const { isAuthenticated, initializing } = useAuth();

  if (initializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas p-6">
        <div className="w-full max-w-sm">
          <LoadingState variant="envelope" label="Loading BoxTracker..." />
        </div>
      </div>
    );
  }

  return isAuthenticated ? <AppShell /> : <LandingPage />;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      <Route path="/" element={<RootRoute />}>
        <Route index element={<DashboardPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route path="/compose" element={<ComposePage />} />
          <Route path="/tracking" element={<TrackingPage />} />
          <Route path="/analytics" element={<Navigate to="/" replace />} />
          <Route path="/accounts" element={<Navigate to="/settings" replace />} />
          <Route path="/ai" element={<AIAssistantPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/profile" element={<SettingsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
