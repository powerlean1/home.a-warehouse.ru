export type SubscriptionPlan = 'free' | 'pro' | 'pro_plus'

export interface User {
  id: string
  name: string
  avatarUrl?: string
  plan: SubscriptionPlan
}

export const PLAN_LABELS: Record<SubscriptionPlan, string> = {
  free: 'Free',
  pro: 'Pro',
  pro_plus: 'Pro+',
}
