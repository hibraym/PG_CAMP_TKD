'use client';

import React from 'react';
import { AppShell } from '@/components/AppShell';
import { HorariosReportView } from '@/components/views/HorariosReportView';

export default function ReportesHorariosPage() {
  return (
    <AppShell moduloRequerido="tablero_vivo">
      <HorariosReportView />
    </AppShell>
  );
}
