# COMSOL AI

[English](README.md) | [中文](README_zh.md) | [Español](README_es.md) | [日本語](README_ja.md)

Skill de agente para COMSOL Multiphysics: cliente Java sin paquetes sobre `mphserver` (se arranca solo si no está en ejecución) y geometría construida a partir de una ficha de modelo.

Funciona con Cursor, Claude Code, Codex, Antigravity, Pi, DeepSeek Harness y cualquier cliente que lea `SKILL.md`.

> **Versión**: 2.1.0

## Cómo funciona

![Arquitectura cliente-servidor de COMSOL AI](docs/assets/architecture.svg)

![Flujo de construcción a partir de la ficha de modelo](docs/assets/model-card-pipeline.svg?v=2)

## Instalación

### Pégalo en tu agente (recomendado)

```text
Instala el skill de COMSOL desde https://github.com/2p1c/comsol-skills: haz un clon superficial en un directorio temporal (no lo clones en mi espacio de trabajo actual), ejecuta `node scripts/install-skill.js`, verifica la VERSION instalada con `node ~/.agents/skills/comsol/scripts/check-update.js` y elimina el directorio temporal. Si ya existe una copia más antigua, pregúntame antes de usar `--force`.
```

### Git

```bash
git clone https://github.com/2p1c/comsol-skills.git
cd comsol-skills
node scripts/install-skill.js
```

### npm

```bash
npm install @2p1c/comsol-ai
```

### Claude Code (`/plugin`)

```bash
/plugin marketplace add 2p1c/comsol-skills
/plugin install comsol@comsol-skills
```

### Codex (`$skill-installer`)

```text
$skill-installer install https://github.com/2p1c/comsol-skills/tree/master/skills/comsol
```

### `npx skills`

```bash
npx skills add 2p1c/comsol-skills -g
```

## Actualizaciones

Las copias instaladas nunca se sobrescriben solas; el skill avisa cuando hay una versión más nueva. Para actualizar todas las copias instaladas en su sitio:

```bash
node ~/.agents/skills/comsol/scripts/update-skill.js --all
```

## Requisitos

- COMSOL Multiphysics 6.2 o posterior (no hace falta ningún paquete de Python)
- `mphserver`: se arranca y se supervisa automáticamente con `scripts/ensure-server.sh` / `scripts/run-java.sh` si aún no está escuchando (la primera vez hay que guardar una vez el inicio de sesión del servidor de COMSOL)

## Estructura del repositorio

```
skills/comsol/                  # Skill de agente autocontenido
├── VERSION                     # Única fuente de la versión
├── SKILL.md                    # Instrucciones del skill
├── model-card.md               # Reglas de la ficha y plantilla en blanco
├── examples/layer-stack.md     # Ejemplo de ficha rellenada
└── scripts/
    ├── ensure-server.sh        # Arrancar, supervisar y detener mphserver
    ├── run-java.sh             # comsol compile + JRE incluido
    ├── check-update.js         # Comprobación de actualización (solo aviso)
    ├── update-skill.js         # Actualizador local opcional
    └── lib/common.js           # Utilidades compartidas
.claude-plugin/                 # Manifiestos del plugin de Claude Code
scripts/                        # Instalador, comprobaciones y pruebas
docs/assets/                    # Diagramas de arquitectura y del flujo
```

## Historial de estrellas

<a href="https://www.star-history.com/#2p1c/comsol-skills&Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=2p1c/comsol-skills&type=Date&theme=dark" />
    <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=2p1c/comsol-skills&type=Date" />
    <img alt="Gráfico del historial de estrellas" src="https://api.star-history.com/svg?repos=2p1c/comsol-skills&type=Date" />
  </picture>
</a>

## Registro de cambios

### v2.1.0 (2026-12-04)

- Añade `skills/comsol/scripts/ensure-server.sh` (`start|status|stop`) para arrancar y supervisar `mphserver` cuando no está escuchando
- `run-java.sh` arranca `mphserver` de forma predeterminada (`COMSOL_AUTO_START_SERVER=0` para desactivarlo)
- README más breve y texto de instalación listo para pegar en el agente

### v2.0.1 (2026-12-03)

- Comprobación de actualizaciones con varias fuentes, avisos en caché de 24 h, detección de copias antiguas y `update-skill.js` opcional
- Elimina el directorio `ultra2thin/` sin uso, unifica las URL del repositorio y añade diagramas e historial de estrellas

### v2.0.0 (2026-11-24)

- Sustituye el skill de Python con mph por un skill cliente-servidor en Java, sin paquetes, guiado por una ficha de modelo

<details>
<summary>Versiones anteriores (v1.0.0 – v1.4.0)</summary>

- **v1.4.0 (2026-09-10)**: comprobación de actualización solo con aviso, instalación para varios agentes y CI de sincronización de versiones
- **v1.3.0 (2026-05-12)**: animación del campo de ondas, malla de 3 capas y correcciones de la API cliente
- **v1.2.0 (2026-05-11)**: modo de resolución `comsolbatch` y opciones `--build-only` / `--config`
- **v1.1.0 (2026-05-11)**: README bilingüe y estructura del marketplace de Claude Code
- **v1.0.1 (2026-05-11)**: correcciones de selecciones, sondas y propiedades de material
- **v1.0.0 (2026-05-11)**: primera versión

</details>
