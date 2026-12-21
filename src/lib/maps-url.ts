/** A search on the place's own text, as the spec says: no address is looked up or stored. */
const MAPS_SEARCH = "https://www.google.com/maps/search/?api=1&query=";

export function mapsSearchUrl(place: string): string {
  return `${MAPS_SEARCH}${encodeURIComponent(place)}`;
}
