import type { Metadata } from 'next';
import './globals.css';
import { ChampionshipProvider } from '@/context/ChampionshipContext';
import { ThemeProvider } from '@/context/ThemeContext';

export const metadata: Metadata = {
  title: 'Sistema de Gestión de Campeonatos de Taekwondo | ADTKDLP - UDABOL',
  description: 'Sistema Web para la Gestión de Campeonatos de Taekwondo - Caso: Asociación Departamental de Taekwondo de La Paz',
};

const scriptInicializarTema = `
(function() {
  try {
    var t = localStorage.getItem('tkd_tema_sistema');
    var tema = (t === 'light' || t === 'dark') ? t : 'dark';
    document.documentElement.setAttribute('data-theme', tema);
    document.documentElement.classList.toggle('dark', tema === 'dark');
    document.documentElement.classList.toggle('light', tema === 'light');
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: scriptInicializarTema }} />
      </head>
      <body className="bg-slate-950 text-slate-100 min-h-screen transition-colors duration-200">
        <ThemeProvider>
          <ChampionshipProvider>
            {children}
          </ChampionshipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
