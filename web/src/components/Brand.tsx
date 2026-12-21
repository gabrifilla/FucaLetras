import { Link } from "react-router";

export function Brand() {
  return (
    <Link to="/" className="flex items-center gap-3 px-3 py-1" aria-label="FucaLetras, início">
      <img src="/logo.svg" alt="" className="w-10 h-10" />
      <span className="leading-none">
        <span className="block font-display text-2xl font-extrabold text-paper">FucaLetras</span>
        <span className="block text-[11px] text-muted mt-0.5">Dá o play, canta a letra</span>
      </span>
    </Link>
  );
}
