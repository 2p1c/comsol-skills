# Laser-Ultrasound Simulation Example

Worked example: 1064 nm pulsed laser → 2 mm aluminum plate → guided waves → array export.

Current bundled script (`scripts/laser_ultrasound_model.py` / `examples/laser_ultrasound_model.py`) uses a **20×20×2 mm** plate, a **500 ns square pulse**, and **nearest-node `pymodel.evaluate()`** (not Domain Point Probes).

## Physics summary

```
Laser pulse (square, 500 ns)
  ↓  BoundaryHeatSource on top surface
Heat Transfer in Solids (ht)
  ↓  ThermalExpansion on lemm1 (tef1): T → thermal strain
Solid Mechanics (solid)
  ↓  Elastic waves propagate as Lamb waves
pymodel.evaluate() + nearest mesh node
  ↓  Record z-displacement w(t) on a 5×5 grid
Export .npz + .csv
```

## Key parameter formulas

- Spatial sigma: `σ_s = w0 / 2` (for 1/e² radius w0). Keep `σ_s ≥ 5 mm` via the client API so `exp()` does not underflow.
- Square-pulse peak flux: `Q0 = E_abs / (π · w0² · τ)`
- For a Gaussian pulse (GUI / analytic reference): `σ_t = FWHM / (2√(2·ln2))` ≈ FWHM / 2.355

## Laser heat source expression

Square pulse (what the bundled script uses):

```
Q0 * exp(-((x-x0)^2 + (y-y0)^2) / (2*sigma_s^2))   for 0 ≤ t ≤ tau
```

Gaussian pulse (reference):

```
Q0 * exp(-((x-x0)^2 + (y-y0)^2) / (2*sigma_s^2))
   * exp(-(t-t0)^2 / (2*sigma_t^2))
```

Applied as `Qb` property of a `BoundaryHeatSource` (dim=2) on the top surface.

## Verification checklist

After building the model (`--build-only`), open the .mph in COMSOL GUI and check:

1. **Geometry**: Block 20×20×2 mm
2. **Material**: Aluminum 6061 assigned to all domains
3. **Heat Transfer**: BoundaryHeatSource on top surface with the square-pulse expression
4. **Solid Mechanics**: Free BC on all boundaries, LowReflectingBoundary on sides
5. **Thermal Expansion**: `lemm1` sub-feature `tef1`, Tref = T_amb
6. **Mesh**: 3-tier — spot 0.1 mm / wave region 0.5 mm / outer 2.0 mm
7. **Receivers**: 5×5 grid; extract with `pymodel.evaluate()`, not Domain Point Probes
8. **Study**: Time Dependent, range(0, 10e-9, 5e-6)

## Expected wave speeds (for validation)

| Mode | Approximate velocity |
|---|---|
| S0 (symmetric) | ~5400 m/s (low freq) |
| A0 (antisymmetric) | ~3000 m/s (low freq) at 2 MHz·mm |

At 10 mm from source (plate half-width):
- S0 arrival ≈ 1.8 μs
- A0 arrival ≈ 3.3 μs
