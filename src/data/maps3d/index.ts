import type { Map3DConfig } from './types';
import { bindSiteA } from './bind/siteA';

export const MAPS_3D: Record<string, Map3DConfig> = {
  bind: {
    id: 'bind',
    name: 'Bind',
    sites: {
      A: bindSiteA,
    },
  },
};

export function getActiveCompetitiveMaps3D(
  activeCompetitiveIds: string[]
): Map3DConfig[] {
  return activeCompetitiveIds
    .map((id) => MAPS_3D[id.toLowerCase()])
    .filter((map): map is Map3DConfig => Boolean(map));
}
