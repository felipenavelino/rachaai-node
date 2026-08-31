import { Link } from 'react-router-dom';
import Logo from '../components/Logo.jsx';

function Recurso({ icone, titulo, texto }) {
  return (
    <div className="carta p-5 text-left">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-marca-50 text-xl">
        {icone}
      </div>
      <h3 className="font-marca font-bold text-tinta">{titulo}</h3>
      <p className="mt-1 text-sm text-slate-500">{texto}</p>
    </div>
  );
}

export default function Landing() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-5">
        <span className="flex items-center gap-2 font-marca text-xl font-extrabold text-marca-700">
          <Logo className="h-7 w-7 text-marca-600" />
          RachaAí
        </span>
        <div className="flex items-center gap-2">
          <Link to="/login" className="btn-fantasma">Entrar</Link>
          <Link to="/cadastro" className="btn-primario">Criar conta</Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4">
        <section className="grid items-center gap-10 py-12 lg:grid-cols-2 lg:py-20">
          <div className="surge">
            <span className="inline-flex items-center gap-2 rounded-full bg-marca-50 px-3 py-1 text-sm font-medium text-marca-700">
              ⚖ Acerto otimizado
            </span>
            <h1 className="mt-5 font-marca text-4xl font-extrabold leading-tight text-tinta sm:text-5xl">
              Divida contas entre amigos sem complicação.
            </h1>
            <p className="mt-5 max-w-md text-lg text-slate-600">
              Registre quem pagou o quê, acompanhe os saldos do grupo e descubra o
              menor número de transferências para deixar todo mundo quite.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/cadastro" className="btn-primario px-6 py-3 text-base">
                Começar agora
              </Link>
              <Link to="/login" className="btn-secundario px-6 py-3 text-base">
                Já tenho conta
              </Link>
            </div>
          </div>

          {/* Prévia ilustrativa de um acerto */}
          <div className="surge carta p-6 lg:p-8">
            <p className="text-sm font-medium text-slate-500">Acerto · Viagem Praia</p>
            <p className="mt-1 font-marca text-lg font-bold text-tinta">
              2 transferências resolvem o grupo
            </p>
            <div className="mt-5 space-y-3">
              {[
                ['Bruno', 'Ana', 'R$ 30,00'],
                ['Carla', 'Ana', 'R$ 15,00'],
              ].map(([de, para, v]) => (
                <div key={de} className="flex items-center justify-between rounded-xl bg-bruma px-4 py-3">
                  <span className="text-sm font-medium text-tinta">
                    {de} <span className="text-slate-400">→</span> {para}
                  </span>
                  <span className="font-semibold text-marca-700">{v}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="grid gap-4 pb-16 sm:grid-cols-3">
          <Recurso icone="🧾" titulo="Despesas em grupo" texto="Registre gastos e escolha dividir igual ou por valores personalizados." />
          <Recurso icone="📊" titulo="Saldos claros" texto="Veja na hora quem recebe e quem deve em cada grupo." />
          <Recurso icone="⚖" titulo="Menos transferências" texto="O acerto otimizado encontra o caminho mais curto para zerar as dívidas." />
        </section>
      </main>

      <footer className="border-t border-slate-100 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-6 text-sm text-slate-500">
          <span>© {new Date().getFullYear()} RachaAí</span>
          <div className="flex gap-5">
            <a href="#privacidade" className="hover:text-marca-700">Privacidade</a>
            <a href="#termos" className="hover:text-marca-700">Termos</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
