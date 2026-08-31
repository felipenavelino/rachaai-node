import { useEffect } from 'react';
import { Spinner } from './ProtectedRoute.jsx';

// Modal genérico centralizado, com fundo escurecido e fechamento por Esc/backdrop.
export function Modal({ aberto, aoFechar, titulo, children }) {
  useEffect(() => {
    if (!aberto) return;
    const onKey = (e) => e.key === 'Escape' && aoFechar?.();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [aberto, aoFechar]);

  if (!aberto) return null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-tinta/40 backdrop-blur-sm" onClick={aoFechar} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        className="surge relative z-10 w-full max-w-md rounded-xl2 bg-white p-6 shadow-carta"
      >
        {titulo && <h2 className="mb-4 font-marca text-lg font-bold text-tinta">{titulo}</h2>}
        {children}
      </div>
    </div>
  );
}

// Diálogo de confirmação para ações destrutivas (excluir, remover, sair).
export function ConfirmDialog({
  aberto,
  aoFechar,
  aoConfirmar,
  titulo,
  descricao,
  rotuloConfirmar = 'Confirmar',
  perigo = true,
  processando = false,
}) {
  return (
    <Modal aberto={aberto} aoFechar={processando ? undefined : aoFechar} titulo={titulo}>
      {descricao && <p className="text-sm text-slate-600">{descricao}</p>}
      <div className="mt-6 flex justify-end gap-2">
        <button className="btn-secundario" onClick={aoFechar} disabled={processando}>
          Cancelar
        </button>
        <button
          className={`btn ${
            perigo
              ? 'bg-divida-500 text-white hover:bg-divida-600 focus-visible:ring-divida-500'
              : 'btn-primario'
          }`}
          onClick={aoConfirmar}
          disabled={processando}
        >
          {processando ? <Spinner className="h-5 w-5" /> : rotuloConfirmar}
        </button>
      </div>
    </Modal>
  );
}
