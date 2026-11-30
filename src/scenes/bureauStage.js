import * as T from 'three'
import { gsap } from './bureauMotion.js'

const compact = globalThis.matchMedia?.('(max-width: 760px), (pointer: coarse)').matches
const sphere = new T.SphereGeometry(1, compact ? 16 : 28, compact ? 10 : 18)
const cube = new T.BoxGeometry(1, 1, 1)

function paint(color, roughness = .66, metalness = 0, textured = false) {
  const material = new T.MeshStandardMaterial({ color, roughness, metalness })
  if (!textured) return material
  const colors = new Uint8Array(64 * 64 * 4)
  for (let index = 0; index < colors.length; index += 4) {
    const tile = Math.sin(index * 17.37) * Math.cos(index * 2.921)
    const brightness = Math.round(236 + tile * 17)
    colors.set([brightness, brightness, brightness, 255], index)
  }
  const detail = new T.DataTexture(colors, 64, 64)
  detail.colorSpace = T.SRGBColorSpace
  detail.wrapS = detail.wrapT = T.RepeatWrapping
  detail.repeat.set(3, 2)
  detail.minFilter = T.LinearMipmapLinearFilter
  detail.magFilter = T.LinearFilter
  detail.generateMipmaps = true
  detail.needsUpdate = true
  material.map = detail
  material.bumpMap = detail
  material.bumpScale = .025
  return material
}

function shape(group, geometry, material, [x, y, z], [sx, sy, sz] = [1, 1, 1], angle = 0) {
  const mesh = new T.Mesh(geometry, material)
  mesh.position.set(x, y, z)
  mesh.scale.set(sx, sy, sz)
  mesh.rotation.z = angle
  group.add(mesh)
  return mesh
}

function ball(group, material, position, scale, angle) {
  return shape(group, sphere, material, position, scale, angle)
}

function tube(group, material, points, radius) {
  const path = new T.CatmullRomCurve3(points.map(point => new T.Vector3(...point)))
  return shape(group, new T.TubeGeometry(path, compact ? 7 : 12, radius, compact ? 5 : 7, false), material, [0, 0, 0])
}

function eyes(group, x, y, z, size, iris) {
  const gaze = new T.Group()
  gaze.name = 'gaze'
  group.add(gaze)
  const white = paint('#f5e4bf', .36)
  const pupil = paint('#161a17', .22)
  const shine = paint('#ffffff', .14)
  const color = paint(iris, .37)
  for (const sign of [-1, 1]) {
    const pos = sign * x
    ball(group, white, [pos, y, z], [size, size * 1.08, size * .34])
    ball(group, color, [pos, y, z + size * .30], [size * .64, size * .69, size * .23])
    ball(gaze, pupil, [pos, y, z + size * .48], [size * .39, size * .47, size * .15])
    ball(gaze, shine, [pos - size * .15, y + size * .21, z + size * .61], [size * .13, size * .13, size * .07])
  }
}

