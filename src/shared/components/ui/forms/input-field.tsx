import type { InputHTMLAttributes } from "react";
import { forwardRef, useId } from "react";
import { Input } from "@/shared/components/ui/input";
import { cn } from "@/shared/lib/utils";

export interface InputFieldProps extends InputHTMLAttributes<HTMLInputElement> {
	label?: string;
	error?: string;
	helperText?: string;
}

const InputField = forwardRef<HTMLInputElement, InputFieldProps>(
	({ id, label, error, helperText, className, ...props }, ref) => {
		const generatedId = useId();
		const fieldId = id ?? generatedId;
		const errorId = `${fieldId}-error`;
		const helperId = `${fieldId}-helper`;

		const describedBy = [error ? errorId : null, helperText ? helperId : null]
			.filter(Boolean)
			.join(" ");

		return (
			<div className="flex flex-col gap-1.5">
				{label ? (
					<label htmlFor={fieldId} className="text-sm font-medium text-foreground">
						{label}
					</label>
				) : null}
				<Input
					id={fieldId}
					ref={ref}
					aria-invalid={Boolean(error)}
					aria-describedby={describedBy || undefined}
					className={cn(error ? "border-red-400" : undefined, className)}
					{...props}
				/>
				{helperText && !error ? (
					<p id={helperId} className="text-xs text-muted-foreground">
						{helperText}
					</p>
				) : null}
				{error ? (
					<span id={errorId} role="alert" className="text-xs font-medium text-red-400">
						{error}
					</span>
				) : null}
			</div>
		);
	},
);
InputField.displayName = "InputField";

export { InputField };
