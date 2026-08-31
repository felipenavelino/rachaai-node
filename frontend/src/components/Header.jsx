import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../api/client.js';
import Avatar from './Avatar.jsx';
import Logo from './Logo.jsx';

function ItemNav({ to, children }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `rounded-full px-3 py-1.5 text-sm font-medium transition ${
          isActive
            ? 'bg-white/20 text-white'
            : 'text-white/80 hover:bg-white/10 hover:text-white'
        }`
      }
    >
      {children}
    </NavLink>
  );
}

export default function Header() {
  const { usuario, sair } = useAuth();
  const navigate = useNavigate();
  const [naoLidas, setNaoLidas] = useState(0);
  const [menuAberto, setMenuAberto] = useState(false);

  // Conta notificações não lidas para o badge.
  useEffect(() => {
    let ativo = true;
    api
      .get('/notifications')
      .then(({ data }) => ativo && setNaoLidas(data.nao_lidas || 0))
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, []);

  function sairDaConta() {
    sair();
    navigate('/login');
  }

  return (
    <header className="bg-marca-600 text-white">
      <div className="mx-auto flex max-w-5xl items-center gap-4 px-4 py-3">
        <Link to="/app" className="flex items-center gap-2 font-marca text-lg font-extrabold">
          <Logo className="h-7 w-7" cor="#ffffff" />
          RachaAí
        </Link>

        <nav className="ml-auto hidden items-center gap-1 sm:flex">
          <ItemNav to="/app">Início</ItemNav>
          <ItemNav to="/app/notificacoes">
            <span className="relative">
              Notificações
              {naoLidas > 0 && (
                <span className="absolute -right-3 -top-2 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-divida-500 px-1 text-[10px] font-bold">
                  {naoLidas}
                </span>
              )}
            </span>
          </ItemNav>
        </nav>

        <div className="relative ml-auto sm:ml-0">
          <button
            onClick={() => setMenuAberto((v) => !v)}
            className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 transition hover:bg-white/10"
            aria-haspopup="menu"
            aria-expanded={menuAberto}
          >
            <Avatar nome={usuario?.nome_completo} apelido={usuario?.apelido} url={usuario?.avatar_url} tamanho="sm" anel />
            <span className="hidden text-sm font-medium sm:inline">{usuario?.apelido}</span>
          </button>

          {menuAberto && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setMenuAberto(false)} />
              <div
                role="menu"
                className="absolute right-0 z-20 mt-2 w-52 overflow-hidden rounded-xl border border-slate-100 bg-white py-1 text-tinta shadow-carta"
              >
                <Link
                  to="/app/notificacoes"
                  className="block px-4 py-2.5 text-sm hover:bg-bruma sm:hidden"
                  onClick={() => setMenuAberto(false)}
                >
                  Notificações {naoLidas > 0 && `(${naoLidas})`}
                </Link>
                <Link
                  to="/app/perfil"
                  className="block px-4 py-2.5 text-sm hover:bg-bruma"
                  onClick={() => setMenuAberto(false)}
                >
                  Meu perfil
                </Link>
                <button
                  onClick={sairDaConta}
                  className="block w-full px-4 py-2.5 text-left text-sm text-divida-600 hover:bg-divida-50"
                >
                  Sair
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
