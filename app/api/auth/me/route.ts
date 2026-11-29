import { withAuth } from "@/app/api/_lib/withAuth";
import { resolveAuthenticatedUser } from "@/lib/repositories";
import { ApiResponse } from "@/lib/api-response";

/**
 * GET /api/auth/me
 * Retorna exclusivamente os dados publicos do usuario autenticado via JWT HttpOnly.
 */
export const GET = withAuth(async (_req, { session }) => {
  try {
    const user = await resolveAuthenticatedUser(session);
    return ApiResponse.ok({
      ok: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        company_name: user.company_name,
        specialty: user.specialty,
        pix_key: user.pix_key,
        current_score: user.current_score,
      },
    });
  } catch (err) {
    return ApiResponse.error(err);
  }
});
