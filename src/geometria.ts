// geometria del juego con coordenadas de textura y vectores normales

// calcula normales suaves por vertice a partir de triangulos indexados
function calcularNormalesSuaves(posiciones: Float32Array, indices: Uint16Array): Float32Array {
  const normales = new Float32Array(posiciones.length)

  for (let i = 0; i < indices.length; i += 3) {
    const i0 = indices[i] * 3
    const i1 = indices[i + 1] * 3
    const i2 = indices[i + 2] * 3

    const ax = posiciones[i1] - posiciones[i0]
    const ay = posiciones[i1 + 1] - posiciones[i0 + 1]
    const az = posiciones[i1 + 2] - posiciones[i0 + 2]

    const bx = posiciones[i2] - posiciones[i0]
    const by = posiciones[i2 + 1] - posiciones[i0 + 1]
    const bz = posiciones[i2 + 2] - posiciones[i0 + 2]

    const nx = ay * bz - az * by
    const ny = az * bx - ax * bz
    const nz = ax * by - ay * bx

    normales[i0] += nx
    normales[i0 + 1] += ny
    normales[i0 + 2] += nz

    normales[i1] += nx
    normales[i1 + 1] += ny
    normales[i1 + 2] += nz

    normales[i2] += nx
    normales[i2 + 1] += ny
    normales[i2 + 2] += nz
  }

  for (let i = 0; i < normales.length; i += 3) {
    const len = Math.hypot(normales[i], normales[i + 1], normales[i + 2])
    if (len > 0.00001) {
      normales[i] /= len
      normales[i + 1] /= len
      normales[i + 2] /= len
    } else {
      normales[i] = 0
      normales[i + 1] = 1
      normales[i + 2] = 0
    }
  }

  return normales
}

// suelo con uvs para repetir textura y normales hacia arriba
export function crearSuelo() {
  const posiciones = new Float32Array([
    -15.0, 0.0,  15.0,   15.0, 0.0,  15.0,   15.0, 0.0, -15.0,
    -15.0, 0.0,  15.0,   15.0, 0.0, -15.0,  -15.0, 0.0, -15.0
  ])
  const normales = new Float32Array([
    0, 1, 0,   0, 1, 0,   0, 1, 0,
    0, 1, 0,   0, 1, 0,   0, 1, 0
  ])
  const uvs = new Float32Array([
    0, 0,   10, 0,   10, 10,
    0, 0,   10, 10,  0, 10
  ])
  const indices = new Uint16Array([0, 1, 2, 3, 4, 5])
  return { posiciones, normales, uvs, indices, numIndices: indices.length }
}

export function crearBordesSuelo() {
  const posiciones = new Float32Array([
    -15.0, -5,  15.0,   15.0, -5,  15.0,   15.0, 0.0,  15.0,
    -15.0, -5,  15.0,   15.0, 0.0,   15.0,  -15.0, 0.0,  15.0,
     15.0, -5, -15.0,  -15.0, -5, -15.0,  -15.0, 0.0, -15.0,
     15.0, -5, -15.0,  -15.0, 0.0,  -15.0,   15.0, 0.0, -15.0,
    -15.0, -5, -15.0,  -15.0, -5,  15.0,  -15.0, 0.0,  15.0,
    -15.0, -5, -15.0,  -15.0, 0.0,   15.0,  -15.0, 0.0, -15.0,
     15.0, -5,  15.0,   15.0, -5, -15.0,   15.0, 0.0, -15.0,
     15.0, -5,  15.0,   15.0, 0.0,  -15.0,   15.0, 0.0,  15.0,
  ])

  const normales = new Float32Array([
     0, 0,  1,   0, 0,  1,   0, 0,  1,   0, 0,  1,   0, 0,  1,   0, 0,  1,
     0, 0, -1,   0, 0, -1,   0, 0, -1,   0, 0, -1,   0, 0, -1,   0, 0, -1,
    -1, 0,  0,  -1, 0,  0,  -1, 0,  0,  -1, 0,  0,  -1, 0,  0,  -1, 0,  0,
     1, 0,  0,   1, 0,  0,   1, 0,  0,   1, 0,  0,   1, 0,  0,   1, 0,  0,
  ])

  const uvs = new Float32Array([
    0, 0,  10, 0,  10, 1,   0, 0,  10, 1,  0, 1,
    0, 0,  10, 0,  10, 1,   0, 0,  10, 1,  0, 1,
    0, 0,  10, 0,  10, 1,   0, 0,  10, 1,  0, 1,
    0, 0,  10, 0,  10, 1,   0, 0,  10, 1,  0, 1,
  ])

  const indices = new Uint16Array([
     0,  1,  2,   3,  4,  5,
     6,  7,  8,   9, 10, 11,
    12, 13, 14,  15, 16, 17,
    18, 19, 20,  21, 22, 23
  ])

  return { posiciones, normales, uvs, indices, numIndices: indices.length }
}

