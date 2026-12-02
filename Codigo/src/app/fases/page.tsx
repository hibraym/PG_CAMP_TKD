'use client';

import React from 'react';
import { AppShell } from '@/components/AppShell';
import { FasesCampeonatoView } from '@/components/views/FasesCampeonatoView';

export default function FasesCampeonatoPage() {
  return (
    <AppShell moduloRequerido="reportes">
      <FasesCampeonatoView />
    </AppShell>
  );
}
