'use client';

import React from 'react';
import { AppShell } from '@/components/AppShell';
import { GestionHubView } from '@/components/views/gestion/GestionHubView';

export default function GestionPage() {
  return (
    <AppShell
      moduloRequerido="gestion"
      mensajeRestriccion="Solo el Administrador (Presidente ADTKDLP) y los Entrenadores habilitados pueden acceder al módulo de Gestión."
    >
      <GestionHubView />
    </AppShell>
  );
}