// rueda con eje en x para que gire al rodar
export function crearRueda(radio: number = 0.35, ancho: number = 0.25, segmentos: number = 16) {
  const posiciones: number[] = []
  const normales: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  for (let i = 0; i <= segmentos; i++) {
    const theta = (i / segmentos) * Math.PI * 2
    const ny = Math.cos(theta)
    const nz = Math.sin(theta)
    const y = ny * radio
    const z = nz * radio
    const u = i / segmentos
    posiciones.push(-ancho/2, y, z, ancho/2, y, z)
    normales.push(0, ny, nz, 0, ny, nz)
    uvs.push(u, 0, u, 1)
  }
  for (let i = 0; i < segmentos; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3
    indices.push(a, b, c, b, d, c)
  }
  const leftCenter = posiciones.length / 3
  posiciones.push(-ancho/2, 0, 0)
  normales.push(-1, 0, 0)
  uvs.push(0.5, 0.5)
  for (let i = 0; i <= segmentos; i++) {
    const theta = (i / segmentos) * Math.PI * 2
    posiciones.push(-ancho/2, Math.cos(theta) * radio, Math.sin(theta) * radio)
    normales.push(-1, 0, 0)
    uvs.push(Math.cos(theta) * 0.5 + 0.5, Math.sin(theta) * 0.5 + 0.5)
  }
  for (let i = 0; i < segmentos; i++) indices.push(leftCenter, leftCenter + 1 + i, leftCenter + 2 + i)
  const rightCenter = posiciones.length / 3
  posiciones.push(ancho/2, 0, 0)
  normales.push(1, 0, 0)
  uvs.push(0.5, 0.5)
  for (let i = 0; i <= segmentos; i++) {
    const theta = (i / segmentos) * Math.PI * 2
    posiciones.push(ancho/2, Math.cos(theta) * radio, Math.sin(theta) * radio)
    normales.push(1, 0, 0)
    uvs.push(Math.cos(theta) * 0.5 + 0.5, Math.sin(theta) * 0.5 + 0.5)
  }
  for (let i = 0; i < segmentos; i++) indices.push(rightCenter, rightCenter + 2 + i, rightCenter + 1 + i)
  return { posiciones: new Float32Array(posiciones), normales: new Float32Array(normales), uvs: new Float32Array(uvs), indices: new Uint16Array(indices), numIndices: indices.length }
}

// pequeña rayita blanca para ver la rotacion de la rueda
export function crearRayitaRueda() {
  const radio = 0.08
  const largo = 0.30
  const segmentos = 8
  const posiciones: number[] = []
  const normales: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  for (let i = 0; i <= segmentos; i++) {
    const theta = (i / segmentos) * Math.PI * 2
    const ny = Math.cos(theta)
    const nz = Math.sin(theta)
    const y = ny * radio
    const z = nz * radio
    const u = i / segmentos
    posiciones.push(-largo/2, y, z, largo/2, y, z)
    normales.push(0, ny, nz, 0, ny, nz)
    uvs.push(u, 0, u, 1)
  }
  for (let i = 0; i < segmentos; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3
    indices.push(a, b, c, b, d, c)
  }
  return { posiciones: new Float32Array(posiciones), normales: new Float32Array(normales), uvs: new Float32Array(uvs), indices: new Uint16Array(indices), numIndices: indices.length }
}

