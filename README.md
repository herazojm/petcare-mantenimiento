# PetCare 🐾 — Mantenimiento de Software

Sitio web responsivo para **PetCare**, una red ficticia de servicios para mascotas en Medellín (veterinaria, baño y peluquería, paseos, guardería y adiestramiento).

Este repositorio se usa en el módulo **Mantenimiento de Software** (Actividad 4 · Utilizando sistemas de control de versiones) de la Corporación Universitaria Iberoamericana. El producto base se construyó en *Diseño de Aplicaciones Web I* y aquí se le hace mantenimiento con Git y GitHub: cada cambio nace de una historia de usuario, se trabaja en una rama propia y entra a `main` por *pull request*.

- Autor: **Jesua Herazo Moreno**
- Docente: Rogelio Vásquez
- Historias de usuario: [`docs/HISTORIAS_USUARIO.md`](docs/HISTORIAS_USUARIO.md)

> PetCare es una marca ficticia con fines académicos.

## Qué hace

| Página | Funcionalidad |
|---|---|
| `index.html` | Hero, servicios destacados, cómo funciona, testimonios, banner y sedes |
| `servicios.html` | Búsqueda, filtros combinables, píldoras quitables, orden, paginación, filtros en la URL |
| `servicio.html?id=…` | Galería, precio según tamaño, qué incluye, profesionales, preguntas frecuentes |
| `agendar.html` | 3 pasos, calendario, horarios ocupados, validación, descuento 10 % primera cita |
| `confirmacion.html` | Resumen de la cita y descarga `.ics` para el calendario |
| `ingresar.html` | Ingresar / crear cuenta y cuenta de demostración |
| `mi-cuenta.html` | Mascotas, próximas citas (reprogramar / cancelar), historial, perfil |
| `proyecto.html` | Video de demostración, trazabilidad wireframe → código, aviso legal |

## Tecnologías

- **HTML5** semántico y **CSS3** (variables, Grid, Flexbox, `clamp()`), sin frameworks.
- **JavaScript** puro: Web Components (`<pc-header>`, `<pc-footer>`) y `localStorage`.
- Fuentes Nunito e Inter auto-alojadas (SIL OFL) · Íconos Lucide (ISC) · Ilustraciones SVG propias.

## Estructura

```
├── index.html, servicios.html, servicio.html, agendar.html,
│   confirmacion.html, ingresar.html, mi-cuenta.html, proyecto.html, 404.html
├── docs/                       ← historias de usuario del mantenimiento
└── assets/
    ├── css/styles.css          ← sistema de diseño
    ├── fonts/                  ← Nunito e Inter (woff2)
    ├── img/favicon.svg
    └── js/
        ├── config.js           ← enlaces del video, del repo y de Figma
        ├── icons.js, illustrations.js, data.js, storage.js, store.js, components.js
        └── pages/              ← un script por página
```

## Probarlo en tu PC

Con un servidor local (con doble clic las fuentes no cargan por seguridad del navegador):

```bash
git clone https://github.com/herazojm/petcare-mantenimiento.git
cd petcare-mantenimiento
python -m http.server 8000
# abre http://localhost:8000
```

## Flujo de trabajo con Git

1. Cada historia de usuario tiene su rama: `feature/hu-0X-nombre`.
2. Los cambios se agregan con `git add` y se guardan con `git commit` (mensajes en español, en presente).
3. La rama se sube con `git push -u origin <rama>` y se abre un *pull request* hacia `main`.
4. Al aprobarlo se fusiona con *merge commit* para que el historial muestre cada historia.

## Datos guardados y migraciones (HU-05)

Los datos del navegador se guardan en `localStorage` bajo la clave `petcare:datos` con un campo `esquema` (versión actual: **2**).

| Versión | Cambio | Migración |
|---|---|---|
| 1 | Datos originales (clave `petcare:v1`, sin versión) | — |
| 2 | Agrega `favoritos` (HU-02) y el campo `esquema` | Copia de `petcare:v1` a `petcare:datos`, crea `favoritos: []` y corrige valores faltantes |

Al cargar datos v2, PetCare repara el campo `favoritos` si falta o es inválido. Conserva los identificadores que son cadenas y deja intactos los demás campos. Al migrar desde v1, solo elimina la clave antigua después de guardar la copia en v2.

Si los datos guardados están dañados, se guarda una copia en `petcare:respaldo-<fecha>` y el sitio arranca limpio sin romperse.
`storage.js` gestiona la persistencia, el respaldo y las migraciones. `store.js` usa ese módulo para las operaciones de la aplicación. Las páginas cargan `storage.js` antes de `store.js`.

Para un cambio futuro: subir `ESQUEMA` en `assets/js/storage.js` y agregar la función `MIGRACIONES[2]`.

Pruebas de regresión del almacenamiento (Node.js 20 o superior): `node --test tests/store.test.cjs`.

## Privacidad

No hay servidor: los datos (sesión, mascotas y citas) se guardan solo en el navegador con `localStorage`. Las contraseñas no se guardan.
