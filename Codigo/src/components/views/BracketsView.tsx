'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useChampionship } from '@/context/ChampionshipContext';
import { Competidor } from '@/types';
import { Trophy, RefreshCw, CheckCircle, Printer, Shield } from 'lucide-react';

/**
 * Por seguridad y privacidad en reportes públicos y versión impresa,
 * muestra únicamente el nombre y la inicial del apellido (ej. "Mateo V.").
 */
function formatearNombreSeguro(
  competidorId: string | undefined,
  nombreCompleto: string | undefined,
  competidores: Competidor[]
): string {
  const atleta = competidorId
    ? competidores.find((c) => c.id === competidorId)
    : undefined;

  if (atleta) {
    const primerNombre = (
      atleta.primerNombre?.trim() ||
      atleta.nombre.trim().split(/\s+/)[0] ||
      ''
    ).trim();
    const apellidoBase = (
      atleta.apellidoPaterno?.trim() ||
      atleta.apellidos.trim().split(/\s+/)[0] ||
      ''
    ).trim();
    if (primerNombre && apellidoBase) {
      return `${primerNombre} ${apellidoBase.charAt(0).toLocaleUpperCase('es')}.`;
    }
    if (primerNombre) return primerNombre;
  }

  const limpio = (nombreCompleto || '').trim();
  if (!limpio) return '';
  const partes = limpio.split(/\s+/).filter(Boolean);
  if (partes.length === 1) return partes[0];
  const primerNombre = partes[0];
  const apellidoFallback = partes.length >= 4 ? partes[2] : partes[partes.length - 1];
  return `${primerNombre} ${apellidoFallback.charAt(0).toLocaleUpperCase('es')}.`;
}

