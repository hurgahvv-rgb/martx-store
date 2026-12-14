"use client";
import Link from "next/link";
import {usePathname} from "next/navigation";

const infoLinks = [
  { label: "Бүх бараа", href: "/products" },
  { label: "Барааны ангилал", href: "/categories" },
  { label: "Миний сагс", href: "/cart" },
  { label: "Хүргэлт ба төлбөр", href: "/checkout" }
];

const brandLinks = [
  { label: "Бидний тухай", href: "/#about" },
  { label: "Онцлох бараа", href: "/#featured" },
  { label: "STIHL дэлгүүр", href: "/" }
];

export function SiteFooter({phone,email,demo}:{phone:string;email:string;demo:boolean}) {
  if(usePathname().startsWith("/admin"))return null;
  return (
    <footer className="public-shell bg-[#161311] text-[#f7f1e8]">
      <div className="mx-auto max-w-6xl px-6 py-16 lg:px-8 lg:py-20">
        <div className="grid gap-12 md:grid-cols-[1.35fr_0.9fr_0.75fr]">
          <div className="space-y-8">
            <div>
              <Link href="/" className="text-3xl font-bold tracking-[0.08em] text-[#f8efe3]">
                STIHL
              </Link>
              <p className="mt-7 max-w-60 text-sm font-medium leading-7 text-[#e8d9c7]">
                Мод, зүлэг арчлах, талбай цэвэрлэх зориулалттай багаж.
              </p>
            </div>

            <div className="space-y-2 text-sm leading-6 text-[#e8d9c7]">
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#9f8767]">Компани</p>
              <p>
                <a
                  href="https://www.facebook.com/profile.php?id=100071676941608"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold underline-offset-4 hover:underline"
                >
                  Altai Log Home ХХК
                </a>
              </p>
              <address className="space-y-3 pt-2 not-italic">
                {phone && <p>
                  <span className="block text-xs text-[#b7a999]">Холбоо барих утас</span>
                  <a href={"tel:" + phone} className="underline-offset-4 hover:underline">{phone}</a>
                </p>}
                {email && <p>
                  <span className="block text-xs text-[#b7a999]">Цахим шуудан</span>
                  <a href={"mailto:" + email} className="underline-offset-4 hover:underline">{email}</a>
                </p>}
                <p className="max-w-xs">
                  <span className="block text-xs text-[#b7a999]">Жишээ хаяг</span>
                  Улаанбаатар хот, Хан-Уул дүүрэг, 3-р хороо, Алтай төв, 101 тоот
                </p>
              </address>
              {demo&&<p><Link href="/demo-orders">Туршилтын захиалгын хяналт</Link></p>}
            </div>
          </div>

          <FooterColumn title="Мэдээлэл" links={infoLinks} />
          <FooterColumn title="Брэнд" links={brandLinks} />
        </div>

        <div className="mt-14 border-t border-[#9f8767]/35 pt-8">
          <div className="grid gap-6 text-xs text-[#b7a999] md:grid-cols-3 md:items-center">
            <p>© 2026 STIHL. Бүх эрх хуулиар хамгаалагдсан.</p>
            <div className="flex items-center gap-4 md:justify-center">
              <span className="font-bold italic text-[#f8efe3]">VISA</span>
              <span className="relative inline-flex h-4 w-8 items-center">
                <span className="absolute left-0 h-4 w-4 rounded-full bg-[#eb001b]" />
                <span className="absolute right-0 h-4 w-4 rounded-full bg-[#f79e1b] mix-blend-screen" />
              </span>
            </div>
            <p className="font-semibold uppercase tracking-[0.22em] md:text-right">STIHL багаж</p>
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({
  title,
  links
}: {
  title: string;
  links: { label: string; href: string }[];
}) {
  return (
    <div>
      <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#9f8767]">{title}</p>
      <nav className="mt-7 grid gap-5 text-sm font-medium text-[#e8d9c7]">
        {links.map((link) => (
          <Link key={link.label} href={link.href} className="transition hover:text-[#f8efe3]">
            {link.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
