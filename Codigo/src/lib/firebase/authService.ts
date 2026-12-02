// Servicio de Autenticación y Matriz de Roles con Firebase
// Caso: Asociación Departamental de Taekwondo de La Paz (ADTKDLP)

import { Usuario, RolUsuario, Club, Competidor } from '@/types';
import { auth, db, esFirebaseConfigurado } from './config';
import { 
  GoogleAuthProvider, 
  signInWithPopup, 
  signOut, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  sendPasswordResetEmail, 
  onAuthStateChanged,
  updateProfile,
  User 
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';

// Cuentas institucionales oficiales según los roles del proyecto de grado
export const USUARIOS_DEMO: Usuario[] = [
  {
    id: 'USR_ADMIN_HIBRAYM',
    nombreVisible: 'Hibraym Orellana (Administrador General)',
    correo: 'hibraym.udabol@gmail.com',
    rol: 'PRESIDENTE',
    activo: true,
  },
  {
    id: 'USR_PRESIDENTE',
    nombreVisible: 'Dra. Ana Evelin Hernández (Presidente ADTKDLP)',
    correo: 'presidente@tkdlapaz.bo',
    rol: 'PRESIDENTE',
    activo: true,
  },
  {
    id: 'USR_INSTRUCTOR',
    nombreVisible: 'Sabonim Carlos Flores (Instructor Fortaleza Kwan)',
    correo: 'instructor.fortaleza@tkdlapaz.bo',
    rol: 'INSTRUCTOR',
    clubId: 'CLUB_1',
    clubNombre: 'Fortaleza Kwan',
    activo: true,
  },
  {
    id: 'USR_JUEZ',
    nombreVisible: 'Prof. Simón Onofre (Asistente Técnico / Juez Tatami 1)',
    correo: 'juez.tatami@tkdlapaz.bo',
    rol: 'ASISTENTE_TECNICO_JUEZ',
    activo: true,
  },
  {
    id: 'USR_INSPECCION',
    nombreVisible: 'Asistente Marcelo Quispe (Pesaje & Inspección de Equipos)',
    correo: 'inspeccion.pesaje@tkdlapaz.bo',
    rol: 'ASISTENTE_TECNICO_INSPECCION',
    activo: true,
  },
  {
    id: 'USR_COMPETIDOR',
    nombreVisible: 'Hibraym Orellana Bravo (Competidor Fortaleza Kwan)',
    correo: 'hibraym.orellana@tkdlapaz.bo',
    rol: 'PUBLICO_COMPETIDOR',
    clubId: 'CLUB_1',
    clubNombre: 'Fortaleza Kwan',
    activo: true,
  },
  {
    id: 'USR_PUBLICO',
    nombreVisible: 'Público General / Espectador',
    correo: 'publico@tkdlapaz.bo',
    rol: 'PUBLICO_COMPETIDOR',
    activo: true,
  },
];

/**
 * Resuelve el rol y los datos del actor a partir de su correo electrónico (email)
 */
export function resolverActorPorEmail(
  email: string, 
  clubes: Club[] = [], 
  competidores: Competidor[] = []
): Usuario {
  const correoLimpio = email.trim().toLowerCase();

  // 1. Verificar si coincide con el Administrador General o Presidente
  if (
    correoLimpio === 'hibraym.udabol@gmail.com' ||
    correoLimpio === 'presidente@tkdlapaz.bo' || 
    correoLimpio.includes('presidente') ||
    correoLimpio.includes('admin')
  ) {
    return {
      id: correoLimpio === 'hibraym.udabol@gmail.com' ? 'USR_ADMIN_HIBRAYM' : 'USR_PRESIDENTE',
      nombreVisible: correoLimpio === 'hibraym.udabol@gmail.com' 
        ? 'Hibraym Orellana (Administrador General)' 
        : 'Dra. Ana Evelin Hernández (Presidente ADTKDLP)',
      correo: correoLimpio,
      rol: 'PRESIDENTE',
      activo: true,
    };
  }

  // 2. Verificar si coincide con algún Instructor de Club
  const clubEncontrado = clubes.find(c => c.email.toLowerCase() === correoLimpio);
  if (clubEncontrado) {
    return {
      id: `USR_INST_${clubEncontrado.id}`,
      nombreVisible: `${clubEncontrado.entrenadorNombre} (${clubEncontrado.nombre})`,
      correo: correoLimpio,
      rol: 'INSTRUCTOR',
      clubId: clubEncontrado.id,
      clubNombre: clubEncontrado.nombre,
      activo: true,
    };
  }

  // 3. Verificar si coincide con el Asistente Técnico - Juez de Tatami
  if (correoLimpio === 'juez.tatami@tkdlapaz.bo' || correoLimpio.includes('juez')) {
    return {
      id: 'USR_JUEZ',
      nombreVisible: 'Prof. Simón Onofre (Juez de Tatami)',
      correo: correoLimpio,
      rol: 'ASISTENTE_TECNICO_JUEZ',
      activo: true,
    };
  }

  // 4. Verificar si coincide con el Asistente Técnico - Inspección y Pesaje
  if (correoLimpio === 'inspeccion.pesaje@tkdlapaz.bo' || correoLimpio.includes('inspeccion') || correoLimpio.includes('pesaje')) {
    return {
      id: 'USR_INSPECCION',
      nombreVisible: 'Asistente Marcelo Quispe (Pesaje & Equipos)',
      correo: correoLimpio,
      rol: 'ASISTENTE_TECNICO_INSPECCION',
      activo: true,
    };
  }

  // 5. Verificar si coincide con algún Competidor registrado
  const competidorEncontrado = competidores.find(c => c.email.toLowerCase() === correoLimpio);
  if (competidorEncontrado) {
    const clubDelCompetidor = clubes.find(cl => cl.id === competidorEncontrado.clubId);
    return {
      id: `USR_COMP_${competidorEncontrado.id}`,
      nombreVisible: `${competidorEncontrado.nombre} ${competidorEncontrado.apellidos} (Atleta)`,
      correo: correoLimpio,
      rol: 'PUBLICO_COMPETIDOR',
      clubId: competidorEncontrado.clubId,
      clubNombre: clubDelCompetidor?.nombre,
      activo: true,
    };
  }

  // 6. Por defecto: Público general / Espectador
  return {
    id: 'USR_PUB_' + Date.now(),
    nombreVisible: email.split('@')[0] || 'Deportista / Público',
    correo: correoLimpio,
    rol: 'PUBLICO_COMPETIDOR',
    activo: true,
  };
}

/**
 * Traduce los códigos de error de Firebase Authentication al español comprensible
 */
export function traducirErrorFirebase(codigo: string): string {
  switch (codigo) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Credenciales incorrectas. Verifique su correo y contraseña.';
    case 'auth/email-already-in-use':
      return 'Este correo electrónico ya se encuentra registrado en el sistema.';
    case 'auth/weak-password':
      return 'La contraseña es muy débil. Debe tener al menos 6 caracteres.';
    case 'auth/invalid-email':
      return 'El formato de correo electrónico ingresado no es válido.';
    case 'auth/popup-closed-by-user':
      return 'La ventana de inicio de sesión con Google fue cerrada antes de completar el acceso.';
    case 'auth/popup-blocked':
      return 'El navegador bloqueó la ventana emergente de Google. Por favor, habilite las ventanas emergentes.';
    case 'auth/operation-not-allowed':
      return 'Este método de inicio de sesión no está habilitado en la consola de Firebase (Authentication > Sign-in method).';
    case 'auth/network-request-failed':
      return 'Error de conexión. Verifique su acceso a internet.';
    case 'auth/api-key-not-valid':
    case 'auth/invalid-api-key':
      return 'La clave API de Firebase en .env.local no es válida o está pendiente de configuración.';
    default:
      return 'Ocurrió un error en la autenticación. Por favor, intente nuevamente.';
  }
}

