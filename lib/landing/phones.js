/**
 * The phone as a solid: an extruded rounded body with bevels, buttons, a glass screen and a back with cameras, on WebGL 2 without a library.
 * Lengths are in phone widths. Nothing here runs by itself: `draw` paints one frame, `rest` gives the picture's memory back.
 */
export const PHONE_HEIGHT = 844 / 390;
const DEPTH = 0.108;
const BEZEL = 0.026;
const PERSPECTIVE = 1700;
/** A retina picture of a phone is sharp enough at this many pixels, a 4K monitor would ask for three times more. */
const MAX_PIXELS = 3.4e6;

/** Material numbers the shader knows. */
const METAL = 0;
const SCREEN = 1;
const BACK = 2;
const LENS = 3;
const FLASH = 4;

/** Adds a rounded box to `out`, seven numbers a vertex: position, normal, material. `side` turns it to face the edge of the phone. */
function addSolid(out, { width, height, radius, depth, bevel, material, front = material, back = material, at = [0, 0, 0], side = false }) {
  const cornerSteps = 14;
  const bevelSteps = 6;
  const outline = [];
  for (let corner = 0; corner < 4; corner++) {
    for (let i = 0; i <= cornerSteps; i++) {
      const angle = ((corner + i / cornerSteps) * Math.PI) / 2;
      const right = corner === 0 || corner === 3;
      outline.push([(right ? 1 : -1) * (width / 2 - radius), (corner < 2 ? 1 : -1) * (height / 2 - radius), Math.cos(angle), Math.sin(angle)]);
    }
  }

  const rings = [];
  for (let j = 0; j <= bevelSteps * 2 + 1; j++) {
    const upper = j <= bevelSteps;
    const angle = (upper ? (j / bevelSteps) * 0.5 : 0.5 + ((j - bevelSteps - 1) / bevelSteps) * 0.5) * Math.PI;
    rings.push([bevel * (1 - Math.sin(angle)), (upper ? 1 : -1) * (depth / 2 - bevel) + bevel * Math.cos(angle), Math.sin(angle), Math.cos(angle)]);
  }

  const put = (x, y, z, nx, ny, nz, kind) => {
    if (side) out.push(z + at[0], y + at[1], -x + at[2], nz, ny, -nx, kind);
    else out.push(x + at[0], y + at[1], z + at[2], nx, ny, nz, kind);
  };
  const vertex = (i, [inset, z, across, along]) => {
    const [x, y, cos, sin] = outline[i % outline.length];
    put(x + cos * (radius - inset), y + sin * (radius - inset), z, cos * across, sin * across, along, material);
  };
  for (let j = 0; j < rings.length - 1; j++) {
    for (let i = 0; i < outline.length; i++) {
      const [a, b] = [rings[j], rings[j + 1]];
      vertex(i, a); vertex(i, b); vertex(i + 1, b);
      vertex(i, a); vertex(i + 1, b); vertex(i + 1, a);
    }
  }
  for (const face of [1, -1]) {
    const kind = face > 0 ? front : back;
    const edge = (i) => {
      const [x, y, cos, sin] = outline[i % outline.length];
      put(x + cos * (radius - bevel), y + sin * (radius - bevel), (face * depth) / 2, 0, 0, face, kind);
    };
    for (let i = 0; i < outline.length; i++) { put(0, 0, (face * depth) / 2, 0, 0, face, kind); edge(i); edge(i + 1); }
  }
}

let mesh;
function phoneMesh() {
  if (mesh) return mesh;
  const out = [];
  addSolid(out, { width: 1, height: PHONE_HEIGHT, radius: 0.165, depth: DEPTH, bevel: 0.02, material: METAL, front: SCREEN, back: BACK });

  const z = -DEPTH / 2;
  const x = 0.245;
  const y = PHONE_HEIGHT / 2 - 0.255;
  addSolid(out, { width: 0.42, height: 0.42, radius: 0.12, depth: 0.04, bevel: 0.014, material: BACK, back: 2.2, at: [x, y, z - 0.008] });
  for (const [dx, dy] of [[0.095, 0.095], [0.095, -0.095], [-0.095, 0]]) {
    addSolid(out, { width: 0.17, height: 0.17, radius: 0.0849, depth: 0.05, bevel: 0.008, material: METAL, front: LENS, back: LENS, at: [x + dx, y + dy, z - 0.034] });
  }
  addSolid(out, { width: 0.05, height: 0.05, radius: 0.0249, depth: 0.02, bevel: 0.004, material: METAL, front: FLASH, back: FLASH, at: [x - 0.1, y + 0.135, z - 0.026] });
  for (const [bx, by, length] of [[0.501, 0.36, 0.2], [-0.501, 0.62, 0.07], [-0.501, 0.42, 0.13], [-0.501, 0.25, 0.13]]) {
    addSolid(out, { width: 0.046, height: length, radius: 0.0225, depth: 0.014, bevel: 0.005, material: METAL, at: [bx, by, 0], side: true });
  }
  mesh = new Float32Array(out);
  return mesh;
}

