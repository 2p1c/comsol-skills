# Model card

A model card is the only input to a build. One card, one Java interaction. If a required field is missing, stop and name the field. Do not fill it from memory.

## Card

```yaml
action: create          # create | update
replace: false          # create only. true rebuilds the in-memory model
label: ""
save: comsol/name.mph   # workspace-relative; pass an absolute path to save()

length_unit: mm         # argument to geom.lengthUnit

parameters:
  - name: L             # Java identifier, no spaces
    expr: "50[mm]"      # COMSOL expression. Put the unit inside the string
    descr: ""

geometry:
  component: comp1
  tag: geom1
  dimension: 2          # 2 or 3
  finalize: union       # union | assembly
  stack:                # layers share one width and stack along +y. Omit parts
    width: L            # parameter name or expression
    x: "0"
    layers:             # bottom to top. Index 1 is the bottom layer
      - tag: r_al
        label: ""
        height: h_al    # parameter name
        color: [0.62, 0.71, 0.80]   # RGB, each 0–1. Desktop feature color
  parts: []             # only when stack is absent
    # - tag, label, type: Rectangle, size: [wExpr, hExpr], pos: [xExpr, yExpr], color: [r, g, b]

mesh:
  tag: mesh1
  hmax: "0.2"           # bare number in length_unit. At most 0.8 × the thinnest layer
  hmin: "0.05"

plot:
  png: comsol/name.png
  title: ""
  width_px: 1600
  height_px: 900
```

`parameters`, `geometry`, `mesh`, and `plot` are optional blocks. Absent block means do not create that node. `color` is the geometry-feature color. The PNG does not use it; see Plot.

## Steps

1. Connect, `showProgress`, print `MODEL_TAG` for every tag.
2. `action: create` and the tag list is not empty and `replace` is false: print the tags and stop. Do not build a second model.
3. `action: update` and the tag list is empty: print `NO_MODEL` and exit 2.
4. `replace: true`: remove the existing model with `ModelUtil.remove(tag)` before creating another.
5. Set every parameter with `model.param().set(name, expr, descr)`. Geometry refers to parameter names, not raw numbers.
6. Build geometry, then mesh, then plot, and only for blocks present on the card.
7. `geom.run()`, then print `GEOM_PROBLEMS` and `geom.problems().length`. Stop if the count is not 0.
8. Save. `model.save` throws `IOException`; `main` must catch it or throw `Exception`.
9. Print `SAVED <path>` and, when a plot was exported, `IMAGE <path>`.
10. `disconnect` and `System.exit` in `finally`.

On `action: update`, do not call `create` for a tag that already exists. Set properties on the existing tag and run it again.

## Geometry

```java
model.component().create("comp1", true);
GeomSequence geom = model.component("comp1").geom().create("geom1", dimension);
geom.lengthUnit(lengthUnit);
geom.feature().create(tag, "Rectangle");
geom.feature(tag).set("size", new String[] {widthExpr, heightExpr});
geom.feature(tag).set("pos", new String[] {xExpr, yExpr});
geom.feature(tag).label(label);
geom.feature(tag).set("color", "custom");
geom.feature(tag).set("customcolor", new double[] {r, g, b});
geom.feature("fin").set("action", finalize);   // "union" or "assembly"
geom.run();
```

Stack layer `i` (0-based, bottom first) has `pos` y equal to the sum of the `height` names below it. Layer 0 is `"0"`. Write the sum as parameter names: `"h_al"`, `"h_al+h_glue"`.

`geom.image()` draws every domain the same gray and ignores `customcolor`. Do not use it to show layer colors.

## Mesh

Size properties are `custom`, `hmax`, `hmin`, `hcurve`, `hnarrow`, `hgrad`, `hauto`. There is no `hmaxactive`. `hmax` and `hmin` are bare numbers in `length_unit`, not `"0.2[mm]"`.

```java
MeshSequence mesh = model.component("comp1").mesh().create("mesh1");
mesh.create("ftri1", "FreeTri");
mesh.feature("size").set("custom", "on");
mesh.feature("size").set("hmax", hmax);
mesh.feature("size").set("hmin", hmin);
mesh.run();
```

Set `hmax` to at most 0.8 times the thinnest layer, so that layer contains an element. A larger value leaves the thin layer uncolored.

## Plot

One `Surface` on a mesh dataset. Color by layer index. Do not call `selection().named` on that surface: a mesh dataset throws `Entity_has_no_selection`. Do not paint layers with `NaN` masks: boundary nodes become blank bands.

Layer index starts at 1 on the bottom. Compare `y` with the same height parameters; do not convert units in Java.

```text
if(y<h0,1,if(y<h0+h1,2,if(y<h0+h1+h2,3,N)))
```

```java
model.result().dataset().create("meshds", "Mesh");
model.result().dataset("meshds").set("mesh", "mesh1");
model.result().create("pg1", "PlotGroup2D");
model.result("pg1").set("data", "meshds");
model.result("pg1").set("titletype", "manual");
model.result("pg1").set("title", title);
model.result("pg1").create("surf1", "Surface");
model.result("pg1").feature("surf1").set("expr", expr);
model.result("pg1").feature("surf1").set("coloring", "colortable");
model.result("pg1").feature("surf1").set("colortable", "Rainbow");
model.result("pg1").feature("surf1").set("smooth", "none");
model.result("pg1").feature("surf1").set("rangecoloractive", "on");
model.result("pg1").feature("surf1").set("rangecolormin", "1");
model.result("pg1").feature("surf1").set("rangecolormax", String.valueOf(layerCount));
model.result("pg1").run();
model.result().export().create("img1", "Image");
model.result().export("img1").set("plotgroup", "pg1");
model.result().export("img1").set("pngfilename", absolutePng);
model.result().export("img1").set("imagetype", "png");
model.result().export("img1").set("size", "manualweb");
model.result().export("img1").set("unit", "px");
model.result().export("img1").set("width", widthPx);
model.result().export("img1").set("height", heightPx);
model.result().export("img1").set("zoomextents", "on");
model.result().export("img1").set("antialias", "on");
model.result().export("img1").run();
```

`size` accepts `current`, `manualweb`, `manualprint`, `presentation`. `manual` is invalid. The file property is `pngfilename`, not `filename`. Plot-group nodes have no `image()` method; export goes through `model.result().export()`.

Rainbow colors the bottom layer blue and the top layer red. `color` on each layer is stored on the geometry feature for Desktop. Do not try to make the PNG use those RGB values.

## When a property name is rejected

`Unknown_property` or `Invalid property value` means the name or the value is wrong. Print `feature.properties()` and use a name from that list. Do not guess a second name. Do not retry the same `set` in a loop.