/**
 * Obtiene o crea el documento del usuario en Cloud Firestore (/usuarios/{uid})
 * Permitiendo persistir su rol asignado y club institucional
 */
export async function sincronizarUsuarioFirestore(
  firebaseUser: User,
  clubes: Club[] = [],
  competidores: Competidor[] = [],
  rolForzado?: RolUsuario,
  datosExtra?: { nombreVisible?: string; clubId?: string; clubNombre?: string }
): Promise<Usuario> {
  const uid = firebaseUser.uid;
  const email = firebaseUser.email || '';

  // 1. Intentar leer desde Firestore si está configurado (con timeout de 1.5s para evitar bloqueos)
  if (esFirebaseConfigurado() && db) {
    try {
      const userDocRef = doc(db, 'usuarios', uid);
      const snapshot = await Promise.race([
        getDoc(userDocRef),
        new Promise<null>((_, reject) => setTimeout(() => reject(new Error('Timeout lectura Firestore')), 1500))
      ]);

      if (snapshot && snapshot.exists()) {
        const data = snapshot.data();
        return {
          id: uid,
          nombreVisible: data.nombreVisible || firebaseUser.displayName || 'Usuario TKD',
          correo: email,
          rol: data.rol as RolUsuario,
          clubId: data.clubId,
          clubNombre: data.clubNombre,
          activo: data.activo !== false,
        };
      }
    } catch (err) {
      console.warn('Lectura Firestore diferida (se resuelve inmediatamente por reglas de correo):', err);
    }
  }

  // 2. Resolver por reglas de correo del caso de estudio ADTKDLP
  const usuarioResuelto = resolverActorPorEmail(email, clubes, competidores);
  usuarioResuelto.id = uid;
  if (firebaseUser.displayName) {
    usuarioResuelto.nombreVisible = firebaseUser.displayName;
  }
  if (rolForzado) {
    usuarioResuelto.rol = rolForzado;
  }
  if (datosExtra?.nombreVisible) {
    usuarioResuelto.nombreVisible = datosExtra.nombreVisible;
  }
  if (datosExtra?.clubId) {
    usuarioResuelto.clubId = datosExtra.clubId;
    usuarioResuelto.clubNombre = datosExtra.clubNombre;
  }

  // 3. Guardar en Firestore para persistencia futura (en segundo plano, no bloquea el login)
  if (esFirebaseConfigurado() && db) {
    try {
      const userDocRef = doc(db, 'usuarios', uid);
      setDoc(userDocRef, {
        id: uid,
        nombreVisible: usuarioResuelto.nombreVisible,
        correo: usuarioResuelto.correo,
        rol: usuarioResuelto.rol,
        clubId: usuarioResuelto.clubId || null,
        clubNombre: usuarioResuelto.clubNombre || null,
        activo: true,
        actualizadoEn: new Date().toISOString(),
      }, { merge: true }).catch(e => console.warn('Aviso guardado Firestore:', e));
    } catch (err) {
      console.warn('Aviso sincronización Firestore:', err);
    }
  }

  return usuarioResuelto;
}

