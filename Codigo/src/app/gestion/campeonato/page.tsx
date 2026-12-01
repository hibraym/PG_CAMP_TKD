'use client';

import React from 'react';
import { AppShell } from '@/components/AppShell';
import { CampeonatoView } from '@/components/views/gestion/CampeonatoView';

export default function GestionCampeonatoPage() {
  return (
    <AppShell
      moduloRequerido="administracion"
      mensajeRestriccion="Solo el Administrador (Presidente ADTKDLP) puede administrar campeonatos."
    >
      <CampeonatoView />
    </AppShell>
  );
}
