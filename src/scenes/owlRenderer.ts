import { makeOwlMesh } from './owlMesh'

const vertexSource = `
attribute vec3 aPosition;
attribute vec3 aNormal;
attribute vec3 aColor;
attribute float aWing;
uniform vec2 uAngles;
uniform vec2 uViewport;
uniform float uLift;
uniform float uFlap;
uniform float uZoom;
varying vec3 vNormal;
varying vec3 vColor;
varying vec3 vPosition;

vec2 spin(vec2 point, float angle) {
  float s = sin(angle);
  float c = cos(angle);
  return mat2(c, s, -s, c) * point;
}

void main() {
  vec3 position = aPosition;
  vec3 normal = normalize(aNormal);
  float pivot = aWing * .62;
  position.xy = spin(position.xy - vec2(pivot, .04), aWing * uFlap) + vec2(pivot, .04);
  normal.xy = spin(normal.xy, aWing * uFlap);
  position.xz = spin(position.xz, uAngles.x);
  normal.xz = spin(normal.xz, uAngles.x);
  position.yz = spin(position.yz, uAngles.y);
  normal.yz = spin(normal.yz, uAngles.y);
  position.y += uLift;
  float depth = 1.0 - position.z * .145;
  gl_Position = vec4(position.xy * uViewport * uZoom, -.30 * position.z, depth);
  vNormal = normal;
  vColor = aColor;
  vPosition = position;
}
`

const fragmentSource = `
precision mediump float;
uniform float uLantern;
varying vec3 vNormal;
varying vec3 vColor;
varying vec3 vPosition;

void main() {
  vec3 normal = normalize(vNormal);
  vec3 warmLight = normalize(vec3(2.4, .7, 3.2) - vPosition);
  vec3 coolLight = normalize(vec3(-.72, .65, .20));
  vec3 rimLight = normalize(vec3(-.40, .30, -.87));
  float warm = max(dot(normal, warmLight), 0.0);
  float cool = max(dot(normal, coolLight), 0.0);
  float rim = max(dot(normal, rimLight), 0.0);
  float shine = pow(max(dot(normal, normalize(warmLight + vec3(0.0, 0.0, 1.0))), 0.0), 22.0);
  vec3 lighting = vec3(.40, .34, .54)
    + vec3(.41, .46, .76) * cool
    + vec3(.40, .30, .54) * rim
    + vec3(.70, .53, .38) * warm * uLantern;
  vec3 color = vColor * lighting + vec3(.29, .19, .11) * shine * uLantern;
  gl_FragColor = vec4(color, 1.0);
}
`

export interface OwlFrame {
  progress: number
  x: number
  y: number
  light: number
  lift: number
}

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader
  gl.deleteShader(shader)
  return null
}

export function createOwlRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, powerPreference: 'low-power' })
  if (!gl) return null

  const vertex = compile(gl, gl.VERTEX_SHADER, vertexSource)
  const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentSource)
  const program = gl.createProgram()
  const buffer = gl.createBuffer()

  if (vertex && fragment && program) {
    gl.attachShader(program, vertex)
    gl.attachShader(program, fragment)
    gl.linkProgram(program)
  }

  if (vertex) gl.deleteShader(vertex)
  if (fragment) gl.deleteShader(fragment)
  if (!program || !buffer || !gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program)
    gl.deleteBuffer(buffer)
    return null
  }

  const data = makeOwlMesh()
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
  gl.enable(gl.DEPTH_TEST)
  gl.clearColor(0, 0, 0, 0)

  const stride = 10 * Float32Array.BYTES_PER_ELEMENT
  const attributes = [
    { name: 'aPosition', size: 3, offset: 0 },
    { name: 'aNormal', size: 3, offset: 3 },
    { name: 'aColor', size: 3, offset: 6 },
    { name: 'aWing', size: 1, offset: 9 },
  ]
  for (const attribute of attributes) {
    const index = gl.getAttribLocation(program, attribute.name)
    gl.enableVertexAttribArray(index)
    gl.vertexAttribPointer(index, attribute.size, gl.FLOAT, false, stride, attribute.offset * Float32Array.BYTES_PER_ELEMENT)
  }
  const angles = gl.getUniformLocation(program, 'uAngles')
  const viewport = gl.getUniformLocation(program, 'uViewport')
  const lift = gl.getUniformLocation(program, 'uLift')
  const flap = gl.getUniformLocation(program, 'uFlap')
  const zoom = gl.getUniformLocation(program, 'uZoom')
  const lantern = gl.getUniformLocation(program, 'uLantern')

  return {
    draw({ progress, x, y, light, lift: hop }: OwlFrame) {
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.4)
      const width = Math.round(canvas.clientWidth * pixelRatio)
      const height = Math.round(canvas.clientHeight * pixelRatio)
      if (!width || !height || gl.isContextLost()) return false

      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
      }
      const scale = Math.min(width, height) * .57
      gl.viewport(0, 0, width, height)
      gl.uniform2f(viewport, scale / width, scale / height)
      gl.uniform2f(angles, -.17 + progress * 1.04 + x * .26, -.09 + progress * .12 - y * .16)
      gl.uniform1f(lift, -.16 + progress * .07 + hop * .12)
      gl.uniform1f(flap, Math.sin(Math.PI * progress) * .23 + hop * .20)
      gl.uniform1f(zoom, 1 + Math.sin(Math.PI * progress) * .09)
      gl.uniform1f(lantern, light)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      gl.drawArrays(gl.TRIANGLES, 0, data.length / 10)
      return true
    },
    dispose() {
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
      canvas.width = 1
      canvas.height = 1
    },
  }
}
