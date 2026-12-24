import { api } from './client';
import type { OnboardingStatusResponse } from '@/types/onboarding';

export const onboardingApi = {
  status: () =>
    api.get<OnboardingStatusResponse>('/api/v1/onboarding/status').then((r) => r.data),
};
