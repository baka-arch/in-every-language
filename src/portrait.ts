import { languages, phrase, type Phrase } from './languages'
import { notes } from './messages'
export type Word = {
  x: number
  y: number
  w: number
  h: number
  u: number
  v: number
  sw: number
  sh: number
  light: number
  data: Phrase
  id: number
}
export type Scene = Awaited<ReturnType<typeof assemble>>
export type View = { x: number; y: number; s: number }
function surface(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c.getContext('2d')!
}
export async function assemble() {
  const personal = notes.map((n) => ({
    ...phrase('English', n.text, '', undefined, n.text),
    message: n.message,
  }))
  const all = [...languages, ...personal]
  const img = new Image()
  img.src = import.meta.env.BASE_URL + 'tones.png'
  const font = (p: Phrase) => '700 64px "' + p.family + '"'
  await Promise.all([
    img.decode(),
    ...all.map((p) => document.fonts.load(font(p), p.text)),
  ])
  const map = surface(img.width, img.height)
  map.drawImage(img, 0, 0)
  const pixels = map.getImageData(0, 0, img.width, img.height).data
  const tone = (x: number, y: number) =>
    pixels[(Math.round(y) * img.width + Math.round(x)) * 4] / 255
  const atlas = surface(2048, 2048)
  let u = 10,
    v = 10
  const glyphs = all.map((data) => {
    atlas.font = font(data)
    atlas.direction = data.direction
    atlas.textAlign = 'left'
    const m = atlas.measureText(data.text)
    const sw =
        Math.ceil(m.actualBoundingBoxLeft + m.actualBoundingBoxRight) + 4,
      sh = Math.ceil(m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) + 4
    if (u + sw > 2038) {
      u = 10
      v += 120
    }
    if (v + sh > 2048) throw Error('Phrase atlas is full')
    atlas.fillStyle = 'white'
    atlas.fillText(
      data.text,
      u + 2 + m.actualBoundingBoxLeft,
      v + 2 + m.actualBoundingBoxAscent,
    )
    const glyph = { u, v, sw, sh, data }
    u += sw + 18
    return glyph
  })
  let seed = 777
  function random() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const words: Word[] = []
  const draw = (index: number, x: number, y: number, dir: number) => {
    const glyph = glyphs[index],
      light = tone(x, y)
    const size = 2.1 + light * 0.36 + random() * 0.26
    const w = (glyph.sw * size) / 58,
      h = Math.min(2.85, (glyph.sh * size) / 55)
    const left = x + ((dir - 1) * w) / 2
    const lum = tone(left + w / 2, y)
    if (
      lum > 0.014 ||
      tone(left, y) > 0.03 ||
      tone(left + w, y) > 0.03 ||
      glyph.data.message
    ) {
      words.push({
        ...glyph,
        id: words.length + 1,
        x: left,
        y: y - h / 2,
        w,
        h,
        light: lum,
      })
    }
    return w + 1.02 + (1 - light) * 0.44
  }
  for (let y = 238; y < 1124;) {
    const step = y > 508 && y < 832 ? 3 : 3.38
    const n = notes.findIndex((a) => Math.abs(y - a.y) < step / 2)
    let l = n < 0 ? 380 + random() * 90 : notes[n].x
    const idx = () => Math.floor(random() * languages.length)
    const half = draw(n < 0 ? idx() : languages.length + n, l, y, 0) / 2
    let r = l + half
    l -= half
    while (r < 816) r += draw(idx(), r, y, 1)
    while (l > 48) l -= draw(idx(), l, y, -1)
    y += step
  }
  return { words, atlas: atlas.canvas, img }
}
export type Paint = (
  view: View,
  px: number,
  py: number,
  hot: number,
  id: number,
  intro: number,
) => void
// The luminance texture is sampled only inside the shaped letter quads.
export function renderer(c: HTMLCanvasElement, scene: Scene): Paint {
  const gl = c.getContext('webgl2', {
    alpha: true,
    antialias: false,
    premultipliedAlpha: true,
  })
  if (!gl) return fallback(c, scene)
  const p = gl.createProgram()!
  function shader(kind: number, src: string) {
    const sh = gl!.createShader(kind)!
    gl!.shaderSource(sh, '#version 300 es\nprecision highp float;\n' + src)
    gl!.compileShader(sh)
    if (!gl!.getShaderParameter(sh, gl!.COMPILE_STATUS))
      throw Error(gl!.getShaderInfoLog(sh)!)
    gl!.attachShader(p, sh)
  }
  shader(
    gl.VERTEX_SHADER,
    `
 layout(location=0) in vec2 corner;
 layout(location=1) in vec4 rect;
 layout(location=2) in vec4 box;
 layout(location=3) in vec2 tag;
 uniform vec3 view;
 uniform vec2 screen;
 out vec2 uv,pos;
 flat out vec2 info;
 void main(){
 pos=rect.xy+corner*rect.zw;
 uv=(box.xy+corner*box.zw)/2048.;
 info=tag;
 gl_Position=vec4((pos-view.xy)*view.z/screen*vec2(2.,-2.),0.,1.);
 }`,
  )
  shader(
    gl.FRAGMENT_SHADER,
    `
 in vec2 uv,pos;
 flat in vec2 info;
 uniform sampler2D letters,tones;
 uniform vec4 pointer;
 uniform vec3 view;
 uniform float intro,ratio;
 out vec4 frag;
 void main(){
 float ink=texture(letters,uv,-.25).a;
 float light=texture(tones,pos/vec2(864.,1536.)).r;
 float d=length((pos-pointer.xy)*view.z)/ratio;
 float heat=pointer.z*exp(-d*d/9200.);
 float selected=float(info.x==pointer.w);
 float focus=distance(pos,vec2(308.,575.));
 float opening=smoothstep(0.,.08,intro-.28*smoothstep(2.,28.,focus));
 float closeup=smoothstep(1.,7.,view.z/ratio);
 float value=mix(light,pow(light,.67),closeup);
 value=clamp(value+heat*.52+selected*.78+info.y*.24,0.,1.);
 vec3 amber=vec3(1.,.56,.19),ivory=vec3(1.,.94,.81);
 vec3 color=mix(amber,ivory,smoothstep(.18,1.,value));
 color=mix(color,vec3(1.,.65,.57),info.y*.92);
 float alpha=min(1.,ink*mix(2.23,1.06,closeup)*(.037+value*1.22+heat*.5+selected))*opening;
 frag=vec4(color*alpha,alpha);
 }`,
  )
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(p)!)
  gl.useProgram(p)
  function buffer(values: number[]) {
    gl!.bindBuffer(gl!.ARRAY_BUFFER, gl!.createBuffer())
    gl!.bufferData(gl!.ARRAY_BUFFER, new Float32Array(values), gl!.STATIC_DRAW)
  }
  buffer([0, 0, 1, 0, 0, 1, 1, 1])
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  buffer(
    scene.words.flatMap((a) => [
      a.x,
      a.y,
      a.w,
      a.h,
      a.u,
      a.v,
      a.sw,
      a.sh,
      a.id,
      Number(!!a.data.message),
    ]),
  )
  for (let i = 1; i <= 3; i++) {
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(
      i,
      i === 3 ? 2 : 4,
      gl.FLOAT,
      false,
      40,
      (i - 1) * 16,
    )
    gl.vertexAttribDivisor(i, 1)
  }
  const loc = (name: string) => gl.getUniformLocation(p, name)
  ;[scene.atlas, scene.img].forEach((source, i) => {
    gl.activeTexture(gl.TEXTURE0 + i)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.uniform1i(loc(i ? 'tones' : 'letters'), i)
  })
  const view = loc('view'),
    screen = loc('screen'),
    pointer = loc('pointer'),
    intro = loc('intro'),
    ratio = loc('ratio')
  return (a, x, y, h, id, t) => {
    gl.viewport(0, 0, c.width, c.height)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.uniform3f(view, a.x, a.y, a.s)
    gl.uniform2f(screen, c.width, c.height)
    gl.uniform4f(pointer, x, y, h, id)
    gl.uniform1f(intro, t)
    gl.uniform1f(ratio, c.width / c.clientWidth)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, scene.words.length)
  }
}
function fallback(c: HTMLCanvasElement, { words, atlas }: Scene): Paint {
  const ctx = c.getContext('2d')!
  const shades = ['#bd6230', '#ed9741', '#ffcb81', '#fff0cd', '#ffa89c'].map(
    (color) => {
      const a = surface(2048, 2048)
      a.drawImage(atlas, 0, 0)
      a.globalCompositeOperation = 'source-in'
      a.fillStyle = color
      a.fillRect(0, 0, 2048, 2048)
      return a.canvas
    },
  )
  return (a, x, y, h, id, t) => {
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, c.width, c.height)
    ctx.setTransform(
      a.s,
      0,
      0,
      a.s,
      c.width / 2 - a.s * a.x,
      c.height / 2 - a.s * a.y,
    )
    for (const w of words) {
      if (
        Math.abs(w.y - a.y) > c.height / a.s / 2 + 4 ||
        Math.abs(w.x + w.w / 2 - a.x) > c.width / a.s / 2 + w.w
      )
        continue
      const d =
        (Math.hypot(w.x + w.w / 2 - x, w.y - y) * a.s * c.clientWidth) / c.width
      const v = Math.min(
        1,
        w.light + h * Math.exp((-d * d) / 10000) * 0.6 + Number(w.id === id),
      )
      ctx.globalAlpha = Math.min(1, v * 1.45 + 0.06) * Math.min(1, t * 8)
      ctx.drawImage(
        shades[w.data.message ? 4 : Math.floor(v * 3.99)],
        w.u,
        w.v,
        w.sw,
        w.sh,
        w.x,
        w.y,
        w.w,
        w.h,
      )
    }
  }
}
