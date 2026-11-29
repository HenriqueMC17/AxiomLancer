import { withAuth } from "@/app/api/_lib/withAuth";
import { escrowRepo } from "@/lib/repositories";
import { ApiResponse } from "@/lib/api-response";

/**
 * GET /api/milestones
 * Lista todos os marcos Smart Escrow em que o usuario autenticado participa
 * (como FREELANCER executor ou CONTRATANTE custodiante). Zero Trust / BOLA-safe.
 */
export const GET = withAuth(async (_req, { session }) => {
  try {
    const milestones = await escrowRepo.listByParticipant(session.userId);
    return ApiResponse.ok({ milestones });
  } catch (err) {
    return ApiResponse.error(err);
  }
});
