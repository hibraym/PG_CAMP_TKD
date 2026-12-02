'use client';

import React, { useState } from 'react';
import { useChampionship } from '@/context/ChampionshipContext';
import { UserPlus, Users, CheckCircle, AlertCircle, Sparkles } from 'lucide-react';
import {
  clasificarCompetidor,
  GRADOS_CINTURON_POR_CATEGORIA,
} from '@/core/rules/classificationEngine';

export const CoachView: React.FC = () => {
  const { 
    clubes, 
    competidores, 
    campeonato, 
    usuarioActual,
    agregarCompetidorEInscribir 
  } = useChampionship();

  const esInstructor = usuarioActual.rol === 'INSTRUCTOR';
  const clubAsignadoId = esInstructor && usuarioActual.clubId ? usuarioActual.clubId : (clubes[0]?.id || '');
  const [clubSeleccionadoId, setClubSeleccionadoId] = useState<string>(clubAsignadoId);

  // Asegurar que si es instructor esté siempre fijo a su club
  const clubEfectivoId = esInstructor ? clubAsignadoId : (clubSeleccionadoId || clubes[0]?.id || '');
  
  // Formulario de nuevo competidor
  const [nombre, setNombre] = useState('');
  const [apellidos, setApellidos] = useState('');
  const [ci, setCi] = useState('');
  const [email, setEmail] = useState('');
  const [fechaNacimiento, setFechaNacimiento] = useState('2012-05-15');
  const [genero, setGenero] = useState<'MASCULINO' | 'FEMENINO'>('MASCULINO');
  const [gradoCinturon, setGradoCinturon] = useState('Rojo');
  const [pesoKg, setPesoKg] = useState<number>(51.5);
  
  const [mensajeResultado, setMensajeResultado] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  // Clasificación en tiempo real mientras el usuario escribe
  const clasificacionPrevia = clasificarCompetidor({
    fechaNacimiento,
    pesoKg: pesoKg || 0,
    gradoCinturon,
    genero,
    modalidad: 'KYORUGUI',
    fechaEvento: campeonato.fecha,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre.trim() || !apellidos.trim() || !ci.trim() || !email.trim()) {
      setMensajeResultado({ tipo: 'error', texto: 'Por favor complete todos los campos obligatorios, incluyendo el email del atleta.' });
      return;
    }

    const res = agregarCompetidorEInscribir({
      nombre,
      apellidos,
      ci,
      email,
      fechaNacimiento,
      genero,
      gradoCinturon,
      pesoDeclaradoKg: Number(pesoKg),
      clubId: clubEfectivoId,
    });

    if (res.exito) {
      setMensajeResultado({ tipo: 'ok', texto: res.mensaje });
      setNombre('');
      setApellidos('');
      setCi('');
      setEmail('');
    } else {
      setMensajeResultado({ tipo: 'error', texto: res.mensaje });
    }
  };

  const competidoresDelClub = competidores.filter(c => c.clubId === clubEfectivoId);
  const clubActual = clubes.find(c => c.id === clubEfectivoId);

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* Banner / Selector de Club */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-white flex items-center space-x-2">
            <Users className="w-5 h-5 text-blue-400" />
            <span>Módulo de Entrenadores & Registro de Atletas</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {esInstructor ? (
              <span className="text-blue-300">
                Sesión de Entrenador vinculada a: <strong className="text-white">{usuarioActual.nombreVisible}</strong> ({usuarioActual.correo})
              </span>
            ) : (
              'Vista de Administrador: Selecciona cualquier club para gestionar sus atletas'
            )}
          </p>
        </div>

        <div className="flex items-center space-x-3 w-full md:w-auto">
          <label className="text-xs text-slate-400 font-semibold">Club / Dojang:</label>
          {esInstructor ? (
            <div className="bg-blue-950 border border-blue-800 text-blue-200 font-bold text-xs rounded px-3 py-1.5 flex items-center space-x-2">
              <span>🥋</span>
              <span>{clubActual?.nombre || 'Club Asignado'}</span>
            </div>
          ) : (
            <select
              value={clubEfectivoId}
              onChange={(e) => setClubSeleccionadoId(e.target.value)}
              className="bg-slate-800 border border-slate-700 text-amber-400 font-bold text-xs rounded px-3 py-1.5 focus:outline-none"
            >
              {clubes.map(c => (
                <option key={c.id} value={c.id}>
                  {c.nombre} ({c.municipioId})
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Formulario de Registro con Motor de Reglas */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
          <div className="border-b border-slate-800 pb-3">
            <h3 className="text-base font-bold text-white flex items-center space-x-2">
              <UserPlus className="w-4 h-4 text-emerald-400" />
              <span>Inscribir Competidor</span>
            </h3>
            <p className="text-[11px] text-slate-400">
              Club: <strong className="text-slate-200">{clubActual?.nombre}</strong>
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3 text-xs">
            <div>
              <label className="block text-slate-300 mb-1 font-medium">Nombres</label>
              <input
                type="text"
                required
                value={nombre}
                onChange={e => setNombre(e.target.value)}
                placeholder="Ej. Mateo"
                className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-slate-300 mb-1 font-medium">Apellidos</label>
              <input
                type="text"
                required
                value={apellidos}
                onChange={e => setApellidos(e.target.value)}
                placeholder="Ej. Vargas Luna"
                className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-slate-300 mb-1 font-medium">C.I. / Expedido</label>
              <input
                type="text"
                required
                value={ci}
                onChange={e => setCi(e.target.value)}
                placeholder="Ej. 9843211 LP"
                className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-slate-300 mb-1 font-medium">Correo Electrónico (para acceso al sistema)</label>
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="atleta@tkdlapaz.bo"
                className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-300 mb-1 font-medium">Género</label>
                <select
                  value={genero}
                  onChange={e => setGenero(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1.5 text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="MASCULINO">Masculino</option>
                  <option value="FEMENINO">Femenino</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 mb-1 font-medium">Peso Declarado (Kg)</label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={pesoKg}
                  onChange={e => setPesoKg(parseFloat(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1.5 text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-300 mb-1 font-medium">Grado de Cinturón</label>
              <select
                value={gradoCinturon}
                onChange={e => setGradoCinturon(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1.5 text-white focus:outline-none focus:border-blue-500"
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

            {/* Resultado del Motor de Reglas en Vivo */}
            <div className="bg-slate-950 border border-blue-900/60 rounded-xl p-3 space-y-1">
              <div className="flex items-center space-x-1 text-[11px] font-bold text-amber-400">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Asignación Automática WT / FBT</span>
              </div>
              <p className="text-white text-xs font-semibold">
                {clasificacionPrevia.descripcionCategoria}
              </p>
              <div className="text-[10px] text-slate-400">
                Edad calculada: <strong className="text-slate-200">{clasificacionPrevia.edadCalculada} años</strong> | Rango: {clasificacionPrevia.rangoEdadTexto}
              </div>
            </div>

            {mensajeResultado && (
              <div className={`p-2.5 rounded text-xs flex items-center space-x-2 ${
                mensajeResultado.tipo === 'ok' 
                  ? 'bg-emerald-950/70 border border-emerald-600/70 text-emerald-300' 
                  : 'bg-red-950/70 border border-red-600/70 text-red-300'
              }`}>
                {mensajeResultado.tipo === 'ok' ? <CheckCircle className="w-4 h-4 flex-shrink-0" /> : <AlertCircle className="w-4 h-4 flex-shrink-0" />}
                <span>{mensajeResultado.texto}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-lg transition shadow-md flex items-center justify-center space-x-2 text-xs"
            >
              <UserPlus className="w-4 h-4" />
              <span>Confirmar Inscripción Oficial</span>
            </button>
          </form>
        </div>

        {/* Lista de Atletas Registrados por el Club */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h3 className="text-base font-bold text-white">Nómina de Deportistas Registrados</h3>
              <p className="text-xs text-slate-400">
                Total inscritos: {competidoresDelClub.length} competidores
              </p>
            </div>
            <span className="text-xs bg-slate-800 text-slate-300 px-2 py-0.5 rounded">
              {clubActual?.entrenadorNombre}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 text-slate-400 uppercase font-semibold">
                <tr>
                  <th className="py-2.5 px-3">Atleta</th>
                  <th className="py-2.5 px-3">Email de Acceso</th>
                  <th className="py-2.5 px-3">C.I.</th>
                  <th className="py-2.5 px-3">Grado</th>
                  <th className="py-2.5 px-3">Peso Decl.</th>
                  <th className="py-2.5 px-3">Categoría Asignada</th>
                  <th className="py-2.5 px-3 text-center">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-slate-300">
                {competidoresDelClub.map(c => (
                  <tr key={c.id} className="hover:bg-slate-800/40 transition">
                    <td className="py-2.5 px-3 font-semibold text-white">
                      {c.nombre} {c.apellidos}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-blue-400">
                      {c.email}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-400">{c.ci}</td>
                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 bg-slate-800 text-slate-200 rounded text-[11px]">
                        {c.gradoCinturon}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono">{c.pesoDeclaradoKg} kg</td>
                    <td className="py-2.5 px-3 text-amber-300 font-medium">
                      {c.categoriaGrado}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-950 text-emerald-400 border border-emerald-800">
                        REGISTRADO
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
