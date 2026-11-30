import {
  PASTIZZI_AURA_DURATION_MS,
  PASTIZZI_BATCH_PROVISIONS,
  STARTING_RESOURCES,
} from '../config/gameConfig';
import type { DifficultyMode, ResourceBag, ResourceCost, ResourceType } from '../types/game';

export class EconomySystem {
  private resources: ResourceBag;
  private pastizziBaked = 0;
  private auraRemainingMs = 0;

  constructor(difficulty: DifficultyMode, initialResources?: ResourceBag, pastizziBaked = 0) {
    this.resources = initialResources
      ? { ...initialResources }
      : { ...STARTING_RESOURCES[difficulty] };
    this.pastizziBaked = pastizziBaked;
  }

  public getResources(): ResourceBag {
    return { ...this.resources };
  }

  public add(type: ResourceType, amount: number): void {
    this.resources[type] = Math.max(0, Math.round(this.resources[type] + amount));
  }

  public canAfford(cost: ResourceCost): boolean {
    return (
      this.resources.limestone >= cost.limestone &&
      this.resources.provisions >= cost.provisions &&
      this.resources.timber >= cost.timber
    );
  }

  public spend(cost: ResourceCost): boolean {
    if (!this.canAfford(cost)) return false;
    this.resources.limestone -= cost.limestone;
    this.resources.provisions -= cost.provisions;
    this.resources.timber -= cost.timber;
    return true;
  }

  public bakePastizziBatch(): void {
    this.pastizziBaked += 1;
    this.resources.provisions += PASTIZZI_BATCH_PROVISIONS;
    this.auraRemainingMs = PASTIZZI_AURA_DURATION_MS;
  }

  public update(deltaMs: number): void {
    if (this.auraRemainingMs > 0) {
      this.auraRemainingMs = Math.max(0, this.auraRemainingMs - deltaMs);
    }
  }

  public isPastizziAuraActive(): boolean {
    return this.auraRemainingMs > 0;
  }

  public getPastizziBaked(): number {
    return this.pastizziBaked;
  }
}
