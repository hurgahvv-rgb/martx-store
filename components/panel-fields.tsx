import {Plus, X} from "lucide-react";

export function AccordionItem({
  title,
  isOpen,
  onClick,
  children,
  eyebrow = false
}: {
  title: string;
  isOpen: boolean;
  onClick: () => void;
  children: React.ReactNode;
  eyebrow?: boolean;
}) {
  return (
    <div className="border-b border-stone-200 last:border-b-0">
      <button type="button" aria-expanded={isOpen} onClick={onClick} className="flex w-full items-center justify-between gap-4 py-4 text-left">
        <span
          className={
            eyebrow
              ? "text-[11px] font-semibold uppercase tracking-[0.2em] text-stone-500"
              : "font-serif text-xl font-normal text-[#2d241f]"
          }
        >
          {title}
        </span>
        {isOpen ? <X size={18} strokeWidth={1.7} /> : <Plus size={20} strokeWidth={1.7} />}
      </button>
      {isOpen ? <div className="pb-7 text-sm leading-7 text-stone-600">{children}</div> : null}
    </div>
  );
}

export function PanelInput({ label, name, type = "text", required = false }: { label: string; name: string; type?: string; required?: boolean }) {
  return (
    <label className="block">
      <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-stone-500">{label}</span>
      <input
        name={name}
        type={type}
        required={required}
        className="mt-2 h-12 w-full border border-stone-200 bg-white px-4 text-sm text-stone-900 outline-none transition focus:border-stone-950"
      />
    </label>
  );
}

export function PanelTextarea({ label, name, required = false }: { label: string; name: string; required?: boolean }) {
  return (
    <label className="block">
      <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-stone-500">{label}</span>
      <textarea
        name={name}
        required={required}
        className="mt-2 min-h-36 w-full border border-stone-200 bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-stone-950"
      />
    </label>
  );
}
