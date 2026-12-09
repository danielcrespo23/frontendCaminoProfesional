# Camino Profesional · Frontend

Web para orientar a estudiantes que quieren estudiar un ciclo de Formación Profesional de informática. Explica cada ciclo (DAW, DAM, ASIR, SMR) y cada especialización (Ciberseguridad, Big Data, IA) y vende cursos de formación.

Proyecto de clase hecho en equipo. El backend en PHP está en [backendCaminoProfesional](https://github.com/danielcrespo23/backendCaminoProfesional).

## Funcionalidades

- Una página por ciclo o especialización, con vídeo y contenido propio
- Registro e inicio de sesión con sesión en servidor
- Rutas protegidas con un guard de Angular
- Catálogo de cursos con compra y descarga de los PDF comprados
- Comentarios de usuarios
- Formulario para pedir información
- Carrusel de empresas y modal de bienvenida

## Tecnologías

- Angular 21 (componentes standalone y router)
- TypeScript
- CSS

## Estructura

```
src/app/
├── components/   carrusel, comentarios, header, footer, modal-bienvenida
├── pages/        home, login, register, cursos, daw, dam, asir, smr, ciberseguridad, bigdata, ia
├── guards/       auth.guard.ts
└── services/     auth.ts (comunicación con la API PHP)
```

## Arrancar en local

```bash
npm install
npx ng serve
```

Abre `http://localhost:4200`. Para el login, las compras y los comentarios necesitas el backend en marcha (mira su README).
