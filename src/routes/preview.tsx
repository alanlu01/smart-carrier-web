import { createFileRoute, redirect } from "@tanstack/react-router";
import { z } from "zod";

/** Retain old links while using the complete customer interface for every Demo. */
export const Route = createFileRoute("/preview")({
  validateSearch: z.object({ scenario: z.string().optional() }),
  beforeLoad: ({ search }) => {
    throw redirect({
      to: "/call",
      search: { location: "E1", demo: true, scenario: search.scenario },
    });
  },
});
