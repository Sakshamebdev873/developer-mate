import { lazy, Suspense } from "react";
import { createBrowserRouter, Navigate, Outlet, RouterProvider } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import Landing from "./pages/Landing";
import AuthPage from "./pages/AuthPage";
import NotFound from "./pages/NotFound";
import Logo from "./components/Logo";

const ChatPage = lazy(() => import("./pages/ChatPage"));

function FullPageWait() {
  return (
    <div className="graph-paper grid min-h-dvh place-items-center" role="status" aria-label="Loading">
      <Logo className="animate-pulse" />
    </div>
  );
}

/** Pages for logged-in people only. */
function RequireAuth() {
  const { user, loading } = useAuth();
  if (loading) return <FullPageWait />;
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}

/** Login and sign-up skip straight to the app when already logged in. */
function GuestOnly() {
  const { user, loading } = useAuth();
  if (loading) return <FullPageWait />;
  return user ? <Navigate to="/chat" replace /> : <Outlet />;
}

const router = createBrowserRouter([
  { path: "/", element: <Landing /> },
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
        element: (
          <Suspense fallback={<FullPageWait />}>
            <ChatPage />
          </Suspense>
        ),
      },
    ],
  },
  { path: "*", element: <NotFound /> },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
