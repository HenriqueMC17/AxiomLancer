import { withRole } from "@/app/api/_lib/withAuth";
import { demandService } from "@/lib/repositories";
import { ApiResponse } from "@/lib/api-response";

/**
 * PUT /api/demands/[id]
 * Atualiza demanda existente (somente a Empresa proprietaria).
 */
export const PUT = withRole<{ id: string }>(["CONTRATANTE"], async (req, { session, params }) => {
  try {
    const body = await req.json();
    const demand = await demandService.update(params.id, session.userId, body);
    return ApiResponse.ok({ demand });
  } catch (err) {
    return ApiResponse.error(err);
  }
});

/**
 * DELETE /api/demands/[id]
 * Remove demanda (somente a Empresa proprietaria e se nao estiver em andamento).
 */
export const DELETE = withRole<{ id: string }>(["CONTRATANTE"], async (_req, { session, params }) => {
  try {
    await demandService.delete(params.id, session.userId);
    return ApiResponse.ok({ ok: true, success: true });
  } catch (err) {
    return ApiResponse.error(err);
  }
});
