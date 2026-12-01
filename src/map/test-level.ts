// A sample Level for tests, built from the bundled city list.
import cities from './data/cities.json';
import { placeFromCity } from './generate';
import type { City, MapLevel } from './types';

export const CITY_LIST = cities as City[];

const SAMPLE_IDS = ['lisbon-pt', 'tokyo-jp', 'nairobi-ke', 'sydney-au', 'chicago-us'];

export function sampleMapLevel(day = 1): MapLevel {
  return {
    day,
    places: SAMPLE_IDS.map((id) => {
      const city = CITY_LIST.find((c) => c.id === id);
      if (!city) throw new Error(`Sample city ${id} is missing from the city list`);
      return placeFromCity(city);
    }),
  };
}
