export type Plan = {
  id: string;
  period: 'year' | 'month' | 'other';
  title: string;
  price: string;
  /** What a yearly plan comes to each month. */
  monthly: string | null;
  trial: { count: number; unit: string } | null;
};

/** Lucen+ belongs to the Apple Account on the phone, whoever is signed in to Lucen. */
export type Shop = {
  start(onChange: (premium: boolean) => void): void;
  /** Looks again, because a subscription can end or renew while the app is away. */
  check(): Promise<void>;
  /** Apple's signed record of the subscription, which the backend checks for itself. Null without Lucen+. */
  proof(): Promise<string | null>;
  plans(): Promise<Plan[]>;
  buy(id: string): Promise<'bought' | 'pending' | 'cancelled'>;
  restore(): Promise<boolean>;
};
