// Generador de Llaves de Eliminación Directa y Programación de Horarios
// Cumple con la normativa de sorteo de Taekwondo WT / FBT

import { Combate, Competidor, Club } from '@/types';

export interface AtletaInscritoConClub {
  competidor: Competidor;
  club: Club;
}

export interface OpcionesGeneracionLlave {
  categoriaId: string;
  campeonatoId: string;
  atletas: AtletaInscritoConClub[];
  areaInicioId?: number; // Tatami asignado (1, 2, 3...)
  horaInicio?: string; // Ej: "09:00"
  duracionEstimadaMinutos?: number; // Default 10 min
  combateNumeroInicio?: number; // Correlativo inicial
}

export interface ResultadoGeneracionLlave {
  tamanoCuadro: number; // 2, 4, 8, 16, 32
  totalRondas: number;
  totalAtletas: number;
  totalByes: number;
  combates: Combate[];
}

/**
 * Encuentra la siguiente potencia de 2
 */
export function siguientePotenciaDe2(n: number): number {
  if (n <= 2) return 2;
  let pot = 2;
  while (pot < n) {
    pot *= 2;
  }
  return pot;
}

/**
 * Genera el orden de siembra estándar para llaves de eliminación directa
 * Distribuye las cabezas de serie y los byes de forma simétrica
 */
export function generarPatronSiembra(tamano: number): number[] {
  let patron = [1, 2];
  while (patron.length < tamano) {
    const siguienteNivel = patron.length * 2 + 1;
    const nuevoPatron: number[] = [];
    for (const sem of patron) {
      nuevoPatron.push(sem);
      nuevoPatron.push(siguienteNivel - sem);
    }
    patron = nuevoPatron;
  }
  return patron;
}

/**
 * Mezcla atletas intentando separar a los que pertenecen al mismo club
 */
export function ordenarAtletasEvitandoMismoClub(atletas: AtletaInscritoConClub[]): AtletaInscritoConClub[] {
  // Agrupar por club
  const porClub: Record<string, AtletaInscritoConClub[]> = {};
  for (const a of atletas) {
    if (!porClub[a.club.id]) {
      porClub[a.club.id] = [];
    }
    porClub[a.club.id].push(a);
  }

  // Intercalar atletas de diferentes clubes
  const resultado: AtletaInscritoConClub[] = [];
  const listasClubes = Object.values(porClub).sort((a, b) => b.length - a.length);

  let atletasRestantes = true;
  while (atletasRestantes) {
    atletasRestantes = false;
    for (const lista of listasClubes) {
      if (lista.length > 0) {
        resultado.push(lista.shift()!);
        atletasRestantes = true;
      }
    }
  }

  return resultado;
}

/**
 * Formatea minutos a formato HH:MM
 */
export function sumarMinutosAHora(horaBase: string, minutosSumar: number): string {
  const [hStr, mStr] = horaBase.split(':');
  let h = parseInt(hStr || '9', 10);
  let m = parseInt(mStr || '0', 10);
  
  const totalMin = h * 60 + m + minutosSumar;
  const nuevoH = Math.floor(totalMin / 60) % 24;
  const nuevoM = totalMin % 60;
  
  return `${nuevoH.toString().padStart(2, '0')}:${nuevoM.toString().padStart(2, '0')}`;
}

/**
 * Genera la estructura completa de combates para una categoría
 */