/** `D` is how far the middle of the canvas is from the middle of the view, so a smaller canvas keeps the same perspective. */
const VERTEX = `#version 300 es
in vec3 a;in vec3 n;in float m;uniform mat3 R;uniform vec3 c;uniform float w;uniform vec2 S,D;out vec3 N,P,L;flat out float M;
void main(){L=a;M=m;N=R*n;P=R*a*w+c;float k=1.-P.z/${PERSPECTIVE}.;gl_Position=vec4(2.*(P.xy+D*k)/S,-P.z/${PERSPECTIVE}.,k);}`;

const FRAGMENT = `#version 300 es
precision highp float;in vec3 N,P,L;flat in float M;uniform sampler2D t,g;out vec4 o;
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float env(vec3 r){return mix(.10,.42,r.y*.5+.5)+1.5*smoothstep(.34,.0,abs(r.x-.62))*smoothstep(-.9,.3,r.y)+1.0*smoothstep(.2,.0,abs(r.x+.78))+1.1*smoothstep(.55,.98,r.y);}
void main(){vec3 n=normalize(N),v=normalize(vec3(0,0,${PERSPECTIVE})-P),r=reflect(-v,n);float e=env(r),f=.04+.96*pow(1.-max(dot(n,v),0.),5.);vec3 c;
 if(M<.5)c=vec3(.60,.545,.50)*(.16+e*.78);
 else if(M<1.5){vec2 b=vec2(.474,${(PHONE_HEIGHT / 2 - BEZEL).toFixed(4)});float d=box(L.xy,b,.139),a=max(fwidth(d),.0005);vec2 u=vec2(L.x/b.x*.5+.5,.5-L.y/b.y*.5);
  c=mix(texture(t,u).rgb,vec3(.028,.024,.022),smoothstep(-a,a,d))+e*f*.55;}
 else if(M<2.5){vec2 u=vec2(-L.x/.24+.5,.5-L.y/.304);float k=texture(g,u).a*step(0.,u.x)*step(u.x,1.)*step(0.,u.y)*step(u.y,1.);c=vec3(.20,.18,.172)*(.55+.5*max(dot(n,normalize(vec3(.3,.7,.65))),0.))+e*.045+e*f*.4;c=mix(c,vec3(.92,.88,.80)*(.55+e*.3),k*.92);}
 else if(M<3.5)c=vec3(.018,.02,.03)+e*.13+vec3(.10,.13,.26)*pow(max(dot(n,normalize(vec3(-.2,.5,.85))),0.),12.);
 else c=vec3(.95,.9,.78);
 o=vec4(min(c,1.),1.);}`;

/** The screenshot with what the system draws over it: the island, the time, the signal and the battery. */
function paintScreen(image, width) {
  const canvas = document.createElement('canvas');
  const height = Math.round((width * (PHONE_HEIGHT - BEZEL * 2)) / (1 - BEZEL * 2));
  canvas.width = width;
  canvas.height = height;
  const pen = canvas.getContext('2d');
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const box = (x, y, w, h, r) => { pen.beginPath(); pen.roundRect(width * x, width * y, width * w, width * h, width * r); };

  pen.drawImage(image, (width - image.naturalWidth * scale) / 2, 0, image.naturalWidth * scale, image.naturalHeight * scale);
  pen.fillStyle = '#0C0A09';
  box(0.355, 0.027, 0.29, 0.084, 0.042); pen.fill();
  pen.fillStyle = pen.strokeStyle = '#26221F';
  pen.font = `600 ${width * 0.044}px -apple-system,"SF Pro Text",Roboto,sans-serif`;
  pen.textBaseline = 'middle';
  pen.textAlign = 'center';
  pen.fillText('9:41', width * 0.175, width * 0.071);
  for (let bar = 0; bar < 4; bar++) { box(0.755 + bar * 0.0125, 0.077 - bar * 0.0065, 0.0085, 0.01 + bar * 0.0065, 0.002); pen.fill(); }
  pen.globalAlpha = 0.4;
  pen.lineWidth = width * 0.0028;
  box(0.827, 0.055, 0.064, 0.032, 0.01); pen.stroke();
  pen.globalAlpha = 1;
  box(0.8325, 0.0605, 0.053, 0.021, 0.006); pen.fill();
  return canvas;
}

