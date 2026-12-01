'use client';

import React from 'react';
import { AppShell } from '@/components/AppShell';
import { GeneracionLlavesView } from '@/components/views/gestion/GeneracionLlavesView';

export default function GestionLlavesPage() {
  return (
    <AppShell
      moduloRequerido="administracion"
      mensajeRestriccion="Solo el Administrador (Presidente ADTKDLP) puede generar o regenerar llaves oficiales."
    >
      <GeneracionLlavesView />
    </AppShell>
  );
}
