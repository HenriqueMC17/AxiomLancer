import { withRole } from "@/app/api/_lib/withAuth";
import { contractRepo, escrowRepo } from "@/lib/repositories";
import { ApiResponse } from "@/lib/api-response";
import { BusinessRuleViolationError, ForbiddenError, NotFoundError } from "@/core/errors/app-error";

/**
 * POST /api/milestones/[id]/approve
 * Empresa Contratante aprova a entrega submetida pelo freelancer, habilitando a liquidacao PIX.
 */
export const POST = withRole<{ id: string }>(["CONTRATANTE"], async (_req, { session, params }) => {
  try {
    const milestone = await escrowRepo.findById(params.id);
    if (!milestone) {
      throw new NotFoundError("Marco Smart Escrow", params.id);
    }

    const contract = await contractRepo.findByIdGlobal?.(milestone.contract_id);
    const isCompanyOwner =
      milestone.company_id === session.userId ||
      contract?.company_id === session.userId;

    if (!isCompanyOwner) {
      throw new ForbiddenError("Somente a Empresa Contratante responsavel pode aprovar esta entrega.");
    }

    if (milestone.status === "LOCKED") {
      throw new BusinessRuleViolationError(
        "DELIVERABLE_NOT_SUBMITTED",
        "O freelancer ainda nao submeteu o link do entregavel para aprovacao."
      );
    }

    if (milestone.status === "RELEASED") {
      throw new BusinessRuleViolationError(
        "MILESTONE_ALREADY_RELEASED",
        "Este marco contratual ja foi liquidado."
      );
    }

    const updated = await escrowRepo.update(milestone.id, {
      status: "APPROVED",
    });

    return ApiResponse.ok({ ok: true, success: true, milestone: updated });
  } catch (err) {
    return ApiResponse.error(err);
  }
});
