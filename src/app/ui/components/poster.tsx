import { cn } from "cn";

// Cartel original y decorativo: haz de proyector sobre una pantalla, con la inicial del título.
const BEAMS = ["fill-chart-1", "fill-chart-2", "fill-chart-3", "fill-chart-4", "fill-chart-5"];

interface PosterProps {
  movieId: number;
  title: string;
  className?: string;
}

export function Poster({ movieId, title, className }: PosterProps) {
  const beam = BEAMS[movieId % BEAMS.length];
  return (
    <svg
      viewBox="0 0 160 240"
      aria-hidden="true"
      className={cn("aspect-[2/3] w-full rounded-sm bg-popover", className)}
    >
      <rect x="24" y="22" width="112" height="6" rx="3" className="fill-foreground" />
      <polygon points="80,236 20,34 140,34" className={cn(beam, "opacity-25")} />
      <text
        x="80"
        y="196"
        textAnchor="middle"
        fontSize="96"
        className={cn(beam, "font-heading")}
      >
        {title.charAt(0)}
      </text>
    </svg>
  );
}
