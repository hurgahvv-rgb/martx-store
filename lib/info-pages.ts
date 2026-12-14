export type InfoBlock = {
  title?: string;
  eyebrow?: string;
  body?: string[];
  bullets?: string[];
  variant?: "callout" | "note";
  actions?: { label: string; href: string; tone?: "primary" | "secondary" }[];
};

export type InfoPageContent = {
  slug: string;
  title: string;
  intro?: string;
  form?: "withdrawal" | "contact";
  blocks: InfoBlock[];
};

export const infoPages: InfoPageContent[] = [];
export function getInfoPage(slug:string){return infoPages.find(page=>page.slug===slug)}
