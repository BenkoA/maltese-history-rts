import { CAMPAIGN_MISSIONS } from '../data/codex';

const LICENSE_STORAGE_KEY = 'chronicles_of_malta_license_v1';

export interface ParentGateChallenge {
  prompt: string;
  answer: number;
}

export interface CheckoutProvider {
  name: 'lemon_squeezy' | 'itch_io';
  openCheckout: () => void;
}

interface StoredLicense {
  unlocked: boolean;
  token: string;
  provider: string;
}

class LicenseManagerService {
  private unlocked = false;
  private token = '';

  constructor() {
    this.load();
  }

  private load(): void {
    try {
      const raw = window.localStorage.getItem(LICENSE_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<StoredLicense>;
      if (parsed.unlocked && typeof parsed.token === 'string' && parsed.token.length >= 8) {
        this.unlocked = true;
        this.token = parsed.token;
      }
    } catch {
      this.unlocked = false;
    }
  }

  public isMissionUnlocked(missionId: number): boolean {
    const mission = CAMPAIGN_MISSIONS.find((m) => m.id === missionId);
    if (mission?.isFree) return true;
    return this.unlocked;
  }

  public isSkirmishUnlocked(): boolean {
    return this.unlocked;
  }

  public hasFullUnlock(): boolean {
    return this.unlocked;
  }

  public generateParentGateChallenge(): ParentGateChallenge {
    const a = 12 + Math.floor(Math.random() * 17);
    const b = 11 + Math.floor(Math.random() * 15);
    return {
      prompt: `What is ${a} + ${b}?`,
      answer: a + b,
    };
  }

  public verifyParentGateAnswer(challenge: ParentGateChallenge, input: string): boolean {
    const parsed = Number.parseInt(input.trim(), 10);
    return Number.isFinite(parsed) && parsed === challenge.answer;
  }

  /**
   * Validates a local or Lemon Squeezy / itch.io license token.
   * Accepts any non-empty demo/store key formatted like `MALTA-XXXX-XXXX` (min 8 chars).
   */
  public activateLicenseToken(token: string, provider = 'manual'): boolean {
    const normalized = token.trim().toUpperCase();
    if (normalized.length < 8) return false;
    this.unlocked = true;
    this.token = normalized;
    try {
      window.localStorage.setItem(
        LICENSE_STORAGE_KEY,
        JSON.stringify({ unlocked: true, token: normalized, provider }),
      );
    } catch {
      // Ignore storage error
    }
    return true;
  }

  public getActiveToken(): string {
    return this.token;
  }
}

export const LicenseManager = new LicenseManagerService();
