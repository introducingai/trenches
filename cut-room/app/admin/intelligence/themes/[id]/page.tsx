import { IntelligenceThemeClient } from "@/components/admin/intelligence-theme-client";

type Params = Promise<{ id: string }>;

export default async function IntelligenceThemePage({ params }: { params: Params }) {
  return <IntelligenceThemeClient themeId={(await params).id} />;
}
