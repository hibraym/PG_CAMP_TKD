'use client';

import React from 'react';
import { AppShell } from '@/components/AppShell';
import { CoachView } from '@/components/views/CoachView';

export default function GestionInscripcionesPage() {
  return (
    <AppShell
      moduloRequerido="inscripciones"
      mensajeRestriccion="Solo los Entrenadores de club autorizados y el Administrador pueden inscribir atletas."
    >
      <CoachView />
    </AppShell>
  );
}
