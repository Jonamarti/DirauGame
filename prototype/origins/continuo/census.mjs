import { availableWorkers, INITIAL_POPULATION } from './development.mjs';
import { workOccupants, awayPorters } from './demography.mjs';

export function census(game, camp) {
  const traveling = awayPorters(game, camp);
  const present = (camp.population ?? INITIAL_POPULATION) - traveling;
  const children = camp.children?.length ?? 0;
  const builders = camp.construction ? camp.construction.people ?? 1 : 0;
  const researchers = game.study?.campId === camp.id ? game.study.people ?? 1 : 0;
  const militia = camp.watch ?? 0;
  let absent = traveling;
  let incapacitated = 0;

  for (const mission of game.missions ?? []) {
    if (mission.from !== camp.id || (mission.kind === 'foundation' && mission.stage !== 'return')) continue;
    // Mission headcounts already exclude the dead. Wounds are tracked only away from camp.
    const wounded = mission.battle?.wounded ?? 0;
    absent += mission.people - wounded;
    incapacitated += wounded;
  }

  return {
    residents: present + absent + incapacitated,
    present, children, absent, incapacitated,
    available: availableWorkers(game, camp),
    occupied: workOccupants(game, camp) - traveling,
    builders, researchers, militia,
  };
}
