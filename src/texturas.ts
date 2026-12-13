// modulo para cargar imagenes como texturas

export interface GlifoUV {
  u0: number
  vTop: number
  u1: number
  vBot: number
  aspecto: number 
}

export interface texturasJuego {
  suelo: WebGLTexture | null
  marLava: WebGLTexture | null
  piedra: WebGLTexture | null
  montana: WebGLTexture | null 
  cielo: WebGLTexture | null
  antorcha: WebGLTexture | null
  llama: WebGLTexture | null
  fuente: WebGLTexture | null
  glifosFuente: Record<string, GlifoUV>
  mira: WebGLTexture | null
  caparazonCamo: WebGLTexture | null
  particulaBrasa: WebGLTexture
  particulaHumo: WebGLTexture
  particulaEscombro: WebGLTexture
  particulaCeniza: WebGLTexture
  particulaEstrella: WebGLTexture
}

// funcion auxiliar para subir imagen a la gpu
function cargarUnaTextura(gl: WebGL2RenderingContext, url: string, repetir: boolean = true, pixelArt: boolean = false): Promise<WebGLTexture> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const tex = gl.createTexture()!
      gl.bindTexture(gl.TEXTURE_2D, tex)

      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
      
      const wrap = repetir ? gl.REPEAT : gl.CLAMP_TO_EDGE
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap)

      if (pixelArt) {
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
      } else {
        gl.generateMipmap(gl.TEXTURE_2D)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      }
      resolve(tex)
    }
    img.onerror = () => reject(new Error(`no se pudo cargar: ${url}`))
    img.src = url
  })
}

// detector automatico de cajas de glifos en la imagen de la fuente
function cargarAtlasFuenteDetectado(
  gl: WebGL2RenderingContext,
  url: string
): Promise<{ textura: WebGLTexture; glifos: Record<string, GlifoUV> }> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const W = img.width
      const H = img.height

      const tex = gl.createTexture()!
      gl.bindTexture(gl.TEXTURE_2D, tex)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)

      const canvas = document.createElement('canvas')
      canvas.width = W
      canvas.height = H
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(img, 0, 0)
      const data = ctx.getImageData(0, 0, W, H).data

      const tienePixelEnFila = (y: number): boolean => {
        for (let x = 0; x < W; x++) {
          if (data[(y * W + x) * 4 + 3] > 20) return true
        }
        return false
      }

      // detectar bandas horizontales de filas de texto
      const bandasY: [number, number][] = []
      let yInicio = -1
      for (let y = 0; y < H; y++) {
        const activo = tienePixelEnFila(y)
        if (activo && yInicio === -1) {
          yInicio = y
        } else if (!activo && yInicio !== -1) {
          if (y - yInicio >= 4) bandasY.push([yInicio, y - 1])
          yInicio = -1
        }
      }
      if (yInicio !== -1 && H - yInicio >= 4) bandasY.push([yInicio, H - 1])

      // detectar cada glifo dentro de cada banda y unir caracteres dobles como comillas
      const cajas: { x0: number; y0: number; x1: number; y1: number }[] = []
      for (const [by0, by1] of bandasY) {
        const tienePixelEnCol = (x: number): boolean => {
          for (let y = by0; y <= by1; y++) {
            if (data[(y * W + x) * 4 + 3] > 20) return true
          }
          return false
        }

        const cajasFila: { x0: number; y0: number; x1: number; y1: number }[] = []
        let xInicio = -1
        for (let x = 0; x < W; x++) {
          const activo = tienePixelEnCol(x)
          if (activo && xInicio === -1) {
            xInicio = x
          } else if (!activo && xInicio !== -1) {
            const anterior = cajasFila[cajasFila.length - 1]
            if (anterior && xInicio - anterior.x1 === 2 && (x - 1 - anterior.x0) <= 7) {
              anterior.x1 = x - 1
            } else {
              cajasFila.push({ x0: xInicio, y0: by0, x1: x - 1, y1: by1 })
            }
            xInicio = -1
          }
        }
        if (xInicio !== -1) cajasFila.push({ x0: xInicio, y0: by0, x1: W - 1, y1: by1 })
        cajas.push(...cajasFila)
      }

      const ORDEN_CARACTERES =
        '!"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~'

      const glifos: Record<string, GlifoUV> = {}
      const total = Math.min(cajas.length, ORDEN_CARACTERES.length)

      for (let i = 0; i < total; i++) {
        const ch = ORDEN_CARACTERES[i]
        const c = cajas[i]
        const anchoPx = c.x1 - c.x0 + 1
        const altoPx = c.y1 - c.y0 + 1

        const u0 = (c.x0 + 0.1) / W
        const u1 = (c.x1 + 0.9) / W
        const vTop = 1.0 - (c.y0 + 0.1) / H
        const vBot = 1.0 - (c.y1 + 0.9) / H

        glifos[ch] = {
          u0,
          vTop,
          u1,
          vBot,
          aspecto: Math.max(0.25, anchoPx / altoPx),
        }
      }

      console.log(`Atlas fuente detectado: ${cajas.length} glifos en ${bandasY.length} filas (${W}x${H})`)
      resolve({ textura: tex, glifos })
    }
    img.onerror = () => reject(new Error(`no se pudo cargar fuente: ${url}`))
    img.src = url
  })
}

