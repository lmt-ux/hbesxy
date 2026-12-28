import json
import math
from pathlib import Path

# Centered on the real geometric center of Hubei Enshi College buildings & pitches
CENTER_LAT = 30.29460
CENTER_LON = 109.50850

METERS_PER_DEG_LAT = 110540.0
METERS_PER_DEG_LON = 111320.0 * math.cos(math.radians(CENTER_LAT))


def to_local(lat: float, lon: float) -> list[float]:
    x = round((lon - CENTER_LON) * METERS_PER_DEG_LON, 2)
    z = round(-(lat - CENTER_LAT) * METERS_PER_DEG_LAT, 2)
    return [x, z]


def polygon_area(pts: list[list[float]]) -> float:
    if len(pts) < 3:
        return 0.0
    area = 0.0
    for i in range(len(pts)):
        x1, z1 = pts[i]
        x2, z2 = pts[(i + 1) % len(pts)]
        area += x1 * z2 - x2 * z1
    return abs(area) * 0.5


def polygon_centroid(pts: list[list[float]]) -> list[float]:
    if not pts:
        return [0.0, 0.0]
    core = pts[:-1] if len(pts) > 1 and pts[0] == pts[-1] else pts
    cx = sum(p[0] for p in core) / len(core)
    cz = sum(p[1] for p in core) / len(core)
    return [round(cx, 2), round(cz, 2)]


def clip_polyline(pts: list[list[float]], limit: float = 460.0) -> list[list[list[float]]]:
    """Split a road polyline into segments whose points stay within [-limit, limit]."""
    segments: list[list[list[float]]] = []
    current: list[list[float]] = []
    for p in pts:
        if abs(p[0]) <= limit and abs(p[1]) <= limit:
            current.append(p)
        else:
            if len(current) >= 2:
                segments.append(current)
            current = []
    if len(current) >= 2:
        segments.append(current)
    return segments


def main():
    raw_path = (Path(__file__).resolve().parent / "osm_raw.json")
    data = json.loads(raw_path.read_text(encoding="utf-8"))

    nodes = {}
    ways = []
    for el in data.get("elements", []):
        if el["type"] == "node":
            nodes[el["id"]] = (el["lat"], el["lon"])
        elif el["type"] == "way":
            ways.append(el)

    buildings = []
    roads = []
    pitches = []
    campus_boundary = []

    road_widths = {
        "primary": 13.0,
        "secondary": 10.5,
        "tertiary": 8.5,
        "residential": 6.5,
        "unclassified": 6.5,
        "service": 5.0,
        "footway": 2.8,
        "path": 2.4,
        "steps": 3.0,
        "pedestrian": 5.5,
    }

    b_idx = 0
    for w in ways:
        tags = w.get("tags", {})
        pts = [to_local(*nodes[nid]) for nid in w.get("nodes", []) if nid in nodes]
        if len(pts) < 2:
            continue

        if tags.get("amenity") == "university" and len(pts) >= 4:
            campus_boundary = pts

        if "building" in tags and len(pts) >= 4:
            b_idx += 1
            area = round(polygon_area(pts), 1)
            cx, cz = polygon_centroid(pts)
            levels = tags.get("building:levels")
            if levels and str(levels).isdigit():
                floors = int(levels)
            else:
                if area > 3500:
                    floors = 6
                elif area > 1250:
                    floors = 6
                else:
                    floors = 5
            height = round(floors * 3.5, 1)
            raw_name = tags.get("name") or f"校园建筑 #{b_idx:02d}"
            btype = tags.get("building", "yes")

            if area > 3000:
                color, accent = "#e8e2d8", "#9b3333"
            elif area > 1300:
                color, accent = "#efe2d5", "#b45309"
            else:
                color, accent = "#e3e8ee", "#2c5282"

            # Compute an external viewpoint offset from centroid
            min_x = min(p[0] for p in pts)
            max_x = max(p[0] for p in pts)
            min_z = min(p[1] for p in pts)
            max_z = max(p[1] for p in pts)
            span_z = max_z - min_z
            view_x = round(cx, 2)
            view_z = round(max_z + max(18.0, span_z * 0.4), 2)

            buildings.append(
                {
                    "id": f"osm-b-{w['id']}",
                    "osmId": w["id"],
                    "name": raw_name,
                    "buildingType": btype,
                    "polygon": pts,
                    "centroid": [cx, cz],
                    "bbox": [round(min_x, 2), round(max_x, 2), round(min_z, 2), round(max_z, 2)],
                    "area": area,
                    "floors": floors,
                    "height": height,
                    "color": color,
                    "accentColor": accent,
                    "viewPoint": [view_x, 1.75, view_z],
                }
            )
        elif "highway" in tags:
            hw = tags["highway"]
            clipped = clip_polyline(pts, 460.0)
            for s_idx, seg in enumerate(clipped):
                roads.append(
                    {
                        "id": f"osm-r-{w['id']}-{s_idx}",
                        "name": tags.get("name", ""),
                        "highway": hw,
                        "width": road_widths.get(hw, 5.5),
                        "points": seg,
                    }
                )
        elif tags.get("leisure") in ("pitch", "track", "stadium", "park") and len(pts) >= 4:
            cx, cz = polygon_centroid(pts)
            sport = tags.get("sport", "general")
            pitches.append(
                {
                    "id": f"osm-l-{w['id']}",
                    "leisure": tags.get("leisure"),
                    "sport": sport,
                    "name": tags.get("name") or (
                        "标准足球场与田径场" if sport == "soccer"
                        else "室外篮球场" if sport == "basketball"
                        else "网球场" if sport == "tennis"
                        else "运动场地"
                    ),
                    "polygon": pts,
                    "centroid": [cx, cz],
                    "area": round(polygon_area(pts), 1),
                    "viewPoint": [round(cx - 45, 2), 1.75, round(cz + 35, 2)],
                }
            )

    all_x = [p[0] for b in buildings for p in b["polygon"]] + [p[0] for l in pitches for p in l["polygon"]]
    all_z = [p[1] for b in buildings for p in b["polygon"]] + [p[1] for l in pitches for p in l["polygon"]]
    bounds = {
        "minX": round(min(all_x) - 60, 1),
        "maxX": round(max(all_x) + 60, 1),
        "minZ": round(min(all_z) - 60, 1),
        "maxZ": round(max(all_z) + 60, 1),
    }

    out = {
        "center": {"lat": CENTER_LAT, "lon": CENTER_LON},
        "bounds": bounds,
        "campusBoundary": campus_boundary,
        "buildings": buildings,
        "roads": roads,
        "pitches": pitches,
    }

    out_path = (Path(__file__).resolve().parent / "web/src/data/osmCampus.json")
    out_path.write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Exported {len(buildings)} buildings, {len(roads)} road segments, {len(pitches)} pitches, boundary pts: {len(campus_boundary)}")
    print("Campus bounds (m):", bounds)


if __name__ == "__main__":
    main()
