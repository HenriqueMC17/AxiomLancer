import { withRole } from "@/app/api/_lib/withAuth";
import { proposalService, resolveAuthenticatedUser } from "@/lib/repositories";
import { ApiResponse } from "@/lib/api-response";

/**
 * POST /api/proposals/[id]/accept
 * Empresa aceita uma proposta: recusa concorrentes, fecha demanda para execucao,
 * gera Contrato formal (PENDING_SIGNATURE) e cria Marco em Custodia Smart Escrow (LOCKED).
 */
export const POST = withRole<{ id: string }>(["CONTRATANTE"], async (_req, { session, params }) => {
  try {
    const user = await resolveAuthenticatedUser(session);
    const companyName = user.company_name || session.companyName || user.name;
    const result = await proposalService.accept(params.id, session.userId, companyName);

    return ApiResponse.ok({
      ok: true,
      success: true,
      ...result,
    });
  } catch (err) {
    return ApiResponse.error(err);
  }
});