// antorcha tipo minecraft
function crearTexturaAntorchaMinecraft(gl: WebGL2RenderingContext): WebGLTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 8
  canvas.height = 16
  const ctx = canvas.getContext('2d')!

  const grid = [
    [0, 0, 0, 1, 0, 0, 0, 0],
    [0, 0, 1, 2, 1, 0, 0, 0],
    [0, 1, 2, 3, 2, 1, 0, 0],
    [0, 1, 3, 4, 3, 1, 0, 0],
    [0, 2, 3, 4, 4, 2, 0, 0],
    [0, 0, 2, 3, 2, 0, 0, 0],
    [0, 0, 0, 2, 2, 0, 0, 0],
    [0, 0, 0, 5, 6, 0, 0, 0],
    [0, 0, 0, 5, 6, 0, 0, 0],
    [0, 0, 0, 6, 5, 0, 0, 0],
    [0, 0, 0, 5, 6, 0, 0, 0],
    [0, 0, 0, 5, 6, 0, 0, 0],
    [0, 0, 0, 6, 5, 0, 0, 0],
    [0, 0, 0, 5, 6, 0, 0, 0],
    [0, 0, 0, 5, 6, 0, 0, 0],
    [0, 0, 0, 5, 5, 0, 0, 0],
  ]

  const colores: Record<number, string> = {
    1: '#d9381e',
    2: '#ff8c00',
    3: '#ffd700',
    4: '#fffbe0',
    5: '#4a2b13',
    6: '#6b3e1d',
  }

  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 8; x++) {
      const val = grid[y][x]
      if (val !== 0) {
        ctx.fillStyle = colores[val]
        ctx.fillRect(x, y, 1, 1)
      }
    }
  }

  const tex = gl.createTexture()!
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  return tex
}

// textura de llama con los mismos colores de la antorcha para las bolas de fuego moviles
function crearTexturaLlamaMinecraft(gl: WebGL2RenderingContext): WebGLTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 8
  canvas.height = 8
  const ctx = canvas.getContext('2d')!

  const grid = [
    [1, 2, 1, 2, 1, 2, 1, 1],
    [1, 2, 3, 2, 1, 2, 3, 1],
    [2, 3, 4, 3, 2, 3, 4, 2],
    [2, 3, 4, 4, 3, 4, 4, 2],
    [3, 4, 4, 4, 4, 4, 3, 3],
    [2, 3, 4, 4, 4, 3, 2, 2],
    [1, 2, 3, 3, 3, 2, 1, 1],
    [1, 1, 2, 2, 2, 1, 1, 1],
  ]

  const colores: Record<number, string> = {
    1: '#d9381e',
    2: '#ff8c00',
    3: '#ffd700',
    4: '#fffbe0',
  }

  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      ctx.fillStyle = colores[grid[y][x]]
      ctx.fillRect(x, y, 1, 1)
    }
  }

  const tex = gl.createTexture()!
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  return tex
}

// textura de cruceta de mira con borde negro y centro blanco
function crearTexturaMira(gl: WebGL2RenderingContext): WebGLTexture {
  const size = 15
  const centro = 7
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = 'rgba(0, 0, 0, 0.85)'
  ctx.fillRect(centro - 1, 1, 3, size - 2)
  ctx.fillRect(1, centro - 1, size - 2, 3)

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(centro, 2, 1, 4)
  ctx.fillRect(centro, 9, 1, 4)
  ctx.fillRect(2, centro, 4, 1)
  ctx.fillRect(9, centro, 4, 1)
  ctx.fillRect(centro, centro, 1, 1)

  const tex = gl.createTexture()!
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  return tex
}

