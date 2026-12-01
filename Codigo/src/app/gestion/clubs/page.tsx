'use client';

import React from 'react';
import { AppShell } from '@/components/AppShell';
import { ClubsView } from '@/components/views/gestion/ClubsView';

export default function GestionClubsPage() {
  return (
    <AppShell
      moduloRequerido="administracion"
      mensajeRestriccion="Solo el Administrador (Presidente ADTKDLP) puede administrar clubes afiliados."
    >
      <ClubsView />
    </AppShell>
  );
}
