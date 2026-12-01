import { createFileRoute, redirect } from "@tanstack/react-router";
import { z } from "zod";
import { resetDemoState } from "@/lib/demo-mode";

/** Retain old links while using the complete customer interface for every Demo. */
export const Route = createFileRoute("/preview")({
  validateSearch: z.object({ scenario: z.string().optional() }),
  beforeLoad: ({ search, preload }) => {
    // Only entering the walkthrough resets it; the redirected /call URL preserves refreshes.
    if (!preload && !search.scenario) resetDemoState();
    throw redirect({
      to: "/call",
      search: { location: "E1", demo: true, scenario: search.scenario },
    });
  },
});
