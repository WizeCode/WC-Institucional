import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Upload } from "lucide-react"
import { Controller, useForm } from "react-hook-form"
import { Button, buttonVariants } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { hasPdfSignature } from "@/lib/talentos/resume"
import {
    areaOptions,
    CURRICULO_ACCEPT,
    disponibilidadeOptions,
    modalidadeOptions,
    talentoSchema,
    validarCurriculo,
    type TalentoFormData,
} from "@/lib/talentos/schema"
import { cn } from "@/lib/utils"
import { Field } from "@/site/components/forms/fields/field"
import { SelectControl } from "@/site/components/forms/fields/select-control"
import {
    FormError,
    type FormErrorData,
} from "@/site/components/forms/form-error"
import {
    SecurityCheck,
    type SecurityCheckData,
} from "@/site/components/forms/security-check"
import {
    postForm,
    readUtm,
    UPLOAD_TIMEOUT_MS,
    type FormFailure,
} from "@/site/lib/forms"

interface FieldText {
    label: string
    placeholder: string
}

type OptionalFieldText = FieldText & { hint: string }

export interface ApplicationFormData {
    fields: {
        name: FieldText
        email: FieldText
        whatsapp: FieldText
        area: FieldText
        workModel: FieldText
        availability: FieldText
        github: OptionalFieldText
        linkedin: OptionalFieldText
        introduction: OptionalFieldText
        resume: {
            label: string
            /** Shown while there is no file. */
            empty: string
            choose: string
            change: string
            /** The name and the type say PDF, but the content does not. */
            notPdf: string
        }
    }
    consent: {
        before: string
        link: { text: string; href: string }
        after: string
        error: string
    }
    submit: { idle: string; sending: string }
    success: string
}

interface ApplicationFormProps {
    data: ApplicationFormData
    securityCheck: SecurityCheckData
    formError: FormErrorData
}

const EMPTY = {
    nome: "",
    email: "",
    whatsapp: "",
    apresentacao: "",
    github: "",
    linkedin: "",
    consentimento: false,
}

const TEXT_FIELDS = [
    "nome",
    "email",
    "whatsapp",
    "apresentacao",
    "github",
    "linkedin",
] as const

function maskPhone(value: string) {
    const digits = value.replace(/\D/g, "").slice(0, 11)
    if (!digits) return ""
    if (digits.length <= 2) return `(${digits}`
    const area = `(${digits.slice(0, 2)})`
    if (digits.length <= 6) return `${area} ${digits.slice(2)}`
    // Eight digits after the area code, or nine for a mobile number.
    const middle = digits.length <= 10 ? 6 : 7
    return `${area} ${digits.slice(2, middle)}-${digits.slice(middle)}`
}

/** Keeps what was typed while the page still had no JavaScript. */
function readTypedValues() {
    const typed = { ...EMPTY }
    if (typeof document === "undefined") return typed
    for (const name of TEXT_FIELDS) {
        const field = document.getElementById(name)
        if (
            field instanceof HTMLInputElement ||
            field instanceof HTMLTextAreaElement
        )
            typed[name] = field.value
    }
    typed.whatsapp = maskPhone(typed.whatsapp)
    return typed
}

const ROW = "flex flex-col gap-4 xl:flex-row"
const HALF = "flex-1 space-y-1.5"
const WHOLE = "space-y-1.5"

