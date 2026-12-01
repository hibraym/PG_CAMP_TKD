'use client';

import React from 'react';
import { AppShell } from '@/components/AppShell';
import { ControlHubView } from '@/components/views/control/ControlHubView';

export default function ControlPage() {
  return (
    <AppShell
      moduloRequerido="pesaje_equipo"
      mensajeRestriccion="Solo el Asistente Técnico de Inspección/Pesaje y el Administrador pueden acceder al módulo de Control."
    >
      <ControlHubView />
    </AppShell>
  );
}
