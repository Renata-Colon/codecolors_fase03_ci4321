import { vec3 } from 'gl-matrix';

export interface PuntaCanon {
  posicion: [number, number, number]; // punto exacto de la punta del cañon
  adelante: [number, number, number]; // vector que indica hacia donde esta apuntando el cañon en ese instante, para saber en qué direccion exacta se impulsa la bala
}

export interface Objetivo {
  id: number;
  posicion: [number, number, number];
  radio: number;
  vivo: boolean;
}

export interface Proyectil {
  activo: boolean;
  posicion: [number, number, number];
  velocidad: [number, number, number];
  radio: number;
}

export interface EstadoJuego {
  desplazamientoX: number; 
  desplazamientoY: number; // para la caida
  desplazamientoZ: number; // ahora podemos movernos en z
  velocidadCaidaY: number; // para la caida
  rotacionCuerpo: number;
  rotacionTorreta: number; // tambien se puede rotar la torreta
  inclinacionCanon: number;
  nivelFuerza: 1 | 2 | 3;
  puntaje: number;
  proyectil: Proyectil;
  objetivos: Objetivo[];
}

// Un identificador libre (ej: 'fuego', 'explosion', 'clima', 'magia')
export type IdPresetParticula = string;

export interface ConfiguracionEmisor {
  id: IdPresetParticula;
  forma?: 'esfera' | 'anillo';
  cantidad: number;             // Cuantas particulas salen por emision
  areaDispersion?: [number, number, number]; //  [anchoX, altoY, largoZ] alrededor del origen
  zonaExclusion?: [number, number, number, number]; // [minX, maxX, minZ, maxZ] donde NO puede nacer
  vidaMin: number;
  vidaMax: number;
  velocidadMin: number;
  velocidadMax: number;
  dispersion: number;           // Que tanto se abren en cono (0 = rayo recto, 1 = esfera)
  tamanoInicial: number;
  tamanoFinal: number;
  // Interruptores de física 
  gravedad: number;             // Negativo cae (escombros), positivo flota (humo), 0 ingrávido
  arrastre: number;             // Fricción con el aire (0 a 1, frena la partícula)
  reboteSuelo: boolean;         // Si rebota al tocar Y <= 0
  elasticidad: number;          // Qué tanta fuerza conserva al rebotar (ej. 0.5)
  fuerzaWander: number;         // > 0 activa movimiento errático (ceniza/polvo/luciérnagas)
  modoSteering: 'ninguno' | 'seek' | 'orbit'; // Comportamiento inteligente
}

export interface Particula {
  activa: boolean;
  presetId: IdPresetParticula; // qué textura/color/blending ponerle
  posicion: vec3;
  velocidad: vec3;
  vidaActual: number;
  vidaMaxima: number;
  tamanoInicial: number;
  tamanoFinal: number;
  rotacion: number;
  velocidadRotacion: number;
  anguloWander: number;
  // Guardamos una referencia a su configuración física para no buscarla en cada frame
  config: ConfiguracionEmisor; 
}