/** Use through `application-form.astro`, which brings the texts and hydrates it. */
export function ApplicationForm({
    data: { fields, consent, submit, success },
    securityCheck,
    formError,
}: ApplicationFormProps) {
    const [token, setToken] = useState<string | null>(null)
    // A token works once: a new widget brings another after each submission.
    const [checkKey, setCheckKey] = useState(0)
    const [failure, setFailure] = useState<FormFailure | null>(null)
    const [delivered, setDelivered] = useState(false)
    const [typedValues] = useState(readTypedValues)
    const [resume, setResume] = useState<File | null>(null)
    const [resumeError, setResumeError] = useState<string | null>(null)
    // A new input: the browser does not let the file of the old one be cleared.
    const [resumeKey, setResumeKey] = useState(0)

    const {
        register,
        handleSubmit,
        control,
        setError,
        reset,
        formState: { errors, isSubmitting },
    } = useForm<TalentoFormData>({
        resolver: zodResolver(talentoSchema),
        defaultValues: typedValues,
    })

    /** A file may also be chosen before the page has JavaScript. */
    function readChosenFile(input: HTMLInputElement | null) {
        if (input?.files?.[0]) setResume(input.files[0])
    }

    async function findResumeError() {
        const error = validarCurriculo(resume)
        if (error || !resume) return error
        // Reading fails when the file was moved or deleted after the choice.
        const isPdf = await hasPdfSignature(resume).catch(() => false)
        return isPdf ? null : fields.resume.notPdf
    }

    async function onSubmit(values: TalentoFormData) {
        const invalidResume = await findResumeError()
        setResumeError(invalidResume)
        if (invalidResume || !resume) return

        const body = new FormData()
        for (const [name, value] of Object.entries({ ...values, ...readUtm() }))
            body.append(name, String(value))
        body.append("curriculo", resume)
        body.append("token", token ?? "")
        const result = await postForm(
            "/api/trabalhe-conosco",
            body,
            undefined,
            UPLOAD_TIMEOUT_MS
        )
        // Accepted or not, the server used the token.
        setToken(null)
        setCheckKey((key) => key + 1)
        setDelivered(result.success)

        if (!result.success) {
            setFailure(result.reason)
            setError("root", { type: result.reason })
            return
        }
        reset(EMPTY)
        setResume(null)
        setResumeKey((key) => key + 1)
    }

    return (
        <form
            onSubmit={handleSubmit(onSubmit)}
            className="flex h-full w-full flex-col justify-between gap-4 px-6 py-10"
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
            </div>

            <div className={ROW}>
                <Field
                    id="whatsapp"
                    label={fields.whatsapp.label}
                    error={errors.whatsapp?.message}
                    className={HALF}
                >
                    <Controller
                        name="whatsapp"
                        control={control}
                        render={({ field }) => (
                            <Input
                                id="whatsapp"
                                type="tel"
                                inputMode="numeric"
                                placeholder={fields.whatsapp.placeholder}
                                aria-invalid={!!errors.whatsapp}
                                ref={field.ref}
                                value={field.value}
                                onBlur={field.onBlur}
                                onChange={({ target }) =>
                                    field.onChange(maskPhone(target.value))
                                }
                            />
                        )}
                    />
                </Field>
                <Field
                    id="area"
                    label={fields.area.label}
                    error={errors.area?.message}
                    className={HALF}
                >
                    <SelectControl
                        name="area"
                        control={control}
                        options={areaOptions}
                        placeholder={fields.area.placeholder}
                        invalid={!!errors.area}
                    />
                </Field>
            </div>

            <div className={ROW}>
                <Field
                    id="modalidade"
                    label={fields.workModel.label}
                    error={errors.modalidade?.message}
                    className={HALF}
                >
                    <SelectControl
                        name="modalidade"
                        control={control}
                        options={modalidadeOptions}
                        placeholder={fields.workModel.placeholder}
                        invalid={!!errors.modalidade}
                    />
                </Field>
                <Field
                    id="disponibilidade"
                    label={fields.availability.label}
                    error={errors.disponibilidade?.message}
                    className={HALF}
                >
                    <SelectControl
                        name="disponibilidade"
                        control={control}
                        options={disponibilidadeOptions}
                        placeholder={fields.availability.placeholder}
                        invalid={!!errors.disponibilidade}
                    />
                </Field>
            </div>

            <div className={ROW}>
                <Field
                    id="github"
                    label={fields.github.label}
                    hint={fields.github.hint}
                    error={errors.github?.message}
                    className={HALF}
                >
                    <Input
                        id="github"
                        type="url"
                        placeholder={fields.github.placeholder}
                        aria-invalid={!!errors.github}
                        {...register("github")}
                    />
                </Field>
                <Field
                    id="linkedin"
                    label={fields.linkedin.label}
                    hint={fields.linkedin.hint}
                    error={errors.linkedin?.message}
                    className={HALF}
                >
                    <Input
                        id="linkedin"
                        type="url"
                        placeholder={fields.linkedin.placeholder}
                        aria-invalid={!!errors.linkedin}
                        {...register("linkedin")}
                    />
                </Field>
            </div>

            <Field
                id="apresentacao"
                label={fields.introduction.label}
                hint={fields.introduction.hint}
                error={errors.apresentacao?.message}
                className={WHOLE}
            >
                <Textarea
                    id="apresentacao"
                    placeholder={fields.introduction.placeholder}
                    aria-invalid={!!errors.apresentacao}
                    className="field-sizing-fixed min-h-32 resize-y"
                    {...register("apresentacao")}
                />
            </Field>

            <Field
                id="curriculo"
                label={fields.resume.label}
                error={resumeError ?? undefined}
                className={WHOLE}
            >
                <div className="flex items-center gap-3">
                    <label
                        htmlFor="curriculo"
                        className={buttonVariants({
                            variant: "outline",
                            size: "sm",
                            className: "cursor-pointer shadow-sm",
                        })}
                    >
                        <Upload />
                        {resume ? fields.resume.change : fields.resume.choose}
                    </label>
                    <span
                        data-private
                        className={cn(
                            "truncate text-sm",
                            resume ? "text-foreground" : "text-muted-foreground"
                        )}
                    >
                        {resume ? resume.name : fields.resume.empty}
                    </span>
                    <input
                        key={resumeKey}
                        ref={readChosenFile}
                        id="curriculo"
                        type="file"
                        accept={CURRICULO_ACCEPT}
                        className="sr-only"
                        onChange={({ target }) => {
                            setResume(target.files?.[0] ?? null)
                            setResumeError(null)
                        }}
                    />
                </div>
            </Field>

            <div className={WHOLE}>
                <div className="flex items-start gap-2">
                    <Controller
                        name="consentimento"
                        control={control}
                        render={({ field }) => (
                            <Checkbox
                                id="consentimento"
                                checked={field.value}
                                onCheckedChange={field.onChange}
                                aria-invalid={!!errors.consentimento}
                                className="mt-0.5"
                            />
                        )}
                    />
                    <Label
                        htmlFor="consentimento"
                        className="block text-sm leading-snug font-normal"
                    >
                        {consent.before}
                        <a
                            href={consent.link.href}
                            target="_blank"
                            className="underline underline-offset-2"
                        >
                            {consent.link.text}
                        </a>
                        {consent.after}
                    </Label>
                </div>
                {/* The wording follows the consent text, so it comes from the data. */}
                {errors.consentimento && (
                    <p className="text-xs text-destructive">{consent.error}</p>
                )}
            </div>

            {errors.root && failure && (
                <FormError data={formError} reason={failure} />
            )}
            {delivered && (
                <p role="status" className="text-sm text-green-600">
                    {success}
                </p>
            )}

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
        </form>
    )
}
