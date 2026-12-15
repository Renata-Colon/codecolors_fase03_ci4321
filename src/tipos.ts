// tipo

import { vec3 } from 'gl-matrix';

export interface PuntaCanon {
  posicion: [number, number, number]; // punto exacto de la punta del canon
  adelante: [number, number, number]; // direccion hacia donde apunta el canon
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
  desplazamientoY: number; // altura al caer
  desplazamientoZ: number; // posicion en z
  velocidadCaidaY: number; // velocidad de caida
  rotacionCuerpo: number;
  rotacionTorreta: number; // giro de la torreta
  inclinacionCanon: number;
  nivelFuerza: 1 | 2 | 3;
  puntaje: number;
  proyectil: Proyectil;
  objetivos: Objetivo[];
}

// nombre del tipo de particula
export type IdPresetParticula = string;

export interface ConfiguracionEmisor {
  id: IdPresetParticula;
  forma?: 'esfera' | 'anillo';
  cantidad: number; // cuantas particulas salen cada vez
  areaDispersion?: [number, number, number]; // tamano del area donde aparecen
  zonaExclusion?: [number, number, number, number]; // zona donde no pueden aparecer
  vidaMin: number;
  vidaMax: number;
  velocidadMin: number;
  velocidadMax: number;
  dispersion: number; // que tanto se abren al salir
  tamanoInicial: number;
  tamanoFinal: number;
  // ajustes de fisica
  gravedad: number; // negativo cae, positivo sube
  arrastre: number; // frena la particula en el aire
  reboteSuelo: boolean; // si rebota al tocar el suelo
  elasticidad: number; // fuerza que conserva al rebotar
  fuerzaWander: number; // movimiento aleatorio suave
  modoSteering: 'ninguno' | 'seek' | 'orbit'; // comportamiento de movimiento
}

export interface Particula {
  activa: boolean;
  presetId: IdPresetParticula; // estilo visual que usa
  posicion: vec3;
  velocidad: vec3;
  vidaActual: number;
  vidaMaxima: number;
  tamanoInicial: number;
  tamanoFinal: number;
  rotacion: number;
  velocidadRotacion: number;
  anguloWander: number;
  // referencia a su configuracion fisica
  config: ConfiguracionEmisor; 
}