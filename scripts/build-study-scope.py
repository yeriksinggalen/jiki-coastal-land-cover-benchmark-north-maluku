#!/usr/bin/env python3
"""Build a public, indicative coastal-scope representation from the already published
geoBoundaries gbOpen ADM2 (2020), CC BY 3.0 IGO, from this repository only.
Requires shapely 2.x and pyproj. No BIG research layers or sample locations are read.
"""
from pathlib import Path
import json
from shapely import make_valid, union_all
from shapely.geometry import shape, mapping, MultiPolygon, LineString
from shapely.ops import transform
from pyproj import Transformer
from collections import OrderedDict

ROOT = Path(__file__).resolve().parents[1]
src = ROOT / "assets/geo/north-maluku-adm2.js"
data = json.loads(src.read_text().split("=", 1)[1].strip().rstrip(";"))
# The five group definitions and aggregate counts are observed in the study's
# candidate register, retained Landsat image-date register and native SCP audit.
# No individual records or coordinates are included here.
GROUPS = [
    {"name":"Ternate-Tidore", "districts":["Kota Ternate","Kota Tidore Kepulauan"],"candidates":24,"land":20,"nearshore":4,"paired":22,"oneDate":1,"noDate":1,"s2Sites":2,"jointCells":162},
    {"name":"Halmahera Utara", "districts":["Halmahera Utara"],"candidates":24,"land":20,"nearshore":4,"paired":23,"oneDate":1,"noDate":0,"s2Sites":2,"jointCells":153},
    {"name":"Morotai", "districts":["Pulau Morotai"],"candidates":24,"land":20,"nearshore":4,"paired":21,"oneDate":3,"noDate":0,"s2Sites":1,"jointCells":80},
    {"name":"Halmahera Selatan", "districts":["Halmahera Selatan"],"candidates":24,"land":20,"nearshore":4,"paired":22,"oneDate":2,"noDate":0,"s2Sites":2,"jointCells":162},
    {"name":"Sula-Taliabu", "districts":["Kepulauan Sula","Pulau Taliabu"],"candidates":24,"land":20,"nearshore":4,"paired":22,"oneDate":2,"noDate":0,"s2Sites":2,"jointCells":162},
]
to_metric = Transformer.from_crs("EPSG:4326", "EPSG:6933", always_xy=True).transform
to_wgs = Transformer.from_crs("EPSG:6933", "EPSG:4326", always_xy=True).transform

def polygon_parts(g):
    if g.geom_type == "Polygon":
        return [g] if not g.is_empty else []
    if hasattr(g, "geoms"):
        return [p for q in g.geoms for p in polygon_parts(q)]
    return []

def polygons(g):
    parts=polygon_parts(make_valid(g))
    return union_all(parts) if parts else MultiPolygon()

geoms = {f["properties"]["name"]: polygons(transform(to_metric, shape(f["geometry"]))) for f in data["features"]}
assert len(geoms)==10 and all(not g.is_empty and g.is_valid for g in geoms.values())
land = polygons(union_all(list(geoms.values())))
# Dissolve all ten administrative areas before extracting outer island rings:
# do not treat shared district division lines or interior lake holes as coastline.
coast = union_all([LineString(p.exterior.coords) for p in polygon_parts(land)])
inland = coast.buffer(2000).intersection(land)
offshore = coast.buffer(200).difference(land)
features=[]
for group in GROUPS:
    district_land = polygons(union_all([geoms[name] for name in group["districts"]]))
    for zone,geom,tol in [
        ("inland", polygons(inland.intersection(district_land)), 20),
        ("nearshore", polygons(offshore.intersection(district_land.buffer(200))), 8),
    ]:
        assert not geom.is_empty and geom.is_valid
        approx=polygons(geom.simplify(tol,preserve_topology=True))
        assert approx.is_valid and not approx.is_empty
        wgs=transform(to_wgs,approx)
        # Round to six decimals (~0.1 m at the equator), well below source scale.
        def round_coords(x):
            return [round(y,6) if isinstance(y,(int,float)) else round_coords(y) for y in x]
        geo=mapping(wgs)
        geo["coordinates"]=round_coords(geo["coordinates"])
        assert shape(geo).is_valid
        features.append({"type":"Feature","properties":{"group":group["name"],"zone":zone},"geometry":geo})
        print(group["name"],zone,"polygons",len(polygon_parts(approx)),"km2",round(geom.area/1e6,2),"approx-area difference %",round(100*(approx.area/geom.area-1),3))
assert sum(g["candidates"] for g in GROUPS)==120
assert sum(g["paired"] for g in GROUPS)==110
assert sum(g["s2Sites"] for g in GROUPS)==9
assert sum(g["jointCells"] for g in GROUPS)==719
assert len({d for g in GROUPS for d in g["districts"]})==7
out={"groups":GROUPS,"geometry":{"type":"FeatureCollection","features":features}}
dest=ROOT/"assets/geo/north-maluku-study-scope.js"
dest.write_text("window.NORTH_MALUKU_STUDY_SCOPE = "+json.dumps(out,ensure_ascii=False,separators=(",",":"))+";\n")
print("Wrote",dest.name,dest.stat().st_size,"bytes")
