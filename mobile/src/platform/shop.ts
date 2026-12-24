import type { Profile } from '../api/cognito';

export type Plan = {
  id: string;
  period: 'year' | 'month' | 'other';
  title: string;
  price: string;
  /** What a yearly plan comes to each month. */
  monthly: string | null;
  trial: { count: number; unit: string } | null;
};

export type Shop = {
  start(onChange: (premium: boolean) => void): void;
  identify(p: Profile): Promise<boolean>;
  forget(): Promise<void>;
  plans(): Promise<Plan[]>;
  buy(id: string): Promise<'bought' | 'pending' | 'cancelled'>;
  restore(): Promise<boolean>;
};
