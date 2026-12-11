type Position = [number, number];
type Polygon = Position[][];

interface Prefecture {
  properties: {id: string};
  geometry:
    | {type: 'Polygon'; coordinates: Polygon}
    | {type: 'MultiPolygon'; coordinates: Polygon[]};
}

// Even-odd rule: count intersections of the ray heading east from the point.
function ringContains(ring: Position[], [lon, lat]: Position): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x1, y1] = ring[j];
    const [x2, y2] = ring[i];
    if ((y1 > lat) !== (y2 > lat) && lon < x1 + (x2 - x1) * (lat - y1) / (y2 - y1)) {
      inside = !inside;
    }
  }
  return inside;
}

function contains(prefecture: Prefecture, point: Position): boolean {
  const geometry = prefecture.geometry;
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  return polygons.some(([outer, ...holes]) =>
    ringContains(outer, point) && !holes.some(ring => ringContains(ring, point))
  );
}

export async function getPrefectureId(lat: number, lon: number): Promise<string | undefined> {
  const response = await fetch('/kasanegi/data/prefectures.geojson');
  if (!response.ok) {
    throw new Error(`Could not load prefecture boundaries: HTTP ${response.status}`);
  }
  const {features}: {features: Prefecture[]} = await response.json();
  const matches = features.filter(prefecture => contains(prefecture, [lon, lat]));
  return matches.length === 1 ? matches[0].properties.id : undefined;
}
