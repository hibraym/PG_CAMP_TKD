'use client';

import React, { useState } from 'react';
import { useChampionship } from '@/context/ChampionshipContext';
import { USUARIOS_DEMO, resolverActorPorEmail } from '@/lib/firebase/authService';
import { Shield, KeyRound, X, LogIn, Lock, CheckCircle2, Mail } from 'lucide-react';

interface LoginModalProps {
  abierto: boolean;
  alCerrar: () => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({ abierto, alCerrar }) => {
  const { usuarioActual, clubes, competidores, iniciarSesionConEmail, iniciarSesionConUsuario } = useChampionship();
  const [correo, setCorreo] = useState('');
  
  if (!abierto) return null;

  const actorDetectado = resolverActorPorEmail(correo, clubes, competidores);

  const handleLoginManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!correo.trim()) return;
    iniciarSesionConEmail(correo);
    alCerrar();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xl w-full p-6 shadow-2xl relative space-y-5 animate-in fade-in zoom-in-95 duration-150">
        <button
          onClick={alCerrar}
          className="absolute top-4 right-4 text-slate-400 hover:text-white transition p-1"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center space-y-1">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-blue-600/20 text-blue-400 border border-blue-500/30 mb-2">
            <KeyRound className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-black text-white">Cambiar Rol / Cuenta</h3>
          <p className="text-xs text-slate-400">
            Detección automática de perfil y permisos según el correo electrónico
          </p>
        </div>

        {/* Ingreso Rápido por Email */}
        <form onSubmit={handleLoginManual} className="space-y-3 text-xs">
          <div>
            <label className="block text-slate-300 font-semibold mb-1">
              Ingresar correo del actor registrado:
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
              <input
                type="email"
                required
                value={correo}
                onChange={e => setCorreo(e.target.value)}
                placeholder="ej. instructor.fortaleza@tkdlapaz.bo"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2.5 text-white focus:outline-none focus:border-blue-500 font-mono text-xs"
              />
            </div>
          </div>

          {correo.trim().length > 3 && (
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5 flex items-center justify-between">
              <div className="truncate">
                <span className="text-[10px] text-slate-400 block uppercase">Rol que se asignará:</span>
                <span className="text-amber-400 font-bold text-xs truncate block">{actorDetectado.rol}</span>
              </div>
              <button
                type="submit"
                className="bg-blue-600 hover:bg-blue-500 text-white font-bold px-3 py-1.5 rounded text-xs transition"
              >
                Cambiar a esta cuenta
              </button>
            </div>
          )}
        </form>

        {/* Separador */}
        <div className="relative flex py-1 items-center">
          <div className="flex-grow border-t border-slate-800"></div>
          <span className="flex-shrink mx-4 text-slate-500 text-[11px] uppercase">o elegir cuenta oficial</span>
          <div className="flex-grow border-t border-slate-800"></div>
        </div>

        {/* Lista de Cuentas Demo Oficiales */}
        <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
          {USUARIOS_DEMO.map((usr) => {
            const seleccionado = usr.id === usuarioActual.id;
            return (
              <button
                key={usr.id}
                onClick={() => {
                  iniciarSesionConUsuario(usr.id);
                  alCerrar();
                }}
                className={`text-left p-3 rounded-xl border transition flex items-start justify-between w-full ${
                  seleccionado 
                    ? 'bg-blue-950/70 border-blue-500 ring-1 ring-blue-500/50' 
                    : 'bg-slate-950/70 border-slate-800 hover:bg-slate-800/50'
                }`}
              >
                <div className="space-y-0.5">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold text-white">{usr.nombreVisible}</span>
                    {seleccionado && (
                      <span className="text-[10px] bg-blue-600 text-white font-bold px-1.5 py-0.2 rounded">
                        Activo
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-slate-400 font-mono block">{usr.correo}</span>
                  <span className="text-[10px] text-amber-300 font-medium block">
                    {usr.rol === 'ADMINISTRADOR' && '🔑 Acceso TOTAL a todos los módulos'}
                    {usr.rol === 'INSTRUCTOR' && '🥋 Solo puede inscribir competidores de su club'}
                    {usr.rol === 'ASISTENTE_TECNICO_JUEZ' && '⏱️ Solo puede actualizar resultados de combates'}
                    {usr.rol === 'ASISTENTE_TECNICO_INSPECCION' && '⚖️ Solo puede realizar pesaje y chequeo de equipo'}
                    {usr.rol === 'PUBLICO_COMPETIDOR' && '👀 Solo puede ver resultados y horarios'}
                  </span>
                </div>
                <LogIn className="w-4 h-4 text-slate-400 mt-1 flex-shrink-0" />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
