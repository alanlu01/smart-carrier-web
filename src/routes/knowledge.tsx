import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";
import { VenueKnowledge } from "@/components/venue/VenueKnowledge";
import { activeVenue } from "@/data/venue";
import { LanguageToggle } from "@/lib/i18n";

export const Route = createFileRoute("/knowledge")({
  validateSearch: z.object({ topic: z.enum(["events", "artifact", "fact"]).optional() }),
  component: KnowledgePage,
});

function KnowledgePage() {
  const navigate = Route.useNavigate();
  const { topic } = Route.useSearch();
  return (
    <main className="min-h-screen bg-secondary px-4 py-6">
      <div className="mx-auto max-w-lg">
        <div className="mb-4 flex items-center justify-between">
          <Link to="/" className="font-bold text-primary">
            FlowCharge
          </Link>
          <LanguageToggle />
        </div>
        <div className="rounded-3xl bg-white p-5 shadow-sm">
          <VenueKnowledge
            key={topic}
            venue={activeVenue}
            initialTab={topic}
            onBack={() => void navigate({ to: "/" })}
          />
        </div>
      </div>
    </main>
  );
}
