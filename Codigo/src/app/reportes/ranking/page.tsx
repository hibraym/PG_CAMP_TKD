'use client';

import React from 'react';
import { AppShell } from '@/components/AppShell';
import { RankingReportView } from '@/components/views/RankingReportView';

export default function ReportesRankingPage() {
  return (
    <AppShell moduloRequerido="reportes">
      <RankingReportView />
    </AppShell>
  );
}
