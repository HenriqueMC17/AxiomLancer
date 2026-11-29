import { z } from "zod";
import { withAuth } from "@/app/api/_lib/withAuth";
import { ApiResponse } from "@/lib/api-response";
import {
  contractRepo,
  demandRepo,
  escrowRepo,
  invoiceRepo,
  releaseMilestoneUseCase,
} from "@/lib/repositories";
import { userRegistry } from "@/lib/user-registry";
import { PixGatewayAdapter } from "@/infrastructure/pix/pix-gateway.adapter";
import { ForbiddenError, NotFoundError } from "@/core/errors/app-error";

const releaseQuerySchema = z.object({
  annualRevenueRbt12: z.number().nonnegative().optional(),
  simplesNacionalType: z.enum(["ANEXO_III", "ANEXO_V"]).optional(),
});

const pixGateway = new PixGatewayAdapter();

/**
 * POST /api/contracts/[id]/milestones/[milestoneId]/release
 * Libera marco contratual em custodia (Smart Escrow), aplica split tributario Simples Nacional (Fator R),
 * gera recibo/fatura liquidada com payload BACEN PIX e atualiza demanda vinculada.
 */
export const POST = withAuth<{ id: string; milestoneId: string }>(async (req, { session, params }) => {
  try {
    let body: unknown = {};
    try {
      body = await req.json();
    } catch {
      // Body vazio aceito para parametros fiscais padrao
    }

    const parsed = releaseQuerySchema.safeParse(body);
    if (!parsed.success) {
      return ApiResponse.error(parsed.error);
    }

    const contract = await contractRepo.findById(params.id, session.userId);
    if (!contract) {
      throw new NotFoundError("Contrato", params.id);
    }

    const milestone = await escrowRepo.findById(params.milestoneId);
    if (!milestone || milestone.contract_id !== params.id) {
      throw new NotFoundError("Milestone de Escrow", params.milestoneId);
    }

    // Zero Trust: contratos de marketplace (com company_id) so podem ser liberados pela Empresa Contratante
    if (contract.company_id) {
      if (session.role !== "CONTRATANTE" || contract.company_id !== session.userId) {
        throw new ForbiddenError(
          "Somente a Empresa Contratante responsavel pelo contrato pode liberar fundos em custodia."
        );
      }
    }

    const result = await releaseMilestoneUseCase.execute({
      contractId: params.id,
      milestoneId: params.milestoneId,
      userId: session.userId,
      annualRevenueRbt12: parsed.data.annualRevenueRbt12 ?? 180000.0,
      simplesNacionalType: parsed.data.simplesNacionalType ?? "ANEXO_III",
    });

    // Sincroniza faturamento real & ciclo contratual se for fluxo Marketplace (Empresa <-> Freelancer)
    let generatedInvoiceId: string | undefined;
    if (contract.company_id) {
      const freelancer = await userRegistry.findById(contract.user_id);
      const pixKey = freelancer?.pix_key || "pix@7keys.dev";
      const invoiceNumber = `FAT-ESC-${Date.now().toString().slice(-6)}`;

      const pixCharge = await pixGateway.generatePixCharge({
        amount: result.taxSplit.grossAmount,
        pixKey,
        merchantName: (freelancer?.name || contract.freelancer_name || "Axiom Freelancer").slice(0, 25),
        merchantCity: "Sao Paulo",
        txId: invoiceNumber.replace(/[^a-zA-Z0-9]/g, ""),
        description: milestone.title.slice(0, 60),
      });

      const createdInvoice = await invoiceRepo.create({
        id: `inv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        user_id: contract.user_id,
        client_id: contract.client_id,
        company_id: contract.company_id,
        contract_id: contract.id,
        client_name: contract.client_name,
        invoice_number: invoiceNumber,
        status: "PAID",
        due_date: new Date().toISOString(),
        gross_value: result.taxSplit.grossAmount,
        tax_rate: result.taxSplit.effectiveTaxRate,
        net_value: result.taxSplit.netDisbursed,
        tax_provisioned: result.taxSplit.virtualSafeRetention,
        billing_paused: false,
        pix_key: pixKey,
        pix_qr_code: pixCharge.copyAndPasteCode,
        created_at: new Date().toISOString(),
      });
      generatedInvoiceId = createdInvoice.id;

      // Se todos os marcos do contrato foram liberados, conclui contrato e demanda
      const contractMilestones = await escrowRepo.listByContract(contract.id);
      const allReleased = contractMilestones.every((m) => m.status === "RELEASED");
      if (allReleased) {
        await contractRepo.update(contract.id, contract.user_id, { status: "COMPLETED" });
        if (contract.demand_id) {
          await demandRepo.updateStatus(contract.demand_id, "COMPLETED");
        }
      }
    }

    return ApiResponse.ok({
      ok: true,
      success: true,
      milestone: result.milestone,
      taxSplit: result.taxSplit,
      outboxEventId: result.outboxEventId,
      invoiceId: generatedInvoiceId,
    });
  } catch (err) {
    return ApiResponse.error(err);
  }
});
