'use client';

import React from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { LoginScreen } from '@/components/auth/LoginScreen';
import { useChampionship } from '@/context/ChampionshipContext';
import { ModuloSistema, obtenerEtiquetaRol } from '@/lib/firebase/authService';
import { ShieldAlert } from 'lucide-react';

interface AppShellProps {
  moduloRequerido: ModuloSistema;
  mensajeRestriccion?: string;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  moduloRequerido,
  mensajeRestriccion,
  children,
}) => {
  const { sesionIniciada, usuarioActual, puedeVerModulo, setVistaActiva } = useChampionship();

  // Si la sesión no ha sido iniciada, mostrar la pantalla de Login
  if (!sesionIniciada) {
    return <LoginScreen />;
  }

  const tieneAcceso = puedeVerModulo(moduloRequerido);

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col">
      <Navbar />

      <main className="flex-1 pb-12">
        {tieneAcceso ? (
          children
        ) : (
          <div className="max-w-md mx-auto my-16 bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center space-y-4 shadow-2xl">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-red-600/20 text-red-400 border border-red-500/30">
              <ShieldAlert className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-white">Módulo Restringido</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Tu perfil actual (<strong className="text-amber-400">{obtenerEtiquetaRol(usuarioActual.rol)}</strong>) no tiene privilegios para acceder a este módulo según la matriz de seguridad de la ADTKDLP.
            </p>
            {mensajeRestriccion && (
              <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-[11px] text-slate-400">
                {mensajeRestriccion}
              </div>
            )}
            <Link
              href="/reportes"
              onClick={() => setVistaActiva('reportes')}
              className="mt-2 inline-block w-full py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-lg transition"
            >
              Ir al Módulo de Reportes
            </Link>
          </div>
        )}
      </main>

      {/* Pie de página institucional del proyecto de grado */}
      <footer className="border-t border-slate-900 bg-slate-950 py-4 px-6 text-center text-xs text-slate-500 print:hidden">
        <p className="font-semibold text-slate-400">
          Universidad de Aquino Bolivia (UDABOL) • Facultad de Ciencia y Tecnología
        </p>
        <p className="mt-0.5">
          Proyecto de Grado: Sistema Web para la Gestión de Campeonatos de Tae Kwon Do (ADTKDLP) • Postulante: Hibraym Mauricio Orellana Bravo • Tutor: Ing. Simón Onofre López
        </p>
      </footer>
    </div>
  );
};
