import { notFound } from "next/navigation";
import { LocalTestHostClient } from "@/components/integrations/local-test-host-client";

export default function LocalTestHostPage() {
  if (process.env.NODE_ENV === "production" && process.env.DEV_TOOLS_ENABLED !== "true") {
    notFound();
  }
  return <LocalTestHostClient />;
}
