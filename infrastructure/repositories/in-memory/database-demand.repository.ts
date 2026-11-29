import { IDemandRepository } from "@/core/domain/ports/repositories/demand.repository.port";
import { Demand, DemandStatus } from "@/core/domain/types";
import { Database } from "@/lib/db";

/**
 * Adaptador Hexagonal de IDemandRepository sobre o Database singleton (globalThis).
 * Garante compartilhamento consistente entre Route Handlers e sobrevida em HMR.
 */
export class DatabaseDemandRepository implements IDemandRepository {
  public async listOpen(): Promise<Demand[]> {
    const state = Database.getState();
    return state.demands
      .filter((d) => d.status === "OPEN")
      .map((d) => ({
        ...d,
        proposals_count: state.proposals.filter((p) => p.demand_id === d.id).length,
      }))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  public async listByCompany(companyId: string): Promise<Demand[]> {
    const state = Database.getState();
    return state.demands
      .filter((d) => d.company_id === companyId)
      .map((d) => ({
        ...d,
        proposals_count: state.proposals.filter((p) => p.demand_id === d.id).length,
      }))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  public async findById(id: string): Promise<Demand | null> {
    const state = Database.getState();
    const found = state.demands.find((d) => d.id === id);
    if (!found) return null;
    return {
      ...found,
      proposals_count: state.proposals.filter((p) => p.demand_id === found.id).length,
    };
  }

  public async create(demand: Demand): Promise<Demand> {
    Database.getState().demands.unshift({ ...demand });
    return { ...demand };
  }

  public async update(id: string, companyId: string, data: Partial<Demand>): Promise<Demand | null> {
    const demands = Database.getState().demands;
    const idx = demands.findIndex((d) => d.id === id && d.company_id === companyId);
    if (idx === -1) return null;
    demands[idx] = {
      ...demands[idx],
      ...data,
      updated_at: new Date().toISOString(),
    };
    return { ...demands[idx] };
  }

  public async updateStatus(id: string, status: DemandStatus): Promise<boolean> {
    const found = Database.getState().demands.find((d) => d.id === id);
    if (!found) return false;
    found.status = status;
    found.updated_at = new Date().toISOString();
    return true;
  }

  public async delete(id: string, companyId: string): Promise<boolean> {
    const demands = Database.getState().demands;
    const idx = demands.findIndex((d) => d.id === id && d.company_id === companyId);
    if (idx === -1) return false;
    demands.splice(idx, 1);
    return true;
  }
}
