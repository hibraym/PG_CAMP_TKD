'use client';

import React from 'react';
import { AppShell } from '@/components/AppShell';
import { ReportesHubView } from '@/components/views/ReportesHubView';

export default function ReportesPage() {
  return (
    <AppShell moduloRequerido="reportes">
      <ReportesHubView />
    </AppShell>
  );
}
