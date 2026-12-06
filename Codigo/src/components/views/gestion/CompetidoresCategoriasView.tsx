'use client';

import React, { useMemo, useState } from 'react';
import { useChampionship } from '@/context/ChampionshipContext';
import {
  CategoriaGrado,
  Genero,
  Modalidad,
  RangoEdad,
} from '@/types';
import {
  agruparAtletasPorCategoria,
  BADGE_GRADO_ESTILO,
  GrupoCategoria,
} from '@/lib/agruparPorCategoria';
import { calcularEdadAlEvento } from '@/core/rules/classificationEngine';
import {
  CATALOGO_FORMAS_POOMSAE,
  obtenerFormasObligatoriasPorCategoria,
} from '@/core/rules/poomsaeEngine';
import { EditarInscripcionModal } from '@/components/views/EditarInscripcionModal';
import {
  Users,
  Layers,
  Sparkles,
  Dices,
  Pencil,
  Trash2,
  Search,
  Filter,
  RotateCcw,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Printer,
  SlidersHorizontal,
  Building2,
  Award,
  Clock,
  X,
} from 'lucide-react';

const ETIQUETA_RANGO_EDAD: Record<RangoEdad, string> = {
  PRE_INFANTIL_A: 'Pre-infantiles A (6–7)',
  PRE_INFANTIL_B: 'Pre-infantiles B (8–9)',
  INFANTIL: 'Infantiles (10–11)',
  CADETE: 'Cadetes (12–14)',
  JUVENIL: 'Juveniles (15–17)',
  MAYOR: 'Mayores (18–34)',
  MASTER_U45: 'Master U-45 (35–44)',
  MASTER_U55: 'Master U-55 (45–54)',
  MASTER_PLUS55: 'Master +55 (55+)',
};

const ESTILO_ESTADO_INSC: Record<string, string> = {
  APROBADA: 'bg-emerald-950/80 text-emerald-300 border-emerald-700/60',
  PENDIENTE: 'bg-amber-950/80 text-amber-300 border-amber-700/60',
  OBSERVADA: 'bg-orange-950/80 text-orange-300 border-orange-700/60',
  RECHAZADA: 'bg-rose-950/80 text-rose-300 border-rose-700/60',
};

