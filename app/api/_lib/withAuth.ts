import { NextResponse } from "next/server";
import { AuthService, SessionPayload } from "@/lib/auth";
import { ForbiddenError } from "@/core/errors/app-error";
import { ApiResponse } from "@/lib/api-response";

export type AuthedContext<TParams = Record<string, any>> = {
  session: SessionPayload;
  params: TParams;
};

/**
 * HOF de autenticação — verifica o cookie axiom_session via AuthService.
 * Aplica Zero Trust: rejeita tokens inválidos/inexistentes (HTTP 401).
 * O campo `session.role` é extraído do JWT e nunca do corpo da request (BOLA/IDOR safe).
 */
export function withAuth<TParams extends Record<string, any> = Record<string, any>>(
  handler: (req: Request, ctx: AuthedContext<TParams>) => Promise<Response>
): (req: Request, routeCtx: { params: Promise<TParams> }) => Promise<Response> {
  return async (req: Request, routeCtx: { params: Promise<TParams> }): Promise<Response> => {
    const cookieHeader = req.headers.get("cookie") ?? "";
    const token = cookieHeader.match(/axiom_session=([^;]+)/)?.[1];

    if (!token) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    const session = await AuthService.verifyToken(token);
    if (!session) {
      return NextResponse.json({ error: "Sessão expirada ou inválida" }, { status: 401 });
    }

    let resolvedParams = {} as TParams;
    if (routeCtx?.params) {
      resolvedParams = (await Promise.resolve(routeCtx.params)) ?? ({} as TParams);
    }

    return handler(req, { session, params: resolvedParams });
  };
}

/**
 * Variante de withAuth com restrição de role.
 * Retorna 403 Forbidden se o role do JWT não estiver na lista permitida.
 *
 * @example
 * export const POST = withRole(["CONTRATANTE"], async (req, { session }) => { ... });
 */
export function withRole<TParams extends Record<string, any> = Record<string, any>>(
  allowedRoles: Array<"FREELANCER" | "CONTRATANTE">,
  handler: (req: Request, ctx: AuthedContext<TParams>) => Promise<Response>
): (req: Request, routeCtx: { params: Promise<TParams> }) => Promise<Response> {
  return withAuth<TParams>(async (req, ctx) => {
    if (!allowedRoles.includes(ctx.session.role as any)) {
      return ApiResponse.error(
        new ForbiddenError(
          `Acesso negado. Esta ação requer perfil: ${allowedRoles.join(" ou ")}.`
        )
      );
    }
    return handler(req, ctx);
  });
}