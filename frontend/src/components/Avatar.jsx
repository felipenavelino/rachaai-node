import { iniciais, corDoAvatar } from '../utils/format.js';

const TAMANHOS = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-base',
  xl: 'h-16 w-16 text-xl',
};

export default function Avatar({ nome, apelido, url, tamanho = 'md', anel = false }) {
  const chave = apelido || nome || '?';
  const classeTamanho = TAMANHOS[tamanho] || TAMANHOS.md;

  if (url) {
    return (
      <img
        src={url}
        alt={chave}
        className={`${classeTamanho} rounded-full object-cover ${
          anel ? 'ring-2 ring-white' : ''
        }`}
      />
    );
  }

  return (
    <span
      className={`${classeTamanho} ${corDoAvatar(
        chave
      )} inline-flex items-center justify-center rounded-full font-semibold text-white ${
        anel ? 'ring-2 ring-white' : ''
      }`}
      aria-hidden="true"
      title={chave}
    >
      {iniciais(chave)}
    </span>
  );
}
