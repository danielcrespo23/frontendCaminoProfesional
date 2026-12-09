# Camino Profesional (frontend)

**Web de orientación para estudiantes que quieren hacer un ciclo de FP de informática: explica cada ciclo, deja pedir información y vende cursos con PDF descargable.**

Quien la visita ve una página por ciclo (DAW, DAM, ASIR, SMR) y por especialización (Ciberseguridad, Big Data, IA), deja sus datos en un formulario de información, se registra, compra cursos, descarga los PDF y comenta en la home. Un administrador gestiona usuarios, solicitudes, comentarios y compras desde un panel en la propia home.

Se usa en local; para probarlo mira [Cómo arrancarlo](#cómo-arrancarlo). El backend en PHP está en [backendCaminoProfesional](https://github.com/danielcrespo23/backendCaminoProfesional).

![Portada de Camino Profesional con el titular «Tu camino profesional en la informática empieza aquí» sobre un vídeo de fondo](docs/capturas/inicio.webp)

| Ciclo (DAW) | Cursos | Inicio de sesión |
|---|---|---|
| ![Página del ciclo DAW con duración, empleabilidad y salario inicial](docs/capturas/ciclo-daw.webp) | ![Cabecera de la página de cursos con filtros por categoría](docs/capturas/cursos.webp) | ![Formulario de acceso al área privada](docs/capturas/login.webp) |

| Mis cursos (con sesión) | Comentarios (con sesión) | Panel de administración |
|---|---|---|
| ![Cursos comprados con botón para descargar el PDF](docs/capturas/mis-cursos.webp) | ![Hilo de comentarios con una respuesta y caja para escribir](docs/capturas/comentarios.webp) | ![Tablas de usuarios con su rol y de solicitudes de información](docs/capturas/admin.webp) |

| Móvil: cursos | Móvil: comentarios | Móvil: acceso | Móvil: registro |
|---|---|---|---|
| ![Cursos en móvil](docs/capturas/movil-cursos.webp) | ![Comentarios en móvil](docs/capturas/movil-comentarios.webp) | ![Acceso en móvil](docs/capturas/movil-login.webp) | ![Formulario de registro en móvil](docs/capturas/movil-registro.webp) |

<sub>El backend PHP y MySQL no se arrancaron para las capturas: las peticiones a `/backend/api/*` se interceptaron con el protocolo de depuración de Chrome y se respondió con datos inventados (usuarios, comentarios, compras y solicitudes, con correos `@example.com`). Las pantallas con sesión (mis cursos, comentarios, panel de administración) son, por tanto, simuladas. Se regeneran con `node docs/capturar.mjs`.</sub>

## Qué hace

- **Páginas de ciclo:** una por cada ciclo y especialización, con vídeo de fondo, cifras clave y contenido propio (`src/app/pages/`).
- **Registro e inicio de sesión:** formularios que hablan con la API PHP; la sesión vive en el servidor y se comprueba al arrancar la app.
- **Cursos:** catálogo de 8 cursos con filtro por categoría, detalle con temario, carrito y compra. Los cursos comprados aparecen en «Mis cursos» con botón de descarga del PDF.
- **Comentarios:** hilo con respuestas. Quien ha iniciado sesión comenta y responde; un administrador puede borrar.
- **Solicitud de información:** formulario de la home que guarda la petición en el backend.
- **Panel de administración (en la home):** lista de usuarios con su rol y botones para hacer admin, quitar admin, hacer o degradar superadmin y borrar. También lista las solicitudes, los comentarios y las compras.
- **Voz:** un modal de bienvenida ofrece activar la asistencia por voz (síntesis de voz del navegador, en español).
- **Carrusel de empresas** en la home.

## Arquitectura

```mermaid
flowchart LR
    subgraph navegador["Navegador"]
        UI["Angular 21<br/>componentes standalone"]
        AUTH["Servicio Auth<br/>signals + BehaviorSubject"]
        UI --> AUTH
    end
    API["API PHP<br/>/backend/api/*.php<br/>(otro repositorio)"]
    DB[("MySQL")]
    UI -- "HTTP con cookie de sesión<br/>(withCredentials)" --> API
    AUTH -- "check-session · login · logout · register" --> API
    API --> DB
```

Es una SPA de Angular con una ruta por página (`src/app/app.routes.ts`). Todas las llamadas van a la ruta relativa `/backend/api`, así que frontend y backend deben servirse bajo el mismo origen (en desarrollo, con el proxy de `ng serve`). El estado de sesión está en `Auth` (`src/app/services/auth.ts`) y el resto de páginas lo leen. Los datos viven en el backend.

## Stack

| Capa | Tecnología |
|---|---|
| Framework | Angular 21.2 (componentes standalone, router, `HttpClient`, signals) |
| Lenguaje | TypeScript 5.9 |
| Estado y asincronía | Signals de Angular y RxJS 7.8 |
| Avisos y confirmaciones | SweetAlert2 11 |
| Estilos | CSS propio por componente; fuente Poppins (Google Fonts) e iconos Font Awesome 6.5 (CDN) |
| Tests | Vitest 4 con jsdom (`ng test`); no los he ejecutado |

## Decisiones técnicas que merece la pena contar

- **Sesión en el servidor, no en el navegador.** `Auth` no guarda ningún token: todas las peticiones llevan `withCredentials: true` y `checkSession()` pregunta a `check-session.php` al iniciar la app para saber si hay sesión (`auth.ts`).
- **Estado de sesión con signals.** `Auth` expone `usuario`, `esAdmin`, `esSuperAdmin` e `isAuthenticated` como signals, y un `BehaviorSubject` para los guards. Los componentes reaccionan con `effect`: la home carga las tablas del panel cuando `esAdmin()` pasa a verdadero (`home.ts`) y «Cursos» pide las compras o vacía el carrito según `isAuthenticated()` (`cursos.ts`).
- **Botones del panel según el rol.** En `home.html` solo un superadmin ve ascender y degradar, y nadie ve el botón de borrar sobre su propia fila. Es solo presentación: quien decide es el backend.
- **Borrado optimista con vuelta atrás.** Al borrar un comentario se quita de la lista al instante y, si la API falla, se recarga la lista (`comentarios.ts` y `home.ts`). Las confirmaciones usan SweetAlert2.
- **Comentarios sin caché.** La lista se pide con `?t=<marca de tiempo>` para evitar respuestas cacheadas (`comentarios.ts`).
- **Timeout en el formulario de información.** El envío se corta a los 10 s con `timeout(10000)` y muestra un mensaje distinto si es por tiempo (`home.ts`).
- **Cierre de sesión con recarga completa.** `logout()` hace `window.location.href = '/'` en lugar de navegar con el router; un comentario del código explica que es para evitar un fallo de los comentarios al cambiar de sesión (`auth.ts`).
- **Catálogo en el cliente.** Los 8 cursos (precio, temario, nivel) están definidos en `cursos.ts`; el backend solo guarda qué ids ha comprado cada usuario.
- **Despliegue como SPA estática.** `public/.htaccess` redirige todo a `index.html` para que funcionen las rutas de Angular en Apache.

## Cómo arrancarlo

Requisitos: Node reciente (probado con Node 24) y npm.

```bash
npm install
npx ng serve --port 4201
```

**Ojo:** `angular.json` apunta a `../proxy.conf.json` (un archivo fuera del repo que no se incluye) y, con ese archivo ausente, `ng serve` termina con el error *Proxy configuration file ... does not exist*. Hay dos salidas:

- Crear `../proxy.conf.json`, junto a la carpeta del proyecto, con una regla que redirija `/backend` al servidor donde esté el backend (no lo he probado contra un backend real).
- Para ver solo el frontend, pasar un proxy vacío: `npx ng serve --port 4201 --proxy-config ruta/a/proxy-vacio.json`, con `{}` como contenido del archivo. Así lo arranqué yo y la web carga en `http://localhost:4201`.

Sin backend se ven las páginas públicas, pero no funcionan el inicio de sesión, las compras, los comentarios ni el panel. El backend (PHP, MySQL y XAMPP) está en [su repositorio](https://github.com/danielcrespo23/backendCaminoProfesional).

Para regenerar las capturas, con la app en marcha y Chrome y ffmpeg instalados: `node docs/capturar.mjs http://localhost:4201`.

## Créditos

- Proyecto de clase hecho en equipo con [sebasalbert](https://github.com/sebasalbert).
- Fuente [Poppins](https://fonts.google.com/specimen/Poppins) (Google Fonts, licencia OFL) e iconos [Font Awesome](https://fontawesome.com/) 6.5, cargados desde sus CDN. Avisos con [SweetAlert2](https://sweetalert2.github.io/).
- Las imágenes de `public/imagenesempresas/` (Amazon, Apple, Google, KPMG, Microsoft, Nvidia, OpenAI, Telefónica) muestran empresas reales: sus nombres y marcas son de sus dueños y se usan solo con fines educativos. Las fotos de `public/imagenesgrados/` y los vídeos de `public/videosPaginas/` son material que no es propio (en el vídeo de DAW se ve una marca de agua de Artlist) y no consta su licencia en el repo.
- Los avatares de los comentarios se piden a [ui-avatars.com](https://ui-avatars.com/).
