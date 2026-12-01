import type { Metadata } from 'next';
import './globals.css';
import { ChampionshipProvider } from '@/context/ChampionshipContext';

export const metadata: Metadata = {
  title: 'Sistema de Gestión de Campeonatos de Taekwondo | ADTKDLP - UDABOL',
  description: 'Sistema Web para la Gestión de Campeonatos de Taekwondo - Caso: Asociación Departamental de Taekwondo de La Paz',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body className="bg-slate-950 text-slate-100 min-h-screen">
        <ChampionshipProvider>
          {children}
        </ChampionshipProvider>
      </body>
    </html>
  );
}
