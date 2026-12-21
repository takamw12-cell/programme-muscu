import { describe, it, expect } from 'vitest';
import { complements } from '../src/logic/complements';
import type { Profile } from '../src/store/db';

const P: Profile = { name: 'T', sex: 'homme', age: 25, heightCm: 180, weightKg: 80, level: 'debutant', goal: 'muscle', style: 'v', pains: [], diet: 'aucune', weakZones: [], createdAt: '2026-01-01' };
const by = (p: Profile, id: string, ...a: number[]) => complements(p, ...(a as [])).find(c => c.id === id);

describe('compléments et boissons', () => {
  it('créatine : 3 à 5 g selon le poids, jamais pour un mineur', () => {
    expect(by(P, 'creatine')!.dose).toBe('4 g par jour'); expect(by({ ...P, weightKg: 95 }, 'creatine')!.dose).toBe('5 g par jour');
    expect(by({ ...P, weightKg: 55 }, 'creatine')!.dose).toBe('3 g par jour'); expect(by({ ...P, age: 16 }, 'creatine')).toBeUndefined();
    expect(by({ ...P, age: 16 }, 'cafe')).toBeUndefined();
  });
  it('protéine en poudre : inutile si les repas couvrent le besoin ; type selon le régime', () => {
    expect(by(P, 'proteine', 80, 125)!.dose).toBe('Pas nécessaire'); expect(by(P, 'proteine', 80, 90)!.dose).toBe('1 dose de 30 g de protéines');
    expect(by({ ...P, diet: 'vegetarien' }, 'proteine')!.text).toMatch(/végétale/); expect(by({ ...P, diet: 'halal' }, 'proteine')!.text).toMatch(/halal/);
  });
  it('eau et café suivent le poids', () => {
    expect(by(P, 'eau')!.dose).toBe('3,5 litres par jour'); expect(by({ ...P, weightKg: 60 }, 'eau')!.dose).toBe('2,5 litres par jour');
    expect(by(P, 'cafe')!.dose).toMatch(/200 mg/); expect(by({ ...P, weightKg: 55 }, 'cafe')!.dose).toMatch(/165 mg/);
  });
  it('perte de gras : boissons sans sucre ; sans lactose : pas de lait', () => {
    expect(by({ ...P, goal: 'seche' }, 'apres')!.dose).toMatch(/sans sucre/); expect(by({ ...P, diet: 'sans-lactose' }, 'apres')!.dose).toMatch(/soja/);
  });
});
