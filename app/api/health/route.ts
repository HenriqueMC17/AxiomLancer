import { NextResponse } from "next/server";

/**
 * Health check endpoint — verifica se as variaveis de ambiente criticas estao presentes.
 * Usado para diagnostico rapido de AUTH_CONFIG_ERROR em desenvolvimento.
 * GET /api/health
 */
export async function GET() {
  const checks = {
    JWT_SECRET: !!process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 32,
    ADMIN_EMAIL: !!process.env.ADMIN_EMAIL,
    ADMIN_PASSWORD: !!process.env.ADMIN_PASSWORD,
    ADMIN_USER_ID: !!process.env.ADMIN_USER_ID,
  };

  const allOk = Object.values(checks).every(Boolean);

  return NextResponse.json(
    {
      status: allOk ? "ok" : "degraded",
      checks,
      env: process.env.NODE_ENV,
      timestamp: new Date().toISOString(),
    },
    { status: allOk ? 200 : 503 }
  );
}
