import { apiRequest } from '@/src/api/client';

export type SalesPayout = 'paid' | 'pending' | null;

export type SalesGym = {
  id: number;
  name: string;
  city: string | null;
  owner_name: string | null;
  phone: string | null;
  plan_name: string | null;
  end_date: string | null;
  license_bucket: string;
  subscription_status: string | null;
  first_payment: number;
  first_commission: number;
  monthly_commission: number;
  first_payout_status: SalesPayout;
  later_payout_status: SalesPayout;
  next_renewal: number | null;
  first_in_period?: number;
  later_in_period?: number;
  first_commission_in_period?: number;
  monthly_commission_in_period?: number;
  first_payout_in_period?: SalesPayout;
  later_payout_in_period?: SalesPayout;
};

export type SalesSummary = {
  gymCount: number;
  commissionPercent: number | null;
  monthlyCommissionPercent: number | null;
  firstPayment: number;
  laterPayment: number;
  firstCommission: number;
  monthlyCommission: number;
  commissionThisMonth: number;
  firstCommissionThisMonth: number;
  monthlyCommissionThisMonth: number;
  nextRenewal: number;
  periodFirstPayment: number | null;
  periodLaterPayment: number | null;
  periodFirstCommission: number | null;
  periodMonthlyCommission: number | null;
  counts: { trial: number; active: number; dueSoon: number; expired: number };
  gyms: SalesGym[];
};

export type SalesPlan = {
  id: number;
  name: string;
  duration: number;
  price: string;
};

export type SalesPayment = {
  id: number;
  date: string;
  amount: number;
  kind: 'signup' | 'renewal';
  percent: number | null;
  cut: number;
  payout_status: SalesPayout;
};

export type SalesPaymentHistory = {
  gym: { id: number; name: string; city: string | null; owner_name: string | null };
  payments: SalesPayment[];
};

export function fetchSalesSummary(
  token: string,
  query?: { preset?: string | null; from?: string | null; to?: string | null } | null,
) {
  const params = new URLSearchParams();
  if (query?.from && query?.to) {
    params.set('from', query.from);
    params.set('to', query.to);
  } else if (query?.preset && query.preset !== 'all_time') {
    params.set('preset', query.preset);
  }
  const qs = params.toString();
  return apiRequest<SalesSummary>(`/sales/summary${qs ? `?${qs}` : ''}`, { token });
}

export function fetchSalesPlans(token: string) {
  return apiRequest<{ plans: SalesPlan[] }>('/sales/saas-plans', { token });
}

export function enrollSalesGym(token: string, body: Record<string, unknown>) {
  return apiRequest<{ gym?: { id: number; name: string } }>('/sales/gyms/enroll', {
    token,
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function fetchSalesGymPayments(token: string, gymId: number) {
  return apiRequest<SalesPaymentHistory>(`/sales/gyms/${gymId}/payments`, { token });
}