// caparazon cupula verde con base cerrada y normales apuntando hacia afuera
export function crearCaparazon(radio: number = 1.2, segmentos: number = 20) {
  const posiciones: number[] = []
  const normales: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  const altoCaparazon = 0.6

  for (let lat = 0; lat <= segmentos / 2; lat++) {
    const theta = (lat / (segmentos / 2)) * (Math.PI / 2)
    const sinTheta = Math.sin(theta)
    const cosTheta = Math.cos(theta)
    for (let lon = 0; lon <= segmentos; lon++) {
      const phi = (lon / segmentos) * Math.PI * 2
      const x = Math.cos(phi) * sinTheta * radio
      const y = cosTheta * altoCaparazon
      const z = Math.sin(phi) * sinTheta * radio
      posiciones.push(x, y, z)

      // normal corregida por el achatamiento vertical del elipsoide
      const nx = (Math.cos(phi) * sinTheta) / radio
      const ny = cosTheta / altoCaparazon
      const nz = (Math.sin(phi) * sinTheta) / radio
      const nLen = Math.hypot(nx, ny, nz) || 1
      normales.push(nx / nLen, ny / nLen, nz / nLen)

      uvs.push(lon / segmentos, lat / (segmentos / 2))
    }
  }
  for (let lat = 0; lat < segmentos / 2; lat++) {
    for (let lon = 0; lon < segmentos; lon++) {
      const first = lat * (segmentos + 1) + lon
      const second = first + segmentos + 1
      indices.push(first, first + 1, second, second, first + 1, second + 1)
    }
  }

  const centroBase = posiciones.length / 3
  posiciones.push(0, 0, 0)
  normales.push(0, -1, 0)
  uvs.push(0.5, 0.5)
  const anilloBase = posiciones.length / 3
  for (let lon = 0; lon <= segmentos; lon++) {
    const phi = (lon / segmentos) * Math.PI * 2
    posiciones.push(Math.cos(phi) * radio, 0, Math.sin(phi) * radio)
    normales.push(0, -1, 0)
    uvs.push(Math.cos(phi) * 0.5 + 0.5, Math.sin(phi) * 0.5 + 0.5)
  }
  for (let lon = 0; lon < segmentos; lon++) {
    indices.push(centroBase, anilloBase + lon, anilloBase + lon + 1)
  }

  return { posiciones: new Float32Array(posiciones), normales: new Float32Array(normales), uvs: new Float32Array(uvs), indices: new Uint16Array(indices), numIndices: indices.length }
}

// puas conos para el caparazon
export function crearPua(radioBase: number = 0.15, altura: number = 0.4, segmentos: number = 8) {
  const posiciones: number[] = []
  const normales: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  const puntaIdx = 0
  posiciones.push(0, altura, 0)
  normales.push(0, 1, 0)
  uvs.push(0.5, 1)

  const hip = Math.hypot(radioBase, altura)
  const pendienteY = radioBase / hip
  const pendienteR = altura / hip

  for (let i = 0; i <= segmentos; i++) {
    const theta = (i / segmentos) * Math.PI * 2
    const cx = Math.cos(theta)
    const cz = Math.sin(theta)
    posiciones.push(cx * radioBase, 0, cz * radioBase)
    normales.push(cx * pendienteR, pendienteY, cz * pendienteR)
    uvs.push(i / segmentos, 0)
  }
  for (let i = 0; i < segmentos; i++) indices.push(puntaIdx, i + 2, i + 1)
  const baseCenterIdx = posiciones.length / 3
  posiciones.push(0, 0, 0)
  normales.push(0, -1, 0)
  uvs.push(0.5, 0.5)
  const startBase = 1
  for (let i = 0; i < segmentos; i++) indices.push(baseCenterIdx, startBase + i, startBase + i + 1)
  return { posiciones: new Float32Array(posiciones), normales: new Float32Array(normales), uvs: new Float32Array(uvs), indices: new Uint16Array(indices), numIndices: indices.length }
}

