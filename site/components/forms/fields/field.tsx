import type { ReactNode } from "react"
import { Label } from "@/components/ui/label"

/** Label, control and error of one field. `className` sets the spacing. */
export function Field({
    id,
    label,
    hint,
    error,
    className,
    children,
}: {
    /** The same as the control's. */
    id: string
    label: string
    hint?: string
    error?: string
    className?: string
    children: ReactNode
}) {
    return (
        <div className={className}>
            <Label htmlFor={id}>
                {label}
                {hint && (
                    <>
                        {" "}
                        <span className="text-muted-foreground">{hint}</span>
                    </>
                )}
            </Label>
            {children}
            {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
    )
}
