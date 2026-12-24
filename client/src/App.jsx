import { lazy, Suspense, useEffect, useState } from "react";
import { createBrowserRouter, Navigate, Outlet, RouterProvider } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import Landing from "./pages/Landing";
import AuthPage from "./pages/AuthPage";
import NotFound from "./pages/NotFound";
import Privacy from "./pages/Privacy";
import Logo from "./components/Logo";
import ErrorBoundary, { CrashPage } from "./components/ErrorBoundary";

const ChatPage = lazy(() => import("./pages/ChatPage"));
const LearnPage = lazy(() => import("./pages/LearnPage"));
const ExercisePage = lazy(() => import("./pages/ExercisePage"));
const wait = (page) => <Suspense fallback={<FullPageWait />}>{page}</Suspense>;

function FullPageWait() {
  // Usually gone in under half a second; say something if the server is slow.
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 4000);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="grid min-h-dvh place-items-center bg-bg" role="status" aria-label="Loading">
      <div className="flex flex-col items-center gap-4">
        <span className="caret inline-flex items-center text-[22px]">
          <Logo withName={false} size="lg" />
        </span>
        {slow && <p className="text-[13px] text-muted">Still connecting…</p>}
      </div>
    </div>
  );
}

/** Pages for logged-in people only. */
function RequireAuth() {
  const { user, loading, signedOut } = useAuth();
  if (loading) return <FullPageWait />;
  // Someone who just logged out or deleted their account goes home; anyone else is asked to log in.
  return user ? <Outlet /> : <Navigate to={signedOut ? "/" : "/login"} replace />;
}

/** Login and sign-up skip straight to the app when already logged in. */
function GuestOnly() {
  const { user, loading } = useAuth();
  if (loading) return <FullPageWait />;
  return user ? <Navigate to="/chat" replace /> : <Outlet />;
}

const router = createBrowserRouter([
  {
    errorElement: <CrashPage />,
    children: [
      { path: "/", element: <Landing /> },
      { path: "/privacy", element: <Privacy /> },
      {
        element: <GuestOnly />,
        children: [
          { path: "/login", element: <AuthPage mode="login" /> },
          { path: "/signup", element: <AuthPage mode="signup" /> },
        ],
      },
      {
        element: <RequireAuth />,
        children: [
          // One route for both, so the page stays mounted while a new chat gets its id.
          {
            path: "/chat/:id?",
            element: wait(<ChatPage />),
          },
          { path: "/learn", element: wait(<LearnPage />) },
          { path: "/learn/practice/:id", element: wait(<ExercisePage />) },
        ],
      },
      { path: "*", element: <NotFound /> },
    ],
  },
]);

export default function App() {
  return (
    <ErrorBoundary>
      <RouterProvider router={router} />
    </ErrorBoundary>
  );
}