/**
 * Iniciar sesión con Correo y Contraseña oficial de Firebase Authentication
 */
export async function iniciarSesionConEmailYPasswordFirebase(
  email: string,
  password: string,
  clubes: Club[] = [],
  competidores: Competidor[] = []
): Promise<Usuario> {
  const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
  return await sincronizarUsuarioFirestore(userCredential.user, clubes, competidores);
}

/**
 * Registro de nuevo usuario en Firebase Authentication y creación de documento en Firestore
 */
export async function registrarUsuarioFirebase(
  email: string,
  password: string,
  nombreVisible: string,
  rol: RolUsuario,
  clubId?: string,
  clubNombre?: string,
  clubes: Club[] = [],
  competidores: Competidor[] = []
): Promise<Usuario> {
  const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const user = userCredential.user;

  // Actualizar display name en Firebase Auth
  try {
    await updateProfile(user, { displayName: nombreVisible });
  } catch (e) {
    console.warn('No se pudo actualizar displayName en Auth:', e);
  }

  // Sincronizar en Firestore con el rol asignado
  return await sincronizarUsuarioFirestore(
    user,
    clubes,
    competidores,
    rol,
    { nombreVisible, clubId, clubNombre }
  );
}

/**
 * Iniciar sesión con cuenta de Google usando Firebase Auth
 */
