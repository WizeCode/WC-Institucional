import {
    Controller,
    type Control,
    type FieldPath,
    type FieldValues,
} from "react-hook-form"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"

/** Select of a form. Goes inside a `<Field>` with `id` equal to `name`. */
export function SelectControl<Values extends FieldValues>({
    name,
    control,
    options,
    placeholder,
    invalid,
}: {
    name: FieldPath<Values>
    control: Control<Values>
    options: readonly { value: string; label: string }[]
    placeholder: string
    invalid: boolean
}) {
    return (
        <Controller
            name={name}
            control={control}
            render={({ field }) => (
                // Empty, not `undefined`: that would keep the last choice on
                // display after the form is cleared.
                <Select
                    onValueChange={field.onChange}
                    value={field.value ?? ""}
                >
                    <SelectTrigger
                        id={name}
                        className="w-full"
                        aria-invalid={invalid}
                        data-private
                    >
                        {/* Radix leaves an initial value blank in HTML that
                            came from the server. Never `undefined`: Radix would
                            then write the label too, and erase it. */}
                        <SelectValue placeholder={placeholder}>
                            {options.find(({ value }) => value === field.value)
                                ?.label ?? null}
                        </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                        {options.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                                {option.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            )}
        />
    )
}
