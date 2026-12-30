import { Bench, type Size, type Study, type Workers } from './study.ts';
import { againstFlat, betTables, betTablesElsewhere } from './studies/bet-tables.ts';
import { countPlays } from './studies/count-plays.ts';
import { everyTable } from './studies/every-table.ts';
import { climb, levels, montages } from './studies/climb.ts';
import { counts } from './studies/counts.ts';
import { countFacts, goingBroke } from './studies/going-broke.ts';
import { heat, heatElsewhere, heatInFreePlay } from './studies/heat.ts';
import { houseEdge, houseEdgeOfTheRest } from './studies/house-edge.ts';
import { lastNight, openingMontage } from './studies/last-night.ts';
import { missingSkills } from './studies/missing-skills.ts';
import { oneCardGone } from './studies/one-card-gone.ts';
import { sixToFive } from './studies/six-to-five.ts';
import { oneChart, towns } from './studies/towns.ts';
import { trueCounts } from './studies/true-counts.ts';

/** In the order they're reported in. */
export const STUDIES: readonly Study[] = [
  houseEdge,
  houseEdgeOfTheRest,
  oneChart,
  towns,
  counts,
  againstFlat,
  betTables,
  betTablesElsewhere,
  levels,
  montages,
  climb,
  openingMontage,
  lastNight,
  missingSkills,
  trueCounts,
  countFacts,
  goingBroke,
  heat,
  heatElsewhere,
  oneCardGone,
  everyTable,
  countPlays,
  sixToFive,
  heatInFreePlay,
];

export function runStudy(study: Study, crew: Workers, size: Size): Promise<string> {
  return study.run(new Bench(crew, study.seed, size));
}

/** What the command prints for one study. */
export function printed({ name }: Study, result: string): string {
  return `## ${name}\n\n${result}\n`;
}
