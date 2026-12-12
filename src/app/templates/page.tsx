import { TemplateGallery } from "@/components/templates/template-gallery";
import { TemplateNavigation } from "@/components/templates/template-navigation";
import { clientEnv } from "@/lib/env";
import { marketingPageMetadata } from "@/lib/seo";

export const metadata = marketingPageMetadata("Wedding Invitation Templates", "Explore and preview wedding invitation templates by style, category, and color to find a design for your celebration.", "/templates", clientEnv.NEXT_PUBLIC_SITE_URL);

export default function TemplatesPage() {
  return <main className="min-h-screen bg-background text-foreground"><TemplateNavigation /><TemplateGallery /></main>;
}
