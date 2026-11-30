import { cva, type VariantProps } from "class-variance-authority";
import type { HTMLAttributes } from "react";
import { cn } from "@/shared/lib/utils";

const alertVariants = cva("relative w-full rounded-lg border p-4 text-sm", {
	variants: {
		variant: {
			default: "border-border bg-card text-card-foreground",
			destructive: "border-destructive/60 bg-destructive/10 text-destructive-foreground",
		},
	},
	defaultVariants: {
		variant: "default",
	},
});

export interface AlertProps
	extends HTMLAttributes<HTMLDivElement>,
		VariantProps<typeof alertVariants> {}

export function Alert({ className, variant, ...props }: AlertProps) {
	return <div role="alert" className={cn(alertVariants({ variant }), className)} {...props} />;
}

export function AlertTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
	return (
		<h5 className={cn("mb-1 font-medium leading-none tracking-tight", className)} {...props} />
	);
}

export function AlertDescription({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
	return <div className={cn("text-sm opacity-90", className)} {...props} />;
}
