'use client';

import React from 'react';
import { AppShell } from '@/components/AppShell';
import { CategoriasView } from '@/components/views/gestion/CategoriasView';

export default function GestionCategoriasPage() {
  return (
    <AppShell
      moduloRequerido="administracion"
      mensajeRestriccion="Solo el Administrador (Presidente ADTKDLP) puede administrar categorías reglamentarias."
    >
      <CategoriasView />
    </AppShell>
  );
}
