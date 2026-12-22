export const contactForm = {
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
        },
        description: {
            label: "Descrição da demanda",
            placeholder:
                "Descreva o que você precisa, seu objetivo e qualquer detalhe relevante...",
        },
    },
    submit: "Enviar mensagem",
    unavailable: {
        title: "Este formulário ainda não envia mensagens.",
        description:
            "Nada foi enviado. Enquanto isso, fale com a nossa equipe pelo WhatsApp.",
        link: "Abrir o WhatsApp",
        close: "Fechar",
    },
}