export const BracketsView: React.FC = () => {
  const {
    campeonato,
    combates,
    competidores,
    usuarioActual,
    generarLlavesParaCategoria,
  } = useChampionship();

  const esAdministrador = usuarioActual.rol === 'ADMINISTRADOR';

  // Obtener las categorías que tienen combates
  const categoriasDisponibles = Array.from(new Set(combates.map(c => c.categoriaId)));
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState<string>(
    categoriasDisponibles[0] || 'CADETE_WELTER'
  );

  const categoriaActiva = categoriasDisponibles.includes(categoriaSeleccionada)
    ? categoriaSeleccionada
    : categoriasDisponibles[0] || categoriaSeleccionada;

  const combatesCategoria = combates.filter(c => c.categoriaId === categoriaActiva);
  
  // Agrupar combates por ronda
  const rondas = Array.from(new Set(combatesCategoria.map(c => c.ronda))).sort((a, b) => a - b);
  const maxRonda = Math.max(...rondas, 1);

  // Medición responsiva del contenedor para auto-escalar el árbol sin desbordar pantalla ni hoja
  const bracketContainerRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(1120);

  useEffect(() => {
    const el = bracketContainerRef.current;
    if (!el) return;
    const actualizar = () => {
      const ancho = el.clientWidth;
      if (ancho > 0) setContainerWidth(ancho);
    };
    actualizar();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(actualizar);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', actualizar);
    return () => window.removeEventListener('resize', actualizar);
  }, [combatesCategoria.length, categoriaActiva]);

  const getNombreRonda = (ronda: number, totalRondas: number) => {
    if (ronda === totalRondas) return 'GRAN FINAL';
    if (ronda === totalRondas - 1) return 'SEMIFINALES';
    if (ronda === totalRondas - 2) return 'CUARTOS DE FINAL';
    return `RONDA PRELIMINAR ${ronda}`;
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6 print:p-0 print:m-0 print:max-w-none print:space-y-2">
      <style>{`
        .bracket-scale-wrapper {
          width: var(--bracket-screen-width);
          height: var(--bracket-screen-height);
        }
        .bracket-scale-inner {
          transform: scale(var(--bracket-screen-scale));
          transform-origin: top left;
        }
        @media print {
          @page { size: portrait; margin: 8mm; }
          .bracket-scale-wrapper {
            width: var(--bracket-print-width) !important;
            height: var(--bracket-print-height) !important;
            overflow: hidden !important;
          }
          .bracket-scale-inner {
            transform: scale(var(--bracket-print-scale)) !important;
            transform-origin: top left !important;
          }
        }
      `}</style>
      {/* Encabezado exclusivo para impresión */}
      <div className="hidden print:block border-b border-slate-300 pb-2 mb-1">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-base font-black text-slate-900 leading-tight">
              Llaves de Eliminación Directa (Brackets WT)
            </h1>
            <p className="text-[11px] text-slate-700">
              {campeonato.nombre} • Categoría: <strong>{categoriaActiva.replace(/_/g, ' ')}</strong>
            </p>
          </div>
          <span className="text-[10px] font-semibold text-slate-600">
            Privacidad: Nombre e inicial de apellido
          </span>
        </div>
      </div>

      {/* Encabezado y Filtros */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col md:flex-row items-center justify-between gap-4 print:hidden">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400 block mb-1">
            Módulo de Reportes • Submódulo Llaves
          </span>
          <h2 className="text-xl font-black text-white flex items-center space-x-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            <span>Llaves de Eliminación Directa (Brackets WT)</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5 flex flex-wrap items-center gap-2">
            <span>Algoritmo oficial con distribución de byes y protección de compañeros de club</span>
            <span className="inline-flex items-center space-x-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
              <Shield className="w-3 h-3 text-emerald-400" />
              <span>Privacidad: Nombre e inicial de apellido</span>
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end print:hidden">
          <label className="text-xs text-slate-400">Categoría:</label>
          <select
            value={categoriaActiva}
            onChange={(e) => setCategoriaSeleccionada(e.target.value)}
            className="bg-slate-800 border border-slate-700 text-white text-xs font-semibold rounded px-3 py-1.5 focus:outline-none"
          >
            {categoriasDisponibles.map(cat => (
              <option key={cat} value={cat}>
                {cat.replace(/_/g, ' ')}
              </option>
            ))}
          </select>

          {esAdministrador ? (
            <button
              onClick={() => generarLlavesParaCategoria(categoriaActiva, 1)}
              className="flex items-center space-x-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold px-3 py-1.5 rounded transition shadow"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Regenerar Llave</span>
            </button>
          ) : (
            <span className="text-[11px] bg-slate-800 text-slate-300 px-2.5 py-1.5 rounded border border-slate-700 font-semibold flex items-center space-x-1">
              <span>👀</span>
              <span>Modo Consulta</span>
            </span>
          )}

          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center space-x-1.5 bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 text-xs font-bold px-3 py-1.5 rounded transition"
          >
            <Printer className="w-3.5 h-3.5 text-emerald-400" />
            <span>Imprimir</span>
          </button>
        </div>
      </div>

      {/* Visualizador Gráfico de Llaves (Árbol de Rondas con Líneas de Clasificación) */}
      {combatesCategoria.length > 0 ? (() => {
        const rondasOrdenadas = [...rondas];
        const minRonda = rondasOrdenadas[0] ?? 1;
        const combatesPrimeraRonda = combatesCategoria.filter((c) => c.ronda === minRonda);
        const slotsBase = Math.max(
          1,
          combatesPrimeraRonda.length,
          ...combatesPrimeraRonda.map((c) => c.posicionEnRonda + 1)
        );

        // Dimensiones compactas adaptables al número de rondas y llaves
        const muchasRondas = rondasOrdenadas.length >= 4;
        const muchosSlots = slotsBase > 4;
        const CARD_W = muchasRondas ? 184 : 204;
        const CARD_H = muchosSlots ? 88 : 94;
        const UNIT_H = muchosSlots ? 98 : 108;
        const CONN_W = muchasRondas ? 28 : 36;
        const CHAMP_W = 156;
        const CHAMP_H = 82;
        const HEADER_H = 30;

        const treeHeight = Math.max(CARD_H + 16, slotsBase * UNIT_H);

        // Posición (x, yCentro) de cada combate para alinear tarjetas y líneas SVG con precisión exacta
        const posicionesPorId = new Map<
          string,
          { x: number; yCentro: number; rondaIdx: number }
        >();

        rondasOrdenadas.forEach((rondaNum, rondaIdx) => {
          const factor = Math.pow(2, rondaIdx);
          const x = rondaIdx * (CARD_W + CONN_W);
          combatesCategoria
            .filter((c) => c.ronda === rondaNum)
            .forEach((c) => {
              const yCentro = (c.posicionEnRonda + 0.5) * UNIT_H * factor;
              posicionesPorId.set(c.id, { x, yCentro, rondaIdx });
            });
        });

        const combateFinal = combatesCategoria.find((c) => c.ronda === maxRonda);
        const posFinal = combateFinal ? posicionesPorId.get(combateFinal.id) : undefined;
        const champX = rondasOrdenadas.length * (CARD_W + CONN_W);
        const totalWidth = champX + CHAMP_W;
        const totalHeight = treeHeight + HEADER_H;

        // Escala automática para que nunca sobrepase la pantalla ni una sola hoja vertical al imprimir
        const anchoDisponiblePantalla = Math.max(280, containerWidth);
        const screenScale = Math.min(1, anchoDisponiblePantalla / totalWidth);
        // Área imprimible segura para A4/Carta vertical con márgenes de 8mm y cabecera impresa
        const PRINT_MAX_W = 700;
        const PRINT_MAX_H = 880;
        const printScale = Math.min(1, PRINT_MAX_W / totalWidth, PRINT_MAX_H / totalHeight);

        const scaleCssVars = {
          '--bracket-screen-scale': String(Number(screenScale.toFixed(4))),
          '--bracket-screen-width': `${Math.ceil(totalWidth * screenScale)}px`,
          '--bracket-screen-height': `${Math.ceil(totalHeight * screenScale)}px`,
          '--bracket-print-scale': String(Number(printScale.toFixed(4))),
          '--bracket-print-width': `${Math.ceil(totalWidth * printScale)}px`,
          '--bracket-print-height': `${Math.ceil(totalHeight * printScale)}px`,
        } as React.CSSProperties;

        const nombreCampeonSeguro = combateFinal?.ganadorId
          ? formatearNombreSeguro(
              combateFinal.ganadorId,
              combateFinal.colorGanador === 'AZUL'
                ? combateFinal.nombreAzul
                : combateFinal.nombreRojo,
              competidores
            )
          : '';
        const clubCampeon = combateFinal?.ganadorId
          ? combateFinal.colorGanador === 'AZUL'
            ? combateFinal.clubAzulNombre
            : combateFinal.clubRojoNombre
          : '';

        return (
          <div
            className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-2xl print:bg-white print:border-slate-300 print:shadow-none print:p-2 print:overflow-hidden"
            style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}
          >
            {/* Leyenda rápida de líneas de clasificación */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-800 print:border-slate-300 print:pb-1.5 print:mb-2 text-[11px] print:text-[9px] text-slate-400 print:text-slate-700">
              <span className="font-semibold text-slate-300 print:text-slate-900">
                Flujo de Clasificación: {rondasOrdenadas.map((r) => getNombreRonda(r, maxRonda)).join(' → ')} → CAMPEÓN
              </span>
              <div className="flex items-center gap-3 text-[10px] print:text-[9px]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-4 h-0.5 bg-blue-500 inline-block" />
                  <span>Avance Azul</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-4 h-0.5 bg-red-500 inline-block" />
                  <span>Avance Rojo</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-4 h-0.5 bg-slate-500 inline-block" />
                  <span>Por disputar</span>
                </span>
              </div>
            </div>

            {/* Contenedor medido para auto-ajuste exacto al ancho de pantalla y hoja */}
            <div ref={bracketContainerRef} className="w-full overflow-hidden flex justify-center">
              <div className="bracket-scale-wrapper relative" style={scaleCssVars}>
                <div
                  className="bracket-scale-inner relative"
                  style={{ width: totalWidth, height: totalHeight }}
                >
                  {/* Encabezados de cada ronda + columna de Campeón */}
                  {rondasOrdenadas.map((rondaNum, rondaIdx) => (
                    <div
                      key={`hdr-${rondaNum}`}
                      className="absolute top-0 bg-slate-950 px-2 py-1 rounded-full border border-slate-800 text-[9px] font-black uppercase tracking-wider text-amber-400 text-center shadow truncate print:bg-slate-100 print:border-slate-300 print:text-slate-900 print:shadow-none"
                      style={{ left: rondaIdx * (CARD_W + CONN_W), width: CARD_W }}
                    >
                      {getNombreRonda(rondaNum, maxRonda)}
                    </div>
                  ))}
                  <div
                    className="absolute top-0 bg-amber-950/60 px-2 py-1 rounded-full border border-amber-500/60 text-[9px] font-black uppercase tracking-wider text-amber-300 text-center shadow truncate print:bg-amber-50 print:border-amber-600 print:text-amber-900 print:shadow-none"
                    style={{ left: champX, width: CHAMP_W }}
                  >
                    🏆 CAMPEÓN
                  </div>

                  {/* Capa SVG de líneas ortogonales de clasificación hasta la Final y Campeón */}
                  <svg
                    className="absolute left-0 pointer-events-none"
                    style={{ top: HEADER_H }}
                    width={totalWidth}
                    height={treeHeight}
                    viewBox={`0 0 ${totalWidth} ${treeHeight}`}
                  >
                    {combatesCategoria.map((combate) => {
                      if (!combate.siguienteCombateId) return null;
                      const origen = posicionesPorId.get(combate.id);
                      const destino = posicionesPorId.get(combate.siguienteCombateId);
                      if (!origen || !destino) return null;

                      const x1 = origen.x + CARD_W;
                      const y1 = origen.yCentro;
                      const x2 = destino.x;
                      const y2 = destino.yCentro;
                      const midX = x1 + CONN_W / 2;

                      const tieneGanador = Boolean(combate.ganadorId);
                      const strokeColor = tieneGanador
                        ? combate.colorGanador === 'AZUL'
                          ? '#3b82f6'
                          : '#ef4444'
                        : '#64748b';

                      return (
                        <g key={`line-${combate.id}`}>
                          <path
                            d={`M ${x1} ${y1} H ${midX} V ${y2} H ${x2}`}
                            fill="none"
                            stroke={strokeColor}
                            strokeWidth={tieneGanador ? 2.25 : 1.5}
                            strokeDasharray={tieneGanador ? undefined : '4 3'}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          <circle cx={x1} cy={y1} r={2.5} fill={strokeColor} />
                          <circle cx={x2} cy={y2} r={tieneGanador ? 3 : 2.25} fill={strokeColor} />
                        </g>
                      );
                    })}

                    {/* Línea desde la Gran Final hacia la tarjeta del Campeón */}
                    {posFinal && (
                      <g>
                        <path
                          d={`M ${posFinal.x + CARD_W} ${posFinal.yCentro} H ${champX}`}
                          fill="none"
                          stroke={combateFinal?.ganadorId ? '#f59e0b' : '#64748b'}
                          strokeWidth={combateFinal?.ganadorId ? 2.75 : 1.75}
                          strokeDasharray={combateFinal?.ganadorId ? undefined : '4 3'}
                          strokeLinecap="round"
                        />
                        <circle
                          cx={posFinal.x + CARD_W}
                          cy={posFinal.yCentro}
                          r={3}
                          fill={combateFinal?.ganadorId ? '#f59e0b' : '#64748b'}
                        />
                        <circle
                          cx={champX}
                          cy={posFinal.yCentro}
                          r={3.5}
                          fill={combateFinal?.ganadorId ? '#f59e0b' : '#64748b'}
                        />
                      </g>
                    )}
                  </svg>

                  {/* Tarjetas de Combates posicionadas exactamente sobre las líneas de clasificación */}
                  {combatesCategoria.map((combate) => {
                    const pos = posicionesPorId.get(combate.id);
                    if (!pos) return null;

                    const esFinal = combate.ronda === maxRonda;
                    const ganoAzul = combate.colorGanador === 'AZUL';
                    const ganoRojo = combate.colorGanador === 'ROJO';
                    const nombreAzulSeguro = formatearNombreSeguro(
                      combate.competidorAzulId,
                      combate.nombreAzul,
                      competidores
                    );
                    const nombreRojoSeguro = formatearNombreSeguro(
                      combate.competidorRojoId,
                      combate.nombreRojo,
                      competidores
                    );

                    return (
                      <div
                        key={combate.id}
                        className={`absolute bg-slate-950 border rounded-lg overflow-hidden shadow-md flex flex-col justify-between transition print:bg-white print:shadow-none break-inside-avoid ${
                          esFinal
                            ? 'border-amber-500/80 ring-1 ring-amber-500/30 print:border-slate-900 print:ring-0'
                            : 'border-slate-800 print:border-slate-400'
                        }`}
                        style={{
                          left: pos.x,
                          top: HEADER_H + pos.yCentro - CARD_H / 2,
                          width: CARD_W,
                          height: CARD_H,
                        }}
                      >
                        {/* Datos del combate: # y hora */}
                        <div className="bg-slate-900 px-2 py-0.5 text-[9px] text-slate-400 flex items-center justify-between border-b border-slate-800 print:bg-slate-100 print:text-slate-700 print:border-slate-300">
                          <span className="font-bold text-slate-300 print:text-slate-900">
                            Pelea #{combate.numeroCombate}
                          </span>
                          <span>
                            Área {combate.areaId} • {combate.horaEstimada}
                          </span>
                        </div>

                        {/* Esquina Azul (Chong) */}
                        <div
                          className={`px-2 py-1 flex items-center justify-between text-[11px] border-b border-slate-800/80 transition print:border-slate-300 ${
                            ganoAzul
                              ? 'bg-blue-950/60 font-black text-white print:bg-blue-50 print:text-slate-950'
                              : 'text-slate-300 print:text-slate-900'
                          }`}
                        >
                          <div className="flex items-center space-x-1.5 min-w-0">
                            <span className="w-2 h-2 rounded-full bg-blue-500 flex-shrink-0" />
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-[11px] leading-tight">
                                {nombreAzulSeguro || (
                                  <span className="italic text-slate-500">Pase libre / TBD</span>
                                )}
                              </p>
                              <span className="text-[8.5px] text-slate-400 print:text-slate-600 block truncate leading-tight">
                                {combate.clubAzulNombre || '\u00A0'}
                              </span>
                            </div>
                          </div>
                          <span className="font-mono font-bold text-xs ml-1.5 text-blue-400 print:text-blue-700 flex-shrink-0">
                            {combate.puntajeAzul}
                          </span>
                        </div>

                        {/* Esquina Roja (Hong) */}
                        <div
                          className={`px-2 py-1 flex items-center justify-between text-[11px] transition ${
                            ganoRojo
                              ? 'bg-red-950/60 font-black text-white print:bg-red-50 print:text-slate-950'
                              : 'text-slate-300 print:text-slate-900'
                          }`}
                        >
                          <div className="flex items-center space-x-1.5 min-w-0">
                            <span className="w-2 h-2 rounded-full bg-red-500 flex-shrink-0" />
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-[11px] leading-tight">
                                {nombreRojoSeguro || (
                                  <span className="italic text-slate-500">Pase libre / TBD</span>
                                )}
                              </p>
                              <span className="text-[8.5px] text-slate-400 print:text-slate-600 block truncate leading-tight">
                                {combate.clubRojoNombre || '\u00A0'}
                              </span>
                            </div>
                          </div>
                          <span className="font-mono font-bold text-xs ml-1.5 text-red-400 print:text-red-700 flex-shrink-0">
                            {combate.puntajeRojo}
                          </span>
                        </div>

                        {/* Pie compacto de clasificación / estado */}
                        <div
                          className={`text-[8.5px] py-0.5 px-1.5 text-center font-bold flex items-center justify-center space-x-1 border-t truncate ${
                            combate.ganadorId
                              ? 'bg-emerald-950/40 text-emerald-400 border-emerald-900/40 print:bg-emerald-50 print:text-emerald-800 print:border-slate-300'
                              : 'bg-slate-900/60 text-slate-500 border-slate-800/80 print:bg-slate-50 print:text-slate-500 print:border-slate-200'
                          }`}
                        >
                          {combate.ganadorId ? (
                            <>
                              <CheckCircle className="w-2.5 h-2.5 flex-shrink-0" />
                              <span className="truncate">
                                Clasifica: {combate.colorGanador === 'AZUL' ? nombreAzulSeguro || 'AZUL' : nombreRojoSeguro || 'ROJO'}
                              </span>
                            </>
                          ) : (
                            <span>{combate.estado === 'EN_CURSO' ? 'En curso' : 'Pendiente'}</span>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {/* Tarjeta de Campeón al final del árbol */}
                  {posFinal && (
                    <div
                      className="absolute bg-gradient-to-br from-amber-950/70 via-slate-950 to-slate-950 border-2 border-amber-500/80 rounded-lg p-2 flex flex-col items-center justify-center text-center shadow-lg print:bg-amber-50 print:border-amber-600 print:shadow-none"
                      style={{
                        left: champX,
                        top: HEADER_H + posFinal.yCentro - CHAMP_H / 2,
                        width: CHAMP_W,
                        height: CHAMP_H,
                      }}
                    >
                      <Trophy className="w-4 h-4 text-amber-400 print:text-amber-600 mb-0.5" />
                      <span className="text-[8.5px] font-black uppercase tracking-wider text-amber-400 print:text-amber-800">
                        Medalla de Oro
                      </span>
                      {nombreCampeonSeguro ? (
                        <>
                          <p className="text-xs font-black text-white print:text-slate-950 truncate w-full mt-0.5">
                            {nombreCampeonSeguro}
                          </p>
                          <span className="text-[9px] text-slate-300 print:text-slate-700 truncate w-full">
                            {clubCampeon}
                          </span>
                        </>
                      ) : (
                        <p className="text-[10px] italic text-slate-400 print:text-slate-600 mt-0.5">
                          Por definir en Final
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })() : (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-slate-400">
          No hay llaves generadas para esta categoría. Presiona &quot;Regenerar Llave&quot; para crear los enfrentamientos.
        </div>
      )}
    </div>
  );
};
