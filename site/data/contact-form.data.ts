import type { ContactFormData } from "@/site/components/forms/contact-form"

export const contactForm: ContactFormData = {
    fields: {
        name: { label: "Nome completo", placeholder: "João da Silva" },
        company: {
            label: "Empresa",
            hint: "(opcional)",
            placeholder: "WizeCode",
        },
        email: { label: "E-mail", placeholder: "joao@empresa.com" },
        phone: {
            label: "Telefone / WhatsApp",
            placeholder: "(11) 99999-9999",
        },
        service: {
            label: "Tipo de serviço",
            placeholder: "Selecione um serviço",
            error: "Selecione um tipo de serviço",
        },
        description: {
            label: "Descrição da demanda",
            placeholder:
                "Descreva o que você precisa, seu objetivo e qualquer detalhe relevante...",
        },
    },
    submit: { idle: "Enviar mensagem", sending: "Enviando..." },
    success: "Mensagem enviada com sucesso!",
}