export async function autenticarConGoogleFirebase(
  clubes: Club[] = [], 
  competidores: Competidor[] = [],
  rolForzado?: RolUsuario
): Promise<Usuario> {
  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const result = await signInWithPopup(auth, provider);
    return await sincronizarUsuarioFirestore(result.user, clubes, competidores, rolForzado);
  } catch (error: any) {
    console.warn('Firebase Auth Google Sign-In aviso:', error?.message);
    // Si no está configurado Firebase o hubo cancelación, propagar el error si no es demo
    if (esFirebaseConfigurado()) {
      throw error;
    }
    // Modo demo local de respaldo
    const emailDemo = 'hibraym.orellana@tkdlapaz.bo';
    const usuarioResuelto = resolverActorPorEmail(emailDemo, clubes, competidores);
    if (rolForzado) {
      usuarioResuelto.rol = rolForzado;
    }
    return usuarioResuelto;
  }
}

/**
 * Escucha en tiempo real de cambios de sesión (persistencia de sesión en recarga de página)
 */
export function escucharEstadoAuth(
  clubes: Club[] = [],
  competidores: Competidor[] = [],
  callback: (usuario: Usuario | null) => void
): () => void {
  return onAuthStateChanged(auth, async (firebaseUser) => {
    if (firebaseUser) {
      try {
        const usuario = await sincronizarUsuarioFirestore(firebaseUser, clubes, competidores);
        callback(usuario);
      } catch (err) {
        console.error('Error al sincronizar estado de usuario en Firebase:', err);
        callback(null);
      }
    } else {
      callback(null);
    }
  });
}

/**
 * Enviar correo de restablecimiento de contraseña mediante Firebase Auth
 */
