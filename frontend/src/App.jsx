import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import { ProtectedRoute, TelaCarregando } from './components/ProtectedRoute.jsx';
import Layout from './components/Layout.jsx';

import Landing from './pages/Landing.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Dashboard from './pages/Dashboard.jsx';
import CreateGroup from './pages/CreateGroup.jsx';
import GroupView from './pages/GroupView.jsx';
import AddExpense from './pages/AddExpense.jsx';
import Settlement from './pages/Settlement.jsx';
import History from './pages/History.jsx';
import Profile from './pages/Profile.jsx';
import Notifications from './pages/Notifications.jsx';

// Redireciona para o app quem já está logado (ex.: ao abrir /login).
function SomenteVisitante({ children }) {
  const { usuario, carregando } = useAuth();
  if (carregando) return <TelaCarregando />;
  if (usuario) return <Navigate to="/app" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      {/* Públicas */}
      <Route path="/" element={<SomenteVisitante><Landing /></SomenteVisitante>} />
      <Route path="/login" element={<SomenteVisitante><Login /></SomenteVisitante>} />
      <Route path="/cadastro" element={<SomenteVisitante><Register /></SomenteVisitante>} />

      {/* Autenticadas (com header/footer) */}
      <Route
        path="/app"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="grupos/novo" element={<CreateGroup />} />
        <Route path="grupos/:id" element={<GroupView />} />
        <Route path="grupos/:id/despesa" element={<AddExpense />} />
        <Route path="grupos/:id/despesa/:idDespesa" element={<AddExpense />} />
        <Route path="grupos/:id/acerto" element={<Settlement />} />
        <Route path="grupos/:id/historico" element={<History />} />
        <Route path="notificacoes" element={<Notifications />} />
        <Route path="perfil" element={<Profile />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
