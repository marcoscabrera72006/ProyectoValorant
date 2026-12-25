import type { Map3DConfig } from './types';
import { abyssSiteA } from './abyss/siteA';
import { abyssSiteB } from './abyss/siteB';
import { bindSiteA } from './bind/siteA';
import { bindSiteB } from './bind/siteB';
import { corrodeSiteA } from './corrode/siteA';
import { corrodeSiteB } from './corrode/siteB';
import { havenSiteA } from './haven/siteA';
import { havenSiteB } from './haven/siteB';
import { havenSiteC } from './haven/siteC';
import { lotusSiteA } from './lotus/siteA';
import { lotusSiteB } from './lotus/siteB';
import { lotusSiteC } from './lotus/siteC';
import { summitSiteA } from './summit/siteA';
import { summitSiteB } from './summit/siteB';
import { sunsetSiteA } from './sunset/siteA';
import { sunsetSiteB } from './sunset/siteB';

export const MAPS_3D: Record<string, Map3DConfig> = {
  abyss: { id: 'abyss', name: 'Abyss', sites: { A: abyssSiteA, B: abyssSiteB } },
  bind: { id: 'bind', name: 'Bind', sites: { A: bindSiteA, B: bindSiteB } },
  corrode: { id: 'corrode', name: 'Corrode', sites: { A: corrodeSiteA, B: corrodeSiteB } },
  haven: { id: 'haven', name: 'Haven', sites: { A: havenSiteA, B: havenSiteB, C: havenSiteC } },
  lotus: { id: 'lotus', name: 'Lotus', sites: { A: lotusSiteA, B: lotusSiteB, C: lotusSiteC } },
  summit: { id: 'summit', name: 'Summit', sites: { A: summitSiteA, B: summitSiteB } },
  sunset: { id: 'sunset', name: 'Sunset', sites: { A: sunsetSiteA, B: sunsetSiteB } },
};

export function getActiveCompetitiveMaps3D(
  activeCompetitiveIds: string[]
): Map3DConfig[] {
  return activeCompetitiveIds
    .map((id) => MAPS_3D[id.toLowerCase()])
    .filter((map): map is Map3DConfig => Boolean(map));
}
