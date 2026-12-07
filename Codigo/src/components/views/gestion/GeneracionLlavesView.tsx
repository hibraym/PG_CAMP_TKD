'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useChampionship } from '@/context/ChampionshipContext';
import {
  GitBranch,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Users,
  Clock,
  ExternalLink,
  Trophy,
} from 'lucide-react';

export const GeneracionLlavesView: React.FC = () => {
  const {
    campeonato,
    inscripciones,
    competidores,
    clubes,
    combates,
    generarLlavesParaCategoria,
  } = useChampionship();

  // Categorías que tienen al menos 1 inscrito
  const categoriasConInscritos = Array.from(new Set(inscripciones.map((i) => i.categoriaId)));

  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState<string>(
    categoriasConInscritos[0] || 'CADETE_WELTER'
  );
  const [areaTatami, setAreaTatami] = useState<number>(1);
  const [horaInicio, setHoraInicio] = useState<string>('09:00');
  const [duracionMin, setDuracionMin] = useState<number>(10);
  const [mensaje, setMensaje] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  const inscritosCategoria = inscripciones
    .filter((i) => i.categoriaId === categoriaSeleccionada)
    .map((insc) => {
      const atleta = competidores.find((c) => c.id === insc.competidorId);
      const club = clubes.find((cl) => cl.id === insc.clubId);
      return { insc, atleta, club };
    })
    .filter((x) => x.atleta && x.club);

  const combatesDeCategoria = combates.filter((c) => c.categoriaId === categoriaSeleccionada);

  const handleGenerar = (e: React.FormEvent) => {
    e.preventDefault();
    setMensaje(null);

    if (inscritosCategoria.length < 2) {
      setMensaje({
        tipo: 'error',
        texto: 'Se necesitan al menos 2 competidores inscritos en esta categoría para generar una llave.',
      });
      return;
    }

    const ok = generarLlavesParaCategoria(
      categoriaSeleccionada,
      areaTatami,
      horaInicio,
      duracionMin
    );

    if (ok) {
      setMensaje({
        tipo: 'ok',
        texto: `Llave oficial generada exitosamente para ${categoriaSeleccionada.replace(
          '_',
          ' '
        )} en Área ${areaTatami} (inicio ${horaInicio}).`,
      });
    } else {
      setMensaje({
        tipo: 'error',
        texto: 'No se pudo generar la llave. Verifique permisos y número de atletas inscritos.',
      });
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-orange-400 block mb-1">
            Módulo de Configuración • Submódulo Generación de Llaves
          </span>
          <h2 className="text-2xl font-black text-white flex items-center space-x-2">
            <GitBranch className="w-6 h-6 text-orange-400" />
            <span>Generación Oficial de Llaves (Algoritmo WT)</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Genera automáticamente llaves de eliminación directa con distribución de byes, protección de club y programación de tatamis.
          </p>
        </div>

        <Link
          href="/reportes/llaves"
          className="flex items-center space-x-2 bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 text-xs font-bold px-4 py-2.5 rounded-xl transition"
        >
          <Trophy className="w-4 h-4" />
          <span>Ver Reporte Gráfico de Llaves</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>
      </div>

      {mensaje && (
        <div
          className={`p-4 rounded-xl text-xs flex items-start space-x-2.5 border ${
            mensaje.tipo === 'ok'
              ? 'bg-emerald-950/80 border-emerald-700/60 text-emerald-200'
              : 'bg-red-950/80 border-red-700/60 text-red-200'
          }`}
        >
          {mensaje.tipo === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
          )}
          <span className="font-medium">{mensaje.texto}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Panel de Configuración del Sorteo */}
        <form
          onSubmit={handleGenerar}
          className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4 text-xs"
        >
          <div className="border-b border-slate-800 pb-3">
            <h3 className="text-base font-bold text-white flex items-center space-x-2">
              <RefreshCw className="w-4 h-4 text-orange-400" />
              <span>Parámetros de Generación</span>
            </h3>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">
              Categoría con Atletas Inscritos:
            </label>
            <select
              value={categoriaSeleccionada}
              onChange={(e) => {
                setCategoriaSeleccionada(e.target.value);
                setMensaje(null);
              }}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2.5 text-white font-bold focus:outline-none focus:border-blue-500"
            >
              {categoriasConInscritos.map((cat) => {
                const count = inscripciones.filter((i) => i.categoriaId === cat).length;
                return (
                  <option key={cat} value={cat}>
                    {cat.replace('_', ' ')} ({count} inscritos)
                  </option>
                );
              })}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Área / Tatami:</label>
              <select
                value={areaTatami}
                onChange={(e) => setAreaTatami(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-white font-mono"
              >
                {Array.from({ length: campeonato.numeroTatamis || 3 }, (_, idx) => idx + 1).map(
                  (num) => (
                    <option key={num} value={num}>
                      Tatami {num}
                    </option>
                  )
                )}
              </select>
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Hora Inicio:</label>
              <input
                type="time"
                value={horaInicio}
                onChange={(e) => setHoraInicio(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Min / Pelea:</label>
              <input
                type="number"
                min={5}
                max={30}
                value={duracionMin}
                onChange={(e) => setDuracionMin(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-white font-mono"
              />
            </div>
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-1 text-[11px] text-slate-400">
            <p>
              • Atletas listos para sorteo:{' '}
              <strong className="text-white">{inscritosCategoria.length}</strong>
            </p>
            <p>
              • Combates actuales en esta categoría:{' '}
              <strong className="text-amber-400">{combatesDeCategoria.length}</strong>
            </p>
            <p>• Protección de clubes: separa atletas del mismo dojang en la 1ra ronda.</p>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 bg-orange-600 hover:bg-orange-500 text-white font-bold rounded-xl transition shadow flex items-center justify-center space-x-2"
          >
            <GitBranch className="w-4 h-4" />
            <span>
              {combatesDeCategoria.length > 0
                ? 'Regenerar Llave Oficial'
                : 'Generar Llave Oficial'}
            </span>
          </button>
        </form>

        {/* Vista Previa de Inscritos y Combates Generados */}
        <div className="lg:col-span-7 space-y-5">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
            <h3 className="text-base font-bold text-white flex items-center space-x-2 border-b border-slate-800 pb-3">
              <Users className="w-4 h-4 text-blue-400" />
              <span>
                Competidores en {categoriaSeleccionada.replace('_', ' ')} ({inscritosCategoria.length})
              </span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {inscritosCategoria.map(({ insc, atleta, club }) => {
                const esPoomsae = insc.categoriaId.toUpperCase().includes('POOMSAE');
                const estadoInsc = insc.estado || 'PENDIENTE';
                const estiloEstado =
                  estadoInsc === 'APROBADA'
                    ? 'bg-emerald-950 text-emerald-300 border-emerald-700/70'
                    : estadoInsc === 'OBSERVADA'
                      ? 'bg-orange-950 text-orange-300 border-orange-700/70'
                      : estadoInsc === 'RECHAZADA'
                        ? 'bg-rose-950 text-rose-300 border-rose-700/70'
                        : 'bg-amber-950 text-amber-300 border-amber-700/70';
                return (
                  <div
                    key={insc.id}
                    className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <strong className="text-white block truncate">
                        {atleta!.nombre} {atleta!.apellidos}
                      </strong>
                      <span className="text-[11px] text-slate-400 block truncate">{club!.nombre}</span>
                    </div>
                    <div className="flex flex-col items-end gap-1 flex-shrink-0">
                      {!esPoomsae && (
                        <span
                          className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${estiloEstado}`}
                        >
                          {estadoInsc}
                        </span>
                      )}
                      <span className="font-mono text-[10px] text-amber-400 font-bold">
                        {esPoomsae ? atleta!.gradoCinturon : `${atleta!.pesoDeclaradoKg} kg`}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                <Clock className="w-4 h-4 text-emerald-400" />
                <span>Enfrentamientos Generados ({combatesDeCategoria.length})</span>
              </h3>
              {combatesDeCategoria.length > 0 && (
                <Link
                  href="/reportes/llaves"
                  className="text-xs text-blue-400 hover:text-blue-300 font-bold"
                >
                  Ver Árbol Completo →
                </Link>
              )}
            </div>

            {combatesDeCategoria.length > 0 ? (
              <div className="space-y-2">
                {combatesDeCategoria.map((c) => (
                  <div
                    key={c.id}
                    className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="flex items-center space-x-2">
                      <span className="font-mono font-bold text-amber-400">#{c.numeroCombate}</span>
                      <span className="text-slate-500">•</span>
                      <span className="text-slate-300 font-semibold">Ronda {c.ronda}</span>
                      <span className="text-slate-500">•</span>
                      <span className="text-slate-400">
                        Área {c.areaId} ({c.horaEstimada})
                      </span>
                    </div>
                    <div className="text-xs">
                      <span className="text-blue-400 font-bold">
                        {c.nombreAzul || 'Bye / TBD'}
                      </span>{' '}
                      <span className="text-slate-500 mx-1">vs</span>{' '}
                      <span className="text-red-400 font-bold">
                        {c.nombreRojo || 'Bye / TBD'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 text-center py-6">
                Aún no se ha generado la llave para esta categoría. Presiona &quot;Generar Llave Oficial&quot;.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
