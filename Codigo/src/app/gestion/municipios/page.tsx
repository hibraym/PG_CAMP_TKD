'use client';

import React from 'react';
import { AppShell } from '@/components/AppShell';
import { MunicipiosView } from '@/components/views/gestion/MunicipiosView';

export default function GestionMunicipiosPage() {
  return (
    <AppShell
      moduloRequerido="administracion"
      mensajeRestriccion="Solo el Administrador (Presidente ADTKDLP) puede administrar municipios y asociaciones municipales."
    >
      <MunicipiosView />
    </AppShell>
  );
}
