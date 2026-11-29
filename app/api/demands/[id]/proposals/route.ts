import { withRole } from "@/app/api/_lib/withAuth";
import { proposalService } from "@/lib/repositories";
import { ApiResponse } from "@/lib/api-response";

/**
 * GET /api/demands/[id]/proposals
 * Lista propostas recebidas por uma demanda especifica da empresa autenticada.
 */
export const GET = withRole<{ id: string }>(["CONTRATANTE"], async (_req, { session, params }) => {
  try {
    const proposals = await proposalService.listByDemand(params.id, session.userId);
    return ApiResponse.ok({ proposals });
  } catch (err) {
    return ApiResponse.error(err);
  }
});
