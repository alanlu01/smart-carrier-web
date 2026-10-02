import { createFileRoute, Link } from "@tanstack/react-router";
import { VenueKnowledge } from "@/components/venue/VenueKnowledge";
import { activeVenue } from "@/data/venue";
import { LanguageToggle } from "@/lib/i18n";

export const Route = createFileRoute("/tourism")({ component: TourismPage });

function TourismPage() {
  const navigate = Route.useNavigate();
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
          <VenueKnowledge venue={activeVenue} onBack={() => void navigate({ to: "/" })} />
        </div>
      </div>
    </main>
  );
}
