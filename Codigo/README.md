# Sistema Web para la Gestión de Campeonatos de Tae Kwon Do
## Caso: Asociación Departamental de Tae Kwon Do de La Paz (ADTKDLP)
**Universidad de Aquino Bolivia (UDABOL)**  
**Facultad de Ciencia y Tecnología — Carrera de Ingeniería de Sistemas**  
**Postulante:** Orellana Bravo Hibraym Mauricio  
**Tutor:** Ing. Simón Onofre López  
**La Paz – Bolivia (2026)**

---

### Descripción del Proyecto
Sistema Web integral diseñado para optimizar y automatizar los procesos de organización, registro, arbitraje y publicación en tiempo real de campeonatos de Taekwondo (modalidades Kyorugui y Poomsae) bajo el reglamento de la **World Taekwondo (WT)** y las adaptaciones de la **Federación Boliviana de Taekwondo (FBT)**.

### Módulos Implementados

1. **Tablero en Vivo & Llamados (Live Board)**:
   - Visualización en tiempo real de áreas de competencia (Tatamis 1, 2 y 3).
   - Marcador interactivo Chong (Azul) vs. Hong (Rojo).
   - Pantalla de llamados visuales para precalentamiento y combate, mitigando el ruido acústico del coliseo.
   - Medallero y Ranking acumulado oficial de clubes (Oro: 15 pts, Plata: 7 pts, Bronce: 3 pts).

2. **Módulo de Entrenadores & Registro (Coach View)**:
   - Registro de atletas por club/dojang sin hojas Excel dispersas.
   - **Motor de Reglas WT/FBT**: Cálculo exacto de edad al día del evento y asignación automática de categoría por edad (Pre-infantil a Master), división de peso y grado de cinturón (Fomento, Inicial, Intermedio, Avanzado).

3. **Generador de Llaves de Eliminación Directa (Brackets View)**:
   - Algoritmo de siembra simétrica ($2^N$) con distribución de Byes (pases libres).
   - Protección de clubes: evita que competidores del mismo dojang se enfrenten en primera ronda.
   - Programación de horarios aproximados y secuencia por tatami.

4. **Mesa de Pesaje Oficial & Acreditación de Equipos**:
   - Registro de peso en báscula oficial y validación contra límites reglamentarios.
   - Lista de verificación de equipamiento obligatorio: Casco WT, Peto, Protector bucal, Guantes, Espinilleras y Empeineras.

5. **Mesa de Control de Juez (Judge View)**:
   - Marcación de puntos oficiales WT (+1 Puño, +2 Peto, +3 Cabeza, +4 Giro tronco, +5 Giro cabeza, Gam-jeom).
   - Declaración de ganador con avance automático del atleta a la siguiente fase del bracket.

---

### Ejecución en Entorno Local

Para iniciar el servidor de desarrollo:

```bash
npm run dev
```

La aplicación estará disponible en: [http://localhost:3000](http://localhost:3000)

Para compilar para producción:

```bash
npm run build
npm run start
```

---

### Estructura del Código

```text
Codigo/
├── src/
│   ├── app/                         # App Router de Next.js
│   │   ├── globals.css              # Estilos globales con Tailwind CSS
│   │   ├── layout.tsx               # Proveedor de contexto y metadatos
│   │   └── page.tsx                 # Página principal interactiva con navegación
│   ├── components/
│   │   ├── Navbar.tsx               # Barra institucional y selector de roles
│   │   └── views/
│   │       ├── LiveBoardView.tsx    # Pantalla coliseo y ranking
│   │       ├── BracketsView.tsx     # Visualizador interactivo de llaves
│   │       ├── CoachView.tsx        # Inscripciones con motor de reglas
│   │       ├── InspectionView.tsx   # Pesaje y revisión de peto/equipo
│   │       └── JudgeControlView.tsx # Mesa de juez y teclado de puntuación
│   ├── context/
│   │   └── ChampionshipContext.tsx  # Estado global reactivo
│   ├── core/
│   │   ├── rules/                   # Motor de clasificación por edad, peso y grado
│   │   ├── brackets/                # Algoritmo de llaves y programación
│   │   └── ranking/                 # Cálculo de puntaje institucional de clubes
│   ├── lib/
│   │   └── mockData.ts              # Clubes, atletas y sedes iniciales de La Paz
│   └── types/
│       └── index.ts                 # Modelos de datos del proyecto de grado
├── package.json
├── tailwind.config.ts
└── tsconfig.json
```
