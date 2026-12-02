'use client';

import React, { useState } from 'react';
import { useChampionship } from '@/context/ChampionshipContext';
import {
  CategoriaCompetencia,
  Modalidad,
  Genero,
  RangoEdad,
  CategoriaGrado,
  DivisionPesoNombre,
} from '@/types';
import {
  GRADOS_CINTURON_POR_CATEGORIA,
  ETIQUETA_CATEGORIA_GRADO,
} from '@/core/rules/classificationEngine';
import {
  Layers,
  PlusCircle,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Filter,
  CloudUpload,
  Database,
  Pencil,
  X,
  Search,
  RefreshCw,
} from 'lucide-react';

export const CategoriasView: React.FC = () => {
  const {
    categorias,
    categoriasSincronizadasFirestore,
    cantidadCategoriasEnFirestore,
    agregarCategoria,
    actualizarCategoria,
    eliminarCategoria,
    migrarCatalogoCategoriasFirestore,
  } = useChampionship();

  // Estado del formulario (crear o editar)
  const [editandoCat, setEditandoCat] = useState<CategoriaCompetencia | null>(null);
  const [modalidad, setModalidad] = useState<Modalidad>('KYORUGUI');
  const [genero, setGenero] = useState<Genero>('MASCULINO');
  const [rangoEdad, setRangoEdad] = useState<RangoEdad>('CADETE');
  const [categoriaGrado, setCategoriaGrado] = useState<CategoriaGrado>('INTERMEDIO');
  const [divisionPeso, setDivisionPeso] = useState<DivisionPesoNombre>('WELTER');
  const [pesoMin, setPesoMin] = useState<string>('49.01');
  const [pesoMax, setPesoMax] = useState<string>('53');
  const [descripcion, setDescripcion] = useState('');

  // Filtros
  const [filtroModalidad, setFiltroModalidad] = useState<string>('TODAS');
  const [filtroEdad, setFiltroEdad] = useState<string>('TODOS');
  const [busqueda, setBusqueda] = useState('');

  // Estados de operación Firestore
  const [guardando, setGuardando] = useState(false);
  const [migrando, setMigrando] = useState(false);
  const [mensaje, setMensaje] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  const limpiarFormulario = () => {
    setEditandoCat(null);
    setModalidad('KYORUGUI');
    setGenero('MASCULINO');
    setRangoEdad('CADETE');
    setCategoriaGrado('INTERMEDIO');
    setDivisionPeso('WELTER');
    setPesoMin('49.01');
    setPesoMax('53');
    setDescripcion('');
  };

  const cargarParaEditar = (cat: CategoriaCompetencia) => {
    setEditandoCat(cat);
    setModalidad(cat.modalidad);
    setGenero(cat.genero);
    setRangoEdad(cat.rangoEdad);
    setCategoriaGrado(cat.categoriaGrado);
    setDivisionPeso(cat.nombreDivisionPeso || 'LIBRE');
    setPesoMin(cat.pesoMinKg !== undefined ? String(cat.pesoMinKg) : '');
    setPesoMax(cat.pesoMaxKg !== undefined ? String(cat.pesoMaxKg) : '');
    setDescripcion(cat.descripcion);
    setMensaje(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMensaje(null);
    setGuardando(true);

    try {
      const descFinal =
        descripcion.trim() ||
        `${rangoEdad.replace(/_/g, ' ')} ${genero} ${
          modalidad === 'KYORUGUI' ? `${divisionPeso} (-${pesoMax || '∞'} kg)` : 'Poomsae'
        } • ${categoriaGrado}`;

      if (editandoCat) {
        const res = await actualizarCategoria({
          ...editandoCat,
          modalidad,
          genero,
          rangoEdad,
          categoriaGrado,
          nombreDivisionPeso: modalidad === 'KYORUGUI' ? divisionPeso : 'LIBRE',
          pesoMinKg: modalidad === 'KYORUGUI' && pesoMin !== '' ? Number(pesoMin) : undefined,
          pesoMaxKg: modalidad === 'KYORUGUI' && pesoMax !== '' ? Number(pesoMax) : undefined,
          descripcion: descFinal,
        });
        setMensaje({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
        if (res.exito) limpiarFormulario();
      } else {
        const res = await agregarCategoria({
          modalidad,
          genero,
          rangoEdad,
          categoriaGrado,
          nombreDivisionPeso: modalidad === 'KYORUGUI' ? divisionPeso : 'LIBRE',
          pesoMinKg: modalidad === 'KYORUGUI' && pesoMin !== '' ? Number(pesoMin) : undefined,
          pesoMaxKg: modalidad === 'KYORUGUI' && pesoMax !== '' ? Number(pesoMax) : undefined,
          descripcion: descFinal,
        });
        setMensaje({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
        if (res.exito) setDescripcion('');
      }
    } finally {
      setGuardando(false);
    }
  };

  const handleEliminar = async (categoriaId: string) => {
    setMensaje(null);
    const res = await eliminarCategoria(categoriaId);
    setMensaje({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
    if (editandoCat?.id === categoriaId) {
      limpiarFormulario();
    }
  };

  const handleMigrarCatalogoWT = async () => {
    setMensaje(null);
    setMigrando(true);
    try {
      const res = await migrarCatalogoCategoriasFirestore(true);
      setMensaje({ tipo: res.exito ? 'ok' : 'error', texto: res.mensaje });
    } finally {
      setMigrando(false);
    }
  };

  const categoriasFiltradas = categorias
    .filter((c) => (filtroModalidad === 'TODAS' ? true : c.modalidad === filtroModalidad))
    .filter((c) => (filtroEdad === 'TODOS' ? true : c.rangoEdad === filtroEdad))
    .filter((c) => {
      if (!busqueda.trim()) return true;
      const q = busqueda.toLowerCase();
      return (
        c.descripcion.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q) ||
        c.genero.toLowerCase().includes(q)
      );
    });

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* Encabezado y Estado de Cloud Firestore */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              Módulo de Gestión • Submódulo Administración de Categorías
            </span>
            <span
              className={`inline-flex items-center space-x-1.5 text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                categoriasSincronizadasFirestore && cantidadCategoriasEnFirestore > 0
                  ? 'bg-emerald-950 text-emerald-300 border-emerald-700'
                  : categoriasSincronizadasFirestore
                  ? 'bg-amber-950 text-amber-300 border-amber-700'
                  : 'bg-slate-800 text-slate-300 border-slate-700'
              }`}
            >
              <Database className="w-3 h-3" />
              <span>
                {categoriasSincronizadasFirestore && cantidadCategoriasEnFirestore > 0
                  ? `Cloud Firestore Activo (${cantidadCategoriasEnFirestore} docs)`
                  : categoriasSincronizadasFirestore
                  ? 'Firestore conectado (0 docs — listo para migrar)'
                  : 'Modo Local (inicia con Google para sincronizar)'}
              </span>
            </span>
          </div>
          <h2 className="text-2xl font-black text-white flex items-center space-x-2">
            <Layers className="w-6 h-6 text-emerald-400" />
            <span>Administración de Categorías Reglamentarias WT</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Almacenamiento en tiempo real en Cloud Firestore (<code className="text-emerald-300">/categorias</code>) con divisiones oficiales por modalidad, edad, género, grado y peso.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          <button
            type="button"
            onClick={handleMigrarCatalogoWT}
            disabled={migrando}
            className="flex-1 lg:flex-initial flex items-center justify-center space-x-2 bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-500 hover:to-sky-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition shadow-md disabled:opacity-60"
          >
            {migrando ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <CloudUpload className="w-4 h-4" />
            )}
            <span>
              {migrando ? 'Migrando a Firestore...' : 'Migrar Catálogo Oficial WT a Firestore'}
            </span>
          </button>

          <div className="bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-center">
            <span className="text-[10px] text-slate-400 uppercase font-bold block">Total</span>
            <span className="text-lg font-black text-emerald-400 font-mono">
              {categorias.length}
            </span>
          </div>
        </div>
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
          <span className="font-medium leading-relaxed">{mensaje.texto}</span>
        </div>
      )}

      {/* Referencia Oficial de Grados de Cinturón por Categoría */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg">
        <span className="text-[11px] font-bold uppercase tracking-wider text-sky-400 block mb-2.5">
          Escala Oficial de Grados de Cinturón (ADTKDLP / FBT)
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {(['FOMENTO', 'INICIAL', 'INTERMEDIO', 'AVANZADO'] as CategoriaGrado[]).map((nivel) => {
            const estilosNivel =
              nivel === 'FOMENTO'
                ? 'border-amber-400/30 bg-amber-500/10 text-amber-200'
                : nivel === 'INICIAL'
                ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-200'
                : nivel === 'INTERMEDIO'
                ? 'border-sky-400/30 bg-sky-500/10 text-sky-200'
                : 'border-indigo-400/30 bg-indigo-500/10 text-indigo-200';
            return (
              <div
                key={nivel}
                className={`rounded-xl border p-3 space-y-1.5 ${estilosNivel}`}
                title={ETIQUETA_CATEGORIA_GRADO[nivel]}
              >
                <strong className="block text-xs font-black uppercase tracking-wide">
                  Categoría {nivel}
                </strong>
                <div className="flex flex-wrap gap-1">
                  {GRADOS_CINTURON_POR_CATEGORIA[nivel].map((grado) => (
                    <span
                      key={grado}
                      className="text-[10px] px-1.5 py-0.5 rounded bg-slate-950/70 border border-slate-800 text-slate-200"
                    >
                      {grado}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Formulario Crear / Editar Categoría */}
        <form
          onSubmit={handleSubmit}
          className={`lg:col-span-5 bg-slate-900 border rounded-2xl p-5 shadow-xl space-y-3 text-xs ${
            editandoCat ? 'border-amber-500/60' : 'border-slate-800'
          }`}
        >
          <div className="border-b border-slate-800 pb-3 flex items-center justify-between">
            <h3 className="text-base font-bold text-white flex items-center space-x-2">
              {editandoCat ? (
                <>
                  <Pencil className="w-4 h-4 text-amber-400" />
                  <span>Editar Categoría</span>
                </>
              ) : (
                <>
                  <PlusCircle className="w-4 h-4 text-emerald-400" />
                  <span>Crear Nueva Categoría</span>
                </>
              )}
            </h3>

            {editandoCat && (
              <button
                type="button"
                onClick={limpiarFormulario}
                className="inline-flex items-center space-x-1 text-[11px] text-slate-400 hover:text-white bg-slate-800 px-2 py-1 rounded-lg"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cancelar</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Modalidad:</label>
              <select
                value={modalidad}
                onChange={(e) => setModalidad(e.target.value as Modalidad)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-white"
              >
                <option value="KYORUGUI">KYORUGUI (Combate)</option>
                <option value="POOMSAE">POOMSAE (Formas)</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Género:</label>
              <select
                value={genero}
                onChange={(e) => setGenero(e.target.value as Genero)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-white"
              >
                <option value="MASCULINO">Masculino</option>
                <option value="FEMENINO">Femenino</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Rango de Edad:</label>
              <select
                value={rangoEdad}
                onChange={(e) => setRangoEdad(e.target.value as RangoEdad)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-white"
              >
                <option value="PRE_INFANTIL_A">Pre-Infantil A (6-7)</option>
                <option value="PRE_INFANTIL_B">Pre-Infantil B (8-9)</option>
                <option value="INFANTIL">Infantil (10-11)</option>
                <option value="CADETE">Cadete (12-14)</option>
                <option value="JUVENIL">Juvenil (15-17)</option>
                <option value="MAYOR">Mayor (18+)</option>
                <option value="MASTER_U45">Master U45</option>
                <option value="MASTER_U55">Master U55</option>
                <option value="MASTER_PLUS55">Master +55</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Nivel / Grado:</label>
              <select
                value={categoriaGrado}
                onChange={(e) => setCategoriaGrado(e.target.value as CategoriaGrado)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-white"
              >
                <option value="FOMENTO">Fomento (Blanco a Amarillo)</option>
                <option value="INICIAL">Inicial (Amarillo p. verde a Verde p. azul)</option>
                <option value="INTERMEDIO">Intermedio (Azul a Rojo p. negra)</option>
                <option value="AVANZADO">Avanzado (Negro 1er a 9no Dan)</option>
              </select>
            </div>
          </div>

          {modalidad === 'KYORUGUI' && (
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">División Peso:</label>
                <select
                  value={divisionPeso}
                  onChange={(e) => setDivisionPeso(e.target.value as DivisionPesoNombre)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-2 text-white"
                >
                  <option value="FIN">FIN</option>
                  <option value="FLY">FLY</option>
                  <option value="BANTAM">BANTAM</option>
                  <option value="FEATHER">FEATHER</option>
                  <option value="LIGHT">LIGHT</option>
                  <option value="LIGHT_WELTER">LIGHT WELTER</option>
                  <option value="WELTER">WELTER</option>
                  <option value="LIGHT_MIDDLE">LIGHT MIDDLE</option>
                  <option value="MIDDLE">MIDDLE</option>
                  <option value="LIGHT_HEAVY">LIGHT HEAVY</option>
                  <option value="HEAVY">HEAVY</option>
                  <option value="LIBRE">LIBRE</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Peso Mín (kg):</label>
                <input
                  type="number"
                  step="0.01"
                  value={pesoMin}
                  onChange={(e) => setPesoMin(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Peso Máx (kg):</label>
                <input
                  type="number"
                  step="0.01"
                  value={pesoMax}
                  onChange={(e) => setPesoMax(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-white font-mono"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-slate-300 font-semibold mb-1">
              Descripción personalizada (opcional):
            </label>
            <input
              type="text"
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Se generará automáticamente si se deja vacío"
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <button
            type="submit"
            disabled={guardando}
            className={`w-full py-2.5 text-white font-bold rounded-xl transition shadow flex items-center justify-center space-x-2 disabled:opacity-60 ${
              editandoCat
                ? 'bg-amber-600 hover:bg-amber-500'
                : 'bg-emerald-600 hover:bg-emerald-500'
            }`}
          >
            {editandoCat ? <Pencil className="w-4 h-4" /> : <PlusCircle className="w-4 h-4" />}
            <span>
              {guardando
                ? 'Guardando en Firestore...'
                : editandoCat
                ? 'Actualizar Categoría en Firestore'
                : 'Guardar Categoría en Firestore'}
            </span>
          </button>
        </form>

        {/* Listado y Filtros */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-800 pb-3 gap-2">
            <h3 className="text-base font-bold text-white">
              Categorías Configuradas ({categoriasFiltradas.length})
            </h3>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-slate-500" />
                <input
                  type="text"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Buscar..."
                  className="bg-slate-950 border border-slate-700 text-white rounded-lg pl-8 pr-2.5 py-1 text-xs w-36 focus:outline-none"
                />
              </div>

              <div className="flex items-center space-x-1">
                <Filter className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={filtroModalidad}
                  onChange={(e) => setFiltroModalidad(e.target.value)}
                  className="bg-slate-950 border border-slate-700 text-white rounded-lg px-2 py-1 text-xs"
                >
                  <option value="TODAS">Modalidades</option>
                  <option value="KYORUGUI">Kyorugui</option>
                  <option value="POOMSAE">Poomsae</option>
                </select>
              </div>

              <select
                value={filtroEdad}
                onChange={(e) => setFiltroEdad(e.target.value)}
                className="bg-slate-950 border border-slate-700 text-white rounded-lg px-2 py-1 text-xs"
              >
                <option value="TODOS">Todas Edades</option>
                <option value="INFANTIL">Infantil</option>
                <option value="CADETE">Cadete</option>
                <option value="JUVENIL">Juvenil</option>
                <option value="MAYOR">Mayor</option>
              </select>
            </div>
          </div>

          <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
            {categoriasFiltradas.map((cat) => (
              <div
                key={cat.id}
                className={`bg-slate-950 border rounded-xl p-3.5 flex items-center justify-between gap-3 transition ${
                  editandoCat?.id === cat.id ? 'border-amber-500/70' : 'border-slate-800'
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                        cat.modalidad === 'KYORUGUI'
                          ? 'bg-red-950 text-red-300 border-red-800'
                          : 'bg-blue-950 text-blue-300 border-blue-800'
                      }`}
                    >
                      {cat.modalidad}
                    </span>
                    <strong className="text-xs font-bold text-white truncate">
                      {cat.descripcion}
                    </strong>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 text-[11px] text-slate-400 font-mono">
                    <span>ID: {cat.id}</span>
                    <span>• {cat.genero}</span>
                    <span>• Grado: {cat.categoriaGrado}</span>
                    {cat.pesoMaxKg !== undefined && (
                      <span className="text-amber-400">
                        • {cat.pesoMinKg ?? 0} - {cat.pesoMaxKg >= 999 ? '+kg' : `${cat.pesoMaxKg} kg`}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center space-x-1.5 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => cargarParaEditar(cat)}
                    className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-amber-400 hover:border-amber-700 transition"
                    title="Editar categoría"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEliminar(cat.id)}
                    className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-red-400 hover:border-red-800 transition"
                    title="Eliminar categoría"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
            {categoriasFiltradas.length === 0 && (
              <p className="text-xs text-slate-500 text-center py-8">
                No se encontraron categorías con los filtros actuales.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
