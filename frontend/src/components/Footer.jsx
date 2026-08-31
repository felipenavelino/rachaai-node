import Logo from './Logo.jsx';

export default function Footer() {
  const ano = new Date().getFullYear();
  return (
    <footer className="mt-auto border-t border-slate-100 bg-white">
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-slate-500 sm:flex-row">
        <div className="flex items-center gap-2">
          <Logo className="h-5 w-5 text-marca-600" />
          <span>© {ano} RachaAí</span>
        </div>
        <nav className="flex items-center gap-5">
          <a href="#privacidade" className="hover:text-marca-700">Privacidade</a>
          <a href="#termos" className="hover:text-marca-700">Termos</a>
          <a href="#sobre" className="hover:text-marca-700">Sobre</a>
        </nav>
      </div>
    </footer>
  );
}
