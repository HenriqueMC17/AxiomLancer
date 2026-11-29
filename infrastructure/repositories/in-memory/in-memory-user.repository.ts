import { IUserRepository } from "@/core/domain/ports/repositories/user.repository.port";
import { AuthUserRecord, User, UserRole } from "@/core/domain/types";

export class InMemoryUserRepository implements IUserRepository {
  private users: Map<string, AuthUserRecord> = new Map();

  constructor(initial: AuthUserRecord[] = []) {
    initial.forEach((u) => this.users.set(u.id, { ...u }));
  }

  private toPublic(record: AuthUserRecord): User {
    const { password_hash: _, ...pub } = record;
    return pub;
  }

  public async findAuthByEmail(email: string): Promise<AuthUserRecord | null> {
    const norm = email.trim().toLowerCase();
    for (const user of this.users.values()) {
      if (user.email.toLowerCase() === norm) return { ...user };
    }
    return null;
  }

  public async findById(id: string): Promise<User | null> {
    const found = this.users.get(id);
    return found ? this.toPublic(found) : null;
  }

  public async findByEmail(email: string): Promise<User | null> {
    const auth = await this.findAuthByEmail(email);
    return auth ? this.toPublic(auth) : null;
  }

  public async create(input: {
    id?: string;
    email: string;
    name: string;
    password_hash: string;
    role: UserRole;
    company_name?: string;
    specialty?: string;
    pix_key?: string;
  }): Promise<User> {
    const record: AuthUserRecord = {
      id: input.id ?? `usr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      email: input.email.trim().toLowerCase(),
      name: input.name.trim(),
      password_hash: input.password_hash,
      role: input.role,
      company_name: input.company_name,
      specialty: input.specialty,
      pix_key: input.pix_key,
      billing_paused: false,
      current_score: 5.0,
      created_at: new Date().toISOString(),
    };
    this.users.set(record.id, record);
    return this.toPublic(record);
  }

  public async updateBillingPaused(userId: string, paused: boolean): Promise<boolean> {
    const user = this.users.get(userId);
    if (!user) return false;
    user.billing_paused = paused;
    user.updated_at = new Date().toISOString();
    return true;
  }

  public async updateScore(userId: string, score: number): Promise<void> {
    const user = this.users.get(userId);
    if (user) {
      user.current_score = score;
      user.updated_at = new Date().toISOString();
    }
  }
}
