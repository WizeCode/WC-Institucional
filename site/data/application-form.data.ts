import type { ApplicationFormData } from "@/site/components/forms/application-form"

const optional = "(opcional)"

export const applicationForm: ApplicationFormData = {
    fields: {
        name: { label: "Nome completo", placeholder: "João da Silva" },
        email: { label: "E-mail", placeholder: "joao@email.com" },
        whatsapp: { label: "WhatsApp", placeholder: "(11) 99999-9999" },
        area: {
            label: "Área de interesse",
            placeholder: "Selecione uma área",
        },
        workModel: {
            label: "Modalidade desejada",
            placeholder: "Selecione a modalidade",
        },
        availability: {
            label: "Disponibilidade",
            placeholder: "Selecione a disponibilidade",
        },
        github: {
            label: "GitHub",
            hint: optional,
            placeholder: "https://github.com/usuario",
        },
        linkedin: {
            label: "LinkedIn",
            hint: optional,
            placeholder: "https://linkedin.com/in/usuario",
        },
        introduction: {
            label: "Apresentação",
            hint: optional,
            placeholder:
                "Conte um pouco sobre você, sua experiência e o que procura...",
        },
        resume: {
            label: "Currículo (PDF, até 5MB)",
            empty: "Nenhum arquivo selecionado",
            choose: "Selecionar PDF",
            change: "Trocar arquivo",
            notPdf: "O currículo deve ser um PDF",
        },
    },
    // The purpose and the periods must match the privacy policy.
    consent: {
        before: "Autorizo a WizeCode a guardar meus dados e meu currículo no banco de talentos, pelos prazos da ",
        link: {
            text: "política de privacidade",
            href: "/politica-de-privacidade",
        },
        after: " (24 meses após o último contato, com revisão semestral), para falar comigo sobre oportunidades.",
        error: "É necessário autorizar o uso dos seus dados",
    },
    submit: { idle: "Enviar candidatura", sending: "Enviando..." },
    success: "Candidatura enviada com sucesso! Entraremos em contato em breve.",
}
