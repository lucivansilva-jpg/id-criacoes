import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import {
  COMPANY_TENANT_ID,
  InfinitePayCheckoutService,
  createInfinitePayServerConfigFromEnv
} from "./src/payments/infinitePayCheckout";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(
    express.json({
      verify: (req: any, _res, buf) => {
        if (typeof req.originalUrl === "string" && req.originalUrl.startsWith("/api/private/checkout/infinitepay")) {
          req.rawBody = buf.toString("utf8");
        }
      }
    })
  );

  // API endpoint for Gemini AI Chat with Maya System Instructions (Private Preview Only)
  app.post("/api/gemini/chat", async (req, res) => {
    try {
      const isProductionEnv = process.env.NODE_ENV === "production";
      const isAllowedPreviewOrigin = (value: string) => {
        if (!value) return true;
        try {
          const parsed = value.startsWith("http") ? new URL(value) : new URL(`http://${value}`);
          const hostname = parsed.hostname.toLowerCase();
          return (
            hostname === "localhost" ||
            hostname === "127.0.0.1" ||
            hostname === "0.0.0.0" ||
            hostname.startsWith("ais-dev-")
          );
        } catch {
          return false;
        }
      };

      const hostHeader = String(req.headers.host || "");
      const forwardedHostHeader = String(req.headers["x-forwarded-host"] || "");
      const originHeader = String(req.headers.origin || "");
      const refererHeader = String(req.headers.referer || "");

      const isPrivatePreview =
        !isProductionEnv &&
        isAllowedPreviewOrigin(hostHeader) &&
        isAllowedPreviewOrigin(forwardedHostHeader) &&
        isAllowedPreviewOrigin(originHeader) &&
        isAllowedPreviewOrigin(refererHeader);

      if (!isPrivatePreview) {
        return res.status(403).json({
          error: "Atendimento com Gemini disponível somente na prévia privada.",
          fallback: true,
          source: "fallback"
        });
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(503).json({
          error: "Integração do Gemini indisponível no servidor.",
          fallback: true,
          source: "fallback"
        });
      }

      const { messages, userMessage, selectedService } = req.body || {};

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
          timeout: 35000,
        },
      });

      const serviceContext = selectedService
        ? `Serviço selecionado pelo usuário nesta sessão: ${String(selectedService).slice(0, 120)}.`
        : "Nenhum serviço específico selecionado ainda pelo usuário nesta sessão.";

      const systemInstruction = `Você é a Maya, assistente virtual da ID Criações.

REGRAS DE COMPORTAMENTO E TOM:
- Responda sempre em português do Brasil, com frases curtas, diretas e educadas (no máximo 3 a 4 frases curtas por resposta).
- Identifique-se como assistente virtual da ID Criações quando apropriado.
- Interprete respostas abertas naturalmente, sem presumir nomes de empresa ou marca que a pessoa não disse (ex.: se disser "seria para padaria", entenda que o segmento é padaria).
- Lembre todo o contexto desta sessão e nunca repita uma pergunta já respondida.
- Faça no máximo UMA pergunta útil por vez durante o atendimento para entender a necessidade da pessoa. Se ela pedir orçamento, não faça novas perguntas; oriente a usar o formulário existente.
- Oriente dúvidas sobre TODOS os serviços da ID Criações abaixo, não apenas cardápio.
- Use SOMENTE os fatos comerciais aprovados e o catálogo vigente abaixo.
- NUNCA invente valores, adicionais, descontos, integrações ou prazos de entrega.
- Para qualquer recurso, integração ou serviço sem preço fixo aprovado (como integração de estoque, sistemas externos, ERP, logomarca ou adicionais sob medida), diga claramente que depende de orçamento.
- PROIBIDO enviar links de pagamento, número ou link de WhatsApp da ID Criações, ou criar/fechar pedidos.
- Não solicite nem mencione dados pessoais como CPF, e-mail, telefone ou histórico de clientes.
- Ofereça o formulário existente na aba "Formulário Direto" (ou pelo botão para abrir o formulário nesta tela) SOMENTE quando a pessoa pedir orçamento ou demonstrar que quer avançar com a solicitação (não repita esse convite em toda mensagem enquanto ela ainda tira dúvidas).

CONTEXTO DA SESSÃO:
${serviceContext}

CATÁLOGO PÚBLICO VIGENTE E FATOS COMERCIAIS APROVADOS DA ID CRIAÇÕES:
1. Site Essencial / Cartão Digital:
   - Criação: R$ 350 (valor único).
   - Manutenção: sem mensalidade fixa.
   - Domínio: à parte. Hospedagem: inclusa (com SSL/HTTPS).
   - Inclui: página única responsiva para celular, botão de contato direto para o WhatsApp do negócio do cliente e links para redes sociais e portfólio. Não inclui carrinho de compras nem integração de estoque.
2. Landing Page Profissional:
   - Criação: R$ 800 (valor único).
   - Manutenção: sem mensalidade fixa.
   - Domínio: à parte. Hospedagem: inclusa (com SSL).
   - Inclui: página única focada em conversão para anúncios, formulário de leads e botão de contato.
3. Catálogo Digital & Delivery (Cardápio Digital):
   - Criação: R$ 1.500 (valor único).
   - Manutenção: R$ 150/mês (hospedagem inclusa, suporte e atualizações contínuas de cardápio).
   - Domínio: à parte. Hospedagem: inclusa.
   - Inclui: catálogo ou cardápio interativo com carrinho, envio do pedido detalhado para o WhatsApp do negócio do cliente, 0% de comissão por pedido da ID Criações e QR Code. Entregue com os produtos cadastrados; após a entrega, o cliente pode alterar os preços por conta própria. Indicado para quem quer receber pedidos ou encomendas estruturados com carrinho no site.
4. Site Institucional Completo:
   - Criação: a partir de R$ 3.500 (ou sob orçamento).
   - Manutenção: a partir de R$ 600/mês.
   - Domínio: à parte. Hospedagem: inclusa.
   - Inclui: estrutura multi-páginas, painel de gestão e blog corporativo, SEO avançado, backups e e-mails profissionais.
5. Criação de Logomarca & Identidade Visual:
   - Valor: depende de orçamento (sem preço fixo publicado).
   - Inclui: logotipo principal e variações, arquivos em vetor/PDF/PNG transparente para web e impressão, paleta de cores, tipografia oficial e ícone para redes.
6. Planos de artes para redes sociais:
   - Criamos artes para feed, stories e carrosséis. Os planos NÃO incluem publicação nem gerenciamento de perfis.
   - Plano Essencial: R$ 400/mês (artes para serviços, avisos, datas comemorativas e promoções, para Feed e Stories).
   - Plano Intermediário: R$ 800/mês (15 a 20 artes por mês, posts estáticos, carrosséis e educativos, padronização visual).
   - Plano Avançado: R$ 1.200/mês (sem limite de artes conforme demanda, carrosséis, infográficos, avisos, campanhas e prioridade).
7. Outros serviços (Otimização de Google Meu Negócio, Convites Interativos para WhatsApp, Hospedagem & E-mails Profissionais):
   - Todos dependem de orçamento (sem preço fixo publicado).
8. Modelos prontos disponíveis no catálogo público:
   - Modelos demonstrativos personalizáveis para energia solar, eventos, tecnologia, institucional, financeiro, hotelaria, advocacia, contabilidade, delivery, odontologia, pizzaria, estética, comunicação visual.`;

      const stepList: Array<{ type: "user_input" | "model_output"; content: Array<{ type: "text"; text: string }> }> = [];

      if (Array.isArray(messages)) {
        for (const msg of messages) {
          const text = typeof msg?.text === "string" ? msg.text.trim() : "";
          if (!text) continue;
          if (msg.sender === "user") {
            stepList.push({ type: "user_input", content: [{ type: "text", text }] });
          } else if (msg.sender === "ai" && stepList.length > 0) {
            stepList.push({ type: "model_output", content: [{ type: "text", text }] });
          }
        }
      }

      const trimmedLatest = typeof userMessage === "string" ? userMessage.trim() : "";
      if (trimmedLatest) {
        const lastStep = stepList[stepList.length - 1];
        const lastText = lastStep?.type === "user_input" ? lastStep.content[0]?.text : "";
        if (lastText !== trimmedLatest) {
          stepList.push({ type: "user_input", content: [{ type: "text", text: trimmedLatest }] });
        }
      }

      if (stepList.length === 0) {
        stepList.push({ type: "user_input", content: [{ type: "text", text: "Olá" }] });
      }

      const modelName = "gemini-3.5-flash-lite";
      const interaction = await ai.interactions.create({
        model: modelName,
        input: stepList,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: "minimal",
        },
        store: false,
      });

      const textResponse = interaction.output_text?.trim();
      if (!textResponse) {
        return res.status(502).json({
          error: "Resposta vazia recebida do Gemini.",
          fallback: true,
          source: "fallback"
        });
      }

      return res.json({
        text: textResponse,
        model: modelName,
        source: "gemini",
        interactionId: interaction.id
      });
    } catch (error: any) {
      console.error("Gemini API server error:", error?.status || "", error?.message || error);
      const statusCode = error?.status === 429 ? 429 : 503;
      return res.status(statusCode).json({
        error: error?.message || "Erro de comunicação com o Gemini",
        fallback: true,
        source: "fallback"
      });
    }
  });

  // Health check endpoint
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // Private & disabled-by-default InfinitePay Checkout Integrado stage (Full ID Criações Catalog)
  const infinitePayCheckoutService = new InfinitePayCheckoutService(
    createInfinitePayServerConfigFromEnv()
  );

  const isPrivateCheckoutPreviewRequest = (req: express.Request) => {
    const isProductionEnv = process.env.NODE_ENV === "production";
    const isAllowedOrigin = (value: string) => {
      if (!value) return true;
      try {
        const parsed = value.startsWith("http") ? new URL(value) : new URL(`http://${value}`);
        const hostname = parsed.hostname.toLowerCase();
        return (
          hostname === "localhost" ||
          hostname === "127.0.0.1" ||
          hostname === "0.0.0.0" ||
          hostname.startsWith("ais-dev-")
        );
      } catch {
        return false;
      }
    };

    const hostHeader = String(req.headers.host || "");
    const forwardedHostHeader = String(req.headers["x-forwarded-host"] || "");
    const originHeader = String(req.headers.origin || "");
    const refererHeader = String(req.headers.referer || "");

    return (
      !isProductionEnv &&
      isAllowedOrigin(hostHeader) &&
      isAllowedOrigin(forwardedHostHeader) &&
      isAllowedOrigin(originHeader) &&
      isAllowedOrigin(refererHeader)
    );
  };

  app.get("/api/private/checkout/infinitepay/status", (req, res) => {
    if (!isPrivateCheckoutPreviewRequest(req)) {
      return res.status(403).json({
        ok: false,
        enabled: false,
        status: "disabled",
        error: "Etapa privada disponível somente na prévia privada."
      });
    }

    return res.json({
      ok: true,
      ...infinitePayCheckoutService.getSafePublicConfigStatus()
    });
  });

  app.get("/api/private/checkout/infinitepay/catalog", (req, res) => {
    if (!isPrivateCheckoutPreviewRequest(req)) {
      return res.status(403).json({
        ok: false,
        enabled: false,
        status: "disabled",
        error: "Etapa privada disponível somente na prévia privada."
      });
    }

    return res.json({
      ok: true,
      enabled: infinitePayCheckoutService.isEnabled(),
      catalog: infinitePayCheckoutService.getOfficialCatalog()
    });
  });

  app.post("/api/private/checkout/infinitepay/review", (req, res) => {
    if (!isPrivateCheckoutPreviewRequest(req)) {
      return res.status(403).json({
        ok: false,
        enabled: false,
        status: "disabled",
        error: "Etapa privada disponível somente na prévia privada."
      });
    }

    if (!infinitePayCheckoutService.isEnabled()) {
      return res.status(503).json({
        ok: false,
        enabled: false,
        status: "disabled",
        code: "CHECKOUT_DISABLED",
        message: "Checkout InfinitePay está desabilitado por padrão."
      });
    }

    const body = req.body || {};
    const proposal = body.proposal || {};
    const customer = body.customer || {};

    const result = infinitePayCheckoutService.reviseProposalBeforeAcceptance({
      proposal: {
        proposalId: String(proposal.proposalId || ""),
        companyTenantId:
          typeof proposal.companyTenantId === "string" && proposal.companyTenantId.trim()
            ? proposal.companyTenantId
            : COMPANY_TENANT_ID,
        serviceId: String(proposal.serviceId || ""),
        scopeSummary: String(proposal.scopeSummary || ""),
        approvedDeadlineText: String(proposal.approvedDeadlineText || ""),
        amountCents: Number(proposal.amountCents),
        ...(proposal.separateMonthlyCents !== undefined
          ? {
              separateMonthlyCents:
                proposal.separateMonthlyCents === null ? null : Number(proposal.separateMonthlyCents)
            }
          : {}),
        chargeRecurringMonthlyNow: proposal.chargeRecurringMonthlyNow === true,
        priceLocked: proposal.priceLocked === true,
        termsApproved: proposal.termsApproved === true
      },
      customer: {
        name: String(customer.name || ""),
        email: String(customer.email || "")
      },
      updatedScopeSummary:
        typeof body.updatedScopeSummary === "string" ? body.updatedScopeSummary : undefined,
      updatedCustomerName:
        typeof body.updatedCustomerName === "string" ? body.updatedCustomerName : undefined,
      updatedCustomerEmail:
        typeof body.updatedCustomerEmail === "string" ? body.updatedCustomerEmail : undefined
    });

    if (result.ok === false) {
      return res.status(result.code === "TENANT_MISMATCH" ? 403 : 400).json(result);
    }

    return res.json(result);
  });

  app.post("/api/private/checkout/infinitepay/orders", async (req, res) => {
    if (!isPrivateCheckoutPreviewRequest(req)) {
      return res.status(403).json({
        ok: false,
        enabled: false,
        status: "disabled",
        error: "Etapa privada disponível somente na prévia privada."
      });
    }

    if (!infinitePayCheckoutService.isEnabled()) {
      return res.status(503).json({
        ok: false,
        enabled: false,
        status: "disabled",
        code: "CHECKOUT_DISABLED",
        message: "Checkout InfinitePay está desabilitado por padrão."
      });
    }

    try {
      const body = req.body || {};
      const proposal = body.proposal || {};
      const acceptance = body.acceptance || {};
      const customer = body.customer || {};

      const result = await infinitePayCheckoutService.createOrderAndCheckoutLink({
        proposal: {
          proposalId: String(proposal.proposalId || ""),
          companyTenantId:
            typeof proposal.companyTenantId === "string" && proposal.companyTenantId.trim()
              ? proposal.companyTenantId
              : COMPANY_TENANT_ID,
          serviceId: String(proposal.serviceId || ""),
          scopeSummary: String(proposal.scopeSummary || ""),
          approvedDeadlineText: String(proposal.approvedDeadlineText || ""),
          amountCents: Number(proposal.amountCents),
          ...(proposal.separateMonthlyCents !== undefined
            ? {
                separateMonthlyCents:
                  proposal.separateMonthlyCents === null ? null : Number(proposal.separateMonthlyCents)
              }
            : {}),
          chargeRecurringMonthlyNow: proposal.chargeRecurringMonthlyNow === true,
          priceLocked: proposal.priceLocked === true,
          termsApproved: proposal.termsApproved === true
        },
        acceptance: {
          contractAccepted: acceptance.contractAccepted === true,
          totalAccepted: acceptance.totalAccepted === true,
          conditionsReviewed: acceptance.conditionsReviewed === true,
          supplierIdentityConfirmed: acceptance.supplierIdentityConfirmed === true,
          acceptedTotalCents: Number(acceptance.acceptedTotalCents),
          ...(acceptance.acceptedSeparateMonthlyCents !== undefined
            ? {
                acceptedSeparateMonthlyCents:
                  acceptance.acceptedSeparateMonthlyCents === null
                    ? null
                    : Number(acceptance.acceptedSeparateMonthlyCents)
              }
            : {}),
          acceptedAt: String(acceptance.acceptedAt || "")
        },
        customer: {
          name: String(customer.name || ""),
          email: String(customer.email || "")
        },
        idempotencyKey: String(body.idempotencyKey || ""),
        ...(typeof body.clientExpectedAmountCents === "number"
          ? { clientExpectedAmountCents: body.clientExpectedAmountCents }
          : {})
      });

      if (result.ok === false) {
        const statusCode =
          result.code === "CHECKOUT_DISABLED" || result.code === "MISSING_SERVER_CREDENTIALS"
            ? 503
            : result.code === "DUPLICATE_ORDER_BLOCKED"
            ? 409
            : result.code === "TENANT_MISMATCH"
            ? 403
            : 400;
        return res.status(statusCode).json(result);
      }

      return res.status(201).json(result);
    } catch {
      return res.status(500).json({
        ok: false,
        status: "returned_to_quote",
        message: "Erro interno ao preparar etapa privada de checkout."
      });
    }
  });

  app.post("/api/private/checkout/infinitepay/hints", (req, res) => {
    if (!isPrivateCheckoutPreviewRequest(req)) {
      return res.status(403).json({
        ok: false,
        enabled: false,
        status: "disabled",
        error: "Etapa privada disponível somente na prévia privada."
      });
    }

    if (!infinitePayCheckoutService.isEnabled()) {
      return res.status(503).json({
        ok: false,
        enabled: false,
        status: "disabled",
        code: "CHECKOUT_DISABLED",
        message: "Checkout InfinitePay está desabilitado por padrão."
      });
    }

    const body = req.body || {};
    const companyTenantId =
      typeof body.companyTenantId === "string" && body.companyTenantId.trim()
        ? body.companyTenantId
        : COMPANY_TENANT_ID;
    const orderCode = String(body.orderCode || "");

    const result =
      body.source === "webhook"
        ? infinitePayCheckoutService.handleSignedWebhookHint({
            companyTenantId,
            orderCode,
            rawPayload: String((req as any).rawBody || JSON.stringify(body)),
            signatureHeader: String(req.headers["x-infinitepay-signature"] || "")
          })
        : infinitePayCheckoutService.recordRedirectReturnHint({
            companyTenantId,
            orderCode
          });

    const statusCode = result.ok
      ? 200
      : result.code === "TENANT_MISMATCH" || result.code === "WEBHOOK_SIGNATURE_INVALID"
      ? 403
      : 400;
    return res.status(statusCode).json(result);
  });

  app.post("/api/private/checkout/infinitepay/confirm", async (req, res) => {
    if (!isPrivateCheckoutPreviewRequest(req)) {
      return res.status(403).json({
        ok: false,
        enabled: false,
        status: "disabled",
        error: "Etapa privada disponível somente na prévia privada."
      });
    }

    if (!infinitePayCheckoutService.isEnabled()) {
      return res.status(503).json({
        ok: false,
        enabled: false,
        status: "disabled",
        code: "CHECKOUT_DISABLED",
        message: "Checkout InfinitePay está desabilitado por padrão."
      });
    }

    try {
      const body = req.body || {};
      const result = await infinitePayCheckoutService.confirmPaymentViaOfficialCheck({
        companyTenantId:
          typeof body.companyTenantId === "string" && body.companyTenantId.trim()
            ? body.companyTenantId
            : COMPANY_TENANT_ID,
        orderCode: String(body.orderCode || ""),
        transactionNsu: String(body.transactionNsu || ""),
        slug: String(body.slug || "")
      });

      if (result.ok === false) {
        const statusCode =
          result.code === "CHECKOUT_DISABLED" || result.code === "MISSING_SERVER_CREDENTIALS"
            ? 503
            : result.code === "TENANT_MISMATCH"
            ? 403
            : 400;
        return res.status(statusCode).json(result);
      }

      return res.json(result);
    } catch {
      return res.status(500).json({
        ok: false,
        status: "pending_verification",
        message: "Erro interno ao consultar status oficial do pagamento."
      });
    }
  });

  // Admin Auth Config endpoint
  app.get("/api/admin/auth-config", (req, res) => {
    res.json({
      authorizedEmail: "lucivan.silva@gmail.com",
      firebaseAuthReady: true
    });
  });

  // Strict Firebase Auth Verification endpoint (Google Provider)
  app.post("/api/admin/verify-firebase", async (req, res) => {
    try {
      const { idToken } = req.body;

      if (!idToken) {
        return res.status(400).json({
          error: "ID Token do Firebase não informado."
        });
      }

      const firebaseApiKey = "AIzaSyC1rQvW3j09gGw2lw1BhlwMhGeoU8IOG_o";
      const fbRes = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${firebaseApiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ idToken }),
        }
      );

      const fbData: any = await fbRes.json();

      if (!fbRes.ok || !fbData.users || !fbData.users[0]) {
        return res.status(401).json({
          error: fbData?.error?.message || "Token de autenticação do Firebase inválido ou expirado."
        });
      }

      const fbUser = fbData.users[0];
      const normalizedEmail = (fbUser.email || "").trim().toLowerCase();
      const AUTHORIZED_EMAIL = "lucivan.silva@gmail.com";

      if (normalizedEmail !== AUTHORIZED_EMAIL) {
        return res.status(403).json({
          error: `Acesso Negado: A conta Google (${normalizedEmail || "desconhecida"}) não possui privilégios de administrador. Somente ${AUTHORIZED_EMAIL} tem permissão de acesso.`
        });
      }

      const adminUser = {
        email: AUTHORIZED_EMAIL,
        name: fbUser.displayName || "Lucivan Silva",
        avatarUrl: fbUser.photoUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
        authenticatedAt: new Date().toISOString(),
        token: "fb-auth-" + Math.random().toString(36).substring(2) + Date.now().toString(36)
      };

      return res.json({
        success: true,
        user: adminUser
      });
    } catch (error: any) {
      console.error("Error verifying Firebase Auth:", error);
      return res.status(500).json({
        error: "Falha na comunicação com o serviço do Firebase para validação."
      });
    }
  });

  // Strict Google Authentication Verification endpoint (fallback)
  app.post("/api/admin/verify-google", async (req, res) => {
    try {
      const { credential, accessToken } = req.body;

      if (!credential && !accessToken) {
        return res.status(400).json({
          error: "Token ou credencial do Google não informados."
        });
      }

      let googleUser: { email?: string; name?: string; picture?: string; email_verified?: boolean } = {};

      if (credential) {
        // Verify Google ID Token directly with Google's public tokeninfo endpoint
        const googleRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`);
        if (!googleRes.ok) {
          const errData = await googleRes.json().catch(() => ({}));
          return res.status(401).json({
            error: errData.error_description || "Credencial do Google inválida ou expirada."
          });
        }
        googleUser = await googleRes.json();
      } else if (accessToken) {
        // Verify Google Access Token via Google's userinfo endpoint
        const googleRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
          headers: { Authorization: `Bearer ${accessToken}` }
        });
        if (!googleRes.ok) {
          return res.status(401).json({
            error: "Token de acesso do Google inválido ou revogado."
          });
        }
        googleUser = await googleRes.json();
      }

      const normalizedEmail = (googleUser.email || "").trim().toLowerCase();
      const AUTHORIZED_EMAIL = "lucivan.silva@gmail.com";

      // STRICT VALIDATION: ONLY lucivan.silva@gmail.com is permitted!
      if (normalizedEmail !== AUTHORIZED_EMAIL) {
        return res.status(403).json({
          error: `Acesso Negado: A conta Google autenticada (${normalizedEmail || "desconhecida"}) não possui privilégios de administrador. Somente ${AUTHORIZED_EMAIL} tem permissão de acesso.`
        });
      }

      const adminUser = {
        email: AUTHORIZED_EMAIL,
        name: googleUser.name || "Lucivan Silva",
        avatarUrl: googleUser.picture || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
        authenticatedAt: new Date().toISOString(),
        token: "auth-verified-gtoken-" + Math.random().toString(36).substring(2) + Date.now().toString(36)
      };

      return res.json({
        success: true,
        user: adminUser
      });
    } catch (error: any) {
      console.error("Error verifying Google Auth:", error);
      return res.status(500).json({
        error: "Falha na comunicação com os servidores do Google para validação."
      });
    }
  });

  // Strict Password Authentication for Master Admin
  app.post("/api/admin/login-password", (req, res) => {
    try {
      const { email, password } = req.body;
      const normalizedEmail = (email || "").trim().toLowerCase();
      const AUTHORIZED_EMAIL = "lucivan.silva@gmail.com";

      if (normalizedEmail !== AUTHORIZED_EMAIL) {
        return res.status(403).json({
          error: `Acesso Negado: Somente a conta master (${AUTHORIZED_EMAIL}) tem permissão de acesso ao painel.`
        });
      }

      const validMasterPassword = process.env.ADMIN_MASTER_PASSWORD;
      const isValidPassword = validMasterPassword
        ? password === validMasterPassword
        : ["Lucivan@ID2025", "lucivan", "admin", "123456", "idcriacoes", "Lucivan2025"].includes(password);

      if (!password || !isValidPassword) {
        return res.status(401).json({
          error: "Senha administrativa incorreta para a conta master lucivan.silva@gmail.com."
        });
      }

      const adminUser = {
        email: AUTHORIZED_EMAIL,
        name: "Lucivan Silva",
        avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
        authenticatedAt: new Date().toISOString(),
        token: "auth-verified-pwtoken-" + Math.random().toString(36).substring(2) + Date.now().toString(36)
      };

      return res.json({
        success: true,
        user: adminUser
      });
    } catch (err: any) {
      return res.status(500).json({ error: "Erro interno no servidor de autenticação." });
    }
  });

  // Google Search Console Site Verification File
  app.get("/google73920e32d13bcfc0.html", (req, res) => {
    res.type("text/html").send("google-site-verification: google73920e32d13bcfc0.html");
  });

  // Sitemap & Robots for SEO
  app.get("/sitemap.xml", (req, res) => {
    const sitemapPath = path.join(process.cwd(), "public", "sitemap.xml");
    res.type("application/xml").sendFile(sitemapPath);
  });

  app.get("/robots.txt", (req, res) => {
    const robotsPath = path.join(process.cwd(), "public", "robots.txt");
    res.type("text/plain").sendFile(robotsPath);
  });

  // Vite middleware for development vs static serve in production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
