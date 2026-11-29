import { withRole } from "@/app/api/_lib/withAuth";
import { contractRepo, escrowRepo } from "@/lib/repositories";
import { submitDeliverableSchema } from "@/core/domain/schemas";
import { ApiResponse } from "@/lib/api-response";
import {
  BusinessRuleViolationError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/core/errors/app-error";

/**
 * POST /api/milestones/[id]/submit
 * Freelancer submete a URL do entregavel e notas tecnicas para validacao da empresa contratante.
 */
export const POST = withRole<{ id: string }>(["FREELANCER"], async (req, { session, params }) => {
  try {
    const body = await req.json();
    const parsed = submitDeliverableSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError("Dados do entregavel invalidos", parsed.error.flatten());
    }

    const milestone = await escrowRepo.findById(params.id);
    if (!milestone) {
      throw new NotFoundError("Marco Smart Escrow", params.id);
    }

    const contract = await contractRepo.findByIdGlobal?.(milestone.contract_id);
    const isOwner =
      milestone.freelancer_id === session.userId ||
      contract?.user_id === session.userId;

    if (!isOwner) {
      throw new ForbiddenError("Voce nao possui permissao para entregar este marco contratual.");
    }

    if (contract?.company_id && contract.status === "PENDING_SIGNATURE") {
      throw new BusinessRuleViolationError(
        "CONTRACT_PENDING_SIGNATURE",
        "Aguarde o Aceite Digital da Empresa Contratante no contrato antes de enviar entregaveis."
      );
    }

    if (milestone.status === "APPROVED" || milestone.status === "RELEASED") {
      throw new BusinessRuleViolationError(
        "MILESTONE_ALREADY_VALIDATED",
        `Este marco ja se encontra em status '${milestone.status}' e nao pode ser reenviado.`
      );
    }

    const updated = await escrowRepo.update(milestone.id, {
      status: "SUBMITTED",
      deliverable_url: parsed.data.deliverable_url.trim(),
      submitted_notes: parsed.data.submitted_notes?.trim(),
      submitted_at: new Date().toISOString(),
    });

    return ApiResponse.ok({ ok: true, success: true, milestone: updated });
  } catch (err) {
    return ApiResponse.error(err);
  }
});
