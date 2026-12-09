// Regenera las capturas de docs/capturas/ con Chrome sin interfaz (protocolo CDP).
//
// El backend PHP no se arranca: las peticiones a /backend/api/* se interceptan con
// Fetch.enable + Fetch.fulfillRequest y se responde con datos inventados que siguen
// el formato JSON real de los archivos de api/ del backend.
//
// Requisitos: Chrome, ffmpeg (para pasar a WebP) y Node 22 o superior (fetch y WebSocket nativos).
// Uso, con la app en marcha (npx ng serve --port 4201):
//   node docs/capturar.mjs http://localhost:4201
// Variables opcionales: CHROME (ruta de chrome.exe), PUERTO_CDP (por defecto 9343).
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = (process.argv[2] || '').replace(/\/$/, '');
if (!BASE) {
  console.error('Uso: node docs/capturar.mjs <url-de-la-app>  (p. ej. http://localhost:4201)');
  process.exit(1);
}
const SALIDA = join(dirname(fileURLToPath(import.meta.url)), 'capturas');
mkdirSync(SALIDA, { recursive: true });
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PUERTO = Number(process.env.PUERTO_CDP || 9343);
const temporal = mkdtempSync(join(tmpdir(), 'capturas-'));

// ---------- Datos inventados (mismo formato que devuelve el backend) ----------
const iso = (dias, h = 10, m = 0) => {
  const d = new Date(Date.UTC(2026, 10, 30 - dias, h, m));
  return d.toISOString().slice(0, 19).replace('T', ' ');
};
const USUARIO = { nombre: 'Lucía', apellido: 'Gómez', email: 'lucia.gomez@example.com', grados: 'DAW', esAdmin: false, esSuperAdmin: false };
const ADMIN = { nombre: 'Marcos', apellido: 'Ibáñez', email: 'marcos.ibanez@example.com', grados: 'ASIR', esAdmin: true, esSuperAdmin: true };

const COMENTARIOS = [
  { id: 8, NOMBRE: 'Carmen', texto_comentario: 'Gracias, me ha servido mucho para decidirme por DAW.', fecha_creacion: iso(0, 9, 12), parent_id: 5 },
  { id: 7, NOMBRE: 'Javier', texto_comentario: 'Yo acabo ASIR este año y recomiendo mirar también Ciberseguridad.', fecha_creacion: iso(1, 18, 40), parent_id: null },
  { id: 6, NOMBRE: 'Lucía', texto_comentario: 'Los apuntes de Bases de Datos están muy bien explicados.', fecha_creacion: iso(2, 12, 5), parent_id: null },
  { id: 5, NOMBRE: 'Marcos', texto_comentario: '¿Qué diferencia real hay entre DAW y DAM a la hora de buscar prácticas?', fecha_creacion: iso(3, 16, 30), parent_id: null },
  { id: 4, NOMBRE: 'Elena', texto_comentario: 'Buena web. Me gustaría ver más información sobre Big Data.', fecha_creacion: iso(4, 11, 15), parent_id: null },
];
const USUARIOS = [
  { email: 'marcos.ibanez@example.com', nombre: 'Marcos', apellido: 'Ibáñez', telefono: '600 111 222', grados: 'ASIR', esAdmin: true, esSuperAdmin: true, rol: 'superadmin' },
  { email: 'sofia.vera@example.com', nombre: 'Sofía', apellido: 'Vera', telefono: '611 222 333', grados: 'DAM', esAdmin: true, esSuperAdmin: false, rol: 'admin' },
  { email: 'lucia.gomez@example.com', nombre: 'Lucía', apellido: 'Gómez', telefono: '622 333 444', grados: 'DAW', esAdmin: false, esSuperAdmin: false, rol: 'user' },
  { email: 'javier.ortega@example.com', nombre: 'Javier', apellido: 'Ortega', telefono: '', grados: 'SMR', esAdmin: false, esSuperAdmin: false, rol: 'user' },
  { email: 'carmen.rios@example.com', nombre: 'Carmen', apellido: 'Ríos', telefono: '633 444 555', grados: 'Ciberseguridad', esAdmin: false, esSuperAdmin: false, rol: 'user' },
];
const SOLICITUDES = [
  { id: 3, usuario_id: null, nombre: 'Elena', apellido: 'Prieto', email: 'elena.prieto@example.com', telefono: '644 555 666', grados: 'DAW', fecha_solicitud: iso(1) },
  { id: 2, usuario_id: 4, nombre: 'Javier', apellido: 'Ortega', email: 'javier.ortega@example.com', telefono: '', grados: 'ASIR', fecha_solicitud: iso(2) },
  { id: 1, usuario_id: null, nombre: 'Pablo', apellido: 'Núñez', email: 'pablo.nunez@example.com', telefono: '655 666 777', grados: 'IA', fecha_solicitud: iso(5) },
];
const COMPRAS = [
  { nombre: 'Lucía', email: 'lucia.gomez@example.com', curso_id: 7, fecha_compra: iso(0, 8, 45) },
  { nombre: 'Lucía', email: 'lucia.gomez@example.com', curso_id: 2, fecha_compra: iso(0, 8, 45) },
  { nombre: 'Carmen', email: 'carmen.rios@example.com', curso_id: 7, fecha_compra: iso(3, 19, 2) },
  { nombre: 'Javier', email: 'javier.ortega@example.com', curso_id: 8, fecha_compra: iso(6, 13, 30) },
];

