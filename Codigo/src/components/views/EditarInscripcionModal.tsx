'use client';

import React, { useState, useMemo } from 'react';
import {
  Club,
  Competidor,
  EstadoInscripcion,
  Genero,
  Inscripcion,
  Modalidad,
} from '@/types';
import { DatosEdicionInscripcion } from '@/context/ChampionshipContext';
import {
  clasificarCompetidor,
  GRADOS_CINTURON_POR_CATEGORIA,
} from '@/core/rules/classificationEngine';
import DatePickerCalendar from '@/components/ui/DatePickerCalendar';
import { X, Save, Sparkles, AlertCircle, ShieldCheck } from 'lucide-react';

interface EditarInscripcionModalProps {
  inscripcion: Inscripcion;
  atleta: Competidor;
  clubes: Club[];
  fechaEvento: string;
  onCerrar: () => void;
  onGuardar: (inscripcionId: string, datos: DatosEdicionInscripcion) => { exito: boolean; mensaje: string };
}

function dividirEnDos(texto: string): [string, string] {
  const partes = texto.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return ['', ''];
  if (partes.length === 1) return [partes[0], ''];
  return [partes[0], partes.slice(1).join(' ')];
}

export const EditarInscripcionModal: React.FC<EditarInscripcionModalProps> = ({
  inscripcion,
  atleta,
  clubes,
  fechaEvento,
  onCerrar,
  onGuardar,
}) => {
  const [n1Init, n2Init] = atleta.primerNombre
    ? [atleta.primerNombre, atleta.segundoNombre || '']
    : dividirEnDos(atleta.nombre);
  const [ap1Init, ap2Init] = atleta.apellidoPaterno
    ? [atleta.apellidoPaterno, atleta.apellidoMaterno || '']
    : dividirEnDos(atleta.apellidos);

  const [clubId, setClubId] = useState(inscripcion.clubId || atleta.clubId);
  const [primerNombre, setPrimerNombre] = useState(n1Init);
  const [segundoNombre, setSegundoNombre] = useState(n2Init);
  const [apellidoPaterno, setApellidoPaterno] = useState(ap1Init);
  const [apellidoMaterno, setApellidoMaterno] = useState(ap2Init);
  const [fechaNacimiento, setFechaNacimiento] = useState(atleta.fechaNacimiento);
  const [genero, setGenero] = useState<Genero>(atleta.genero);
  const [gradoCinturon, setGradoCinturon] = useState(atleta.gradoCinturon);
  const [pesoInput, setPesoInput] = useState(
    String(inscripcion.pesoDeclarado || atleta.pesoDeclaradoKg)
  );
  const [ci, setCi] = useState(atleta.ci === 'S/N' ? '' : atleta.ci);
  const [email, setEmail] = useState(atleta.email);
  const [estado, setEstado] = useState<EstadoInscripcion>(inscripcion.estado);
  const [observaciones, setObservaciones] = useState(inscripcion.observaciones || '');
  const [error, setError] = useState<string | null>(null);

  const modalidad: Modalidad = inscripcion.categoriaId.toUpperCase().startsWith('POOMSAE_')
    ? 'POOMSAE'
    : 'KYORUGUI';

  const pesoNumerico = parseFloat(pesoInput.replace(',', '.'));

  const clasificacionPrevia = useMemo(
    () =>
      clasificarCompetidor({
        fechaNacimiento,
        pesoKg: Number.isFinite(pesoNumerico) ? pesoNumerico : 0,
        gradoCinturon,
        genero,
        modalidad,
        fechaEvento,
      }),
    [fechaNacimiento, pesoNumerico, gradoCinturon, genero, modalidad, fechaEvento]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!primerNombre.trim() || !apellidoPaterno.trim() || !fechaNacimiento) {
      setError('Nombre 1, Apellido Paterno y Fecha de Nacimiento son obligatorios.');
      return;
    }

    if (!Number.isFinite(pesoNumerico) || pesoNumerico <= 0) {
      setError('Ingrese un peso válido mayor a 0 kg.');
      return;
    }

    const nombreCompleto = [primerNombre.trim(), segundoNombre.trim()].filter(Boolean).join(' ');
    const apellidosCompletos = [apellidoPaterno.trim(), apellidoMaterno.trim()]
      .filter(Boolean)
      .join(' ');

    const res = onGuardar(inscripcion.id, {
      clubId,
      nombre: nombreCompleto,
      primerNombre: primerNombre.trim(),
      segundoNombre: segundoNombre.trim() || undefined,
      apellidos: apellidosCompletos,
      apellidoPaterno: apellidoPaterno.trim(),
      apellidoMaterno: apellidoMaterno.trim() || undefined,
      ci: ci.trim() || undefined,
      email: email.trim() || undefined,
      fechaNacimiento,
      genero,
      gradoCinturon,
      pesoDeclaradoKg: pesoNumerico,
      estado,
      observaciones: observaciones.trim() || undefined,
    });

    if (res.exito) {
      onCerrar();
    } else {
      setError(res.mensaje);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Editar Inscripción de Atleta en Congresillo"
    >
      <div className="bg-slate-900 border border-indigo-700/60 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden my-6">
        {/* Cabecera */}
        <div className="bg-gradient-to-r from-indigo-950/90 to-slate-900 border-b border-slate-800 px-5 py-4 flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center space-x-1.5 text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/40 mb-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Fase Congresillo • Exclusivo Administrador</span>
            </div>
            <h3 className="text-lg font-black text-white">
              Editar Inscripción de Atleta
            </h3>
            <p className="text-xs text-slate-400">
              {atleta.nombre} {atleta.apellidos} • ID: <span className="font-mono">{inscripcion.id}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={onCerrar}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs max-h-[80vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-slate-300 font-semibold mb-1">Club / Dojang *</label>
              <select
                value={clubId}
                onChange={(e) => setClubId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
              >
                {clubes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre} ({c.municipioId})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Nombre 1 *</label>
              <input
                type="text"
                required
                value={primerNombre}
                onChange={(e) => setPrimerNombre(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Nombre 2</label>
              <input
                type="text"
                value={segundoNombre}
                onChange={(e) => setSegundoNombre(e.target.value)}
                placeholder="Opcional"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Apellido Paterno *</label>
              <input
                type="text"
                required
                value={apellidoPaterno}
                onChange={(e) => setApellidoPaterno(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Apellido Materno</label>
              <input
                type="text"
                value={apellidoMaterno}
                onChange={(e) => setApellidoMaterno(e.target.value)}
                placeholder="Opcional"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">
                Fecha de Nacimiento *
              </label>
              <DatePickerCalendar
                required
                value={fechaNacimiento}
                onChange={setFechaNacimiento}
                minYear={1940}
                maxYear={new Date().getFullYear()}
                ariaLabel="Fecha de Nacimiento"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Peso (Kg) *</label>
                <input
                  type="number"
                  step="0.1"
                  min={10}
                  max={200}
                  required
                  value={pesoInput}
                  onChange={(e) => setPesoInput(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Género *</label>
                <select
                  value={genero}
                  onChange={(e) => setGenero(e.target.value as Genero)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="MASCULINO">Masculino</option>
                  <option value="FEMENINO">Femenino</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Grado de Cinturón *</label>
              <select
                value={gradoCinturon}
                onChange={(e) => setGradoCinturon(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
              >
                <optgroup label="Categoría Fomento">
                  {GRADOS_CINTURON_POR_CATEGORIA.FOMENTO.map((grado) => (
                    <option key={grado} value={grado}>
                      {grado} (Fomento)
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Categoría Inicial">
                  {GRADOS_CINTURON_POR_CATEGORIA.INICIAL.map((grado) => (
                    <option key={grado} value={grado}>
                      {grado} (Inicial)
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Categoría Intermedio">
                  {GRADOS_CINTURON_POR_CATEGORIA.INTERMEDIO.map((grado) => (
                    <option key={grado} value={grado}>
                      {grado} (Intermedio)
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Categoría Avanzado">
                  {GRADOS_CINTURON_POR_CATEGORIA.AVANZADO.map((grado) => (
                    <option key={grado} value={grado}>
                      {grado} (Avanzado)
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Estado Inscripción</label>
              <select
                value={estado}
                onChange={(e) => setEstado(e.target.value as EstadoInscripcion)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="PENDIENTE">PENDIENTE</option>
                <option value="APROBADA">APROBADA</option>
                <option value="OBSERVADA">OBSERVADA</option>
                <option value="RECHAZADA">RECHAZADA</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">C.I.</label>
              <input
                type="text"
                value={ci}
                onChange={(e) => setCi(e.target.value)}
                placeholder="Ej. 9843211 LP"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Correo electrónico</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-slate-300 font-semibold mb-1">
                Observaciones de Congresillo (opcional)
              </label>
              <input
                type="text"
                value={observaciones}
                onChange={(e) => setObservaciones(e.target.value)}
                placeholder="Ej. Reubicación de peso aprobada en Congresillo Técnico..."
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Vista previa de recálculo de categoría */}
          <div className="bg-slate-950 border border-indigo-800/60 rounded-xl p-3.5 space-y-1">
            <div className="flex items-center space-x-1.5 text-[11px] font-bold text-amber-400">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Recálculo Automático de Categoría WT / FBT</span>
            </div>
            <p className="text-white font-semibold text-xs">
              {clasificacionPrevia.descripcionCategoria}
            </p>
            <p className="text-[11px] text-slate-400">
              Edad al evento ({fechaEvento}):{' '}
              <strong className="text-slate-200">{clasificacionPrevia.edadCalculada} años</strong> |{' '}
              Rango: {clasificacionPrevia.rangoEdadTexto}
            </p>
            {!clasificacionPrevia.valido && (
              <p className="text-[11px] text-rose-400 font-semibold pt-1">
                {clasificacionPrevia.observaciones.join(' • ')}
              </p>
            )}
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-950/80 border border-rose-700/70 text-rose-200 flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={onCerrar}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!clasificacionPrevia.valido}
              className="inline-flex items-center space-x-1.5 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-bold transition shadow"
            >
              <Save className="w-4 h-4" />
              <span>Guardar Cambios</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
