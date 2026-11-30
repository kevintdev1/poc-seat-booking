"use client";

import { AlertTriangle } from "lucide-react";
import Link from "next/link";
import { Alert, AlertDescription, AlertTitle } from "@/shared/components/ui/alert";
import { Button } from "@/shared/components/ui/button";
import type { ErrorCode } from "@/shared/errors/domain-error";
import { getErrorRecoverySpec } from "@/shared/errors/error-recovery";

export interface ErrorRecoveryAlertProps {
	code: ErrorCode | "NETWORK_ERROR";
	message?: string;
	actionHref?: string;
	actionLabel?: string;
	onAction?: () => void;
	secondaryHref?: string;
	secondaryLabel?: string;
	onSecondaryAction?: () => void;
}

export function ErrorRecoveryAlert({
	code,
	message,
	actionHref,
	actionLabel,
	onAction,
	secondaryHref,
	secondaryLabel,
	onSecondaryAction,
}: ErrorRecoveryAlertProps) {
	const spec = getErrorRecoverySpec(code);
	const primaryText = actionLabel ?? spec.actionLabel;
	const secondaryText = secondaryLabel ?? spec.secondaryActionLabel;

	return (
		<Alert
			variant="destructive"
			data-testid="error-recovery-alert"
			className="border-red-500/50 bg-red-950/40 text-red-50"
		>
			<div className="flex items-start gap-3">
				<AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-300" aria-hidden="true" />
				<div className="flex-1 space-y-2">
					<AlertTitle className="text-base font-semibold text-red-50">{spec.title}</AlertTitle>
					<AlertDescription className="text-sm text-red-100">
						{message ?? spec.defaultMessage}
					</AlertDescription>
					<div className="flex flex-wrap gap-2 pt-1">
						{actionHref ? (
							<Button asChild size="sm" variant="default">
								<Link href={actionHref}>{primaryText}</Link>
							</Button>
						) : onAction ? (
							<Button type="button" size="sm" variant="default" onClick={onAction}>
								{primaryText}
							</Button>
						) : null}

						{secondaryText && secondaryHref ? (
							<Button asChild size="sm" variant="outline">
								<Link href={secondaryHref}>{secondaryText}</Link>
							</Button>
						) : secondaryText && onSecondaryAction ? (
							<Button type="button" size="sm" variant="outline" onClick={onSecondaryAction}>
								{secondaryText}
							</Button>
						) : null}
					</div>
				</div>
			</div>
		</Alert>
	);
}