// ---------- Simulación de la API ----------
let sesion = 'anonimo'; // 'anonimo' | 'usuario' | 'admin'
const respuesta = (url, metodo) => {
  const ruta = new URL(url, BASE).pathname.replace(/^.*\/api\//, '');
  const usuario = sesion === 'admin' ? ADMIN : sesion === 'usuario' ? USUARIO : null;
  switch (ruta) {
    case 'check-session.php':
      return usuario ? [200, { authenticated: true, user: usuario }] : [401, { authenticated: false }];
    case 'get_comentarios.php': return [200, COMENTARIOS];
    case 'get_mis_cursos.php': return [200, { success: true, data: [2, 7] }];
    case 'usuarios.php': return [200, { success: true, data: USUARIOS }];
    case 'get_solicitudes.php': return [200, { success: true, data: SOLICITUDES }];
    case 'get_compras_admin.php': return [200, { success: true, data: COMPRAS }];
    default: return [200, { success: true, message: `simulado: ${metodo} ${ruta}` }];
  }
};

const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PUERTO}`, `--user-data-dir=${join(temporal, 'perfil')}`, '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });
chrome.on('error', () => {});
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

let ws;
for (let i = 0; i < 50 && !ws; i++) {
  try {
    const pestañas = await (await fetch(`http://127.0.0.1:${PUERTO}/json/list`)).json();
    const pagina = pestañas.find((t) => t.type === 'page');
    if (pagina) ws = new WebSocket(pagina.webSocketDebuggerUrl);
  } catch { await espera(200); }
}
if (!ws) {
  console.error(`No se pudo arrancar Chrome en el puerto ${PUERTO} (ruta: ${CHROME}). Indica otra con CHROME=...`);
  chrome.kill();
  try { rmSync(temporal, { recursive: true, force: true }); } catch { /* perfil aún en uso */ }
  process.exit(1);
}
await new Promise((r) => ws.addEventListener('open', r));
let id = 0;
const pendientes = new Map();
const eventos = [];
ws.addEventListener('message', (m) => {
  const d = JSON.parse(m.data);
  if (d.id && pendientes.has(d.id)) { pendientes.get(d.id)(d); pendientes.delete(d.id); }
  else if (d.method) eventos.forEach((f) => f(d));
});
const cdp = (method, params = {}) => new Promise((res, rej) => {
  const n = ++id;
  pendientes.set(n, (d) => (d.error ? rej(new Error(`${method}: ${d.error.message}`)) : res(d.result)));
  ws.send(JSON.stringify({ id: n, method, params }));
});
const ev = async (expr) => (await cdp('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result.value;

// Intercepta /backend/api/* y responde con los datos inventados
eventos.push((d) => {
  if (d.method !== 'Fetch.requestPaused') return;
  const { requestId, request } = d.params;
  const [status, cuerpo] = respuesta(request.url, request.method);
  cdp('Fetch.fulfillRequest', {
    requestId,
    responseCode: status,
    responseHeaders: [{ name: 'Content-Type', value: 'application/json' }],
    body: Buffer.from(JSON.stringify(cuerpo)).toString('base64'),
  }).catch(() => {});
});

async function preparar({ ancho, alto, movil = false }) {
  await cdp('Emulation.setDeviceMetricsOverride', { width: ancho, height: alto, deviceScaleFactor: movil ? 2 : 1, mobile: movil });
  await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
}

// Espera a que los vídeos de fondo muestren su primer fotograma (si no, saldrían en negro)
const esperarVideos = () => ev(`new Promise((res) => {
  const t0 = Date.now();
  const ok = () => [...document.querySelectorAll('video')].every((v) => v.readyState >= 3 && v.currentTime > 0.2);
  const tic = () => (ok() || Date.now() - t0 > 12000) ? res([...document.querySelectorAll('video')].map((v) => v.readyState + '@' + v.currentTime.toFixed(1)).join(' ')) : setTimeout(tic, 150);
  tic();
})`);

async function ir(ruta, sesionNueva = sesion) {
  sesion = sesionNueva;
  await cdp('Page.navigate', { url: BASE + ruta });
  await espera(1500);
  await ev('document.fonts ? document.fonts.ready.then(() => true) : true');
  await ev('Promise.all([...document.images].filter(i => !i.complete).map(i => new Promise(r => { i.onload = i.onerror = r; setTimeout(r, 4000); }))).then(() => true)');
  // Cierra el modal de bienvenida (voz) si aparece
  await ev(`(() => { const b = document.querySelector('.modal-overlay .btn-secundario'); if (b) b.click(); return true; })()`);
  const v = await esperarVideos();
  if (v) console.log(`    vídeos: ${v}`);
  await ev('window.scrollTo(0, 0)');
  await espera(400);
}
const bajarA = async (selector, margen = 150) => {
  // La cabecera es fija (unos 134 px): se deja margen. Se repite por si las imágenes cambian la altura.
  for (let i = 0; i < 2; i++) {
    await ev(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); if (e) window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - ${margen}); return !!e; })()`);
    await espera(900);
  }
};

async function guardar(nombre) {
  const { data } = await cdp('Page.captureScreenshot', { format: 'png' });
  const png = join(temporal, `${nombre}.png`);
  writeFileSync(png, Buffer.from(data, 'base64'));
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', png, '-c:v', 'libwebp', '-quality', '82', join(SALIDA, `${nombre}.webp`)]);
  console.log(`  ${nombre}.webp`);
}

await cdp('Page.enable');
await cdp('Runtime.enable');
await cdp('Fetch.enable', { patterns: [{ urlPattern: '*/backend/api/*' }] });

console.log('Escritorio (1440x900)');
await preparar({ ancho: 1440, alto: 900 });
await ir('/', 'anonimo'); await guardar('inicio');
await ir('/daw'); await guardar('ciclo-daw');
await ir('/cursos'); await guardar('cursos');
await ir('/login'); await guardar('login');
await ir('/cursos', 'usuario'); await bajarA('.mis-cursos-section', 250); await guardar('mis-cursos');
await ir('/', 'usuario'); await bajarA('app-comentarios', 150); await guardar('comentarios');
await ir('/', 'admin'); await espera(800); await bajarA('.admin-panel', 150); await guardar('admin');

console.log('Móvil (390x844)');
await preparar({ ancho: 390, alto: 844, movil: true });
await ir('/', 'anonimo'); await guardar('movil-inicio');
await ev(`document.querySelector('.menu-toggle')?.click()`); await espera(500); await guardar('movil-menu');
await ir('/daw'); await guardar('movil-ciclo-daw');
await ir('/cursos', 'anonimo'); await guardar('movil-cursos');
await ir('/', 'usuario'); await bajarA('app-comentarios', 160); await guardar('movil-comentarios');
await ir('/login', 'anonimo'); await guardar('movil-login');
await ir('/register'); await guardar('movil-registro');

ws.close();
chrome.kill();
await espera(500);
try { rmSync(temporal, { recursive: true, force: true }); } catch { /* Chrome puede tardar en soltar el perfil */ }