export function generarLlaveEliminacionDirecta(opciones: OpcionesGeneracionLlave): ResultadoGeneracionLlave {
  const {
    categoriaId,
    campeonatoId,
    atletas,
    areaInicioId = 1,
    horaInicio = '09:00',
    duracionEstimadaMinutos = 10,
    combateNumeroInicio = 1,
  } = opciones;

  const totalAtletas = atletas.length;
  if (totalAtletas < 2) {
    return {
      tamanoCuadro: totalAtletas === 1 ? 2 : 0,
      totalRondas: 1,
      totalAtletas,
      totalByes: totalAtletas === 1 ? 1 : 0,
      combates: [],
    };
  }

  const tamanoCuadro = siguientePotenciaDe2(totalAtletas);
  const totalRondas = Math.log2(tamanoCuadro);
  const totalByes = tamanoCuadro - totalAtletas;

  // Separar atletas por club
  const atletasOrdenados = ordenarAtletasEvitandoMismoClub([...atletas]);

  // Asignar a slots de la primera ronda
  const patron = generarPatronSiembra(tamanoCuadro);
  const slots: (AtletaInscritoConClub | null)[] = new Array(tamanoCuadro).fill(null);

  // Colocar a los atletas según el patrón
  for (let i = 0; i < totalAtletas; i++) {
    const posicion = patron.indexOf(i + 1);
    slots[posicion] = atletasOrdenados[i];
  }

  const combates: Combate[] = [];
  let numeroCombateActual = combateNumeroInicio;
  let minutosTranscurridos = 0;

  // Mapa para indexar combates de cada ronda: ronda -> Map(posicionEnRonda -> Combate)
  const combatesPorRonda: Map<number, Map<number, Combate>> = new Map();

  // Crear combates vacíos desde la ronda final hacia atrás o de ronda 1 a final
  for (let r = 1; r <= totalRondas; r++) {
    combatesPorRonda.set(r, new Map());
    const cantidadCombatesRonda = tamanoCuadro / Math.pow(2, r);

    for (let pos = 0; pos < cantidadCombatesRonda; pos++) {
      const combateId = `C_${campeonatoId}_${categoriaId}_R${r}_P${pos}`;
      const horaEstimada = sumarMinutosAHora(horaInicio, minutosTranscurridos);
      minutosTranscurridos += duracionEstimadaMinutos;

      const nuevoCombate: Combate = {
        id: combateId,
        llaveId: `LLAVE_${campeonatoId}_${categoriaId}`,
        campeonatoId,
        categoriaId,
        areaId: areaInicioId,
        numeroCombate: numeroCombateActual++,
        ronda: r,
        posicionEnRonda: pos,
        puntajeRojo: 0,
        puntajeAzul: 0,
        rondasRojo: 0,
        rondasAzul: 0,
        estado: 'PROGRAMADO',
        horaEstimada,
      };

      combatesPorRonda.get(r)!.set(pos, nuevoCombate);
      combates.push(nuevoCombate);
    }
  }

  // Enlazar cada combate con su siguiente combate en la siguiente ronda
  for (let r = 1; r < totalRondas; r++) {
    const rondaActual = combatesPorRonda.get(r)!;
    const siguienteRonda = combatesPorRonda.get(r + 1)!;

    Array.from(rondaActual.entries()).forEach(([pos, combate]) => {
      const siguientePos = Math.floor(pos / 2);
      const siguienteCombate = siguienteRonda.get(siguientePos);
      if (siguienteCombate) {
        combate.siguienteCombateId = siguienteCombate.id;
      }
    });
  }

  // Poblar la Ronda 1 con los atletas colocados en slots
  const primeraRonda = combatesPorRonda.get(1)!;
  for (let pos = 0; pos < primeraRonda.size; pos++) {
    const combate = primeraRonda.get(pos)!;
    const atletaRojo = slots[pos * 2];
    const atletaAzul = slots[pos * 2 + 1];

    if (atletaRojo) {
      combate.competidorRojoId = atletaRojo.competidor.id;
      combate.nombreRojo = `${atletaRojo.competidor.nombre} ${atletaRojo.competidor.apellidos}`;
      combate.clubRojoNombre = atletaRojo.club.nombre;
    }

    if (atletaAzul) {
      combate.competidorAzulId = atletaAzul.competidor.id;
      combate.nombreAzul = `${atletaAzul.competidor.nombre} ${atletaAzul.competidor.apellidos}`;
      combate.clubAzulNombre = atletaAzul.club.nombre;
    }

    // Si uno de los dos es un pase directo (BYE)
    if (atletaRojo && !atletaAzul) {
      // Pasa automáticamente el Rojo
      combate.ganadorId = atletaRojo.competidor.id;
      combate.colorGanador = 'ROJO';
      combate.tipoVictoria = 'INCOMPARECENCIA_BYE';
      combate.estado = 'FINALIZADO';
      propagarGanador(combate, combatesPorRonda);
    } else if (!atletaRojo && atletaAzul) {
      // Pasa automáticamente el Azul
      combate.ganadorId = atletaAzul.competidor.id;
      combate.colorGanador = 'AZUL';
      combate.tipoVictoria = 'INCOMPARECENCIA_BYE';
      combate.estado = 'FINALIZADO';
      propagarGanador(combate, combatesPorRonda);
    }
  }

  return {
    tamanoCuadro,
    totalRondas,
    totalAtletas,
    totalByes,
    combates,
  };
}

/**
 * Propaga el ganador a la esquina correspondiente del siguiente combate
 */
export function propagarGanador(
  combateTerminado: Combate, 
  combatesPorRonda: Map<number, Map<number, Combate>>
): void {
  if (!combateTerminado.ganadorId || !combateTerminado.siguienteCombateId) return;

  const siguienteRondaNum = combateTerminado.ronda + 1;
  const siguienteRonda = combatesPorRonda.get(siguienteRondaNum);
  if (!siguienteRonda) return;

  const siguientePos = Math.floor(combateTerminado.posicionEnRonda / 2);
  const siguienteCombate = siguienteRonda.get(siguientePos);
  if (!siguienteCombate) return;

  const esEsquinaRoja = combateTerminado.posicionEnRonda % 2 === 0;

  const nombreGanador = combateTerminado.colorGanador === 'ROJO' 
    ? combateTerminado.nombreRojo 
    : combateTerminado.nombreAzul;

  const clubGanador = combateTerminado.colorGanador === 'ROJO'
    ? combateTerminado.clubRojoNombre
    : combateTerminado.clubAzulNombre;

  if (esEsquinaRoja) {
    siguienteCombate.competidorRojoId = combateTerminado.ganadorId;
    siguienteCombate.nombreRojo = nombreGanador;
    siguienteCombate.clubRojoNombre = clubGanador;
  } else {
    siguienteCombate.competidorAzulId = combateTerminado.ganadorId;
    siguienteCombate.nombreAzul = nombreGanador;
    siguienteCombate.clubAzulNombre = clubGanador;
  }
}
