'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';
import type { PosExposure, PosService } from '@/lib/services/pos-service';
import type { OrdersService } from '@/lib/services/orders-service';
import type { PosStaffService } from '@/lib/services/pos-staff-service';

interface PosSession {
  service: PosService;
  staffService: PosStaffService;
  ordersService?: OrdersService;
  role?: 'OWNER' | 'STAFF';
  storeSlug?: string;
  draft: PosExposure | null;
  setDraft: (draft: PosExposure | null) => void;
}
const Context = createContext<PosSession | null>(null);

export default function PosProvider({ children, service, staffService, ordersService, role, storeSlug }: {
  children: ReactNode; service: PosService; staffService: PosStaffService; ordersService?: OrdersService;
  role?: PosSession['role']; storeSlug?: string;
}) {
  const [draft, setDraft] = useState<PosExposure | null>(null);
  return <Context.Provider value={{ service, staffService, ordersService, role, storeSlug, draft, setDraft }}>{children}</Context.Provider>;
}

export const usePosSession = () => useContext(Context);

export function usePosService(providedService?: PosService): PosService {
  const session = usePosSession();
  const service = providedService ?? session?.service;
  if (!service) throw new Error('POS Provider가 필요합니다.');
  return service;
}

export function usePosStaffService(providedService?: PosStaffService): PosStaffService {
  const session = usePosSession();
  const service = providedService ?? session?.staffService;
  if (!service) throw new Error('POS Provider가 필요합니다.');
  return service;
}
