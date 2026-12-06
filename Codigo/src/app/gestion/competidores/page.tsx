'use client';

import React from 'react';
import { AppShell } from '@/components/AppShell';
import { CompetidoresCategoriasView } from '@/components/views/gestion/CompetidoresCategoriasView';

export default function GestionCompetidoresPage() {
  return (
    <AppShell
      moduloRequerido="inscripciones"
      mensajeRestriccion="Solo el Administrador o los Entrenadores habilitados pueden consultar el listado de competidores por categorías."
    >
      <CompetidoresCategoriasView />
    </AppShell>
  );
}
