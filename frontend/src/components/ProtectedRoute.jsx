import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

// Bloqueia rotas para quem não está autenticado.
export function ProtectedRoute({ children }) {
  const { usuario, carregando } = useAuth();
  const location = useLocation();

  if (carregando) return <TelaCarregando />;
  if (!usuario) return <Navigate to="/login" state={{ de: location.pathname }} replace />;
  return children;
}

export function TelaCarregando() {
  return (
    <div className="flex h-screen items-center justify-center">
      <Spinner />
    </div>
  );
}

export function Spinner({ className = 'h-6 w-6' }) {
  return (
    <svg className={`${className} animate-spin text-marca-500`} viewBox="0 0 24 24" fill="none" aria-label="Carregando">
      <circle className="opacity-20" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4z" />
    </svg>
  );
}