export async function recuperarContrasenaFirebase(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

/**
 * Cierre de sesión oficial en Firebase
 */
export async function cerrarSesionFirebase(): Promise<void> {
  try {
    await signOut(auth);
  } catch (e) {
    console.warn('Cierre de sesión local:', e);
  }
}

export type ModuloSistema = 
  | 'reportes'         // Módulo agrupador: Ranking, Horarios y Llaves
  | 'gestion'          // Módulo agrupador: Campeonato, Inscripciones, Municipios, Clubs, Usuarios, Categorías y Llaves
  | 'tablero_vivo'     // Horarios y llamados en vivo
  | 'brackets'         // Generación y consulta de llaves
  | 'inscripciones'    // Registro de atletas
  | 'pesaje_equipo'    // Pesaje oficial y chequeo de protección
  | 'mesa_juez'        // Registro y actualización de resultados
  | 'administracion';  // Gestión de campeonatos, municipios, clubes, usuarios, categorías y generación de llaves

export interface SubModuloNav {
  id: string;
  label: string;
  href: string;
  modulo: ModuloSistema;
}

export interface PestanaNav {
  id: string;
  label: string;
  modulo: ModuloSistema;
  href?: string;
  submodulos?: SubModuloNav[];
}

/**
 * Matriz de Permisos Estricta según la documentación de grado:
 * - Presidente (Administrador): Puede ver TODOS los módulos y todos los submódulos de Gestión y Reportes.
 * - Instructor (Entrenador): Puede acceder a Gestión > Inscripción de atletas y al módulo de Reportes (Ranking, Horarios y Llaves).
 * - Asistente Técnico (Juez): Actualiza el resultado de combates y consulta Reportes.
 * - Asistente Técnico (Inspección): Realiza el pesaje y chequeo de equipo, y consulta Reportes.
 * - Competidor / Público: SOLO consulta el módulo de Reportes (Ranking, Horarios y Llaves).
 */
export function verificarPermisoModulo(rol: RolUsuario, modulo: ModuloSistema): boolean {
  switch (rol) {
    case 'PRESIDENTE':
      return true;

    case 'INSTRUCTOR':
      return (
        modulo === 'gestion' ||
        modulo === 'inscripciones' ||
        modulo === 'reportes' ||
        modulo === 'tablero_vivo' ||
        modulo === 'brackets'
      );

    case 'ASISTENTE_TECNICO_JUEZ':
      return modulo === 'mesa_juez' || modulo === 'reportes' || modulo === 'tablero_vivo' || modulo === 'brackets';

    case 'ASISTENTE_TECNICO_INSPECCION':
      return modulo === 'pesaje_equipo' || modulo === 'reportes' || modulo === 'tablero_vivo' || modulo === 'brackets';

    case 'PUBLICO_COMPETIDOR':
      return modulo === 'reportes' || modulo === 'tablero_vivo' || modulo === 'brackets';

    default:
      return false;
  }
}

export function obtenerPestanasPermitidas(rol: RolUsuario): PestanaNav[] {
  const todas: PestanaNav[] = [
    {
      id: 'fases',
      label: 'Fases del Campeonato',
      modulo: 'reportes',
      href: '/fases',
    },
    {
      id: 'reportes',
      label: 'Reportes',
      modulo: 'reportes',
      href: '/reportes',
      submodulos: [
        { id: 'ranking', label: 'Ranking', href: '/reportes/ranking', modulo: 'reportes' },
        { id: 'horarios', label: 'Horarios', href: '/reportes/horarios', modulo: 'tablero_vivo' },
        { id: 'llaves', label: 'Llaves', href: '/reportes/llaves', modulo: 'brackets' },
      ],
    },
    {
      id: 'gestion',
      label: 'Gestión',
      modulo: 'gestion',
      href: '/gestion',
      submodulos: [
        { id: 'campeonato', label: 'Campeonato', href: '/gestion/campeonato', modulo: 'administracion' },
        { id: 'inscripciones', label: 'Inscripción de atletas', href: '/gestion/inscripciones', modulo: 'inscripciones' },
        { id: 'municipios', label: 'Administración de municipios', href: '/gestion/municipios', modulo: 'administracion' },
        { id: 'clubs', label: 'Administración de clubs', href: '/gestion/clubs', modulo: 'administracion' },
        { id: 'usuarios', label: 'Administración de usuarios y roles', href: '/gestion/usuarios', modulo: 'administracion' },
        { id: 'categorias', label: 'Administración de categorías', href: '/gestion/categorias', modulo: 'administracion' },
        { id: 'generar_llaves', label: 'Generación de llaves', href: '/gestion/llaves', modulo: 'administracion' },
      ],
    },
    {
      id: 'control',
      label: 'Control',
      modulo: 'pesaje_equipo',
      href: '/control',
      submodulos: [
        { id: 'pesaje', label: 'Pesaje', href: '/control/pesaje', modulo: 'pesaje_equipo' },
        { id: 'equipos', label: 'Equipos de protección', href: '/control/equipos', modulo: 'pesaje_equipo' },
      ],
    },
    { id: 'judge', label: 'Mesa de Juez (Marcador)', modulo: 'mesa_juez' },
  ];

  return todas
    .filter(tab => verificarPermisoModulo(rol, tab.modulo))
    .map(tab => ({
      ...tab,
      submodulos: tab.submodulos?.filter(sub => verificarPermisoModulo(rol, sub.modulo)),
    }));
}