// borde crema del caparazon
export function crearBordeCaparazon(radioMayor: number = 1.25, radioMenor: number = 0.22, segmentos: number = 24) {
  const posiciones: number[] = []
  const normales: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  for (let i = 0; i <= segmentos; i++) {
    const phi = (i / segmentos) * Math.PI * 2
    const cosPhi = Math.cos(phi)
    const sinPhi = Math.sin(phi)
    for (let j = 0; j <= segmentos / 2; j++) {
      const theta = (j / (segmentos / 2)) * Math.PI * 2
      const cosTheta = Math.cos(theta)
      const sinTheta = Math.sin(theta)
      const x = (radioMayor + radioMenor * cosTheta) * cosPhi
      const z = (radioMayor + radioMenor * cosTheta) * sinPhi
      const y = radioMenor * sinTheta * 0.6
      posiciones.push(x, y, z)

      const nx = cosTheta * cosPhi
      const ny = sinTheta / 0.6
      const nz = cosTheta * sinPhi
      const nLen = Math.hypot(nx, ny, nz) || 1
      normales.push(nx / nLen, ny / nLen, nz / nLen)

      uvs.push(i / segmentos, j / (segmentos / 2))
    }
  }
  const stride = segmentos / 2 + 1
  for (let i = 0; i < segmentos; i++) {
    for (let j = 0; j < segmentos / 2; j++) {
      const a = i * stride + j
      const b = a + stride
      indices.push(a, a + 1, b, b, a + 1, b + 1)
    }
  }
  return { posiciones: new Float32Array(posiciones), normales: new Float32Array(normales), uvs: new Float32Array(uvs), indices: new Uint16Array(indices), numIndices: indices.length }
}

// boca negra achatada
export function crearBoca(radio: number = 0.55) {
  const esfera = crearEsfera(radio, 16, 16)
  const posiciones = new Float32Array(esfera.posiciones.length)
  const normales = new Float32Array(esfera.normales.length)
  for (let i = 0; i < esfera.posiciones.length; i += 3) {
    posiciones[i] = esfera.posiciones[i]
    posiciones[i + 1] = esfera.posiciones[i + 1]
    posiciones[i + 2] = esfera.posiciones[i + 2] * 0.5

    const nx = esfera.normales[i]
    const ny = esfera.normales[i + 1]
    const nz = esfera.normales[i + 2] * 2.0
    const len = Math.hypot(nx, ny, nz) || 1
    normales[i] = nx / len
    normales[i + 1] = ny / len
    normales[i + 2] = nz / len
  }
  return { posiciones, normales, uvs: esfera.uvs, indices: esfera.indices, numIndices: esfera.numIndices }
}

// cuadro generico para ui y billboards
export function crearCuadro(ancho: number = 1, alto: number = 1) {
  const w = ancho / 2
  const h = alto / 2
  const posiciones = new Float32Array([
    -w, -h, 0,   w, -h, 0,   w,  h, 0,
    -w, -h, 0,   w,  h, 0,  -w,  h, 0
  ])
  const normales = new Float32Array([
    0, 0, 1,   0, 0, 1,   0, 0, 1,
    0, 0, 1,   0, 0, 1,   0, 0, 1
  ])
  const uvs = new Float32Array([
    0, 1,   1, 1,   1, 0,
    0, 1,   1, 0,   0, 0
  ])
  const indices = new Uint16Array([0, 1, 2, 3, 4, 5])
  return { posiciones, normales, uvs, indices, numIndices: indices.length }
}