function owl() {
  const group = new T.Group()
  const coat = paint('#96745d', .81, 0, true)
  const dark = paint('#60463a', .82, 0, true)
  const cream = paint('#dab483', .8, 0, true)
  const brass = paint('#b48744', .4, .48)
  const beak = paint('#bf7e38', .55)
  const felt = paint('#395245')
  ball(group, coat, [0, .86, 0], [.76, .83, .52])
  ball(group, cream, [0, .78, .39], [.56, .65, .24])
  ball(group, coat, [0, 1.8, .01], [.84, .64, .56])
  for (const sign of [-1, 1]) {
    tube(group, dark, [[sign * .08, 2.10, .56], [sign * .32, 2.19, .52], [sign * .62, 2.22, .33]], .045)
    ball(group, dark, [sign * .58, 2.26, -.02], [.18, .34, .16], -sign * .42)
    ball(group, cream, [sign * .35, 1.78, .43], [.43, .39, .23], sign * .15)
    ball(group, dark, [sign * .67, .89, .10], [.22, .63, .31], sign * .23)
    for (let index = 0; index < 3; index += 1) {
      ball(group, coat, [sign * (.61 + index * .08), .77 + index * .12, .33 - index * .05], [.10, .37, .10], sign * .29)
      ball(group, beak, [sign * .31 + (index - 1) * .105, .115, .40], [.075, .09, .17])
    }
    const lens = new T.TorusGeometry(.32, .021, 9, 36)
    shape(group, lens, brass, [sign * .34, 1.81, .68], [1, .98, 1])
    tube(group, brass, [[sign * .64, 1.83, .66], [sign * .76, 1.9, .39], [sign * .79, 1.87, .07]], .017)
  }
  tube(group, brass, [[-.045, 1.83, .68], [0, 1.87, .72], [.045, 1.83, .68]], .019)
  eyes(group, .34, 1.81, .60, .25, '#a47731')
  ball(group, beak, [0, 1.58, .66], [.105, .15, .14])
  for (let row = 0; row < 3; row += 1) {
    for (let col = -1; col < 2; col += 1) {
      const x = col * .18 + (row % 2) * .07
      ball(group, coat, [x, 1.04 - row * .16, .62 - row * .012 - Math.abs(x) * .08], [.048, .072, .023], col * .2)
    }
  }
  const silk = paint('#76392d', .58)
  for (const sign of [-1, 1]) {
    ball(group, silk, [sign * .15, 1.31, .60], [.19, .104, .055], sign * .29)
  }
  ball(group, brass, [0, 1.31, .66], [.066, .068, .038])
  shape(group, cube, felt, [.41, .98, .53], [.28, .14, .04], -.16)
  shape(group, cube, brass, [.41, .99, .555], [.18, .025, .018], -.16)
  return group
}

function duck() {
  const group = new T.Group()
  const yellow = paint('#e0b255', .74, 0, true)
  const top = paint('#f0ca71', .75, 0, true)
  const orange = paint('#cc7233')
  const teal = paint('#42635a', .82, 0, true)
  const ink = paint('#21251d', .24)
  const white = paint('#fff4d8', .24)
  ball(group, yellow, [0, .7, -.12], [.91, .58, .70])
  ball(group, yellow, [0, .88, -.63], [.58, .25, .49], .10)
  ball(group, top, [0, 1.5, .22], [.65, .62, .55])
  ball(group, orange, [0, 1.29, .77], [.38, .15, .34])
  ball(group, orange, [0, 1.19, .73], [.33, .07, .25])
  for (const sign of [-1, 1]) {
    ball(group, top, [sign * .66, .70, -.02], [.25, .37, .59], sign * .17)
    ball(group, ink, [sign * .39, 1.60, .59], [.105, .125, .075])
    ball(group, white, [sign * .39 - .035, 1.64, .652], [.027, .033, .02])
    ball(group, orange, [sign * .36, .14, .42], [.22, .085, .28])
  }
  ball(group, teal, [0, 2.02, .19], [.52, .16, .43], -.10)
  ball(group, teal, [0, 1.94, .57], [.44, .055, .30], -.08)
  shape(group, cube, orange, [0, 2.02, .53], [.16, .065, .042], -.10)
  const leather = paint('#734a32', .79)
  const mail = paint('#f1daac')
  const brass = paint('#be9049', .47, .30)
  tube(group, leather, [[.53, 1.20, .34], [.30, 1.06, .54], [-.16, .79, .64], [-.61, .56, .46]], .049)
  shape(group, cube, mail, [-.51, .66, .54], [.46, .31, .05], -.17)
  shape(group, cube, leather, [-.54, .53, .59], [.57, .32, .12], -.17)
  shape(group, cube, brass, [-.51, .54, .66], [.066, .068, .032], -.17)
  return group
}