export const CompetidoresCategoriasView: React.FC = () => {
  const {
    campeonato,
    usuarioActual,
    clubes,
    competidores,
    inscripciones,
    sorteosFormas,
    ajustarDatosAtletaAdmin,
    eliminarInscripcionAdmin,
    sortearFormasCategoria,
    limpiarSorteoFormasCategoria,
  } = useChampionship();

  const esAdmin = usuarioActual.rol === 'ADMINISTRADOR';

  // Filtros
  const [busqueda, setBusqueda] = useState('');
  const [filtroModalidad, setFiltroModalidad] = useState<'TODAS' | Modalidad>('TODAS');
  const [filtroGenero, setFiltroGenero] = useState<'TODOS' | Genero>('TODOS');
  const [filtroGrado, setFiltroGrado] = useState<'TODOS' | CategoriaGrado>('TODOS');
  const [filtroEdad, setFiltroEdad] = useState<'TODOS' | RangoEdad>('TODOS');
  const [filtroClubId, setFiltroClubId] = useState<string>('TODOS');

  // Configuración del sorteo de formas
  const [cantidadFormasGlobal, setCantidadFormasGlobal] = useState<1 | 2>(2);
  const [cantidadPorCategoria, setCantidadPorCategoria] = useState<Record<string, 1 | 2>>({});
  const [poolPersonalizadoPorCategoria, setPoolPersonalizadoPorCategoria] = useState<
    Record<string, string[]>
  >({});
  const [configPoolAbiertoClave, setConfigPoolAbiertoClave] = useState<string | null>(null);

  // Modal de edición de atleta (solo Admin)
  const [inscripcionEditandoId, setInscripcionEditandoId] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  // Agrupación completa para conteos globales
  const todosLosGrupos = useMemo(
    () =>
      agruparAtletasPorCategoria(
        inscripciones,
        (insc) => competidores.find((c) => c.id === insc.competidorId),
        campeonato.fecha,
        (insc) => insc
      ),
    [inscripciones, competidores, campeonato.fecha]
  );

  // Aplicar filtros sobre los competidores y categorías
  const gruposFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();

    return todosLosGrupos
      .filter((grupo) => {
        if (filtroModalidad !== 'TODAS' && grupo.modalidad !== filtroModalidad) return false;
        if (filtroGenero !== 'TODOS' && grupo.genero !== filtroGenero) return false;
        if (filtroGrado !== 'TODOS' && grupo.categoriaGrado !== filtroGrado) return false;
        if (filtroEdad !== 'TODOS' && grupo.rangoEdad !== filtroEdad) return false;
        return true;
      })
      .map((grupo) => {
        const itemsFiltrados = grupo.items.filter(({ item: insc, competidor: at }) => {
          if (filtroClubId !== 'TODOS' && insc.clubId !== filtroClubId) return false;
          if (!q) return true;
          const club = clubes.find((c) => c.id === insc.clubId);
          return (
            at.nombre.toLowerCase().includes(q) ||
            at.apellidos.toLowerCase().includes(q) ||
            `${at.nombre} ${at.apellidos}`.toLowerCase().includes(q) ||
            (at.ci || '').toLowerCase().includes(q) ||
            (at.email || '').toLowerCase().includes(q) ||
            (club?.nombre || '').toLowerCase().includes(q) ||
            grupo.titulo.toLowerCase().includes(q) ||
            at.gradoCinturon.toLowerCase().includes(q)
          );
        });
        return { ...grupo, items: itemsFiltrados };
      })
      .filter((grupo) => grupo.items.length > 0);
  }, [
    todosLosGrupos,
    busqueda,
    filtroModalidad,
    filtroGenero,
    filtroGrado,
    filtroEdad,
    filtroClubId,
    clubes,
  ]);

  const totalAtletasFiltrados = useMemo(
    () => gruposFiltrados.reduce((acc, g) => acc + g.items.length, 0),
    [gruposFiltrados]
  );

  const clubesActivosEnFiltro = useMemo(() => {
    const ids = new Set<string>();
    gruposFiltrados.forEach((g) => g.items.forEach(({ item }) => ids.add(item.clubId)));
    return ids.size;
  }, [gruposFiltrados]);

  const gruposPoomsaeVisibles = useMemo(
    () => gruposFiltrados.filter((g) => g.modalidad === 'POOMSAE'),
    [gruposFiltrados]
  );

  const categoriasSorteadasCount = useMemo(
    () => gruposPoomsaeVisibles.filter((g) => Boolean(sorteosFormas[g.clave])).length,
    [gruposPoomsaeVisibles, sorteosFormas]
  );

  const hayFiltrosActivos =
    Boolean(busqueda.trim()) ||
    filtroModalidad !== 'TODAS' ||
    filtroGenero !== 'TODOS' ||
    filtroGrado !== 'TODOS' ||
    filtroEdad !== 'TODOS' ||
    filtroClubId !== 'TODOS';

  const limpiarFiltros = () => {
    setBusqueda('');
    setFiltroModalidad('TODAS');
    setFiltroGenero('TODOS');
    setFiltroGrado('TODOS');
    setFiltroEdad('TODOS');
    setFiltroClubId('TODOS');
  };

  const obtenerPoolEfectivo = (grupo: GrupoCategoria<(typeof inscripciones)[number]>): string[] => {
    const custom = poolPersonalizadoPorCategoria[grupo.clave];
    if (custom && custom.length > 0) return custom;
    return obtenerFormasObligatoriasPorCategoria(grupo.categoriaGrado, grupo.rangoEdad);
  };

  const toggleFormaEnPool = (
    grupo: GrupoCategoria<(typeof inscripciones)[number]>,
    nombreForma: string
  ) => {
    const actual = obtenerPoolEfectivo(grupo);
    const existe = actual.includes(nombreForma);
    const siguiente = existe
      ? actual.filter((f) => f !== nombreForma)
      : [...actual, nombreForma];
    if (siguiente.length === 0) return;
    setPoolPersonalizadoPorCategoria((prev) => ({ ...prev, [grupo.clave]: siguiente }));
  };

  const restaurarPoolOficial = (clave: string) => {
    setPoolPersonalizadoPorCategoria((prev) => {
      const copia = { ...prev };
      delete copia[clave];
      return copia;
    });
  };

  const handleSortearCategoria = (grupo: GrupoCategoria<(typeof inscripciones)[number]>) => {
    setMensaje(null);
    const cantidad = cantidadPorCategoria[grupo.clave] ?? cantidadFormasGlobal;
    const pool = obtenerPoolEfectivo(grupo);
    const res = sortearFormasCategoria({
      categoriaClave: grupo.clave,
      categoriaTitulo: `${grupo.titulo} (${grupo.genero === 'MASCULINO' ? 'Masc.' : 'Fem.'} • ${grupo.categoriaGrado})`,
      modalidad: grupo.modalidad,
      rangoEdad: grupo.rangoEdad,
      rangoEdadTexto: grupo.rangoEdadTexto,
      genero: grupo.genero,
      categoriaGrado: grupo.categoriaGrado,
      cantidadFormas: cantidad,
      formasPersonalizadas: pool,
    });
    setMensaje({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
  };

  const handleSortearTodasVisibles = () => {
    if (!esAdmin || gruposPoomsaeVisibles.length === 0) return;
    setMensaje(null);
    let sorteadas = 0;
    for (const grupo of gruposPoomsaeVisibles) {
      const cantidad = cantidadPorCategoria[grupo.clave] ?? cantidadFormasGlobal;
      const pool = obtenerPoolEfectivo(grupo);
      const res = sortearFormasCategoria({
        categoriaClave: grupo.clave,
        categoriaTitulo: `${grupo.titulo} (${grupo.genero === 'MASCULINO' ? 'Masc.' : 'Fem.'} • ${grupo.categoriaGrado})`,
        modalidad: grupo.modalidad,
        rangoEdad: grupo.rangoEdad,
        rangoEdadTexto: grupo.rangoEdadTexto,
        genero: grupo.genero,
        categoriaGrado: grupo.categoriaGrado,
        cantidadFormas: cantidad,
        formasPersonalizadas: pool,
      });
      if (res.exito) sorteadas++;
    }
    setMensaje({
      tipo: 'ok',
      texto: `Sorteo de formas ejecutado correctamente para ${sorteadas} categoría(s) de Poomsae.`,
    });
  };

  const handleEliminarCompetidor = (inscripcionId: string, nombreAtleta: string) => {
    if (!esAdmin) return;
    const confirmado = window.confirm(
      `¿Confirmas eliminar al competidor "${nombreAtleta}" de las inscripciones del campeonato?`
    );
    if (!confirmado) return;
    setMensaje(null);
    const res = eliminarInscripcionAdmin(inscripcionId);
    setMensaje({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
  };

  const inscripcionEnEdicion = inscripcionEditandoId
    ? inscripciones.find((i) => i.id === inscripcionEditandoId) || null
    : null;
  const atletaEnEdicion = inscripcionEnEdicion
    ? competidores.find((c) => c.id === inscripcionEnEdicion.competidorId) || null
    : null;

  const listaSorteosRealizados = useMemo(
    () =>
      Object.values(sorteosFormas)
        .filter((s) => s.modalidad === 'POOMSAE')
        .sort((a, b) => b.fechaHoraSorteo.localeCompare(a.fechaHoraSorteo)),
    [sorteosFormas]
  );

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* Cabecera Principal */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-fuchsia-950/40 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-fuchsia-400">
              Módulo de Gestión • Competidores y Formas (Poomsae)
            </span>
            <span
              className={`inline-flex items-center space-x-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                esAdmin
                  ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700/70'
                  : 'bg-slate-800 text-slate-300 border-slate-700'
              }`}
            >
              <ShieldCheck className="w-3 h-3" />
              <span>
                {esAdmin
                  ? 'Administrador: Ajustes de Atletas y Sorteo Habilitados'
                  : 'Modo Consulta (Solo Lectura)'}
              </span>
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-white flex items-center space-x-2.5">
            <Layers className="w-6 h-6 text-fuchsia-400 flex-shrink-0" />
            <span>Competidores por Categorías y Sorteo de Formas</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-3xl">
            Listado oficial de atletas agrupados por categoría reglamentaria WT / FBT para{' '}
            <strong className="text-amber-300">{campeonato.nombre}</strong>. El Administrador puede
            ajustar datos de cada competidor con recálculo automático y sortear las formas obligatorias de Poomsae por categoría.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          {esAdmin && (
            <>
              <div className="flex items-center bg-slate-950 border border-slate-800 rounded-xl p-1 text-[11px]">
                <button
                  type="button"
                  onClick={() => setCantidadFormasGlobal(1)}
                  className={`px-2.5 py-1 rounded-lg font-bold transition ${
                    cantidadFormasGlobal === 1
                      ? 'bg-fuchsia-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  1 Forma
                </button>
                <button
                  type="button"
                  onClick={() => setCantidadFormasGlobal(2)}
                  className={`px-2.5 py-1 rounded-lg font-bold transition ${
                    cantidadFormasGlobal === 2
                      ? 'bg-fuchsia-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  2 Formas
                </button>
              </div>

              <button
                type="button"
                disabled={gruposPoomsaeVisibles.length === 0}
                onClick={handleSortearTodasVisibles}
                className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-fuchsia-600 to-indigo-600 hover:from-fuchsia-500 hover:to-indigo-500 text-white text-xs font-bold shadow transition disabled:opacity-40"
              >
                <Dices className="w-4 h-4" />
                <span>Sortear Poomsae ({gruposPoomsaeVisibles.length})</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold transition"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimir</span>
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-400 flex items-center justify-center flex-shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block">
              Competidores
            </span>
            <strong className="text-xl font-black text-white">
              {totalAtletasFiltrados}
              {hayFiltrosActivos && (
                <span className="text-xs font-normal text-slate-400"> / {inscripciones.length}</span>
              )}
            </strong>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 flex items-center justify-center flex-shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block">
              Categorías Listadas
            </span>
            <strong className="text-xl font-black text-white">{gruposFiltrados.length}</strong>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-fuchsia-500/15 border border-fuchsia-500/30 text-fuchsia-400 flex items-center justify-center flex-shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block">
              Formas Sorteadas (Poomsae)
            </span>
            <strong className="text-xl font-black text-fuchsia-300">
              {categoriasSorteadasCount}
              <span className="text-xs font-normal text-slate-400"> / {gruposPoomsaeVisibles.length}</span>
            </strong>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center flex-shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block">
              Clubes Representados
            </span>
            <strong className="text-xl font-black text-white">{clubesActivosEnFiltro}</strong>
          </div>
        </div>
      </div>

      {/* Mensaje de estado */}
      {mensaje && (
        <div
          className={`p-3.5 rounded-xl text-xs flex items-center justify-between gap-2 border ${
            mensaje.tipo === 'ok'
              ? 'bg-emerald-950/80 border-emerald-700/60 text-emerald-200'
              : 'bg-rose-950/80 border-rose-700/60 text-rose-200'
          }`}
        >
          <div className="flex items-center space-x-2">
            {mensaje.tipo === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
            )}
            <span className="font-medium">{mensaje.texto}</span>
          </div>
          <button
            type="button"
            onClick={() => setMensaje(null)}
            className="p-1 rounded hover:bg-white/10"
            aria-label="Cerrar mensaje"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Barra de Filtros */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center space-x-2 text-xs font-bold text-slate-300">
            <Filter className="w-3.5 h-3.5 text-blue-400" />
            <span>Filtros de Categorías y Competidores</span>
          </div>
          {hayFiltrosActivos && (
            <button
              type="button"
              onClick={limpiarFiltros}
              className="inline-flex items-center space-x-1 text-[11px] font-bold text-amber-300 hover:text-amber-200"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Limpiar filtros</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs">
          <div className="sm:col-span-2 lg:col-span-2 relative">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar atleta, C.I., club, cinturón..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-white focus:outline-none focus:border-fuchsia-500"
            />
          </div>

          <select
            value={filtroModalidad}
            onChange={(e) => setFiltroModalidad(e.target.value as 'TODAS' | Modalidad)}
            aria-label="Filtrar por modalidad"
            className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-white focus:outline-none focus:border-fuchsia-500"
          >
            <option value="TODAS">Modalidad: Todas</option>
            <option value="POOMSAE">Solo POOMSAE</option>
            <option value="KYORUGUI">Solo KYORUGUI</option>
          </select>

          <select
            value={filtroGenero}
            onChange={(e) => setFiltroGenero(e.target.value as 'TODOS' | Genero)}
            aria-label="Filtrar por género"
            className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-white focus:outline-none focus:border-fuchsia-500"
          >
            <option value="TODOS">Género: Todos</option>
            <option value="MASCULINO">Masculino</option>
            <option value="FEMENINO">Femenino</option>
          </select>

          <select
            value={filtroGrado}
            onChange={(e) => setFiltroGrado(e.target.value as 'TODOS' | CategoriaGrado)}
            aria-label="Filtrar por categoría de grado"
            className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-white focus:outline-none focus:border-fuchsia-500"
          >
            <option value="TODOS">Grado: Todos</option>
            <option value="FOMENTO">Fomento</option>
            <option value="INICIAL">Inicial</option>
            <option value="INTERMEDIO">Intermedio</option>
            <option value="AVANZADO">Avanzado (Dan)</option>
          </select>

          <select
            value={filtroEdad}
            onChange={(e) => setFiltroEdad(e.target.value as 'TODOS' | RangoEdad)}
            aria-label="Filtrar por rango de edad"
            className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-white focus:outline-none focus:border-fuchsia-500"
          >
            <option value="TODOS">Edad: Todos</option>
            {(Object.keys(ETIQUETA_RANGO_EDAD) as RangoEdad[]).map((r) => (
              <option key={r} value={r}>
                {ETIQUETA_RANGO_EDAD[r]}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[11px] text-slate-400 font-semibold">Club / Dojang:</span>
          <select
            value={filtroClubId}
            onChange={(e) => setFiltroClubId(e.target.value)}
            aria-label="Filtrar por club"
            className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-amber-300 font-semibold focus:outline-none focus:border-fuchsia-500"
          >
            <option value="TODOS">Todos los clubes ({clubes.length})</option>
            {clubes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre} ({c.municipioId})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Listado de Competidores agrupados por Categoría + Sorteo de Formas */}
      {gruposFiltrados.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center space-y-2">
          <Users className="w-10 h-10 text-slate-600 mx-auto" />
          <p className="text-sm font-bold text-slate-300">
            No se encontraron competidores para los filtros seleccionados.
          </p>
          <p className="text-xs text-slate-500">
            Prueba limpiando los filtros o registra nuevos atletas desde Inscripción de Atletas.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {gruposFiltrados.map((grupo) => {
            const sorteo = sorteosFormas[grupo.clave];
            const poolOficial = obtenerFormasObligatoriasPorCategoria(
              grupo.categoriaGrado,
              grupo.rangoEdad
            );
            const poolEfectivo = obtenerPoolEfectivo(grupo);
            const tienePoolPersonalizado = Boolean(poolPersonalizadoPorCategoria[grupo.clave]);
            const cantidadCat = cantidadPorCategoria[grupo.clave] ?? cantidadFormasGlobal;
            const configAbierto = configPoolAbiertoClave === grupo.clave;

            return (
              <div
                key={grupo.clave}
                className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden"
              >
                {/* Cabecera de la Categoría */}
                <div className="px-4 sm:px-5 py-3.5 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 border-b border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border ${
                        grupo.modalidad === 'POOMSAE'
                          ? 'bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-500/40'
                          : 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
                      }`}
                    >
                      {grupo.modalidad}
                    </span>
                    <h3 className="text-sm sm:text-base font-black text-white">{grupo.titulo}</h3>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                        grupo.genero === 'MASCULINO'
                          ? 'bg-blue-950/80 text-blue-300 border-blue-800/60'
                          : 'bg-pink-950/80 text-pink-300 border-pink-800/60'
                      }`}
                    >
                      {grupo.genero === 'MASCULINO' ? 'Masculino' : 'Femenino'}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded border ${BADGE_GRADO_ESTILO[grupo.categoriaGrado]}`}
                    >
                      {grupo.categoriaGrado}
                    </span>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-800 text-white">
                      {grupo.items.length} {grupo.items.length === 1 ? 'competidor' : 'competidores'}
                    </span>
                  </div>

                  {/* Controles rápidos de Sorteo de Formas (Exclusivo categorías POOMSAE y solo Admin) */}
                  {esAdmin && grupo.modalidad === 'POOMSAE' && (
                    <div className="flex flex-wrap items-center gap-2 print:hidden">
                      <select
                        value={cantidadCat}
                        onChange={(e) =>
                          setCantidadPorCategoria((prev) => ({
                            ...prev,
                            [grupo.clave]: Number(e.target.value) === 1 ? 1 : 2,
                          }))
                        }
                        aria-label="Cantidad de formas a sortear"
                        className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-[11px] font-bold text-slate-200 focus:outline-none focus:border-fuchsia-500"
                      >
                        <option value={1}>1 Forma</option>
                        <option value={2}>2 Formas</option>
                      </select>

                      <button
                        type="button"
                        onClick={() =>
                          setConfigPoolAbiertoClave((prev) =>
                            prev === grupo.clave ? null : grupo.clave
                          )
                        }
                        className={`inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition ${
                          configAbierto || tienePoolPersonalizado
                            ? 'bg-amber-950/60 border-amber-600/60 text-amber-200'
                            : 'bg-slate-950 hover:bg-slate-800 border-slate-700 text-slate-300'
                        }`}
                        title="Configurar pool de formas habilitadas para el sorteo de esta categoría"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        <span>Pool ({poolEfectivo.length})</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSortearCategoria(grupo)}
                        className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-fuchsia-600 to-purple-600 hover:from-fuchsia-500 hover:to-purple-500 text-white text-[11px] font-bold shadow transition"
                      >
                        <Dices className="w-3.5 h-3.5" />
                        <span>{sorteo ? 'Re-sortear Formas' : 'Sortear Formas'}</span>
                      </button>

                      {sorteo && (
                        <button
                          type="button"
                          onClick={() => {
                            const res = limpiarSorteoFormasCategoria(grupo.clave);
                            setMensaje({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
                          }}
                          className="p-1.5 rounded-lg bg-slate-950 hover:bg-rose-950/70 text-slate-400 hover:text-rose-300 border border-slate-800 transition"
                          title="Limpiar sorteo de esta categoría"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Franja de Resultado del Sorteo de Formas (Exclusivo categorías POOMSAE) */}
                {grupo.modalidad === 'POOMSAE' && (
                <div
                  className={`px-4 sm:px-5 py-3 border-b border-slate-800/80 ${
                    sorteo ? 'bg-fuchsia-950/20' : 'bg-slate-950/40'
                  }`}
                >
                  {sorteo ? (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center space-x-1 text-[10px] font-black uppercase tracking-wider text-fuchsia-300">
                          <Sparkles className="w-3.5 h-3.5 text-fuchsia-400" />
                          <span>Formas Sorteadas:</span>
                        </span>
                        {sorteo.formasSorteadas.map((forma, idx) => (
                          <span
                            key={`${grupo.clave}-${forma}-${idx}`}
                            className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-lg bg-gradient-to-r from-fuchsia-600/30 to-indigo-600/30 border border-fuchsia-400/50 text-white text-xs font-extrabold shadow-sm"
                          >
                            <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-fuchsia-500/40 text-fuchsia-100">
                              {idx === 0 ? '1ra' : '2da'}
                            </span>
                            <span>{forma}</span>
                          </span>
                        ))}
                      </div>
                      <div className="flex items-center space-x-1.5 text-[10px] text-slate-400 font-mono">
                        <Clock className="w-3 h-3 text-slate-500" />
                        <span>
                          {new Date(sorteo.fechaHoraSorteo).toLocaleString('es-BO', {
                            day: '2-digit',
                            month: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}{' '}
                          • {sorteo.sorteadoPor}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <div className="flex flex-wrap items-center gap-1.5 text-slate-400">
                        <Sparkles className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
                        <span className="font-semibold text-slate-300">
                          Formas obligatorias ({poolEfectivo.length}):
                        </span>
                        <span className="text-slate-400">
                          {poolEfectivo.join(' • ')}
                        </span>
                      </div>
                      <span className="text-[10px] italic text-slate-500">
                        Pendiente de sorteo
                      </span>
                    </div>
                  )}

                  {/* Panel desplegable de personalización del Pool de Formas (Solo Admin) */}
                  {esAdmin && configAbierto && (
                    <div className="mt-3 pt-3 border-t border-slate-800/90 space-y-2.5 print:hidden">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-amber-300">
                          Seleccionar formas elegibles para el sorteo de esta categoría (mínimo 1):
                        </span>
                        <div className="flex items-center gap-2">
                          {tienePoolPersonalizado && (
                            <button
                              type="button"
                              onClick={() => restaurarPoolOficial(grupo.clave)}
                              className="text-[10px] font-bold text-sky-300 hover:text-sky-200 underline"
                            >
                              Restaurar obligatorias WT ({poolOficial.length})
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setConfigPoolAbiertoClave(null)}
                            className="text-[10px] font-bold text-slate-400 hover:text-white"
                          >
                            Cerrar
                          </button>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {CATALOGO_FORMAS_POOMSAE.map((forma) => {
                          const seleccionada = poolEfectivo.includes(forma.nombre);
                          const esOficial = poolOficial.includes(forma.nombre);
                          return (
                            <button
                              key={forma.id}
                              type="button"
                              onClick={() => toggleFormaEnPool(grupo, forma.nombre)}
                              className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition ${
                                seleccionada
                                  ? 'bg-fuchsia-600/30 border-fuchsia-400/70 text-white'
                                  : 'bg-slate-950 border-slate-800 text-slate-500 hover:text-slate-300'
                              }`}
                              title={
                                esOficial
                                  ? 'Forma obligatoria reglamentaria WT para esta categoría'
                                  : 'Forma opcional adicional'
                              }
                            >
                              {forma.nombreCorto}
                              {esOficial && (
                                <span className="ml-1 text-[9px] text-amber-300">★</span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
                )}

                {/* Tabla de Competidores de la Categoría */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-950/70 text-slate-400 uppercase font-semibold text-[10px] border-b border-slate-800">
                      <tr>
                        <th className="py-2.5 px-3 text-center w-10">#</th>
                        <th className="py-2.5 px-3">Competidor</th>
                        <th className="py-2.5 px-3 text-center">Edad (Inicio)</th>
                        <th className="py-2.5 px-3">Club / Dojang</th>
                        <th className="py-2.5 px-3">Cinturón</th>
                        <th className="py-2.5 px-3 text-right">Peso (kg)</th>
                        <th className="py-2.5 px-3 text-center">Estado</th>
                        {esAdmin && <th className="py-2.5 px-3 text-right print:hidden">Ajustes</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80 text-slate-300">
                      {grupo.items.map(({ item: insc, competidor: at }, idxAtleta) => {
                        const club = clubes.find((c) => c.id === insc.clubId);
                        const edadInicio = calcularEdadAlEvento(at.fechaNacimiento, campeonato.fecha);

                        return (
                          <tr key={insc.id} className="hover:bg-slate-800/35 transition">
                            <td className="py-2.5 px-3 text-center font-mono text-slate-500">
                              {idxAtleta + 1}
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="font-bold text-white">
                                {at.nombre} {at.apellidos}
                              </div>
                              <div className="text-[10px] text-slate-500 font-mono">
                                CI: {at.ci || 'S/N'}
                                {at.email ? ` • ${at.email}` : ''}
                              </div>
                            </td>
                            <td className="py-2.5 px-3 text-center font-mono text-slate-200 whitespace-nowrap">
                              {edadInicio} años
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="text-slate-200 font-medium">
                                {club?.nombre || insc.clubId}
                              </div>
                              {club?.municipioId && (
                                <div className="text-[10px] text-slate-500">{club.municipioId}</div>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-slate-200">{at.gradoCinturon}</td>
                            <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-200 whitespace-nowrap">
                              {at.pesoDeclaradoKg > 0 ? `${at.pesoDeclaradoKg.toFixed(1)} kg` : 'Libre'}
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              <span
                                className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                                  ESTILO_ESTADO_INSC[insc.estado] ||
                                  'bg-slate-800 text-slate-300 border-slate-700'
                                }`}
                              >
                                {insc.estado}
                              </span>
                            </td>
                            {esAdmin && (
                              <td className="py-2.5 px-3 text-right print:hidden">
                                <div className="inline-flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setMensaje(null);
                                      setInscripcionEditandoId(insc.id);
                                    }}
                                    className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-indigo-600/25 hover:bg-indigo-600 text-indigo-200 hover:text-white border border-indigo-500/50 font-bold text-[11px] transition"
                                    title="Ajustar datos del competidor (nombre, club, fecha, peso, cinturón, modalidad)"
                                  >
                                    <Pencil className="w-3 h-3" />
                                    <span>Ajustar</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleEliminarCompetidor(
                                        insc.id,
                                        `${at.nombre} ${at.apellidos}`
                                      )
                                    }
                                    className="inline-flex items-center space-x-1 px-2 py-1 rounded-lg bg-rose-950/70 hover:bg-rose-700 text-rose-200 border border-rose-700/60 font-bold text-[11px] transition"
                                    title="Eliminar competidor de las inscripciones"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Resumen Consolidado (Acta de Sorteo de Formas) */}
      {listaSorteosRealizados.length > 0 && (
        <div className="bg-slate-900 border border-fuchsia-800/50 rounded-2xl p-5 shadow-xl space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <h3 className="text-base font-black text-white flex items-center space-x-2">
              <Award className="w-5 h-5 text-fuchsia-400" />
              <span>Acta Consolidada de Sorteo de Formas ({listaSorteosRealizados.length})</span>
            </h3>
            <span className="text-[11px] text-slate-400">{campeonato.nombre}</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 text-slate-400 uppercase font-semibold text-[10px]">
                <tr>
                  <th className="py-2 px-3">Categoría</th>
                  <th className="py-2 px-3">Modalidad</th>
                  <th className="py-2 px-3">1ra Forma Sorteada</th>
                  <th className="py-2 px-3">2da Forma Sorteada</th>
                  <th className="py-2 px-3 text-right">Fecha / Hora</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-slate-200">
                {listaSorteosRealizados.map((s) => (
                  <tr key={s.categoriaClave} className="hover:bg-slate-800/30">
                    <td className="py-2.5 px-3 font-bold text-white">{s.categoriaTitulo}</td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                          s.modalidad === 'POOMSAE'
                            ? 'bg-fuchsia-950/70 text-fuchsia-300 border-fuchsia-700/60'
                            : 'bg-indigo-950/70 text-indigo-300 border-indigo-700/60'
                        }`}
                      >
                        {s.modalidad}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-bold text-fuchsia-300">
                      {s.formasSorteadas[0] || '--'}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-amber-300">
                      {s.formasSorteadas[1] || '— (1 forma)'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-[11px] text-slate-400">
                      {new Date(s.fechaHoraSorteo).toLocaleString('es-BO', {
                        day: '2-digit',
                        month: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal de Ajuste de Datos de Atleta (Exclusivo Administrador) */}
      {esAdmin && inscripcionEnEdicion && atletaEnEdicion && (
        <EditarInscripcionModal
          inscripcion={inscripcionEnEdicion}
          atleta={atletaEnEdicion}
          clubes={clubes}
          fechaEvento={campeonato.fecha}
          etiquetaContexto="Ajuste de Datos de Atleta • Exclusivo Administrador"
          permitirCambiarModalidad
          onCerrar={() => setInscripcionEditandoId(null)}
          onGuardar={(inscId, datos) => {
            const res = ajustarDatosAtletaAdmin(inscId, datos);
            setMensaje({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
            return res;
          }}
        />
      )}
    </div>
  );
};
