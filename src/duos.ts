export const DUO_CATEGORY = 'duo-splash'
export interface DuoMember { id: string; key: string; name: string; role: 'character'; tier: string; order: number; characterId?: number; outfitId?: number }
export interface DuoAttribution { id: string; members: DuoMember[] }
