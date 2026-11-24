# Layer stack

Filled model card for a 2D layered cross-section. Copy this shape. `L` is the length drawn in COMSOL. A long plan-view width hides a thin layer, so the drawn length is a separate choice and belongs on the card.

```yaml
action: create
replace: false
label: 热防护结构层合截面
save: comsol/tps_layer_stack.mph

length_unit: mm

parameters:
  - {name: L, expr: "50[mm]", descr: "截面长度"}
  - {name: h_al, expr: "2[mm]", descr: "铝板厚度"}
  - {name: rho_al, expr: "2720[kg/m^3]", descr: "铝板密度"}
  - {name: E_al, expr: "70[GPa]", descr: "铝板弹性模量"}
  - {name: nu_al, expr: "0.33", descr: "铝板泊松比"}
  - {name: h_glue, expr: "0.25[mm]", descr: "硫化胶厚度"}
  - {name: rho_glue, expr: "1180[kg/m^3]", descr: "硫化胶密度"}
  - {name: E_glue, expr: "1[GPa]", descr: "硫化胶弹性模量"}
  - {name: nu_glue, expr: "0.40", descr: "硫化胶泊松比"}
  - {name: h_sip, expr: "3[mm]", descr: "应变垫厚度"}
  - {name: rho_sip, expr: "380[kg/m^3]", descr: "应变垫密度"}
  - {name: E_sip, expr: "2e5[Pa]", descr: "应变垫弹性模量"}
  - {name: nu_sip, expr: "0.10", descr: "应变垫泊松比"}
  - {name: h_tile, expr: "20[mm]", descr: "防热瓦厚度"}
  - {name: rho_tile, expr: "330[kg/m^3]", descr: "防热瓦密度"}
  - {name: E_tile, expr: "40[MPa]", descr: "防热瓦弹性模量"}
  - {name: nu_tile, expr: "0.17", descr: "防热瓦泊松比"}

geometry:
  component: comp1
  tag: geom1
  dimension: 2
  finalize: union
  stack:
    width: L
    x: "0"
    layers:                  # bottom to top
      - {tag: r_al, label: 铝板, height: h_al, color: [0.62, 0.71, 0.80]}
      - {tag: r_g1, label: 硫化胶（铝侧）, height: h_glue, color: [0.95, 0.45, 0.10]}
      - {tag: r_sip, label: 应变垫, height: h_sip, color: [0.18, 0.62, 0.36]}
      - {tag: r_g2, label: 硫化胶（瓦侧）, height: h_glue, color: [0.95, 0.55, 0.15]}
      - {tag: r_tile, label: 防热瓦, height: h_tile, color: [0.72, 0.28, 0.22]}

mesh:
  tag: mesh1
  hmax: "0.2"                # 0.8 × h_glue, in mm
  hmin: "0.05"

plot:
  png: comsol/tps_layer_stack.png
  title: "自下而上：铝板、硫化胶、应变垫、硫化胶、防热瓦"
  width_px: 1600
  height_px: 900
```

What the agent builds from this card, and nothing else:

- Parameters above. Densities and moduli stay parameters. No Material node and no physics interface.
- Five rectangles, bottom to top, y origins `0`, `h_al`, `h_al+h_glue`, `h_al+h_glue+h_sip`, `h_al+2*h_glue+h_sip`.
- Feature colors as listed. The PNG uses Rainbow by layer index: blue, cyan, green, yellow, red.
- Free triangular mesh, then one surface plot, then `comsol/tps_layer_stack.mph` and `comsol/tps_layer_stack.png`.
