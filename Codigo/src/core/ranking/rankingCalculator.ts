// Cálculo de Ranking y Medallero Institucional para Clubes de Taekwondo
// Puntuación oficial de convocatorias de La Paz: Oro = 15 pts, Plata = 7 pts, Bronce = 3 pts

import { Combate, Club, Modalidad, RankingClub } from '@/types';

export function detectarModalidadCombate(
  combate: Pick<Combate, 'categoriaId' | 'llaveId'>
): Modalidad {
  const cat = (combate.categoriaId || '').toUpperCase();
  const llave = (combate.llaveId || '').toUpperCase();
  return cat.includes('POOMSAE') || llave.includes('POOMSAE') ? 'POOMSAE' : 'KYORUGUI';
}

export function calcularRankingClubes(
  combates: Combate[],
  clubes: Club[],
  modalidad?: Modalidad
): RankingClub[] {
  const combatesEvaluados = modalidad
    ? combates.filter((c) => detectarModalidadCombate(c) === modalidad)
    : combates;

  const clubesMap = new Map<string, RankingClub>();

  for (const c of clubes) {
    clubesMap.set(c.nombre.toLowerCase().trim(), {
      clubId: c.id,
      clubNombre: c.nombre,
      municipioNombre: c.municipioId,
      medallasOro: 0,
      medallasPlata: 0,
      medallasBronce: 0,
      puntosTotales: 0,
    });
  }

  // Identificar el combate final de cada llave
  const combatesPorLlave: Record<string, Combate[]> = {};
  for (const c of combatesEvaluados) {
    if (!combatesPorLlave[c.llaveId]) {
      combatesPorLlave[c.llaveId] = [];
    }
    combatesPorLlave[c.llaveId].push(c);
  }

  for (const llaveId in combatesPorLlave) {
    const lista = combatesPorLlave[llaveId];
    if (lista.length === 0) continue;

    // Ronda máxima es la final
    const maxRonda = Math.max(...lista.map(c => c.ronda));
    const finalCombate = lista.find(c => c.ronda === maxRonda && c.estado === 'FINALIZADO');

    if (finalCombate && finalCombate.ganadorId) {
      // Oro y Plata
      const clubOroNombre = finalCombate.colorGanador === 'ROJO' ? finalCombate.clubRojoNombre : finalCombate.clubAzulNombre;
      const clubPlataNombre = finalCombate.colorGanador === 'ROJO' ? finalCombate.clubAzulNombre : finalCombate.clubRojoNombre;

      if (clubOroNombre) {
        const itemOro = clubesMap.get(clubOroNombre.toLowerCase().trim());
        if (itemOro) {
          itemOro.medallasOro += 1;
          itemOro.puntosTotales += 15;
        }
      }

      if (clubPlataNombre) {
        const itemPlata = clubesMap.get(clubPlataNombre.toLowerCase().trim());
        if (itemPlata) {
          itemPlata.medallasPlata += 1;
          itemPlata.puntosTotales += 7;
        }
      }

      // Bronces (los que perdieron en semifinales)
      if (maxRonda > 1) {
        const semifinales = lista.filter(c => c.ronda === maxRonda - 1 && c.estado === 'FINALIZADO');
        for (const semi of semifinales) {
          const clubBronceNombre = semi.colorGanador === 'ROJO' ? semi.clubAzulNombre : semi.clubRojoNombre;
          if (clubBronceNombre) {
            const itemBronce = clubesMap.get(clubBronceNombre.toLowerCase().trim());
            if (itemBronce) {
              itemBronce.medallasBronce += 1;
              itemBronce.puntosTotales += 3;
            }
          }
        }
      }
    }
  }

  // Ordenar por puntos desc, luego oros, platas, bronces
  return Array.from(clubesMap.values()).sort((a, b) => {
    if (b.puntosTotales !== a.puntosTotales) return b.puntosTotales - a.puntosTotales;
    if (b.medallasOro !== a.medallasOro) return b.medallasOro - a.medallasOro;
    if (b.medallasPlata !== a.medallasPlata) return b.medallasPlata - a.medallasPlata;
    return b.medallasBronce - a.medallasBronce;
  });
}

export function calcularRankingPorModalidad(combates: Combate[], clubes: Club[]): {
  kyorugui: RankingClub[];
  poomsae: RankingClub[];
  general: RankingClub[];
} {
  return {
    kyorugui: calcularRankingClubes(combates, clubes, 'KYORUGUI'),
    poomsae: calcularRankingClubes(combates, clubes, 'POOMSAE'),
    general: calcularRankingClubes(combates, clubes),
  };
}
