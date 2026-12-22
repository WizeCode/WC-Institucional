import { z } from "zod"
import { utmFields } from "@/lib/attribution/schema"
import { hasPdfSignature, withSafeName } from "@/lib/talentos/resume"
import {
    CURRICULO_MAX_SIZE,
    talentoSchema,
    validarCurriculo,
} from "@/lib/talentos/schema"
import { formEndpoint } from "@/site/lib/server/form-endpoint"

export const prerender = false

const resume = z
    .instanceof(File)
    .refine((file) => !validarCurriculo(file), { abort: true })
    .refine(hasPdfSignature)

export const ALL = formEndpoint({
    form: "trabalhe-conosco",
    contentType: "multipart/form-data",
    // The largest file, plus room for the fields and the multipart headers.
    maxBytes: CURRICULO_MAX_SIZE + 64 * 1024,
    read: async (body) => {
        const { token, consentimento, ...data } = Object.fromEntries(
            await body.formData()
        )
        return {
            token,
            data: { ...data, consentimento: consentimento === "true" },
        }
    },
    schema: talentoSchema.extend({ ...utmFields, curriculo: resume }),
    toSubmission: ({
        curriculo,
        consentimento,
        apresentacao = "",
        github = "",
        linkedin = "",
        ...data
    }) => ({
        fields: {
            ...data,
            apresentacao,
            github,
            linkedin,
            consentimento: String(consentimento),
        },
        attachment: { field: "curriculo", file: withSafeName(curriculo) },
    }),
})
