import { withRole } from "@/app/api/_lib/withAuth";
import { proposalService } from "@/lib/repositories";
import { ApiResponse } from "@/lib/api-response";

/**
 * POST /api/proposals/[id]/reject
 * Empresa recusa explicitamente uma proposta recebida.
 */
export const POST = withRole<{ id: string }>(["CONTRATANTE"], async (_req, { session, params }) => {
  try {
    const proposal = await proposalService.reject(params.id, session.userId);
    return ApiResponse.ok({ ok: true, success: true, proposal });
  } catch (err) {
    return ApiResponse.error(err);
  }
});