// cañon cilindro con tapas y normales apuntando correctamente hacia afuera
export function crearCanon() {
  const radio = 0.2, largo = 2.0, segmentos = 16 
  const posiciones: number[] = []
  const normales: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  for (let i = 0; i <= segmentos; i++) {
    const theta = (i / segmentos) * Math.PI * 2
    const nx = Math.cos(theta)
    const ny = Math.sin(theta)
    const x = nx * radio
    const y = ny * radio
    const u = i / segmentos
    posiciones.push(x, y, 0, x, y, -largo)
    normales.push(nx, ny, 0, nx, ny, 0)
    uvs.push(u, 0, u, 1)
  }
  for (let i = 0; i < segmentos; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3
    indices.push(a, b, c, b, d, c)
  }
  const baseCenterIdx = posiciones.length / 3
  posiciones.push(0, 0, 0)
  normales.push(0, 0, 1)
  uvs.push(0.5, 0.5)
  for (let i = 0; i <= segmentos; i++) {
    const theta = (i / segmentos) * Math.PI * 2
    posiciones.push(Math.cos(theta) * radio, Math.sin(theta) * radio, 0)
    normales.push(0, 0, 1)
    uvs.push(Math.cos(theta) * 0.5 + 0.5, Math.sin(theta) * 0.5 + 0.5)
  }
  for (let i = 0; i < segmentos; i++) indices.push(baseCenterIdx, baseCenterIdx + 1 + i, baseCenterIdx + 2 + i)
  
  const tipCenterIdx = posiciones.length / 3
  posiciones.push(0, 0, -largo)
  normales.push(0, 0, -1)
  uvs.push(0.5, 0.5)
  for (let i = 0; i <= segmentos; i++) {
    const theta = (i / segmentos) * Math.PI * 2
    posiciones.push(Math.cos(theta) * radio, Math.sin(theta) * radio, -largo)
    normales.push(0, 0, -1)
    uvs.push(Math.cos(theta) * 0.5 + 0.5, Math.sin(theta) * 0.5 + 0.5)
  }
  for (let i = 0; i < segmentos; i++) indices.push(tipCenterIdx, tipCenterIdx + 2 + i, tipCenterIdx + 1 + i)
  
  return { posiciones: new Float32Array(posiciones), normales: new Float32Array(normales), uvs: new Float32Array(uvs), indices: new Uint16Array(indices), numIndices: indices.length }
}

// esfera completa para balas y objetivos
export function crearEsfera(radio: number, segmentosLat: number = 16, segmentosLong: number = 16) {
  const posiciones: number[] = []
  const normales: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  for (let lat = 0; lat <= segmentosLat; lat++) {
    const theta = (lat / segmentosLat) * Math.PI
    const sinTheta = Math.sin(theta)
    const cosTheta = Math.cos(theta)
    for (let lon = 0; lon <= segmentosLong; lon++) {
      const phi = (lon / segmentosLong) * Math.PI * 2
      const sinPhi = Math.sin(phi)
      const cosPhi = Math.cos(phi)
      const x = cosPhi * sinTheta
      const y = cosTheta
      const z = sinPhi * sinTheta
      posiciones.push(radio * x, radio * y, radio * z)
      normales.push(x, y, z)
      uvs.push(lon / segmentosLong, lat / segmentosLat)
    }
  }
  for (let lat = 0; lat < segmentosLat; lat++) {
    for (let lon = 0; lon < segmentosLong; lon++) {
      const first = (lat * (segmentosLong + 1)) + lon
      const second = first + segmentosLong + 1
      indices.push(first, first + 1, second, second, first + 1, second + 1)
    }
  }
  return { posiciones: new Float32Array(posiciones), normales: new Float32Array(normales), uvs: new Float32Array(uvs), indices: new Uint16Array(indices), numIndices: indices.length }
}

// barra del indicador de fuerza
export function crearBarraIndicador() {
  const w = 0.8, h = 0.15, skew = 0.2 
  const offset = skew / 2 
  const posiciones = new Float32Array([
    -w/2 - offset, 0, 0,          w/2 - offset, 0, 0,          w/2 + offset, h, 0,
    -w/2 - offset, 0, 0,          w/2 + offset, h, 0,          -w/2 + offset, h, 0
  ])
  const normales = new Float32Array([
    0, 0, 1,   0, 0, 1,   0, 0, 1,
    0, 0, 1,   0, 0, 1,   0, 0, 1
  ])
  const uvs = new Float32Array([0,0, 1,0, 1,1, 0,0, 1,1, 0,1])
  const indices = new Uint16Array([0, 1, 2, 3, 4, 5])
  return { posiciones, normales, uvs, indices, numIndices: indices.length }
}

