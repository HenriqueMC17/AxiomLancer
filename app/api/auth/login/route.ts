import { NextResponse } from "next/server";
import crypto from "crypto";
import { AuthService } from "@/lib/auth";
import { verifyPassword } from "@/lib/password";
import { userRegistry } from "@/lib/user-registry";
import { loginSchema } from "@/core/domain/schemas";
import { checkRateLimit, resetRateLimit } from "@/app/api/_lib/rateLimiter";
import { logger } from "@/lib/logger";
import { ApiResponse } from "@/lib/api-response";
import { AppError, AuthenticationError } from "@/core/errors/app-error";

function getAdminSeedConfig() {
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword) {
    return null;
  }

  return {
    adminEmail,
    adminPassword,
    adminName: process.env.ADMIN_NAME || "Administrador",
    adminId: process.env.ADMIN_USER_ID || "usr_7keys_001",
  };
}

function timingSafeCheck(input: string, target: string): boolean {
  const hashInput = crypto.createHash("sha256").update(input).digest();
  const hashTarget = crypto.createHash("sha256").update(target).digest();
  return crypto.timingSafeEqual(hashInput, hashTarget);
}

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown";

  const rateLimit = checkRateLimit(ip);
  if (!rateLimit.allowed) {
    logger.warn("AUTH_RATE_LIMITED", { ip, retryAfterSeconds: rateLimit.retryAfterSeconds });
    return NextResponse.json(
      {
        error: "RATE_LIMIT_EXCEEDED",
        message: `Muitas tentativas de login. Tente novamente em ${Math.ceil((rateLimit.retryAfterSeconds ?? 60) / 60)} minuto(s).`,
        context: { retry_after_seconds: rateLimit.retryAfterSeconds, limit: 5 },
        timestamp: new Date().toISOString(),
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateLimit.retryAfterSeconds),
          "X-RateLimit-Limit": "5",
          "X-RateLimit-Remaining": "0",
        },
      }
    );
  }

  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return ApiResponse.error(parsed.error);
    }

    const { email, password } = parsed.data;
    const normalizedEmail = email.trim().toLowerCase();

    // 1. Verificar usuarios cadastrados no registry (/register)
    const registeredUser = await userRegistry.findAuthByEmail(normalizedEmail);
    if (registeredUser) {
      const passwordOk = await verifyPassword(password, registeredUser.password_hash);
      if (!passwordOk) {
        logger.warn("AUTH_FAILED", { ip, email: normalizedEmail });
        return ApiResponse.error(new AuthenticationError("Credenciais invalidas."));
      }

      resetRateLimit(ip);
      logger.info("AUTH_SUCCESS", {
        userId: registeredUser.id,
        email: registeredUser.email,
        role: registeredUser.role,
      });

      const token = await AuthService.createToken({
        userId: registeredUser.id,
        email: registeredUser.email,
        name: registeredUser.name,
        plan: "core",
        role: registeredUser.role,
        companyName: registeredUser.company_name,
      });

      const redirect =
        registeredUser.role === "CONTRATANTE" ? "/dashboard/empresa" : "/dashboard/freelancer";

      const response = ApiResponse.ok({
        ok: true,
        user: {
          id: registeredUser.id,
          name: registeredUser.name,
          email: registeredUser.email,
          role: registeredUser.role,
          company_name: registeredUser.company_name,
        },
        redirect,
      });
      response.cookies.set("axiom_session", token, AuthService.getCookieOptions());
      return response;
    }

    // 2. Verificar seed administrativo via variaveis de ambiente (Zero Secrets Policy)
    const adminConfig = getAdminSeedConfig();
    if (!adminConfig) {
      logger.error("AUTH_MISCONFIGURED", {
        reason: "ADMIN_EMAIL e ADMIN_PASSWORD ausentes e usuario nao encontrado no registry.",
      });
      throw new AppError(
        "AUTH_CONFIG_ERROR",
        "Configuracao de credenciais administrativas ausente no ambiente do servidor.",
        500,
        {
          expected: "Variaveis de ambiente ADMIN_EMAIL e ADMIN_PASSWORD configuradas.",
          suggestion: "Configure .env.local ou crie uma nova conta em /register.",
        }
      );
    }

    const emailMatches = timingSafeCheck(normalizedEmail, adminConfig.adminEmail.toLowerCase());
    const passwordMatches = timingSafeCheck(password, adminConfig.adminPassword);

    if (!emailMatches || !passwordMatches) {
      logger.warn("AUTH_FAILED", { ip, email: normalizedEmail });
      return ApiResponse.error(new AuthenticationError("Credenciais invalidas."));
    }

    resetRateLimit(ip);
    logger.info("AUTH_SUCCESS", {
      userId: adminConfig.adminId,
      email: adminConfig.adminEmail,
      role: "FREELANCER",
    });

    const token = await AuthService.createToken({
      userId: adminConfig.adminId,
      email: adminConfig.adminEmail,
      name: adminConfig.adminName,
      plan: "core",
      role: "FREELANCER",
    });

    const response = ApiResponse.ok({
      ok: true,
      user: {
        id: adminConfig.adminId,
        name: adminConfig.adminName,
        email: adminConfig.adminEmail,
        role: "FREELANCER",
      },
      redirect: "/dashboard/freelancer",
    });
    response.cookies.set("axiom_session", token, AuthService.getCookieOptions());
    return response;
  } catch (err) {
    return ApiResponse.error(err);
  }
}
