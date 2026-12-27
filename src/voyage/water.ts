import type { Chart } from './chart'

/** One step of the yacht's track: a place, d hull lengths behind the bow, f how strong the foam still is there. */
export interface TrackPoint {
  x: number
  y: number
  d: number
  f: number
}

/** left, top, width, height in page pixels */
export type Print = [number, number, number, number]

interface Scene {
  chart: Chart
  /** pixels per map unit */
  unit: number
  /** height of the window and its top edge on the map, in map units */
  view: number
  top: number
  time: number
  track: (steps: number) => TrackPoint[]
  hull: number
  /** 1 under way, 0 at anchor: no wake */
  go: number
  /** areas without light on the water */
  dry: Print[]
}

const STEPS = 96

/* Light on the water and the wake, one small WebGL layer. */
const NOISE = `
precision highp float;
float h2(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 1.7); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }`

export function createWater(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, powerPreference: 'low-power' })
  if (!gl) return null
  const make = (vs: string, fs: string) => {
    const p = gl.createProgram()
    for (const [type, s] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ] as const) {
      const o = gl.createShader(type)
      if (!o) throw Error('no shader')
      gl.shaderSource(o, s)
      gl.compileShader(o)
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o) ?? 'shader')
      gl.attachShader(p, o)
    }
    gl.bindAttribLocation(p, 0, 'a')
    gl.bindAttribLocation(p, 1, 'w')
    gl.linkProgram(p)
    const known = new Map<string, WebGLUniformLocation | null>()
    const u = (name: string) => {
      if (!known.has(name)) known.set(name, gl.getUniformLocation(p, name))
      return known.get(name) ?? null
    }
    return { p, u }
  }
  /* glints: slow, faint light; the mask keeps them off land, boats and jetties */
  const light = make(
    `attribute vec2 a; uniform vec2 view; uniform float top; varying vec2 q; void main(){ q = vec2((a.x*.5+.5)*view.x, top + (.5-a.y*.5)*view.y); gl_Position = vec4(a,0,1); }`,
    NOISE +
      `uniform sampler2D mask; uniform float tall, t, z, end; varying vec2 q;
    void main(){
      float sea = texture2D(mask, vec2(q.x/100., q.y/tall)).r * (1. - smoothstep(end, end + 14.*z, q.y)); if (sea < .02) discard;
      vec2 p = q / z; 
      float swell = vn(p*vec2(.16,.3) + vec2(t*.05, t*.09)) * .6 + vn(p*vec2(.4,.62) - vec2(t*.07, -t*.05)) * .4;
      vec2 r = p*vec2(2.1,3.4); r += 1.1*vec2(vn(p*.9 + t*.12), vn(p*.9 + 7. - t*.1));
      float a = vn(r + vec2(t*.22, 0.)), b = vn(r*1.27 - vec2(t*.17, t*.2) + 11.);
      float net = pow(1. - abs(a - b), 6.);
      float spark = smoothstep(.94, 1., net) * smoothstep(.55, .8, swell) * smoothstep(.62, .9, vn(p*3.7 + t*.35));
      float l = net * smoothstep(.38, .8, swell) * .07 + spark * .12, d = (1. - smoothstep(.2, .52, swell)) * .07;
      /* the swell itself: two trains of soft crests running across each other */
      float bend = 1.6 * (sin(p.x*.31 + p.y*.11) + sin(p.y*.23 - p.x*.07));
      float s = sin(dot(p, vec2(.45,1.15)) + bend - t*1.9) * .65 + sin(dot(p, vec2(-.9,.62)) - bend - t*1.35) * .35;
      l += pow(max(s, 0.), 2.) * .10; d += pow(max(-s, 0.), 2.) * .12;
      l *= sea; d *= sea;
      gl_FragColor = vec4(vec3(.86,1.,.98) * l + vec3(.0,.09,.14) * d, l + d);
    }`,
  )
  const wake = make(
    `attribute vec4 a; attribute float w; uniform vec2 view; uniform float top; varying vec4 k; varying vec2 q; void main(){ q = a.xy; k = vec4(a.zw, w, 0.); gl_Position = vec4(a.x/view.x*2.-1., 1.-(a.y-top)/view.y*2., a.z*.36-.9, 1); }`,
    NOISE +
      `uniform float t, go, beam; varying vec4 k; varying vec2 q;
    const mat2 R = mat2(.8,.6,-.6,.8);
    float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a*vn(p); p = R*p*2.07 + 3.1; a *= .5; } return s / .9375; }
    void main(){
      float d = k.x, n = abs(k.y); /* d: hull lengths behind the bow, n: beams off the course */
      vec2 p = q / beam;
      vec2 e2 = vec2(vn(p*1.3 + t*.06), vn(p*1.3 + 9. - t*.05)) - .5;
      float big = fbm(p*1.1 + e2), f = fbm(p*3.4 + e2*2.2 + vec2(0., t*.05)), g = fbm(R*p*9. + e2*3.);
      float clot = f*.6 + g*.4, web = 1. - abs(2.*fbm(p*3. + e2*3.) - 1.);
      /* water pushed off the bow, then spreading away on both sides */
      float hull = .5 * sqrt(clamp(d*2.1, 0., 1.));
      float off = hull + max(d - .12, 0.) * .5 + (big-.5)*.10*d, wide = .03 + d*.10;
      float x = (n - off) / wide, arm = exp(-x*x*(x > 0. ? 2.6 : .5)) * smoothstep(.02, .14, d) * exp(-max(d-.2,0.) * 1.05);
      arm *= smoothstep(.60 - .20*exp(-d*2.6), .76, clot + .08*web) * smoothstep(.25, .6, big + .3*exp(-d*3.));
      /* thin wash along the side */
      float s = (n - hull - .015) / .06, wash = exp(-s*s) * smoothstep(.05,.2,d) * (1. - smoothstep(.9, 1.05, d)) * smoothstep(.38,.62,clot);
      /* churned water from the propellers: dense at the stern, then torn into patches that thin out */
      float e = max(d - .93, 0.), w = .30 + .15*sqrt(e) + .05*e, r = n + (big-.5)*.34*min(1., .25+e) + (f-.5)*.22;
      float body = (1. - smoothstep(w*.45, w*1.08, r)) * smoothstep(0., .05, e);
      float edge = exp(-pow((r - w*.72)/(w*.26), 2.)) * .10; /* foam gathers along the rim */
      float churn = body * (exp(-e*3.2) * (.35 + .9*g) + exp(-e*.8) * .95 * smoothstep(.50 + .10*min(e,1.6), .70 + .05*min(e,1.6), clot + edge + .05*web));
      float milk = body * exp(-e*.62) * .30 * smoothstep(.12, .75, big*.55 + f*.45);
      float end = 1. - smoothstep(3., 4.1, d);
      float power = go * k.z, a = clamp((arm*.85 + wash*.55 + churn*.95) * power, 0., .92) * end, c = milk * min(power*1.3, 1.) * end * (1.-a);
      if (a + c < .012) discard; /* where the track crosses itself, only the newest water shows */
      gl_FragColor = vec4(vec3(.95,.995,1.)*a + vec3(.62,.9,.9)*c, a + c);
    }`,
  )
  const quad = gl.createBuffer()
  const strip = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, quad)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  gl.clearColor(0, 0, 0, 0)
  const mask = gl.createTexture()
  let ready = false
  const buf = new Float32Array((STEPS + 1) * 2 * 5)

  return {
    /** The picture of open water; until it is here no light is drawn. */
    setMask(image: HTMLImageElement) {
      gl.bindTexture(gl.TEXTURE_2D, mask)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, image)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      ready = true
    },
    dropMask() {
      ready = false
    },
    size(w: number, h: number, ratio: number) {
      canvas.width = Math.round(w * ratio)
      canvas.height = Math.round(h * ratio)
      gl.viewport(0, 0, canvas.width, canvas.height)
    },
    draw({ chart, unit, view, top, time, track, hull, go, dry }: Scene) {
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      if (ready) {
        gl.useProgram(light.p)
        gl.bindBuffer(gl.ARRAY_BUFFER, quad)
        gl.enableVertexAttribArray(0)
        gl.disableVertexAttribArray(1)
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
        gl.uniform2f(light.u('view'), 100, view)
        gl.uniform1f(light.u('top'), top)
        gl.uniform1f(light.u('tall'), chart.tall)
        gl.uniform1f(light.u('t'), time)
        gl.uniform1f(light.u('z'), chart.len / 17)
        gl.uniform1f(light.u('end'), chart.end)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
        gl.enable(gl.SCISSOR_TEST)
        const q = canvas.width / (100 * unit)
        for (const [x, y, w, h] of dry) {
          const bottom = y + h - top * unit
          if (bottom < 0 || bottom - h > view * unit) continue
          gl.scissor(Math.round(x * q), Math.round(canvas.height - bottom * q), Math.round(w * q), Math.round(h * q))
          gl.clear(gl.COLOR_BUFFER_BIT)
        }
        gl.disable(gl.SCISSOR_TEST)
      }
      if (go > 0.01) {
        const beam = hull * 0.285
        const points = track(STEPS)
        let j = 0
        for (let i = 0; i <= STEPS; i++) {
          const p = points[i]
          const a = points[Math.max(0, i - 1)]
          const b = points[Math.min(STEPS, i + 1)]
          const l = Math.hypot(b.x - a.x, b.y - a.y) || 1
          const nx = (a.y - b.y) / l
          const ny = (b.x - a.x) / l
          const half = 1.05 + 1.1 * p.d
          for (const side of [-1, 1]) {
            buf[j++] = p.x + nx * side * half * beam
            buf[j++] = p.y + ny * side * half * beam
            buf[j++] = p.d
            buf[j++] = side * half
            buf[j++] = p.f
          }
        }
        gl.enable(gl.DEPTH_TEST)
        gl.enableVertexAttribArray(0)
        gl.enableVertexAttribArray(1)
        gl.useProgram(wake.p)
        gl.bindBuffer(gl.ARRAY_BUFFER, strip)
        gl.bufferData(gl.ARRAY_BUFFER, buf, gl.DYNAMIC_DRAW)
        gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 20, 0)
        gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 20, 16)
        gl.uniform2f(wake.u('view'), 100, view)
        gl.uniform1f(wake.u('top'), top)
        gl.uniform1f(wake.u('t'), time)
        gl.uniform1f(wake.u('go'), go)
        gl.uniform1f(wake.u('beam'), beam)
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, (STEPS + 1) * 2)
        gl.disable(gl.DEPTH_TEST)
      }
    },
  }
}
