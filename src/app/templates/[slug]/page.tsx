import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { TemplateNavigation } from "@/components/templates/template-navigation";
import { TemplatePreview } from "@/components/templates/template-preview";
import { clientEnv } from "@/lib/env";
import { getTemplateForMetadata } from "@/lib/public-seo-data";
import { publicTemplateMetadata } from "@/lib/seo";

type TemplatePageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: TemplatePageProps): Promise<Metadata> {
  const { slug } = await params;
  const template = await getTemplateForMetadata(slug);
  return publicTemplateMetadata(template ? {
    slug: template.slug,
    name: template.name,
    description: template.description,
    imageUrl: template.previewImageUrl,
  } : null, clientEnv.NEXT_PUBLIC_SITE_URL);
}

export default function TemplatePreviewPage() {
  return <div className="min-h-screen bg-background text-foreground"><TemplateNavigation /><Suspense fallback={<div className="mx-auto grid max-w-7xl gap-8 px-page py-12 lg:grid-cols-2"><Skeleton className="aspect-[0.86/1] rounded-[2rem]" /><div className="space-y-5 py-8"><Skeleton className="h-4 w-32" /><Skeleton className="h-12 w-3/4" /><Skeleton className="h-24 w-full" /></div></div>}><TemplatePreview /></Suspense></div>;
}