function axolotl() {
  const group = new T.Group()
  const skin = paint('#d39792', .57)
  const cheek = paint('#eabaad', .6)
  const coral = paint('#a54d57', .58)
  const pink = paint('#d7767a', .58)
  const eye = paint('#24231f', .23)
  const glint = paint('#f9e7d9', .24)
  ball(group, skin, [0, .70, -.09], [.57, .60, .78])
  ball(group, cheek, [0, 1.36, .22], [.92, .49, .62])
  const tail = ball(group, skin, [.43, .65, -.55], [.99, .22, .29], .34)
  tail.rotation.y = .52
  for (const sign of [-1, 1]) {
    ball(group, skin, [sign * .60, .29, .30], [.25, .15, .32], sign * .20)
    ball(group, eye, [sign * .40, 1.43, .754], [.101, .106, .064])
    ball(group, glint, [sign * .40 - .025, 1.47, .806], [.026, .026, .017])
    ball(group, pink, [sign * .55, 1.29, .70], [.121, .049, .034], sign * .16)
    for (let branch = 0; branch < 3; branch += 1) {
      const tipX = sign * (1.49 - branch * .16)
      const tipY = 1.12 + branch * .51
      tube(group, coral, [[sign * .72, 1.40, .06], [sign * 1.05, tipY - .10, .04], [tipX, tipY, -.03]], .057)
      for (let feather = 0; feather < 4; feather += 1) {
        const x = tipX - sign * feather * .090
        const y = tipY - feather * .030
        tube(group, pink, [[x - sign * .08, y, .01], [x, y + .12, .04], [x + sign * .07, y + .20, .040]], .022)
      }
    }
  }
  const metal = paint('#805b3c', .35, .5)
  shape(group, new T.TorusGeometry(.18, .018, 6, 26), metal, [.40, 1.45, .82], [1, 1.05, 1])
  tube(group, metal, [[.57, 1.45, .79], [.75, 1.31, .59], [.78, 1.02, .40], [.58, 1.00, .28]], .014)
  tube(group, coral, [[-.16, 1.245, .805], [0, 1.208, .813], [.16, 1.245, .805]], .016)
  return group
}

const builders = { owl, duck, axolotl }

function batchRepeatedParts(group) {
  const batches = new Map()
  for (const mesh of group.children) {
    if (!mesh.isMesh) continue
    const key = mesh.geometry.uuid + mesh.material.uuid
    if (!batches.has(key)) batches.set(key, [])
    batches.get(key).push(mesh)
  }
  for (const parts of batches.values()) {
    if (parts.length < 2) continue
    const first = parts[0]
    const batch = new T.InstancedMesh(first.geometry, first.material, parts.length)
    parts.forEach((mesh, index) => {
      mesh.updateMatrix()
      batch.setMatrixAt(index, mesh.matrix)
      group.remove(mesh)
    })
    group.add(batch)
  }
  return group
}

function deskProps(inspection) {
  const props = new T.Group()
  const binding = paint(inspection ? '#234541' : '#423534', .85)
  const edge = paint('#b4a481', .86)
  const brass = paint('#b99052', .40, .48)
  const linen = paint(inspection ? '#38534a' : '#465347', .78, 0, true)
  const book = new T.Group()
  shape(book, cube, binding, [0, -.20, 0], [2.54, .07, 1.62])
  shape(book, cube, edge, [0, -.12, 0], [2.47, .12, 1.55])
  shape(book, cube, linen, [0, -.03, 0], [2.54, .059, 1.62])
  shape(book, cube, brass, [.84, .006, .68], [.46, .012, .18])
  const shadePixels = new Uint8Array(32 * 32 * 4)
  for (let i = 0; i < shadePixels.length; i += 4) {
    const x = (i / 4 % 32 - 15.5) / 15.5
    const y = (Math.floor(i / 128) - 15.5) / 15.5
    shadePixels[i + 3] = Math.round(85 * Math.max(0, 1 - x * x - y * y) ** 2)
  }
  const shade = new T.DataTexture(shadePixels, 32, 32)
  shade.minFilter = shade.magFilter = T.LinearFilter
  shade.needsUpdate = true
  const contact = shape(book, new T.PlaneGeometry(1.82, 1.22),
    new T.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false }),
    [0, .004, .02], [1, 1, 1])
  contact.rotation.x = -Math.PI / 2
  book.rotation.y = -.19
  props.add(book)
  const folder = new T.Group()
  const cover = paint('#ac7745', .81, 0, true)
  const leaf = paint('#dbc6a0', .9)
  shape(folder, cube, cover, [0, .63, -.06], [1.64, 1.26, .039])
  shape(folder, cube, leaf, [0, .66, -.017], [1.57, 1.23, .042])
  shape(folder, cube, cover, [-.38, 1.28, -.069], [.63, .14, .042])
  shape(folder, cube, cover, [0, .59, .025], [1.64, 1.18, .044])
  shape(folder, cube, leaf, [.37, .85, .053], [.52, .22, .013])
  for (let i = 0; i < 3; i++) shape(folder, cube, binding, [.34, .90 - i * .044, .063], [.32 - .055 * i, .012, .01])
  props.add(folder)
  batchRepeatedParts(folder)
  return { props, folder }
}

