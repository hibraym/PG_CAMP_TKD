'use client';

import React from 'react';
import { AppShell } from '@/components/AppShell';
import { PesajeView } from '@/components/views/control/PesajeView';

export default function ControlPesajePage() {
  return (
    <AppShell
      moduloRequerido="pesaje_equipo"
      mensajeRestriccion="Solo el Asistente Técnico de Inspección/Pesaje y el Administrador pueden registrar pesajes oficiales."
    >
      <PesajeView />
    </AppShell>
  );
}