// montaña cono redondeado con 16 lados
export function crearMontana() {
  const base = 4.0
  const alto = 5.0
  const segmentos = 16
  const posiciones: number[] = []
  const normales: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  const puntaIdx = 0
  posiciones.push(0, alto, 0)
  normales.push(0, 1, 0)
  uvs.push(0.5, 1)

  const hip = Math.hypot(base, alto)
  const pendienteY = base / hip
  const pendienteR = alto / hip

  const baseStart = 1
  for (let i = 0; i <= segmentos; i++) {
    const phi = (i / segmentos) * Math.PI * 2
    const cx = Math.cos(phi)
    const cz = Math.sin(phi)
    posiciones.push(cx * base, 0, cz * base)
    normales.push(cx * pendienteR, pendienteY, cz * pendienteR)
    uvs.push(i / segmentos, 0)
  }

  for (let i = 0; i < segmentos; i++) {
    indices.push(puntaIdx, baseStart + i, baseStart + i + 1)
  }

  const centroBase = posiciones.length / 3
  posiciones.push(0, 0, 0)
  normales.push(0, -1, 0)
  uvs.push(0.5, 0.5)
  for (let i = 0; i < segmentos; i++) {
    indices.push(centroBase, baseStart + i + 1, baseStart + i)
  }

  return { posiciones: new Float32Array(posiciones), normales: new Float32Array(normales), uvs: new Float32Array(uvs), indices: new Uint16Array(indices), numIndices: indices.length }
}

// prisma rectangular (caja) con pivote en la base (y = 0) para postes de antorcha estilo Minecraft
export function crearCaja(ancho: number, alto: number, profundo: number) {
  const x = ancho / 2
  const z = profundo / 2
  const y = alto

  const posiciones = new Float32Array([
    -x, 0,  z,   x, 0,  z,   x, y,  z,  -x, y,  z,
     x, 0, -z,  -x, 0, -z,  -x, y, -z,   x, y, -z,
    -x, 0, -z,  -x, 0,  z,  -x, y,  z,  -x, y, -z,
     x, 0,  z,   x, 0, -z,   x, y, -z,   x, y,  z,
    -x, y,  z,   x, y,  z,   x, y, -z,  -x, y, -z,
    -x, 0, -z,   x, 0, -z,   x, 0,  z,  -x, 0,  z,
  ])

  const normales = new Float32Array([
     0,  0,  1,   0,  0,  1,   0,  0,  1,   0,  0,  1,
     0,  0, -1,   0,  0, -1,   0,  0, -1,   0,  0, -1,
    -1,  0,  0,  -1,  0,  0,  -1,  0,  0,  -1,  0,  0,
     1,  0,  0,   1,  0,  0,   1,  0,  0,   1,  0,  0,
     0,  1,  0,   0,  1,  0,   0,  1,  0,   0,  1,  0,
     0, -1,  0,   0, -1,  0,   0, -1,  0,   0, -1,  0,
  ])

  const uvs = new Float32Array([
    0,0, 1,0, 1,1, 0,1,
    0,0, 1,0, 1,1, 0,1,
    0,0, 1,0, 1,1, 0,1,
    0,0, 1,0, 1,1, 0,1,
    0,0, 1,0, 1,1, 0,1,
    0,0, 1,0, 1,1, 0,1,
  ])

  const indices = new Uint16Array([
     0,  1,  2,   0,  2,  3,
     4,  5,  6,   4,  6,  7,
     8,  9, 10,   8, 10, 11,
    12, 13, 14,  12, 14, 15,
    16, 17, 18,  16, 18, 19,
    20, 21, 22,  20, 22, 23,
  ])

  return { posiciones, normales, uvs, indices, numIndices: indices.length }
}