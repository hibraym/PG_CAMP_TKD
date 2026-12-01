'use client';

import React from 'react';
import { AppShell } from '@/components/AppShell';
import { ReportesHubView } from '@/components/views/ReportesHubView';
import { CoachView } from '@/components/views/CoachView';
import { InspectionView } from '@/components/views/InspectionView';
import { JudgeControlView } from '@/components/views/JudgeControlView';
import { AdminUsersClubsView } from '@/components/views/AdminUsersClubsView';
import { useChampionship } from '@/context/ChampionshipContext';
import { ModuloSistema } from '@/lib/firebase/authService';

export default function HomePage() {
  const { vistaActiva } = useChampionship();

  const getModuloPorVista = (vista: string): ModuloSistema => {
    switch (vista) {
      case 'reportes':
        return 'reportes';
      case 'coach':
        return 'inscripciones';
      case 'inspection':
        return 'pesaje_equipo';
      case 'judge':
        return 'mesa_juez';
      case 'admin':
        return 'administracion';
      default:
        return 'reportes';
    }
  };

  const getMensajeRestriccion = (vista: string): string | undefined => {
    switch (vista) {
      case 'judge':
        return 'Solo el Asistente Técnico / Juez de Mesa y el Presidente pueden acceder a la mesa de control de resultados.';
      case 'inspection':
        return 'Solo el Asistente Técnico de Inspección/Pesaje y el Presidente pueden registrar pesajes y equipamiento.';
      case 'coach':
        return 'Solo los Instructores de club autorizados y el Presidente pueden gestionar inscripciones.';
      case 'admin':
        return 'Solo el Administrador / Presidente de la ADTKDLP puede gestionar clubes, usuarios y roles.';
      default:
        return undefined;
    }
  };

  return (
    <AppShell
      moduloRequerido={getModuloPorVista(vistaActiva)}
      mensajeRestriccion={getMensajeRestriccion(vistaActiva)}
    >
      {vistaActiva === 'coach' ? (
        <CoachView />
      ) : vistaActiva === 'inspection' ? (
        <InspectionView />
      ) : vistaActiva === 'judge' ? (
        <JudgeControlView />
      ) : vistaActiva === 'admin' ? (
        <AdminUsersClubsView />
      ) : (
        <ReportesHubView />
      )}
    </AppShell>
  );
}
