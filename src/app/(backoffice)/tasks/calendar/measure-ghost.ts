import { getClientRect, type MeasuringConfiguration } from "@dnd-kit/core";

/**
 * Where the dragged block (`DragOverlay`) is, without the distance it was dragged.
 *
 * dnd-kit measures it once, with the CSS transform it has at that moment, and adds the dragged
 * distance to the result. When the block appears after the mouse already moved on, that distance
 * counts twice and the drop lands a quarter or more too far (#391). `node` is the block; its
 * parent is the wrapper of dnd-kit that carries the transform.
 */
function measureGhost(node: HTMLElement) {
  const { width, height } = getClientRect(node);
  const { top, left } = getClientRect(node.parentElement!, { ignoreTransform: true });
  return { top, left, width, height, bottom: top + height, right: left + width };
}

export const MEASURING: MeasuringConfiguration = { dragOverlay: { measure: measureGhost } };
