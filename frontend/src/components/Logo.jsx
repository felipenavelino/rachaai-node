// Logo da marca: balança (equilíbrio = contas acertadas).
export default function Logo({ className = 'h-7 w-7', cor = 'currentColor' }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={className}
      fill="none"
      stroke={cor}
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M16 6v20M8 26h16" />
      <path d="M16 9 6 12.5M16 9l10 3.5" />
      <path d="M3 19a3 3 0 0 0 6 0L6 12 3 19ZM23 19a3 3 0 0 0 6 0l-3-7-3 7Z" />
    </svg>
  );
}
