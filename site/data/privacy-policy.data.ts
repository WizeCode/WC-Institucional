import type { LegalPageData } from "@/site/components/templates/legal-page.astro"

export const metadata = { title: "Política de Privacidade" }

export const content = {
    title: "Política de Privacidade — Wize Inovações e Tecnologia LTDA",
    // Day this text goes live. The production build fails without it (#100).
    review: {
        label: "Última revisão",
        date: "2026-12-22",
        pending: "a data será definida na publicação",
    },
    blocks: [
        {
            paragraph:
                'Bem-vindo à Wize Inovações e Tecnologia LTDA ("WizeCode"), inscrita no CNPJ 65.184.059/0001-22, com sede na Av. Quinze, N° 950, Apto 302, Bairro Centro, Ituiutaba-MG, CEP 38.300-134. Esta Política de Privacidade aplica-se a todas as interações realizadas em nosso website www.wizecode.com.br e nos serviços digitais nele disponibilizados: navegação geral, formulário de contato e formulário de candidatura (Trabalhe Conosco).',
        },
        {
            paragraph:
                "Ao acessar e utilizar nosso website, você reconhece e concorda com as práticas descritas nesta política.",
        },
        { heading: "1. Definições" },
        {
            list: [
                "**Dados Pessoais:** informações que identificam ou podem identificar uma pessoa natural.",
                "**Tratamento de Dados Pessoais:** qualquer operação com Dados Pessoais, como coleta, registro, armazenamento, uso, compartilhamento ou eliminação.",
                "**Operador/Suboperador:** terceiro que trata dados pessoais em nome da WizeCode.",
                "**LGPD:** Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018).",
            ],
        },
        { heading: "2. Como coletamos seus dados e por quê" },
        {
            paragraph:
                "Diferente de um modelo genérico, detalhamos abaixo cada fluxo real de dados do nosso website.",
        },
        { subheading: "2.1 Navegação no website (análise de uso)" },
        {
            paragraph:
                "Utilizamos o **Cloudflare Web Analytics** para entender como o website é usado: páginas visitadas, site de origem da visita, país, tipo de dispositivo, navegador, sistema operacional e tempo de carregamento das páginas. Essa ferramenta **não usa cookies nem grava ou lê identificadores no seu dispositivo**. Seu endereço IP é recebido pela Cloudflare apenas como parte da conexão e descartado em seguida, **sem ser armazenado** nessa análise.",
        },
        {
            list: [
                "**Finalidade:** entender o uso do website, monitorar seu desempenho técnico e melhorar a experiência.",
                "**Base legal:** legítimo interesse da WizeCode em manter e aprimorar seu website (art. 7º, IX, LGPD). Você pode se opor a esse tratamento a qualquer momento — ver seção 6.",
                "**Retenção:** conforme o prazo de retenção de dados do próprio Cloudflare Web Analytics.",
            ],
        },
        {
            subheading:
                "2.2 Proteção contra bots e abuso (Cloudflare Turnstile)",
        },
        {
            paragraph:
                "Utilizamos o serviço Cloudflare Turnstile para distinguir acessos humanos de automatizados (bots) em nossos formulários de contato e de candidatura, processando sinais técnicos do seu navegador e dispositivo, incluindo o endereço IP.",
        },
        {
            list: [
                "**Finalidade:** prevenir spam, fraude e uso abusivo dos nossos formulários.",
                "**Base legal:** legítimo interesse e cumprimento de medidas de segurança da informação (art. 7º, IX, LGPD).",
            ],
        },
        { subheading: "2.3 Formulário de contato" },
        {
            paragraph:
                "Ao preencher o formulário de contato, coletamos: nome, empresa (opcional), e-mail, telefone/WhatsApp, tipo de serviço de interesse e descrição da sua demanda. Se você chegou ao website por um link de divulgação identificado, registramos também a origem, o meio e a campanha desse link (parâmetros UTM).",
        },
        {
            list: [
                "**Finalidade:** responder à sua solicitação e conectar você com nossa equipe comercial.",
                "**Base legal:** execução de procedimentos preliminares relacionados a um possível contrato, a seu pedido (art. 7º, V, LGPD).",
                "**Compartilhamento:** os dados são enviados para nossa própria infraestrutura de automação interna (n8n), que os registra em planilhas da empresa no Google Workspace e avisa nossa equipe em um grupo interno do WhatsApp, com seu nome e sua empresa. Se essa automação estiver indisponível, o conteúdo do formulário é enviado por e-mail à nossa equipe (contato@wizecode.com.br), para que sua solicitação não se perca.",
                "**Retenção:** 24 meses após o último contato, caso não se converta em um projeto contratado, com eliminação na revisão seguinte da nossa equipe — ver seção 9. Dados de contatos que avançam para um contrato seguem prazos próprios, vinculados às obrigações fiscais e contratuais aplicáveis.",
            ],
        },
        { subheading: "2.4 Formulário de candidatura (Trabalhe Conosco)" },
        {
            paragraph:
                "Ao enviar sua candidatura, coletamos: nome, e-mail, WhatsApp, área de atuação, apresentação (opcional), links do GitHub e do LinkedIn (opcionais), modalidade de contratação, disponibilidade e currículo em PDF. Se você chegou ao website por um link de divulgação identificado, registramos também a origem, o meio e a campanha desse link (parâmetros UTM).",
        },
        {
            list: [
                "**Finalidade:** analisar seu perfil e manter você em nosso banco de talentos, para contato quando surgir uma oportunidade compatível.",
                "**Base legal:** seu consentimento, dado no próprio formulário (art. 7º, I, LGPD). Você pode revogá-lo a qualquer momento — ver seção 6.",
                "**Compartilhamento:** os dados são enviados para nossa própria infraestrutura de automação interna (n8n), que os registra em uma planilha e salva o currículo em uma pasta da empresa, ambas no Google Workspace, e avisa nossa equipe em um grupo interno do WhatsApp, com seu nome, links do GitHub e do LinkedIn e apresentação. Se essa automação estiver indisponível, o conteúdo do formulário e o currículo são enviados por e-mail à nossa equipe (contato@wizecode.com.br).",
                "**Retenção:** 24 meses após o último contato, com eliminação na revisão seguinte da nossa equipe — ver seção 9.",
            ],
        },
        { subheading: "2.5 Hospedagem" },
        {
            paragraph:
                "Nosso website é hospedado na Cloudflare, que processa dados técnicos da conexão (como endereço IP e informações do navegador) para entregar as páginas e proteger o website.",
        },
        {
            list: [
                "**Finalidade:** manter o website disponível, rápido e seguro.",
                "**Base legal:** legítimo interesse (art. 7º, IX, LGPD).",
            ],
        },
        { heading: "3. Cookies e armazenamento no navegador" },
        {
            paragraph:
                "Hoje, nosso website não utiliza cookies não essenciais. A ferramenta de análise de navegação (Cloudflare Web Analytics) não usa cookies nem grava identificadores no seu dispositivo. Os únicos cookies que podem ser usados são os cookies técnicos da Cloudflare, estritamente necessários para a segurança do website e a proteção contra bots.",
        },
        {
            paragraph:
                "Também guardamos duas informações no armazenamento do seu navegador, sem identificar você: a sua preferência de tema (claro ou escuro) e, somente até o fim da sessão, os parâmetros UTM do link de divulgação pelo qual você chegou. Estes últimos só são enviados a nós junto com um formulário, se você o enviar.",
        },
        {
            paragraph:
                'Ainda assim, como a análise de navegação é feita com base em legítimo interesse (seção 2.1), você pode se opor a esse tratamento a qualquer momento pelo canal indicado na seção 6 ("Direitos dos Titulares dos Dados").',
        },
        { heading: "4. Compartilhamento de Dados Pessoais" },
        { paragraph: "Compartilhamos dados pessoais apenas com:" },
        {
            list: [
                "**Fornecedores que nos auxiliam na operação do website**, atuando em nosso nome e sob nossas instruções: Cloudflare (hospedagem, proteção contra bots, análise de navegação e envio do e-mail de backup dos formulários), Google (Google Workspace, onde ficam as planilhas e os currículos) e nosso provedor de e-mail;",
                "**Nossa própria infraestrutura de automação (n8n)**, que registra os dados coletados no Google Workspace e avisa nossa equipe;",
                "**WhatsApp (Meta)**, usado para avisar nossa equipe em um grupo interno, com os dados indicados nas seções 2.3 e 2.4;",
                "Quando exigido por lei, ordem judicial ou para proteger nossos direitos e a segurança de nossos usuários;",
                "Em caso de reestruturação societária, fusão ou venda, desde que a entidade receptora se comprometa a respeitar uma política equivalente a esta.",
            ],
        },
        { paragraph: "Não vendemos seus dados pessoais a terceiros." },
        { subheading: "4.1 Envio de dados para fora do Brasil" },
        {
            paragraph:
                "A Cloudflare, o Google e a Meta mantêm servidores em vários países. Por isso, os dados descritos nesta política podem ser processados e armazenados fora do Brasil, inclusive nos Estados Unidos.",
        },
        { heading: "5. Links para Outros Websites" },
        {
            paragraph:
                "Nosso website pode incluir links para websites externos. Ao clicar neles, você sairá do nosso domínio e passará a seguir as políticas de privacidade desses terceiros, pelas quais não somos responsáveis. Recomendamos a leitura atenta dessas políticas.",
        },
        { heading: "6. Direitos dos Titulares dos Dados" },
        { paragraph: "Você tem direito a:" },
        {
            list: [
                "Confirmação da existência de tratamento e acesso aos seus dados;",
                "Correção de dados incompletos, inexatos ou desatualizados;",
                "Eliminação dos dados tratados com base no seu consentimento;",
                "Portabilidade dos dados a outro fornecedor de serviço;",
                "Informação sobre com quem compartilhamos seus dados;",
                "Revogação do consentimento, quando essa for a base legal do tratamento.",
            ],
        },
        {
            paragraph:
                "Para exercer esses direitos, entre em contato pelo e-mail contato@wizecode.com.br. Responderemos sua solicitação em até **15 dias**, conforme a natureza do pedido.",
        },
        { heading: "7. Segurança dos Dados" },
        {
            paragraph:
                "Implementamos medidas técnicas e organizacionais para proteger seus dados pessoais contra acesso não autorizado, alteração, divulgação ou destruição. Nenhum sistema é completamente seguro; nos comprometemos a notificar você e a ANPD sobre incidentes de segurança relevantes, conforme exigido pela legislação.",
        },
        { heading: "8. Canal de Comunicação sobre Proteção de Dados" },
        {
            paragraph:
                "A WizeCode se enquadra como agente de tratamento de pequeno porte, nos termos da Resolução CD/ANPD nº 2/2022, e por isso está dispensada da obrigação de indicar um Encarregado de Proteção de Dados (DPO) prevista no art. 41 da LGPD, conforme faculta o art. 11 dessa mesma resolução.",
        },
        {
            paragraph:
                "Nesses casos, a legislação exige que disponibilizemos um canal de comunicação direto para que você possa exercer seus direitos como titular de dados pessoais e esclarecer dúvidas sobre este tratamento: **contato@wizecode.com.br**.",
        },
        { heading: "9. Retenção de Dados" },
        {
            paragraph:
                "Dados do formulário de contato que não resultem em um projeto contratado têm prazo de guarda de **24 meses** após o último contato. Candidaturas, incluindo o currículo, têm prazo de guarda de **24 meses** após o último contato. Esses prazos valem para as planilhas e os currículos guardados no Google Workspace e para os e-mails de backup dos formulários. Eles não se aplicam às mensagens de aviso enviadas ao grupo interno do WhatsApp.",
        },
        {
            paragraph:
                "A eliminação não é automática: nossa equipe revisa os registros **a cada seis meses** e elimina os que passaram do prazo. Por isso, um dado pode continuar guardado por algum tempo depois dos 24 meses, até a revisão seguinte. Você pode pedir a eliminação antes disso pelo canal indicado na seção 6.",
        },
        {
            paragraph:
                "Os registros de execução mantidos em nossa infraestrutura interna de automação (n8n) são eliminados automaticamente após cerca de duas semanas. Dados de clientes com contrato ativo seguem prazos próprios, vinculados a obrigações fiscais, contratuais e civis aplicáveis.",
        },
        { heading: "10. Alterações nesta Política" },
        {
            paragraph:
                "Esta Política de Privacidade pode ser atualizada periodicamente. A versão mais atual será sempre publicada em nosso website, com a data da última revisão. Encorajamos você a revisá-la regularmente.",
        },
        { heading: "11. Contato" },
        {
            paragraph:
                "Dúvidas ou solicitações relacionadas a esta política podem ser enviadas para contato@wizecode.com.br.",
        },
    ],
} satisfies LegalPageData
