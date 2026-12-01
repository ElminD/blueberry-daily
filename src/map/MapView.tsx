// The map for "Where's Blueberry?": the 3D satellite globe where the phone can draw it, otherwise
// (no WebGL, or it fails to start) the flat map, which takes exactly the same props.
import { useState } from 'react';
import { Globe, canUseWebGL } from './Globe';
import { WorldMap, type WorldMapProps } from './WorldMap';

export function MapView(props: WorldMapProps) {
  const [globe, setGlobe] = useState(canUseWebGL);
  return globe ? <Globe {...props} onUnsupported={() => setGlobe(false)} /> : <WorldMap {...props} />;
}
