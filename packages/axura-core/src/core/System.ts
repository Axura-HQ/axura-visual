import { SignalBus } from '../events/SignalBus';

export interface ISystem {
    init?(): void;
    update?(delta: number, time: number): void;
    resize?(width: number, height: number): void;
    destroy?(): void;
}

export abstract class BaseSystem implements ISystem {
    protected bus: SignalBus;

    constructor(bus: SignalBus) {
        this.bus = bus;
    }

    init(): void {}
    update(_delta: number, _time: number): void {}
    resize(_width: number, _height: number): void {}
    destroy(): void {}
}
