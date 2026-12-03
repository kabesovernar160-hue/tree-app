import { isSpeciesId, SPECIES } from '@tree/shared';

export interface ThirstyTree {
  species: string;
  name: string;
}

/** «🌸 Сакура Айя». Если имя совпадает с названием вида — без повтора. */
export function treeLabel(t: ThirstyTree): string {
  const info = isSpeciesId(t.species) ? SPECIES[t.species] : SPECIES.oak;
  const sameAsTitle = t.name.trim().toLowerCase() === info.title.toLowerCase();
  return `${info.emoji} ${sameAsTitle ? info.title : `${info.title} ${t.name}`}`;
}

export function reminderText(trees: ThirstyTree[]): string {
  if (trees.length === 1) return `${treeLabel(trees[0])} хочет пить! 💧\nЗагляни в парк и полей.`;
  return `Твои деревья хотят пить 💧\n\n${trees.map(treeLabel).join('\n')}\n\nЗагляни в парк и полей их.`;
}