// textura de camuflaje para el caparazon
function crearTexturaCaparazonCamo(gl: WebGL2RenderingContext): WebGLTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 16
  canvas.height = 16
  const ctx = canvas.getContext('2d')!

  const patron = [
    [0, 0, 1, 1, 1, 0, 2, 2, 2, 0, 1, 1, 0, 3, 3, 0],
    [0, 1, 1, 1, 1, 1, 0, 2, 2, 2, 0, 1, 1, 0, 3, 3],
    [1, 1, 1, 2, 1, 1, 0, 2, 2, 0, 3, 3, 1, 0, 3, 0],
    [1, 1, 2, 2, 2, 0, 3, 3, 0, 3, 3, 3, 0, 1, 1, 0],
    [0, 1, 2, 2, 0, 3, 3, 3, 3, 3, 3, 0, 1, 1, 1, 1],
    [2, 0, 0, 0, 3, 3, 3, 1, 3, 3, 0, 1, 1, 2, 1, 1],
    [2, 2, 2, 0, 3, 3, 1, 1, 1, 0, 2, 2, 2, 2, 2, 0],
    [2, 2, 2, 2, 0, 1, 1, 1, 1, 0, 2, 2, 2, 2, 0, 3],
    [0, 2, 2, 0, 1, 1, 1, 2, 0, 3, 3, 2, 2, 0, 3, 3],
    [3, 0, 0, 1, 1, 2, 2, 2, 0, 3, 3, 3, 0, 3, 3, 3],
    [3, 3, 0, 1, 2, 2, 2, 2, 2, 0, 3, 0, 1, 1, 3, 3],
    [3, 3, 3, 0, 2, 2, 1, 2, 0, 1, 1, 1, 1, 1, 0, 3],
    [0, 3, 3, 3, 0, 1, 1, 1, 0, 1, 1, 1, 2, 1, 0, 2],
    [1, 0, 3, 0, 2, 2, 1, 1, 1, 0, 1, 2, 2, 2, 0, 2],
    [1, 1, 0, 2, 2, 2, 2, 0, 1, 1, 0, 2, 2, 0, 3, 0],
    [1, 1, 0, 2, 2, 2, 0, 3, 0, 1, 1, 0, 0, 3, 3, 0],
  ]

  const paleta: Record<number, string> = {
    0: '#1f2b18',
    1: '#4b6b32',
    2: '#7a8f49',
    3: '#5c4934',
  }

  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      ctx.fillStyle = paleta[patron[y][x]]
      ctx.fillRect(x, y, 1, 1)
    }
  }

  const tex = gl.createTexture()!
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  return tex
}

// generador procedural de texturas radiales con canal alfa para particulas
function crearTexturaParticulaRadial(
  gl: WebGL2RenderingContext,
  tipo: 'brasa' | 'humo' | 'escombro' | 'ceniza',
  tam: number = 64
): WebGLTexture {
  const tex = gl.createTexture()!
  const datos = new Uint8Array(tam * tam * 4)
  const centro = (tam - 1) / 2

  for (let y = 0; y < tam; y++) {
    for (let x = 0; x < tam; x++) {
      const dx = (x - centro) / centro
      const dy = (y - centro) / centro
      const dist = Math.sqrt(dx * dx + dy * dy)
      const angulo = Math.atan2(dy, dx)
      const idx = (y * tam + x) * 4

      let alfa = 0
      if (tipo === 'brasa') {
        // nucleo brillante con halo suave exponencial
        const falloff = Math.max(0, 1 - dist)
        alfa = Math.pow(falloff, 2.2)
      } else if (tipo === 'humo') {
        // cumulo redondeado formado por varias esferas suaves superpuestas
        const lobulos: [number, number, number][] = [
          [0.0, 0.0, 0.72],    // centro principal grande
          [-0.28, 0.14, 0.48], // bolita superior izquierda
          [0.26, 0.18, 0.45],  // bolita superior derecha
          [-0.22, -0.22, 0.46],// bolita inferior izquierda
          [0.24, -0.18, 0.50], // bolita inferior derecha
        ]

        let maxAlfa = 0
        for (const [cx, cy, radio] of lobulos) {
          const d = Math.hypot(dx - cx, dy - cy)
          const falloff = Math.max(0, 1 - d / radio)
          // smoothstep cubico para bordes bien redondos y esponjosos
          const a = falloff * falloff * (3 - 2 * falloff)
          if (a > maxAlfa) maxAlfa = a
        }
        alfa = maxAlfa
      } else if (tipo === 'escombro') {
        // poligono irregular rocoso con bordes nitidos
        const radioRoca = 0.72 + 0.18 * Math.sin(angulo * 5 + 0.8) + 0.10 * Math.cos(angulo * 3)
        alfa = dist <= radioRoca ? 1.0 : 0.0
      } else {
        // ceniza volcanica tipo copo suave
        const falloff = Math.max(0, 1 - dist)
        alfa = Math.pow(falloff, 1.5)
      }

      datos[idx] = 255
      datos[idx + 1] = 255
      datos[idx + 2] = 255
      datos[idx + 3] = Math.round(Math.max(0, Math.min(1, alfa)) * 255)
    }
  }

  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, tam, tam, 0, gl.RGBA, gl.UNSIGNED_BYTE, datos)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  return tex
}

