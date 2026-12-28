import json
import urllib.request
from pathlib import Path

# Direct OSM map API for Hubei Enshi College (fast, <2s for small bbox)
# bbox = min_lon,min_lat,max_lon,max_lat
URL = "https://api.openstreetmap.org/api/0.6/map.json?bbox=109.5035,30.2920,109.5120,30.2972"

def main():
    req = urllib.request.Request(
        URL,
        headers={"User-Agent": "hbesxy-3d-campus/1.0", "Accept": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        data = json.loads(resp.read().decode("utf-8"))

    out_path = (Path(__file__).resolve().parent / "osm_raw.json")
    out_path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")

    els = data.get("elements", [])
    ways = [e for e in els if e["type"] == "way"]
    blds = [w for w in ways if "building" in w.get("tags", {})]
    roads = [w for w in ways if "highway" in w.get("tags", {})]
    leis = [w for w in ways if "leisure" in w.get("tags", {})]
    named_nodes = [e for e in els if e["type"] == "node" and "name" in e.get("tags", {})]

    print(f"Total elements: {len(els)}")
    print(f"Buildings: {len(blds)}, Roads: {len(roads)}, Leisure: {len(leis)}, Named nodes: {len(named_nodes)}")
    print("Named buildings:", [(w["id"], w["tags"].get("name"), w["tags"].get("building"), w["tags"].get("building:levels")) for w in blds if w.get("tags", {}).get("name")])
    print("Leisure:", [(w["tags"].get("leisure"), w["tags"].get("sport"), w["tags"].get("name")) for w in leis])
    print("Named nodes:", [(n["tags"].get("name"), n["lat"], n["lon"]) for n in named_nodes[:30]])

if __name__ == "__main__":
    main()