export function createBureauStage(canvas, shutter, initial, quiet, firstRender) {
  const options = { alpha: true, antialias: !compact, powerPreference: 'low-power' }
  const context = canvas.getContext('webgl2', options)
  if (!context) throw new Error('WebGL 2 is unavailable')
  const renderer = new T.WebGLRenderer({ canvas, context, ...options })
  const nativeRatio = Math.min(window.devicePixelRatio || 1, compact ? 1.12 : 1.55)
  renderer.setPixelRatio(nativeRatio)
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.15
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(32, 1, .1, 40)
  scene.add(new T.HemisphereLight('#e8ddc4', '#273c35', 2.2))
  const key = new T.DirectionalLight('#ffe0a1', 3.0)
  key.position.set(-3, 5, 5)
  scene.add(key)
  const rim = new T.DirectionalLight('#a1c8ad', 2.8)
  rim.position.set(3, 4, -5)
  scene.add(rim)
  const { props, folder } = deskProps(initial === 'axolotl')
  scene.add(props)
  const pointer = { x: 0, y: 0, scroll: 0 }
  const restingPose = { yaw: -.18, offsetX: 0, lift: 0, pitch: 0, roll: 0, focus: 0, file: 0 }
  const pose = { ...restingPose }
  const models = {}
  let current = initial
  let model = batchRepeatedParts(builders[initial]())
  let gaze = model.getObjectByName('gaze')
  models[initial] = model
  scene.add(model)
  let running = 0
  let visible = true
  let disposed = false
  let timeline
  let rendered = false
  let easedX = 0
  let easedY = 0
  let easedScroll = 0

  function invalidate() {
    if (!running && visible && !disposed && !document.hidden) running = requestAnimationFrame(draw)
  }

  let previousFrame = 0
  let slowFrames = 0
  let detailTimer

  function draw(time) {
    running = 0
    if (disposed || !visible) return
    const width = canvas.clientWidth
    const height = canvas.clientHeight
    if (!width || !height) return
    const interval = time - previousFrame
    previousFrame = time
    slowFrames = interval > 32 && interval < 800 ? slowFrames + 1 : 0
    if (slowFrames >= 3) {
      slowFrames = 0
      renderer.setPixelRatio(Math.max(.5, renderer.getPixelRatio() * .72))
    }
    if (renderer.getPixelRatio() < nativeRatio) {
      clearTimeout(detailTimer)
      detailTimer = setTimeout(() => {
        previousFrame = 0
        renderer.setPixelRatio(nativeRatio)
        invalidate()
      }, 850)
    }
    const ratio = renderer.getPixelRatio()
    if (canvas.width !== Math.floor(width * ratio) || canvas.height !== Math.floor(height * ratio)) renderer.setSize(width, height, false)
    camera.aspect = width / height
    easedX += (pointer.x - easedX) * .16
    easedY += (pointer.y - easedY) * .16
    easedScroll += (pointer.scroll - easedScroll) * .13
    const framing = Math.max(1, .99 / camera.aspect)
    camera.position.set(easedX * .40 + easedScroll * .95, 2.02 + easedY * .22 + easedScroll * .85, (6.1 - easedScroll * .48) * framing - pose.focus)
    camera.lookAt(.04 + easedScroll * .32, 1.18 - easedScroll * .62, easedScroll * .48)
    camera.updateProjectionMatrix()
    model.rotation.set(easedY * .11 + pose.pitch, pose.yaw + easedX * .30 + easedScroll * .38, pose.roll)
    model.position.set(pose.offsetX, pose.lift, 0)
    if (gaze) gaze.position.set(.036 * easedX, -.020 * easedY, 0)
    folder.position.set(1.16 - pose.file * 1.16, -.18 + pose.file * .91, .84 + pose.file * .18)
    folder.rotation.set(-1.43 + pose.file * 1.27, -.40 + pose.file * .32, .16 - pose.file * .24)
    renderer.render(scene, camera)
    if (!rendered) {
      rendered = true
      firstRender()
    }
    if (Math.abs(pointer.x - easedX) + Math.abs(pointer.y - easedY) + Math.abs(pointer.scroll - easedScroll) > .006) invalidate()
  }

  function swap(kind) {
    scene.remove(model)
    current = kind
    model = models[kind] ||= batchRepeatedParts(builders[kind]())
    gaze = model.getObjectByName('gaze')
    scene.add(model)
  }

  function act(kind, action) {
    timeline?.kill()
    if (quiet) {
      if (current !== kind) swap(kind)
      Object.assign(pose, restingPose)
      gsap.set(shutter, { clearProps: 'transform' })
      invalidate()
      return
    }
    timeline = gsap.timeline({ onUpdate: invalidate })
    if (current !== kind) {
      timeline.to(shutter, { yPercent: 0, duration: .23, ease: 'power3.out' })
        .call(() => {
          swap(kind)
          Object.assign(pose, restingPose, { yaw: .24 })
        })
        .to(shutter, { yPercent: -104, duration: .30, ease: 'power2.inOut' })
    } else {
      timeline.to(shutter, { yPercent: -104, duration: .16, ease: 'power2.out' }, 0)
    }
    if (action === 'excuse') {
      timeline.to(pose, { file: 1, yaw: .56, pitch: -.15, offsetX: .15, lift: -.23, focus: .24, duration: .36, ease: 'power3.out' }, '<')
        .to(pose, { ...restingPose, duration: .41, ease: 'power2.inOut' }, '+=.22')
    } else if (action !== 'idle') {
      const inspector = kind === 'axolotl'
      timeline.to(pose, { file: 0, yaw: inspector ? -.34 : .19, pitch: inspector ? .24 : .12, lift: inspector ? -.04 : .12, focus: .20, duration: .21, ease: 'power2.out' }, '<')
        .to(pose, { ...restingPose, duration: .34, ease: 'power3.out' })
    }
    invalidate()
  }

  gsap.set(shutter, { y: 0, yPercent: -104 })
  const resize = new ResizeObserver(invalidate)
  resize.observe(canvas)
  const intersection = new IntersectionObserver(([entry]) => {
    visible = Boolean(entry?.isIntersecting)
    if (visible) invalidate()
  })
  intersection.observe(canvas)
  document.addEventListener('visibilitychange', invalidate)
  invalidate()

  return {
    act,
    point(x, y) {
      if (!quiet) {
        pointer.x = x
        pointer.y = y
        invalidate()
      }
    },
    progress(value) {
      if (!quiet) {
        pointer.scroll = value
        invalidate()
      }
    },
    ready: invalidate,
    dispose() {
      disposed = true
      clearTimeout(detailTimer)
      cancelAnimationFrame(running)
      timeline?.kill()
      resize.disconnect()
      intersection.disconnect()
      document.removeEventListener('visibilitychange', invalidate)
      const geometries = new Set()
      const materials = new Set()
      for (const group of [props, ...Object.values(models)]) {
        group.traverse(object => {
          if (object.isMesh) {
            if (object.isInstancedMesh) object.dispose()
            geometries.add(object.geometry)
            materials.add(object.material)
          }
        })
      }
      for (const geometry of geometries) if (geometry !== sphere && geometry !== cube) geometry.dispose()
      for (const material of materials) {
        material.map?.dispose()
        material.dispose()
      }
      gsap.set(shutter, { clearProps: 'transform' })
      renderer.dispose()
    },
  }
}
