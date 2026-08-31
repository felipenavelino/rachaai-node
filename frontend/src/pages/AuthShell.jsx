import { Link } from 'react-router-dom';
import Logo from '../components/Logo.jsx';

// Moldura das telas de autenticação: painel verde da marca + cartão do formulário.
export default function AuthShell({ titulo, subtitulo, children, rodape }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Painel da marca (some no mobile) */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-marca-600 p-12 text-white lg:flex">
        <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10" />
        <div className="absolute -bottom-24 -left-10 h-72 w-72 rounded-full bg-marca-700/40" />
        <Link to="/" className="relative flex items-center gap-2 font-marca text-2xl font-extrabold">
          <Logo className="h-8 w-8" cor="#ffffff" />
          RachaAí
        </Link>
        <div className="relative">
          <h2 className="font-marca text-4xl font-extrabold leading-tight">
            Divida contas
            <br />
            sem complicação.
          </h2>
          <p className="mt-4 max-w-sm text-marca-100">
            Registre despesas em grupo, veja quem deve a quem e quite tudo com o
            mínimo de transferências possível.
          </p>
        </div>
        <p className="relative text-sm text-marca-100">
          Feito para viagens, repúblicas, churrascos e a vida em grupo.
        </p>
      </div>

      {/* Formulário */}
      <div className="flex flex-col items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm surge">
          <Link to="/" className="mb-8 flex items-center justify-center gap-2 font-marca text-xl font-extrabold text-marca-700 lg:hidden">
            <Logo className="h-7 w-7 text-marca-600" />
            RachaAí
          </Link>
          <h1 className="font-marca text-2xl font-bold text-tinta">{titulo}</h1>
          {subtitulo && <p className="mt-1 text-sm text-slate-500">{subtitulo}</p>}
          <div className="mt-6">{children}</div>
          {rodape && <div className="mt-6 text-center text-sm text-slate-500">{rodape}</div>}
        </div>
      </div>
    </div>
  );
}
