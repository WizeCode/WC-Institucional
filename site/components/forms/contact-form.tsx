import { useState, type ReactNode } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import {
    contatoSchema,
    servicoOptions,
    type ContatoFormData,
} from "@/lib/contato/schema"
import {
    FormError,
    type FormErrorData,
} from "@/site/components/forms/form-error"
import {
    SecurityCheck,
    type SecurityCheckData,
} from "@/site/components/forms/security-check"
import { postForm, readUtm, type FormFailure } from "@/site/lib/forms"

interface FieldText {
    label: string
    placeholder: string
}

export interface ContactFormData {
    fields: {
        name: FieldText
        company: FieldText & { hint: string }
        email: FieldText
        phone: FieldText
        service: FieldText & { error: string }
        description: FieldText
    }
    submit: { idle: string; sending: string }
    success: string
}

interface ContactFormProps {
    data: ContactFormData
    securityCheck: SecurityCheckData
    formError: FormErrorData
    /** Serviço already selected when the page is about one. */
    defaultService?: ContatoFormData["servico"]
}

const TEXT_FIELDS = [
    "nome",
    "empresa",
    "email",
    "telefone",
    "descricao",
] as const

/** Keeps what was typed while the page still had no JavaScript. */
function readTypedValues() {
    const typed = {
        nome: "",
        empresa: "",
        email: "",
        telefone: "",
        descricao: "",
    }
    if (typeof document === "undefined") return typed
    for (const name of TEXT_FIELDS) {
        const field = document.getElementById(name)
        if (
            field instanceof HTMLInputElement ||
            field instanceof HTMLTextAreaElement
        )
            typed[name] = field.value
    }
    return typed
}

function Field({
    id,
    label,
    hint,
    error,
    className,
    children,
}: {
    id: string
    label: string
    hint?: string
    error?: string
    className?: string
    children: ReactNode
}) {
    return (
        <div className={className ?? "space-y-2.5"}>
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

const ROW = "flex flex-col gap-6 xl:flex-row"
const HALF = "flex-1 space-y-2.5"

/** Use through `contact-form.astro`, which brings the texts and hydrates it. */
export function ContactForm({
    data: { fields, submit, success },
    securityCheck,
    formError,
    defaultService,
}: ContactFormProps) {
    const [token, setToken] = useState<string | null>(null)
    // A token works once: a new widget brings another after each submission.
    const [checkKey, setCheckKey] = useState(0)
    const [failure, setFailure] = useState<FormFailure | null>(null)
    const [typedValues] = useState(readTypedValues)
    const [lastDelivered, setLastDelivered] = useState("")

    const {
        register,
        handleSubmit,
        control,
        setError,
        formState: { errors, isSubmitting, isSubmitSuccessful },
    } = useForm<ContatoFormData>({
        resolver: zodResolver(contatoSchema),
        defaultValues: { ...typedValues, servico: defaultService },
    })

    async function onSubmit(values: ContatoFormData) {
        const content = JSON.stringify({ ...values, ...readUtm() })
        // The fields stay filled after a success: a second click on the same
        // message must not become a second Lead.
        if (content === lastDelivered) return

        const result = await postForm(
            "/api/contato",
            JSON.stringify({ ...JSON.parse(content), token }),
            { "Content-Type": "application/json" }
        )
        // Accepted or not, the server used the token.
        setToken(null)
        setCheckKey((key) => key + 1)

        if (result.success) {
            setLastDelivered(content)
            setFailure(null)
        } else {
            setFailure(result.reason)
            setError("root", { type: result.reason })
        }
    }

    return (
        <form
            onSubmit={handleSubmit(onSubmit)}
            className="flex h-full w-full flex-col justify-between gap-6 px-6 py-10"
        >
            <div className={ROW}>
                <Field
                    id="nome"
                    label={fields.name.label}
                    error={errors.nome?.message}
                    className={HALF}
                >
                    <Input
                        id="nome"
                        placeholder={fields.name.placeholder}
                        aria-invalid={!!errors.nome}
                        {...register("nome")}
                    />
                </Field>
                <Field
                    id="empresa"
                    label={fields.company.label}
                    hint={fields.company.hint}
                    error={errors.empresa?.message}
                    className={HALF}
                >
                    <Input
                        id="empresa"
                        placeholder={fields.company.placeholder}
                        aria-invalid={!!errors.empresa}
                        {...register("empresa")}
                    />
                </Field>
            </div>

            <div className={ROW}>
                <Field
                    id="email"
                    label={fields.email.label}
                    error={errors.email?.message}
                    className={HALF}
                >
                    <Input
                        id="email"
                        type="email"
                        placeholder={fields.email.placeholder}
                        aria-invalid={!!errors.email}
                        {...register("email")}
                    />
                </Field>
                <Field
                    id="telefone"
                    label={fields.phone.label}
                    error={errors.telefone?.message}
                    className={HALF}
                >
                    <Input
                        id="telefone"
                        type="tel"
                        placeholder={fields.phone.placeholder}
                        aria-invalid={!!errors.telefone}
                        {...register("telefone")}
                    />
                </Field>
            </div>

            <Field
                id="servico"
                label={fields.service.label}
                error={
                    errors.servico &&
                    (errors.servico.message ?? fields.service.error)
                }
            >
                <Controller
                    name="servico"
                    control={control}
                    render={({ field }) => (
                        <Select
                            onValueChange={field.onChange}
                            value={field.value}
                        >
                            <SelectTrigger
                                id="servico"
                                className="w-full"
                                aria-invalid={!!errors.servico}
                                data-private
                            >
                                {/* Radix leaves an initial value blank in
                                    HTML that came from the server. Never
                                    `undefined`: Radix would then write the
                                    label too, and erase it. */}
                                <SelectValue
                                    placeholder={fields.service.placeholder}
                                >
                                    {servicoOptions.find(
                                        ({ value }) => value === field.value
                                    )?.label ?? null}
                                </SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                                {servicoOptions.map((option) => (
                                    <SelectItem
                                        key={option.value}
                                        value={option.value}
                                    >
                                        {option.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    )}
                />
            </Field>

            <Field
                id="descricao"
                label={fields.description.label}
                error={errors.descricao?.message}
            >
                <Textarea
                    id="descricao"
                    placeholder={fields.description.placeholder}
                    aria-invalid={!!errors.descricao}
                    className="field-sizing-fixed min-h-32 resize-y"
                    {...register("descricao")}
                />
            </Field>

            {errors.root && failure && (
                <FormError data={formError} reason={failure} />
            )}
            {isSubmitSuccessful && (
                <p role="status" className="text-sm text-green-600">
                    {success}
                </p>
            )}

            {/* Together: on its own, the closed widget would add one more gap. */}
            <div className="flex flex-col">
                <SecurityCheck
                    key={checkKey}
                    data={securityCheck}
                    onToken={setToken}
                />
                <Button
                    type="submit"
                    disabled={isSubmitting || !token}
                    className="mx-auto w-full sm:self-end"
                >
                    {isSubmitting ? submit.sending : submit.idle}
                </Button>
            </div>
        </form>
    )
}