function crearTexturaParticulaEstrella(gl: WebGL2RenderingContext, tam: number = 64): WebGLTexture {
  const tex = gl.createTexture()!
  const datos = new Uint8Array(tam * tam * 4)
  const centro = (tam - 1) / 2

  // Dibujaremos una estrella brillante de 4 puntas principales
  // con puntas secundarias o un resplandor suave en el centro
  for (let y = 0; y < tam; y++) {
    for (let x = 0; x < tam; x++) {
      const dx = (x - centro) / centro
      const dy = (y - centro) / centro
      const dist = Math.sqrt(dx * dx + dy * dy)
      const idx = (y * tam + x) * 4

      if (dist > 1.0) {
        datos[idx + 3] = 0
        continue
      }

      // Ecuación para un destello / estrella de 4 puntas:
      // Las puntas se extienden a lo largo de los ejes X e Y
      const absX = Math.abs(dx)
      const absY = Math.abs(dy)

      // Astroid / superelipse invertida para formar puntas cóncavas
      const factorForma = Math.pow(absX, 0.55) + Math.pow(absY, 0.55)
      let alfa = Math.max(0, 1.0 - factorForma)

      // Núcleo central brillante
      const nucleo = Math.max(0, 1.0 - dist * 3.0)
      alfa = Math.max(alfa, nucleo)

      // Un toque de resplandor difuso alrededor
      const brilloDifuso = Math.pow(Math.max(0, 1.0 - dist), 3.5) * 0.4
      alfa = Math.min(1.0, alfa + brilloDifuso)

      datos[idx] = 255     // R
      datos[idx + 1] = 255 // G
      datos[idx + 2] = 255 // B
      datos[idx + 3] = Math.round(alfa * 255) // A
    }
  }

  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, tam, tam, 0, gl.RGBA, gl.UNSIGNED_BYTE, datos)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  return tex
}

// funcion principal para cargar todas las texturas
export async function cargarTexturas(gl: WebGL2RenderingContext): Promise<texturasJuego> {
  const suelo = await cargarUnaTextura(gl, '/texturas/perlin-noise.jpg', true)
  const marLava = await cargarUnaTextura(gl, '/texturas/fuego.jpg', true)
  const cielo = await cargarUnaTextura(gl, '/texturas/galaxia-gris.jpg', true)
  const piedra = await cargarUnaTextura(gl, '/texturas/stone_05_basecolor.jpg', true)
  const montana = await cargarUnaTextura(gl, '/texturas/stone_02_basecolor.jpg', true)
  const antorcha = crearTexturaAntorchaMinecraft(gl)
  const llama = crearTexturaLlamaMinecraft(gl)
  const atlasFuente = await cargarAtlasFuenteDetectado(gl, '/texturas/BoldPixels-white.png')
  const mira = crearTexturaMira(gl)
  const caparazonCamo = crearTexturaCaparazonCamo(gl)

  const particulaBrasa = crearTexturaParticulaRadial(gl, 'brasa')
  const particulaHumo = crearTexturaParticulaRadial(gl, 'humo')
  const particulaEscombro = crearTexturaParticulaRadial(gl, 'escombro')
  const particulaCeniza = crearTexturaParticulaRadial(gl, 'ceniza')
  const particulaEstrella = crearTexturaParticulaEstrella(gl)

  return {
    suelo,
    marLava,
    piedra,
    montana,
    cielo,
    antorcha,
    llama,
    fuente: atlasFuente.textura,
    glifosFuente: atlasFuente.glifos,
    mira,
    caparazonCamo,
    particulaBrasa,
    particulaHumo,
    particulaEscombro,
    particulaCeniza,
    particulaEstrella,
  }
}
