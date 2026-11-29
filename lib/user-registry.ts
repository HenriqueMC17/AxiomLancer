/**
 * Global singleton do repositório de usuários (in-memory).
 * Garante que a mesma instância de Map<id, AuthUserRecord> seja compartilhada
 * entre todos os route handlers dentro do mesmo processo Node.js.
 *
 * Zero Secrets Policy: nunca expõe password_hash fora do AuthService.
 */
import { InMemoryUserRepository } from "@/infrastructure/repositories/in-memory/in-memory-user.repository";

// Singleton via globalThis para sobreviver ao HMR do Next.js em desenvolvimento
declare global {
  // eslint-disable-next-line no-var
  var __userRegistry: InMemoryUserRepository | undefined;
}

export const userRegistry: InMemoryUserRepository =
  globalThis.__userRegistry ?? (globalThis.__userRegistry = new InMemoryUserRepository());
