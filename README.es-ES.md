# COMSOL AI

[English](README.md) | [中文](README_zh.md)

Habilidades de automatización de COMSOL Multiphysics — simulación programática a través de Python.

> **Versión**: 1.3.0

## Instalación

### Claude Code (`/plugin`)

```bash
# Registrar el marketplace (una sola vez)
/plugin marketplace add 2p1c/comsol_ai

# Instalar la habilidad
/plugin install comsol@comsol-skills
```

### Otros agentes de IA (`npm`)

```bash
npm install @2p1c/comsol-ai
```

El script de post-instalación registra automáticamente la habilidad en `~/.claude/skills/comsol/`.
Si su agente carga las habilidades desde un directorio diferente, copie manualmente:

```bash
cp -r node_modules/@2p1c/comsol-ai/skills/comsol ~/.your-agent/skills/comsol
```

## Qué incluye

| Habilidad | Descripción |
|-------|-------------|
| `comsol` | Creación de modelos de COMSOL, configuración de física, mallado, estudios paramétricos/dominio de tiempo y extracción de resultados mediante mph + COMSOL Java API. Verificado contra COMSOL 6.2. |

## Prrequisitos

- COMSOL Multiphysics 6.0–6.3
- Python 3.x con `mph`, `numpy`, `pandas`

## Estructura del repositorio

```
skills/comsol/                  # La habilidad de Claude Code
├── SKILL.md                    # Instrucciones de la habilidad y patrones de API
├── scripts/                    # Scripts de utilidad incluidos
└── references/                 # Referencia de API, log de depuración, ejemplos
examples/                       # Ejemplo ejecutable: ultrasonido láser
├── laser_ultrasound_model.py   # Construir y resolver simulación
├── plot_results.py             # Visualizar resultados
└── requirements.txt            # Dependencias de ejemplo
.claude-plugin/
└── marketplace.json            # Manifiesto del registro de plugins
```

## Registro de cambios (Changelog)

### v1.3.0 (2026-05-12)

- Nuevo `animate_results.py`: genera automáticamente animaciones del campo de ondas (MP4) después de la resolución.
- Nueva estructura de malla de 3 capas: punto láser 0.1mm / zona de ondas 0.5mm / capa exterior 2.0mm.
- Corregido el underflow de la expresión `exp()` que causaba que la fuente de calor fuera cero (requiere sigma_s >= 5mm, D > 5e-5).
- Corregido el fallo silencioso del acoplamiento de expansión térmica → se cambió a `lemm1.feature().create("tef1","ThermalExpansion")`.
- Corregidos los NaN en la extracción de datos → se cambió a `pymodel.evaluate()` + búsqueda de nodo más cercano.
- Corregido el bloqueo de archivos en `pymodel.save()` → nombres de archivo UUID.
- Corregido el problema donde `max()`/`min()`/`if()`/comparaciones espaciales se evaluaban como 0 en los bordes.
- Nueva tabla de limitaciones de la Client API (validado en 6.2).
- `debugging-log` incrementado hasta la Entrada 12.

### v1.2.0 (2026-05-11)

- Nuevo modo de resolución `comsolbatch`: salida de progreso de texto en tiempo real (sustituye a mph solve sin GUI).
- Nuevo parámetro CLI `--build-only`: se detiene después de la construcción, facilitando la verificación en la GUI de COMSOL.
- Nuevo parámetro CLI `--config`: permite sobrescribir la configuración predeterminada mediante un archivo JSON externo.
- Interrupción elegante con Ctrl+C: el solucionador se detiene después de completar el paso de tiempo actual, sin perder los datos ya resueltos.
- Nuevas configuraciones de progreso de resolución `study.set("plot", "on")` y `probesel="all"`.
- Corregido el problema de indisponibilidad de `SolverLog` en la Client API → se cambió a los logs de comsolbatch.
- Corregido el bloqueo de `ModelUtil.showProgress(true)` (JVM sin Swing toolkit).
- Corregido el problema de inexistencia del directorio de salida de comsolbatch.
- Nueva Entrada 8 en el registro de depuración (SolverLog no disponible + ventana de progreso no disponible).

### v1.1.0 (2026-05-11)

- Soporte bilingüe para el README (chino/inglés) para cambio de idioma.
- Nueva estructura de marketplace de plugins (`.claude-plugin/marketplace.json`).
- Sincronización del número de versión entre archivos (SKILL.md / marketplace.json / README).
- Nuevo archivo de reglas de proyecto CLI `CLAUDE.md`.
- Reorganización de la estructura de directorios: `skill/` → `skills/comsol/`, cumpliendo con las especificaciones oficiales.
- Movimiento de scripts de Python de `assets/` a `scripts/`.
- Actualización del frontmatter de SKILL.md (adición de campos `compatibility` y `metadata`).

### v1.0.1 (2026-05-11)

- Corregidas las etiquetas de tipo de selección (`Box`/`Ball` en lugar de `BoxSelection`/`BallSelection`).
- Corregido que `entitydim` debe pasarse como tipo cadena (`"2"` en lugar de `2`).
- Corregido el significado de `condition` en Box selection (es un tipo de inclusión de entidad, no un filtrado de coordenadas).
- Corregido el nombre de la propiedad de radio en Ball selection como `"r"` (no `"radius"`).
- Corregida la forma de llamar a las selecciones nombradas (usando `.named()` en lugar de `.set()`).
- Corregida la selección de BC `Free`, que no es editable (administrada automáticamente por defecto).
- Corregido que `DomainPointProbe` no estaba disponible; se cambió a `CutPoint3D`.
- Corregido el error de salida de caracteres Unicode en consolas GBK.
- Nueva función de descubrimiento de nombres de propiedades de materiales (`density`, `youngsmodulus`, etc., incluyendo nombres cortos como `rho`, `E`).

### v1.0.0 (2026-05-11)

- Primera versión: Habilidades de automatización de COMSOL (arquitectura híbrida mph + Java API).
- Ejemplo completo de simulación de ultrasonido láser (transferencia de calor → expansión térmica → mecánica de sólidos → ondas de Lamb).
- Tabla de etiquetas de API verificadas (campos físicos, condiciones límite, propiedades de materiales, tipos de selección).
- Mecanismo de acumulación de conocimientos de depuración (`debugging-log.md` auto-mejorable).
- Estrategia de degradación tolerante a fallos (stand-alone → retroceso a client-server).
