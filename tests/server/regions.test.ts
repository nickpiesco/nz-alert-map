import { describe, expect, it } from 'vitest';
import { REGION_NAMES } from '$lib/server/regions';

describe('bundled regional council boundaries', () => {
  it('has the 16 regional councils', () => {
    expect([...REGION_NAMES].sort()).toEqual(
      [
        'Auckland',
        'Bay of Plenty',
        'Canterbury',
        'Gisborne',
        "Hawke's Bay",
        'Manawatū-Whanganui',
        'Marlborough',
        'Nelson',
        'Northland',
        'Otago',
        'Southland',
        'Taranaki',
        'Tasman',
        'Waikato',
        'Wellington',
        'West Coast'
      ].sort()
    );
  });
});