/** Yaw, then pitch, then roll, as the columns of a matrix. */
function rotation(yaw, pitch, roll) {
  const [ca, sa, cb, sb, ck, sk] = [yaw, pitch, roll].flatMap((degrees) => [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)]);
  const column = (x, y, z) => {
    const x1 = ca * x + sa * z;
    const z1 = -sa * x + ca * z;
    const y2 = cb * y - sb * z1;
    return [ck * x1 - sk * y2, sk * x1 + ck * y2, sb * y + cb * z1];
  };
  return [...column(1, 0, 0), ...column(0, 1, 0), ...column(0, 0, 1)];
}

/**
 * Phones drawn in `host`. `null` where WebGL 2 is missing or would run on the processor: the page keeps its flat phones there.
 * `screens` are the pictures, `onChange` asks for a new frame when one arrives, `onLost` tells that the browser took the video card away.
 */
export function createPhones(host, { screens, screenWidth, onChange, onLost }) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { antialias: true, premultipliedAlpha: true, failIfMajorPerformanceCaveat: true });
  if (!gl) return null;

  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  const at = Object.fromEntries(['R', 'c', 'w', 'S', 'D', 'g'].map((name) => [name, gl.getUniformLocation(program, name)]));
  const vertices = phoneMesh();
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
  for (const [name, size, offset] of [['a', 3, 0], ['n', 3, 12], ['m', 1, 24]]) {
    const place = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(place);
    gl.vertexAttribPointer(place, size, gl.FLOAT, false, 28, offset);
  }
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0, 0, 0, 0);
  gl.uniform1i(at.g, 1);
  const anisotropy = gl.getExtension('EXT_texture_filter_anisotropic');

  let closed = false;
  const texture = (url, prepare) => {
    const handle = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, handle);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([250, 248, 244, 0]));
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => {
      if (closed) return;
      const picture = prepare(image);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, handle);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (anisotropy) gl.texParameterf(gl.TEXTURE_2D, anisotropy.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      // The video card has its copy now, the page does not need a second one.
      if (picture !== image) picture.width = picture.height = 0;
      onChange();
    };
    image.src = url;
    return handle;
  };
  const logo = texture('/landing/logo-glyph.png', (image) => image);
  const pictures = screens.map((url) => texture(url, (image) => paintScreen(image, screenWidth)));

  const lost = (event) => { event.preventDefault(); if (!closed) onLost(); };
  canvas.addEventListener('webglcontextlost', lost);
  host.append(canvas);

  return {
    /** `view` is the canvas in the page: its size and the shift of its middle from the middle of the view. Phones are placed from the middle of the view. */
    draw(phones, { width, height, shiftX, shiftY }) {
      const density = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(MAX_PIXELS / (width * height)));
      const w = Math.round(width * density);
      const h = Math.round(height * density);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(at.S, width, height);
      gl.uniform2f(at.D, shiftX, -shiftY);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, logo);
      gl.activeTexture(gl.TEXTURE0);
      for (const { x, y, z = 0, size, yaw, pitch = 0, roll = 0, screen } of phones) {
        gl.uniformMatrix3fv(at.R, false, rotation(yaw, pitch, roll));
        gl.uniform3f(at.c, x, -y, z);
        gl.uniform1f(at.w, size);
        gl.bindTexture(gl.TEXTURE_2D, pictures[screen]);
        gl.drawArrays(gl.TRIANGLES, 0, vertices.length / 7);
      }
    },
    rest() {
      if (canvas.width !== 1) canvas.width = canvas.height = 1;
    },
    close() {
      closed = true;
      canvas.remove();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
