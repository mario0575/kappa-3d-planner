import { createFileRoute } from "@tanstack/react-router";
import { TrailerPlanner } from "@/components/TrailerPlanner";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Food Trailer Planner · Configurador 2D y visor 3D" },
      { name: "description", content: "Diseña tu food trailer en 2D y revisa su interior y exterior en un visor 3D interactivo." },
      { property: "og:title", content: "Food Trailer Planner · Configurador 2D y visor 3D" },
      { property: "og:description", content: "Diseña tu food trailer en 2D y revisa su interior y exterior en un visor 3D interactivo." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TrailerPlanner,
});
