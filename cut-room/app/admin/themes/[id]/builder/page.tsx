import { ThemeBuilderClient } from "@/components/admin/theme-builder-client";

type Params = Promise<{ id: string }>;

export default async function ThemeBuilderPage({ params }: { params: Params }) {
  return <ThemeBuilderClient themeId={(await params).id} />;
}
