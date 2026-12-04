'use client';

import React from 'react';

interface InstitutionalLogosProps {
  compact?: boolean;
  mostrarEtiquetas?: boolean;
}

const LOGOS_OFICIALES = [
  {
    src: '/logos/adtkdlp-lapaz.jpg',
    alt: 'Asociación Departamental de Tae Kwon Do La Paz',
    titulo: 'Asociación Departamental de Tae Kwon Do',
    subtitulo: 'ADTKDLP • La Paz, Bolivia',
    fondo: 'bg-white border-slate-200/90',
  },
];

export const InstitutionalLogos: React.FC<InstitutionalLogosProps> = ({
  compact = false,
  mostrarEtiquetas = true,
}) => {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
      {LOGOS_OFICIALES.map((logo) => (
        <div
          key={logo.src}
          className={`flex flex-col items-center text-center bg-slate-900/75 border border-slate-800/90 rounded-2xl shadow-lg ${
            mostrarEtiquetas ? 'p-4 sm:p-5 space-y-3' : 'p-2'
          }`}
        >
          <div
            className={`${logo.fondo} border rounded-2xl overflow-hidden flex items-center justify-center flex-shrink-0 shadow-md ${
              compact ? 'w-24 h-24 p-1.5' : 'w-36 h-36 sm:w-44 sm:h-44 p-2.5'
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={logo.src}
              alt={logo.alt}
              className="w-full h-full object-contain"
            />
          </div>
          {mostrarEtiquetas && (
            <div className="space-y-0.5">
              <strong className="text-sm sm:text-base font-extrabold text-white block leading-snug">
                {logo.titulo}
              </strong>
              <span className="text-xs font-semibold text-amber-400/90 block leading-tight">
                {logo.subtitulo}
              </span>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};
