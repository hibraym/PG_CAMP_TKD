import { Usuario } from '@/types';

const PREFIJOS_TITULO =
  /^(dr\.?|dra\.?|prof\.?|profa\.?|ing\.?|lic\.?|sabonim|sbn\.?|maestro|master|asistente|sr\.?|sra\.?)\s+/i;

export interface PartesNombreUsuario {
  primerNombre: string;
  segundoNombre: string;
  apellidoPaterno: string;
  apellidoMaterno: string;
}

export function componerNombreUsuario(partes: Partial<PartesNombreUsuario>): string {
  return [
    partes.primerNombre?.trim(),
    partes.segundoNombre?.trim(),
    partes.apellidoPaterno?.trim(),
    partes.apellidoMaterno?.trim(),
  ]
    .filter(Boolean)
    .join(' ');
}

export function separarNombreUsuario(
  usuario: Pick<
    Usuario,
    'nombreVisible' | 'primerNombre' | 'segundoNombre' | 'apellidoPaterno' | 'apellidoMaterno'
  >
): PartesNombreUsuario {
  if (usuario.primerNombre || usuario.apellidoPaterno) {
    return {
      primerNombre: usuario.primerNombre || '',
      segundoNombre: usuario.segundoNombre || '',
      apellidoPaterno: usuario.apellidoPaterno || '',
      apellidoMaterno: usuario.apellidoMaterno || '',
    };
  }

  let limpio = (usuario.nombreVisible || '')
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .trim();

  while (PREFIJOS_TITULO.test(limpio)) {
    limpio = limpio.replace(PREFIJOS_TITULO, '').trim();
  }

  const tokens = limpio.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) {
    return { primerNombre: '', segundoNombre: '', apellidoPaterno: '', apellidoMaterno: '' };
  }
  if (tokens.length === 1) {
    return { primerNombre: tokens[0], segundoNombre: '', apellidoPaterno: '', apellidoMaterno: '' };
  }
  if (tokens.length === 2) {
    return {
      primerNombre: tokens[0],
      segundoNombre: '',
      apellidoPaterno: tokens[1],
      apellidoMaterno: '',
    };
  }
  if (tokens.length === 3) {
    return {
      primerNombre: tokens[0],
      segundoNombre: '',
      apellidoPaterno: tokens[1],
      apellidoMaterno: tokens[2],
    };
  }
  return {
    primerNombre: tokens[0],
    segundoNombre: tokens[1],
    apellidoPaterno: tokens[2],
    apellidoMaterno: tokens.slice(3).join(' '),
  };
}
