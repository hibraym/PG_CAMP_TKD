'use client';

import React from 'react';
import { AppShell } from '@/components/AppShell';
import { UsuariosRolesView } from '@/components/views/gestion/UsuariosRolesView';

export default function GestionUsuariosPage() {
  return (
    <AppShell
      moduloRequerido="administracion"
      mensajeRestriccion="Solo el Administrador (Presidente ADTKDLP) puede administrar usuarios y roles."
    >
      <UsuariosRolesView />
    </AppShell>
  );
}
