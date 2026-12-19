import type { Vec2 } from '../types/game';
import type { MissionDef, MissionRuntimeState, ObjectiveDef } from '../types/mission';

export interface MissionStepInput {
  readonly dtSeconds: number;
  readonly playerPos: Vec2;
  readonly interactPressed?: boolean;
  readonly escapedPolice?: boolean;
  readonly minigameCompleted?: boolean;
  readonly enemiesDefeated?: number;
  readonly hijackedVehicleId?: string | null;
}

export class MissionRunner {
  private mission: MissionDef | null = null;
  private state: MissionRuntimeState = {
    missionId: null,
    status: 'idle',
    objectiveIndex: 0,
    elapsedSeconds: 0,
  };

  public start(mission: MissionDef): MissionRuntimeState {
    this.mission = mission;
    this.state = {
      missionId: mission.id,
      status: mission.objectives.length > 0 ? 'active' : 'passed',
      objectiveIndex: 0,
      elapsedSeconds: 0,
    };
    return this.state;
  }

  public getState(): MissionRuntimeState {
    return this.state;
  }

  public getCurrentObjective(): ObjectiveDef | null {
    if (!this.mission || this.state.status !== 'active') return null;
    return this.mission.objectives[this.state.objectiveIndex] ?? null;
  }

  public step(input: MissionStepInput): MissionRuntimeState {
    if (!this.mission || this.state.status !== 'active') return this.state;

    const elapsed = this.state.elapsedSeconds + Math.max(0, input.dtSeconds);
    const obj = this.mission.objectives[this.state.objectiveIndex];
    if (!obj) {
      this.state = { ...this.state, status: 'passed', elapsedSeconds: elapsed };
      return this.state;
    }

    if (obj.timeLimitSeconds !== undefined && elapsed > obj.timeLimitSeconds) {
      this.state = { ...this.state, status: 'failed', elapsedSeconds: elapsed };
      return this.state;
    }

    if (this.isObjectiveSatisfied(obj, input)) {
      const nextIndex = this.state.objectiveIndex + 1;
      const done = nextIndex >= this.mission.objectives.length;
      this.state = {
        ...this.state,
        objectiveIndex: nextIndex,
        status: done ? 'passed' : 'active',
        elapsedSeconds: elapsed,
      };
      return this.state;
    }

    this.state = { ...this.state, elapsedSeconds: elapsed };
    return this.state;
  }

  private isObjectiveSatisfied(obj: ObjectiveDef, input: MissionStepInput): boolean {
    switch (obj.type) {
      case 'goto':
      case 'deliver':
      case 'race': {
        if (!obj.target) return false;
        const radius = obj.radius ?? 8;
        const dist = Math.hypot(input.playerPos.x - obj.target.x, input.playerPos.z - obj.target.z);
        return dist <= radius;
      }
      case 'interact':
        if (!input.interactPressed) return false;
        if (!obj.target) return true;
        return Math.hypot(input.playerPos.x - obj.target.x, input.playerPos.z - obj.target.z) <= (obj.radius ?? 6);
      case 'escape':
        return Boolean(input.escapedPolice);
      case 'minigame':
        return Boolean(input.minigameCompleted);
      case 'defeat':
        return (input.enemiesDefeated ?? 0) >= (obj.count ?? 1);
      case 'hijack':
        return obj.vehicleId
          ? input.hijackedVehicleId === obj.vehicleId
          : Boolean(input.hijackedVehicleId);
    }
  }
}
