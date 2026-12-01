'use client';

import React from 'react';
import { AppShell } from '@/components/AppShell';
import { BracketsView } from '@/components/views/BracketsView';

export default function ReportesLlavesPage() {
  return (
    <AppShell moduloRequerido="brackets">
      <BracketsView />
    </AppShell>
  );
}
