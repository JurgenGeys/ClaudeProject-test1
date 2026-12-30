import { KeyboardSensor, MouseSensor, type SensorProps } from "@dnd-kit/core";
import { flushSync } from "react-dom";

/**
 * The sensors of dnd-kit with every move rendered before the next event is handled.
 *
 * dnd-kit reads the place of a drop from the last render. A move only plans a render, so a mouse
 * button or key that is released before it ran drops the block where it was some moves ago (#391):
 * on a busy or slow computer, or in Safari, at another hour than the pointer is on.
 */
function renderEachMove<Options extends object>(props: SensorProps<Options>): SensorProps<Options> {
  return { ...props, onMove: (coordinates) => flushSync(() => props.onMove(coordinates)) };
}

export class FlushedMouseSensor extends MouseSensor {
  constructor(props: ConstructorParameters<typeof MouseSensor>[0]) {
    super(renderEachMove(props));
  }
}

export class FlushedKeyboardSensor extends KeyboardSensor {
  constructor(props: ConstructorParameters<typeof KeyboardSensor>[0]) {
    super(renderEachMove(props));
  }
}
