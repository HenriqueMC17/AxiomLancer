import { Demand, DemandStatus } from "@/core/domain/types";

/**
 * Port para o repositorio de Demandas publicadas por Empresas Contratantes.
 */
export interface IDemandRepository {
  listOpen(): Promise<Demand[]>;
  listByCompany(companyId: string): Promise<Demand[]>;
  findById(id: string): Promise<Demand | null>;
  create(demand: Demand): Promise<Demand>;
  update(id: string, companyId: string, data: Partial<Demand>): Promise<Demand | null>;
  updateStatus(id: string, status: DemandStatus): Promise<boolean>;
  delete(id: string, companyId: string): Promise<boolean>;
}
