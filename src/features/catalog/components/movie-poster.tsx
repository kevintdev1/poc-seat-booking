"use client";

import { Film } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { cn } from "@/shared/lib/utils";

export interface MoviePosterProps {
	title: string;
	posterUrl: string | null;
	className?: string;
}

export function MoviePoster({ title, posterUrl, className }: MoviePosterProps) {
	const [failedUrl, setFailedUrl] = useState<string | null>(null);
	const canRenderImage = Boolean(posterUrl && failedUrl !== posterUrl);

	if (canRenderImage && posterUrl) {
		return (
			<div className={cn("relative h-full w-full", className)}>
				<Image
					src={posterUrl}
					alt={title}
					fill
					unoptimized
					sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
					className="object-cover"
					onError={() => setFailedUrl(posterUrl)}
				/>
			</div>
		);
	}

	return (
		<div
			role="img"
			aria-label={title}
			className={cn(
				"flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-b from-secondary to-background p-5 text-center",
				className,
			)}
		>
			<span className="flex h-12 w-12 items-center justify-center rounded-full border border-primary/40 bg-primary/10 text-primary">
				<Film className="h-6 w-6" aria-hidden="true" />
			</span>
			<span className="line-clamp-3 text-sm font-semibold text-foreground">{title}</span>
		</div>
	);
}
