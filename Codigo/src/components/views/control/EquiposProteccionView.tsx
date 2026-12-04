'use client';

import React, { useState, useMemo } from 'react';
import { useChampionship } from '@/context/ChampionshipContext';
import { agruparAtletasPorCategoria } from '@/lib/agruparPorCategoria';
import {
  ShieldCheck,
  Search,
  CheckCircle2,
  AlertTriangle,
  XCircle,
} from 'lucide-react';

export const EquiposProteccionView: React.FC = () => {
  const {
    campeonato,
    competidores,
    inscripciones,
    inspecciones,
    clubes,
    combates,
    registrarInspeccion,
  } = useChampionship();

  const [terminoBusqueda, setTerminoBusqueda] = useState('');
  const [inscripcionSeleccionadaId, setInscripcionSeleccionadaId] = useState<string>(
    inscripciones[0]?.id || ''
  );
  const [combateRefId, setCombateRefId] = useState<string>('CONTROL_GENERAL');

  // Checklist obligatorio WT
  const [casco, setCasco] = useState(true);
  const [peto, setPeto] = useState(true);
  const [bucal, setBucal] = useState(true);
  const [guantes, setGuantes] = useState(true);
  const [espinilleras, setEspinilleras] = useState(true);
  const [empeineras, setEmpeineras] = useState(true);

  const [mensaje, setMensaje] = useState<{ tipo: 'ok' | 'alerta'; texto: string } | null>(null);

  const inscripcionActual =
    inscripciones.find((i) => i.id === inscripcionSeleccionadaId) || inscripciones[0];
  const atletaActual = inscripcionActual
    ? competidores.find((c) => c.id === inscripcionActual.competidorId)
    : null;
  const clubActual = atletaActual ? clubes.find((c) => c.id === atletaActual.clubId) : null;

  const inspeccionGuardada = inscripcionActual
    ? inspecciones[`${combateRefId}_${inscripcionActual.id}`] ||
      Object.values(inspecciones).find((ins) => ins.inscripcionId === inscripcionActual.id)
    : undefined;

  const todoCompleto = casco && peto && bucal && guantes && espinilleras && empeineras;

  const handleSeleccionarAtleta = (inscId: string) => {
    setInscripcionSeleccionadaId(inscId);
    setMensaje(null);
    const guardada =
      inspecciones[`${combateRefId}_${inscId}`] ||
      Object.values(inspecciones).find((ins) => ins.inscripcionId === inscId);
    if (guardada) {
      setCasco(guardada.cascoOk);
      setPeto(guardada.petoOk);
      setBucal(guardada.bucalOk);
      setGuantes(guardada.guantesOk);
      setEspinilleras(guardada.espinillerasOk);
      setEmpeineras(guardada.empeinerasOk);
    } else {
      setCasco(true);
      setPeto(true);
      setBucal(true);
      setGuantes(true);
      setEspinilleras(true);
      setEmpeineras(true);
    }
  };

  const handleGuardarInspeccion = () => {
    if (!inscripcionActual) return;
    const conforme = registrarInspeccion(combateRefId, inscripcionActual.id, {
      casco,
      peto,
      bucal,
      guantes,
      espinilleras,
      empeineras,
    });
    setMensaje(
      conforme
        ? {
            tipo: 'ok',
            texto: 'Equipamiento reglamentario completo y aprobado. Atleta autorizado para pasar al área de combate.',
          }
        : {
            tipo: 'alerta',
            texto: 'Inspección registrada como OBSERVADA: Faltan elementos obligatorios de protección WT.',
          }
    );
  };

  const listaFiltrada = useMemo(
    () =>
      inscripciones.filter((insc) => {
        const at = competidores.find((c) => c.id === insc.competidorId);
        if (!at) return false;
        const query = terminoBusqueda.toLowerCase();
        return (
          at.nombre.toLowerCase().includes(query) ||
          at.apellidos.toLowerCase().includes(query) ||
          at.ci.toLowerCase().includes(query)
        );
      }),
    [inscripciones, competidores, terminoBusqueda]
  );

  const gruposEquipos = useMemo(
    () =>
      agruparAtletasPorCategoria(
        listaFiltrada,
        (insc) => competidores.find((c) => c.id === insc.competidorId),
        campeonato.fecha,
        (insc) => insc
      ),
    [listaFiltrada, competidores, campeonato.fecha]
  );

  const elementosEquipo = [
    { id: 'casco', label: 'Casco Protector WT', desc: 'Rojo o Azul según esquina', valor: casco, setter: setCasco },
    { id: 'peto', label: 'Peto / Hogu Oficial', desc: 'Talla reglamentaria y amarres OK', valor: peto, setter: setPeto },
    { id: 'bucal', label: 'Protector Bucal', desc: 'Transparente o blanco obligatorio', valor: bucal, setter: setBucal },
    { id: 'guantes', label: 'Guantes Oficiales WT', desc: 'Sin desgaste ni costuras rotas', valor: guantes, setter: setGuantes },
    { id: 'espinilleras', label: 'Espinilleras / Antebraceras', desc: 'Acolchado reglamentario completo', valor: espinilleras, setter: setEspinilleras },
    { id: 'empeineras', label: 'Empeineras / Medias Electrónicas', desc: 'Sensores o protección íntegra', valor: empeineras, setter: setEmpeineras },
  ];

  const totalVerificados = new Set(
    Object.values(inspecciones)
      .filter((ins) => ins.conforme)
      .map((ins) => ins.inscripcionId)
  ).size;

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* Cabecera */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xl">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400 block mb-1">
            Módulo de Control • Submódulo Equipos de Protección
          </span>
          <h2 className="text-2xl font-black text-white flex items-center space-x-2">
            <ShieldCheck className="w-6 h-6 text-emerald-400" />
            <span>Inspección de Equipos de Protección WT</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Verificación obligatoria de implementos reglamentarios antes del llamado a tatami
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-center">
            <span className="text-[10px] text-slate-400 uppercase font-bold block">Conformes</span>
            <span className="text-sm font-black text-emerald-400 font-mono">
              {totalVerificados} / {inscripciones.length}
            </span>
          </div>

          <div className="relative flex-1 md:w-60">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
            <input
              type="text"
              value={terminoBusqueda}
              onChange={(e) => setTerminoBusqueda(e.target.value)}
              placeholder="Buscar por nombre o CI..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Lista de Atletas */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
          <h3 className="text-sm font-bold text-white border-b border-slate-800 pb-2.5">
            Atletas para Inspección ({listaFiltrada.length})
          </h3>
          <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
            {gruposEquipos.map((grupo) => (
              <div key={grupo.clave} className="space-y-1.5">
                <div className="sticky top-0 z-10 flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-950/95 border border-slate-800 text-[10px]">
                  <span className="font-bold text-amber-300 truncate">
                    {grupo.titulo} • {grupo.genero === 'MASCULINO' ? 'Masc' : 'Fem'} • {grupo.categoriaGrado}
                  </span>
                  <span className="font-mono font-bold text-slate-300 bg-slate-800 px-1.5 py-0.5 rounded flex-shrink-0">
                    {grupo.items.length}
                  </span>
                </div>
                {grupo.items.map(({ item: insc, competidor: at }) => {
                  const cl = clubes.find((c) => c.id === at.clubId);
                  const ins = Object.values(inspecciones).find((x) => x.inscripcionId === insc.id);
                  const seleccionado = insc.id === (inscripcionActual?.id || '');

                  return (
                    <div
                      key={insc.id}
                      onClick={() => handleSeleccionarAtleta(insc.id)}
                      className={`p-3 rounded-xl border cursor-pointer transition ${
                        seleccionado
                          ? 'bg-blue-950/60 border-blue-500 shadow-md'
                          : 'bg-slate-950 border-slate-800 hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-xs text-white truncate">
                          {at.nombre} {at.apellidos}
                        </span>
                        {ins ? (
                          ins.conforme ? (
                            <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 font-bold border border-emerald-800 flex-shrink-0">
                              CONFORME
                            </span>
                          ) : (
                            <span className="text-[10px] px-2 py-0.5 rounded bg-red-950 text-red-400 font-bold border border-red-800 flex-shrink-0">
                              OBSERVADO
                            </span>
                          )
                        ) : (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-400 font-bold border border-slate-700 flex-shrink-0">
                            SIN REVISAR
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1">
                        <span className="truncate">{cl?.nombre}</span>
                        <span className="font-mono text-slate-300">{at.pesoDeclaradoKg} kg</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Checklist de Equipamiento */}
        {atletaActual && inscripcionActual && (
          <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between border-b border-slate-800 pb-4 gap-3">
              <div>
                <span className="text-xs text-emerald-400 font-bold uppercase tracking-wider">
                  Mesa de Control de Equipamiento
                </span>
                <h3 className="text-2xl font-black text-white mt-1">
                  {atletaActual.nombre} {atletaActual.apellidos}
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  Club: <strong className="text-white">{clubActual?.nombre}</strong> | CI:{' '}
                  {atletaActual.ci}
                </p>
              </div>

              <div className="w-full sm:w-56">
                <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                  Referencia de Combate:
                </label>
                <select
                  value={combateRefId}
                  onChange={(e) => setCombateRefId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-xs text-white rounded-lg px-2.5 py-1.5 focus:outline-none"
                >
                  <option value="CONTROL_GENERAL">Control General Pre-Combate</option>
                  {combates.map((c) => (
                    <option key={c.id} value={c.id}>
                      Pelea #{c.numeroCombate} • Área {c.areaId} ({c.horaEstimada})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {elementosEquipo.map((item) => (
                <label
                  key={item.id}
                  className={`flex items-start space-x-3 p-3.5 rounded-xl border cursor-pointer transition ${
                    item.valor
                      ? 'bg-emerald-950/25 border-emerald-700/50'
                      : 'bg-red-950/25 border-red-800/50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={item.valor}
                    onChange={(e) => item.setter(e.target.checked)}
                    className="mt-0.5 rounded text-emerald-500 focus:ring-0"
                  />
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <strong className="text-white">{item.label}</strong>
                      {item.valor ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <XCircle className="w-4 h-4 text-red-400" />
                      )}
                    </div>
                    <span className="text-[11px] text-slate-400 block mt-0.5">{item.desc}</span>
                  </div>
                </label>
              ))}
            </div>

            {mensaje && (
              <div
                className={`p-3.5 rounded-xl text-xs font-medium flex items-start space-x-2 border ${
                  mensaje.tipo === 'ok'
                    ? 'bg-emerald-950/60 border-emerald-600/60 text-emerald-300'
                    : 'bg-amber-950/60 border-amber-600/60 text-amber-300'
                }`}
              >
                {mensaje.tipo === 'ok' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                )}
                <span>{mensaje.texto}</span>
              </div>
            )}

            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-800">
              <div className="text-xs text-slate-400">
                Estado actual del checklist:{' '}
                <strong className={todoCompleto ? 'text-emerald-400' : 'text-red-400'}>
                  {todoCompleto ? '6/6 Elementos Conformes' : 'Incompleto (Faltan implementos)'}
                </strong>
                {inspeccionGuardada && (
                  <span className="block text-[11px] text-slate-500 mt-0.5">
                    Última inspección: {inspeccionGuardada.observaciones}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={handleGuardarInspeccion}
                className={`font-bold text-xs px-5 py-2.5 rounded-xl transition shadow flex items-center justify-center space-x-2 text-white ${
                  todoCompleto
                    ? 'bg-emerald-600 hover:bg-emerald-500'
                    : 'bg-amber-600 hover:bg-amber-500'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {todoCompleto ? 'Aprobar Equipamiento' : 'Registrar Observación de Equipo'}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
