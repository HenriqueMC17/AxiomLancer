import { AuthUserRecord, User, UserRole } from "@/core/domain/types";

/**
 * Port (interface) para o repositorio de Usuarios (Autenticacao e Identidade Multi-Perfil).
 * Segue Hexagonal Architecture & Zero Trust (nunca expoe password_hash em DTOs publicos).
 */
export interface IUserRepository {
  findAuthByEmail(email: string): Promise<AuthUserRecord | null>;
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  create(input: {
    id?: string;
    email: string;
    name: string;
    password_hash: string;
    role: UserRole;
    company_name?: string;
    specialty?: string;
    pix_key?: string;
  }): Promise<User>;
  updateBillingPaused(userId: string, paused: boolean): Promise<boolean>;
  updateScore(userId: string, score: number): Promise<void>;
}
