'use client';

import React from 'react';
import { AppShell } from '@/components/AppShell';
import { EquiposProteccionView } from '@/components/views/control/EquiposProteccionView';

export default function ControlEquiposPage() {
  return (
    <AppShell
      moduloRequerido="pesaje_equipo"
      mensajeRestriccion="Solo el Asistente Técnico de Inspección/Pesaje y el Administrador pueden realizar el chequeo de equipos de protección."
    >
      <EquiposProteccionView />
    </AppShell>
  );
}
