import { utmFields } from "@/lib/attribution/schema"
import { contatoSchema } from "@/lib/contato/schema"
import { formEndpoint } from "@/site/lib/server/form-endpoint"

export const prerender = false

export const ALL = formEndpoint({
    form: "contato",
    contentType: "application/json",
    maxBytes: 64 * 1024,
    read: async (body) => {
        const { token, ...data } = (await body.json()) as {
            token?: unknown
        }
        return { token, data }
    },
    schema: contatoSchema.extend(utmFields),
    toSubmission: ({ empresa = "", ...data }) => ({
        fields: { ...data, empresa },
    }),
})
