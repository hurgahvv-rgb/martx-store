import Link from "next/link";
import { InfoPageContent } from "@/lib/info-pages";

function PolicyText({text}: {text: string}) {
  return text.split("**").map((part, index) => {
    if (index % 2) return <strong key={index} className="font-semibold text-stone-900">{part}</strong>;
    const value = part.trim();
    const href = value === "+976 8810-8101" ? "tel:+97688108101"
      : value === "info@altailoghome.mn" ? "mailto:info@altailoghome.mn" : null;
    return href ? <a key={index} className="underline underline-offset-4" href={href}>{part}</a> : part;
  });
}

export function PolicyPage({ page }: { page: InfoPageContent }) {
  return (
    <section className="public-shell bg-white">
      <article className="mx-auto max-w-3xl px-5 py-16 sm:px-6 lg:py-24">
        <Link href="/" className="mb-6 inline-block text-sm text-stone-600 hover:underline">← STIHL дэлгүүр</Link>
        <h1 className="font-serif text-2xl sm:text-4xl break-words font-normal tracking-tight text-stone-950">{page.heading}</h1>
        {page.intro ? <p className="mt-8 text-base leading-8 text-stone-600"><PolicyText text={page.intro}/></p> : null}

        <div className="mt-12 space-y-11">
          {page.blocks.map((block, index) => (
            <section
              key={`${block.title ?? "block"}-${index}`}
              className={
                block.variant === "callout"
                  ? "border border-stone-300 px-6 py-7"
                  : block.variant === "note"
                    ? "bg-[#e8ded0] px-5 py-4"
                  : "border-t border-stone-200 pt-8"
              }
            >
              {block.eyebrow ? (
                <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.24em] text-[#9f8767]">
                  {block.eyebrow}
                </p>
              ) : null}
              {block.title ? <h2 className="text-2xl font-medium text-stone-950">{block.title}</h2> : null}
              {block.body?.map((paragraph) => (
                <p key={paragraph} className="mt-5 text-sm leading-8 text-stone-600">
                  {paragraph}
                </p>
              ))}
              {block.bullets ? (
                <ul className="mt-5 list-disc space-y-3 pl-5 text-sm leading-7 text-stone-600">
                  {block.bullets.map((item) => (
                    <li key={item}><PolicyText text={item}/></li>
                  ))}
                </ul>
              ) : null}
              {block.actions ? (
                <div className="mt-6 flex flex-wrap gap-3">
                  {block.actions.map((action) => (
                    <a
                      key={action.label}
                      href={action.href}
                      className={
                        action.tone === "secondary"
                          ? "border border-stone-200 px-5 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-stone-500 transition hover:border-stone-950 hover:text-stone-950"
                          : "border border-stone-950 px-5 py-3 text-sm font-semibold text-stone-950 transition hover:bg-stone-950 hover:text-white"
                      }
                    >
                      {action.label}
                    </a>
                  ))}
                </div>
              ) : null}
            </section>
          ))}
        </div>
      </article>
    </section>
  );
}
