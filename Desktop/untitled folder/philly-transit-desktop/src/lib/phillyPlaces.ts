export type PhillyPlace = {
  id: string
  label: string
  address: string
  lat: number
  lng: number
}

// Curated Philly landmarks for demo routing + deep links.
export const PHILLY_PLACES: PhillyPlace[] = [
  {
    id: '30th-street',
    label: 'William H. Gray III 30th Street Station',
    address: '30th St, Philadelphia, PA 19104',
    lat: 39.9556,
    lng: -75.182,
  },
  {
    id: 'city-hall',
    label: 'City Hall (Broad & Market)',
    address: '1400 John F Kennedy Blvd, Philadelphia, PA 19107',
    lat: 39.9526,
    lng: -75.1635,
  },
  {
    id: 'reading-terminal',
    label: 'Reading Terminal Market',
    address: '51 N 12th St, Philadelphia, PA 19107',
    lat: 39.9533,
    lng: -75.1591,
  },
  {
    id: 'penn-landing',
    label: 'Penn’s Landing',
    address: '101 S Christopher Columbus Blvd, Philadelphia, PA 19106',
    lat: 39.9449,
    lng: -75.1423,
  },
  {
    id: 'fishtown',
    label: 'Fishtown (Frankford Ave corridor)',
    address: '1230 Frankford Ave, Philadelphia, PA 19125',
    lat: 39.9709,
    lng: -75.1345,
  },
  {
    id: 'airport',
    label: 'PHL Airport (Terminal area)',
    address: '8000 Essington Ave, Philadelphia, PA 19153',
    lat: 39.8729,
    lng: -75.2437,
  },
]

export function findPlaceById(id: string) {
  return PHILLY_PLACES.find((p) => p.id === id)
}
