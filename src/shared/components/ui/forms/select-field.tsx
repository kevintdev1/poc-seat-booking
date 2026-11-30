import type { SelectHTMLAttributes } from "react";
import { forwardRef, useId } from "react";
import { cn } from "@/shared/lib/utils";

export interface SelectOption {
	value: string;
	label: string;
}

export interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
	label?: string;
	error?: string;
	options: readonly SelectOption[];
	placeholderOption?: string;
}

const SelectField = forwardRef<HTMLSelectElement, SelectFieldProps>(
	({ id, label, error, options, placeholderOption, className, ...props }, ref) => {
		const generatedId = useId();
		const fieldId = id ?? generatedId;
		const errorId = `${fieldId}-error`;

		return (
			<div className="flex flex-col gap-1.5">
				{label ? (
					<label htmlFor={fieldId} className="text-sm font-medium text-foreground">
						{label}
					</label>
				) : null}
				<select
					id={fieldId}
					ref={ref}
					aria-invalid={Boolean(error)}
					aria-describedby={error ? errorId : undefined}
					className={cn(
						"flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
						error ? "border-red-400" : undefined,
						className,
					)}
					{...props}
				>
					{placeholderOption !== undefined ? <option value="">{placeholderOption}</option> : null}
					{options.map((opt) => (
						<option key={opt.value} value={opt.value}>
							{opt.label}
						</option>
					))}
				</select>
				{error ? (
					<span id={errorId} role="alert" className="text-xs font-medium text-red-400">
						{error}
					</span>
				) : null}
			</div>
		);
	},
);
SelectField.displayName = "SelectField";

export { SelectField };
