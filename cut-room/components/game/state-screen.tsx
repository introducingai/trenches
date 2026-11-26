import { ArcadeLink } from "@/components/ui/arcade-button";
import { Panel } from "@/components/ui/panel";

export function StateScreen({ message, loading = false }: { message: string; loading?: boolean }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-20">
      <Panel label={loading ? "Connecting" : "System Message"}>
        {loading ? (
          <div className="mb-5 flex items-center gap-4">
            <span className="relative flex size-4">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-alert opacity-50" />
              <span className="relative inline-flex size-4 rounded-full bg-alert" />
            </span>
            <div className="lobby-scan h-1 flex-1 bg-blood/30" />
          </div>
        ) : null}
        <p className="mb-6 text-sm text-muted">{message}</p>
        {!loading ? (
          <ArcadeLink href="/" variant="secondary">
            Return Home
          </ArcadeLink>
        ) : null}
      </Panel>
    </div>
  );
}
