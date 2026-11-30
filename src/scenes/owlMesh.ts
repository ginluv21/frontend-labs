type Point = [number, number, number]
type Vertex = { position: Point; normal: Point }

export function makeOwlMesh() {
  const data: number[] = []
  const violet: Point = [.51, .29, .66]
  const plum: Point = [.31, .15, .46]
  const lilac: Point = [.71, .49, .82]
  const cream: Point = [.91, .78, .90]
  const ink: Point = [.12, .065, .20]
  const gold: Point = [1, .67, .30]

  function vertex(point: Vertex, color: Point, wing = 0) {
    data.push(...point.position, ...point.normal, ...color, wing)
  }

  function ellipsoid(center: Point, size: Point, color: Point, angle = 0, wing = 0, segments = 24) {
    const rings = Math.ceil(segments / 2)
    const cos = Math.cos(angle)
    const sin = Math.sin(angle)

    function sample(row: number, column: number): Vertex {
      const latitude = row * Math.PI / rings
      const longitude = column * 2 * Math.PI / segments
      const u = Math.sin(latitude) * Math.cos(longitude)
      const v = Math.cos(latitude)
      const w = Math.sin(latitude) * Math.sin(longitude)
      const x = u * size[0]
      const y = v * size[1]
      const nx = u / size[0]
      const ny = v / size[1]
      return {
        position: [center[0] + x * cos - y * sin, center[1] + x * sin + y * cos, center[2] + w * size[2]],
        normal: [nx * cos - ny * sin, nx * sin + ny * cos, w / size[2]],
      }
    }

    const points = Array.from({ length: rings + 1 }, (_, row) =>
      Array.from({ length: segments + 1 }, (_, column) => sample(row, column)),
    )

    for (let row = 0; row < rings; row += 1) {
      for (let column = 0; column < segments; column += 1) {
        const top = points[row]!
        const bottom = points[row + 1]!
        for (const point of [top[column]!, bottom[column]!, top[column + 1]!, top[column + 1]!, bottom[column]!, bottom[column + 1]!]) {
          vertex(point, color, wing)
        }
      }
    }
  }

  function tube(radius: number, thickness: number, height: number, depth: number, color: Point, vertical = true) {
    const segments = 96
    const sides = 8

    function sample(step: number, side: number): Vertex {
      const angle = 2 * Math.PI * step / segments
      const section = 2 * Math.PI * side / sides
      const x = Math.cos(angle)
      const y = Math.sin(angle)
      const outer = radius + thickness * Math.cos(section)
      const z = Math.sin(section)
      const position: Point = [x * outer, y * outer, thickness * z]
      const normal: Point = [x * Math.cos(section), y * Math.cos(section), z]
      return vertical
        ? { position: [position[0], position[1] + height, position[2] + depth], normal }
        : { position: [position[0], position[2] + height, position[1]], normal: [normal[0], normal[2], normal[1]] }
    }

    for (let step = 0; step < segments; step += 1) {
      for (let side = 0; side < sides; side += 1) {
        const a = sample(step, side)
        const b = sample(step + 1, side)
        const c = sample(step, side + 1)
        const d = sample(step + 1, side + 1)
        for (const point of [a, b, c, c, b, d]) vertex(point, color)
      }
    }
  }

  ellipsoid([0, -1.20, 0], [1.31, .18, .84], [.23, .115, .20], 0, 0, 32)
  ellipsoid([0, -1.11, 0], [1.22, .10, .79], [.44, .25, .24], 0, 0, 32)
  tube(1.52, .012, .11, -.47, [.71, .49, .43])
  tube(1.63, .007, .11, -.50, [.48, .29, .44])
  tube(1.44, .012, -1.15, 0, [.68, .44, .38], false)

  ellipsoid([0, -.23, 0], [.78, .84, .56], violet, 0, 0, 32)
  ellipsoid([0, -.30, .36], [.54, .66, .32], lilac)
  ellipsoid([0, .51, .03], [.79, .65, .57], violet, 0, 0, 32)

  for (const sign of [-1, 1]) {
    ellipsoid([sign * .73, -.28, .07], [.26, .68, .29], plum, sign * .20, sign)
    for (let i = 0; i < 4; i += 1) {
      ellipsoid([sign * (.62 + i * .09), -.49 + i * .11, .30 - i * .035], [.115, .46 - i * .04, .10], violet, sign * .24, sign, 12)
    }
  }

  for (const sign of [-1, 1]) {
    ellipsoid([sign * .53, .95, -.04], [.20, .37, .23], plum, -sign * .42)
    ellipsoid([sign * .53, .96, .10], [.093, .27, .065], lilac, -sign * .42)
    ellipsoid([sign * .30, .52, .45], [.425, .395, .215], cream, sign * .10)
    ellipsoid([sign * .30, .56, .626], [.224, .238, .095], ink)
    ellipsoid([sign * .30, .56, .703], [.149, .169, .057], gold)
    ellipsoid([sign * .30, .568, .751], [.092, .122, .035], ink)
    ellipsoid([sign * .30 - .035, .63, .774], [.035, .038, .018], [1, .96, .90], 0, 0, 12)
    ellipsoid([sign * .48, .83, .42], [.255, .092, .13], violet, sign * .32)
    for (let toe = 0; toe < 3; toe += 1) {
      ellipsoid([sign * .34 + (toe - 1) * .105, -1.012, .42], [.057, .084, .155], gold, 0, 0, 12)
    }
  }

  ellipsoid([0, .36, .666], [.116, .151, .112], [1, .59, .23])
  for (let row = 0; row < 3; row += 1) {
    for (let column = -1; column <= 1; column += 1) {
      const x = column * .20 + (row % 2) * .065
      ellipsoid([x, -.11 - row * .19, .665 - (row * row + Math.abs(column)) * .019], [.041, .080, .028], cream, column * .20, 0, 10)
    }
  }

  for (let i = 0; i < 18; i += 1) {
    const angle = i * 2.39996
    const radius = 1.51 + (i % 4) * .15
    const size = i % 4 === 0 ? .034 : .015
    ellipsoid([Math.cos(angle) * radius, .13 + Math.sin(angle) * radius, -.3 + (i % 4) * .24], [size, size, size], gold, 0, 0, 8)
  }

  return new Float32Array(data)
}
