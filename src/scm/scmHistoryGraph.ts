/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Adapted from src/vs/workbench/contrib/scm/browser/scmHistory.ts in microsoft/vscode.
 *  Licensed under the MIT License. See the upstream LICENSE.txt and project NOTICE.
 *--------------------------------------------------------------------------------------------*/

export const historyItemRefColor = 'var(--scmGraph-historyItemRefColor, var(--link-text-color, #3794ff))';
export const historyItemRemoteRefColor = 'var(--scmGraph-historyItemRemoteRefColor, #b180d7)';

export const SWIMLANE_HEIGHT = 22;
export const SWIMLANE_WIDTH = 11;
const SWIMLANE_CURVE_RADIUS = 5;
const CIRCLE_RADIUS = 4;
const CIRCLE_STROKE_WIDTH = 2;

const colorRegistry = [
  'var(--scmGraph-foreground1, #FFB000)',
  'var(--scmGraph-foreground2, #DC267F)',
  'var(--scmGraph-foreground3, #994F00)',
  'var(--scmGraph-foreground4, #40B0A6)',
  'var(--scmGraph-foreground5, #B66DFF)'
];

export interface SCMHistoryGraphReference {
  readonly id: string;
  readonly name: string;
}

export interface SCMHistoryGraphItem {
  readonly id: string;
  readonly parentIds: readonly string[];
  readonly references: readonly SCMHistoryGraphReference[];
}

export interface SCMHistoryGraphNode {
  readonly id: string;
  readonly color: string;
}

export interface SCMHistoryGraphItemViewModel {
  readonly historyItem: SCMHistoryGraphItem;
  readonly inputSwimlanes: SCMHistoryGraphNode[];
  readonly outputSwimlanes: SCMHistoryGraphNode[];
  readonly kind: 'HEAD' | 'node';
}

export interface SCMHistoryGraphRef {
  readonly id: string;
  readonly revision: string;
}

function getLabelColorIdentifier(
  historyItem: SCMHistoryGraphItem,
  colorMap: ReadonlyMap<string, string | undefined>
): string | undefined {
  for (const ref of historyItem.references) {
    const colorIdentifier = colorMap.get(ref.id);
    if (colorIdentifier !== undefined) {
      return colorIdentifier;
    }
  }

  return undefined;
}

function createPath(color: string, strokeWidth = 1): SVGPathElement {
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke-width', `${strokeWidth}px`);
  path.setAttribute('stroke-linecap', 'round');
  path.style.stroke = color;
  return path;
}

function drawCircle(index: number, radius: number, strokeWidth: number, color?: string): SVGCircleElement {
  const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  circle.setAttribute('cx', `${SWIMLANE_WIDTH * (index + 1)}`);
  circle.setAttribute('cy', `${SWIMLANE_WIDTH}`);
  circle.setAttribute('r', `${radius}`);
  circle.style.strokeWidth = `${strokeWidth}px`;
  if (color) {
    circle.style.fill = color;
  }
  return circle;
}

function drawVerticalLine(x: number, y1: number, y2: number, color: string, strokeWidth = 1): SVGPathElement {
  const path = createPath(color, strokeWidth);
  path.setAttribute('d', `M ${x} ${y1} V ${y2}`);
  return path;
}

function findLastIndex(nodes: readonly SCMHistoryGraphNode[], id: string): number {
  for (let index = nodes.length - 1; index >= 0; index--) {
    if (nodes[index].id === id) {
      return index;
    }
  }
  return -1;
}

export function renderSCMHistoryItemGraph(historyItemViewModel: SCMHistoryGraphItemViewModel): SVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.classList.add('graph');

  const { historyItem, inputSwimlanes, outputSwimlanes } = historyItemViewModel;
  const inputIndex = inputSwimlanes.findIndex(node => node.id === historyItem.id);
  const circleIndex = inputIndex !== -1 ? inputIndex : inputSwimlanes.length;
  const circleColor = circleIndex < outputSwimlanes.length ? outputSwimlanes[circleIndex].color :
    circleIndex < inputSwimlanes.length ? inputSwimlanes[circleIndex].color : historyItemRefColor;

  let outputSwimlaneIndex = 0;
  for (let index = 0; index < inputSwimlanes.length; index++) {
    const color = inputSwimlanes[index].color;

    if (inputSwimlanes[index].id === historyItem.id) {
      if (index !== circleIndex) {
        const path = createPath(color);
        path.setAttribute('d', [
          `M ${SWIMLANE_WIDTH * (index + 1)} 0`,
          `A ${SWIMLANE_WIDTH} ${SWIMLANE_WIDTH} 0 0 1 ${SWIMLANE_WIDTH * index} ${SWIMLANE_WIDTH}`,
          `H ${SWIMLANE_WIDTH * (circleIndex + 1)}`
        ].join(' '));
        svg.append(path);
      } else {
        outputSwimlaneIndex++;
      }
    } else if (
      outputSwimlaneIndex < outputSwimlanes.length &&
      inputSwimlanes[index].id === outputSwimlanes[outputSwimlaneIndex].id
    ) {
      if (index === outputSwimlaneIndex) {
        svg.append(drawVerticalLine(SWIMLANE_WIDTH * (index + 1), 0, SWIMLANE_HEIGHT, color));
      } else {
        const path = createPath(color);
        path.setAttribute('d', [
          `M ${SWIMLANE_WIDTH * (index + 1)} 0`,
          'V 6',
          `A ${SWIMLANE_CURVE_RADIUS} ${SWIMLANE_CURVE_RADIUS} 0 0 1 ${(SWIMLANE_WIDTH * (index + 1)) - SWIMLANE_CURVE_RADIUS} ${SWIMLANE_HEIGHT / 2}`,
          `H ${(SWIMLANE_WIDTH * (outputSwimlaneIndex + 1)) + SWIMLANE_CURVE_RADIUS}`,
          `A ${SWIMLANE_CURVE_RADIUS} ${SWIMLANE_CURVE_RADIUS} 0 0 0 ${SWIMLANE_WIDTH * (outputSwimlaneIndex + 1)} ${(SWIMLANE_HEIGHT / 2) + SWIMLANE_CURVE_RADIUS}`,
          `V ${SWIMLANE_HEIGHT}`
        ].join(' '));
        svg.append(path);
      }
      outputSwimlaneIndex++;
    }
  }

  for (let index = 1; index < historyItem.parentIds.length; index++) {
    const parentOutputIndex = findLastIndex(outputSwimlanes, historyItem.parentIds[index]);
    if (parentOutputIndex === -1) {
      continue;
    }

    const path = createPath(outputSwimlanes[parentOutputIndex].color);
    path.setAttribute('d', [
      `M ${SWIMLANE_WIDTH * parentOutputIndex} ${SWIMLANE_HEIGHT / 2}`,
      `A ${SWIMLANE_WIDTH} ${SWIMLANE_WIDTH} 0 0 1 ${SWIMLANE_WIDTH * (parentOutputIndex + 1)} ${SWIMLANE_HEIGHT}`,
      `M ${SWIMLANE_WIDTH * parentOutputIndex} ${SWIMLANE_HEIGHT / 2}`,
      `H ${SWIMLANE_WIDTH * (circleIndex + 1)}`
    ].join(' '));
    svg.append(path);
  }

  if (inputIndex !== -1) {
    svg.append(drawVerticalLine(
      SWIMLANE_WIDTH * (circleIndex + 1),
      0,
      SWIMLANE_HEIGHT / 2,
      inputSwimlanes[inputIndex].color
    ));
  }

  if (historyItem.parentIds.length > 0) {
    svg.append(drawVerticalLine(
      SWIMLANE_WIDTH * (circleIndex + 1),
      SWIMLANE_HEIGHT / 2,
      SWIMLANE_HEIGHT,
      circleColor
    ));
  }

  if (historyItemViewModel.kind === 'HEAD') {
    svg.append(drawCircle(circleIndex, CIRCLE_RADIUS + 3, CIRCLE_STROKE_WIDTH, circleColor));
    svg.append(drawCircle(circleIndex, CIRCLE_STROKE_WIDTH, CIRCLE_RADIUS));
  } else if (historyItem.parentIds.length > 1) {
    svg.append(drawCircle(circleIndex, CIRCLE_RADIUS + 2, CIRCLE_STROKE_WIDTH, circleColor));
    svg.append(drawCircle(circleIndex, CIRCLE_RADIUS - 1, CIRCLE_STROKE_WIDTH, circleColor));
  } else {
    svg.append(drawCircle(circleIndex, CIRCLE_RADIUS + 1, CIRCLE_STROKE_WIDTH, circleColor));
  }

  svg.style.height = `${SWIMLANE_HEIGHT}px`;
  svg.style.width = `${SWIMLANE_WIDTH * (Math.max(inputSwimlanes.length, outputSwimlanes.length, 1) + 1)}px`;
  return svg;
}

export function toSCMHistoryItemViewModelArray(
  historyItems: readonly SCMHistoryGraphItem[],
  colorMap: ReadonlyMap<string, string | undefined>,
  currentHistoryItemRef?: SCMHistoryGraphRef
): SCMHistoryGraphItemViewModel[] {
  let colorIndex = -1;
  const viewModels: SCMHistoryGraphItemViewModel[] = [];

  for (const historyItem of historyItems) {
    const kind = historyItem.id === currentHistoryItemRef?.revision ? 'HEAD' : 'node';
    const inputSwimlanes = (viewModels.at(-1)?.outputSwimlanes ?? []).map(node => ({ ...node }));
    const outputSwimlanes: SCMHistoryGraphNode[] = [];
    let firstParentAdded = false;

    if (historyItem.parentIds.length > 0) {
      for (const node of inputSwimlanes) {
        if (node.id === historyItem.id) {
          if (!firstParentAdded) {
            outputSwimlanes.push({
              id: historyItem.parentIds[0],
              color: getLabelColorIdentifier(historyItem, colorMap) ?? node.color
            });
            firstParentAdded = true;
          }
        } else {
          outputSwimlanes.push({ ...node });
        }
      }
    }

    for (let index = firstParentAdded ? 1 : 0; index < historyItem.parentIds.length; index++) {
      let colorIdentifier: string | undefined;
      if (index === 0) {
        colorIdentifier = getLabelColorIdentifier(historyItem, colorMap);
      } else {
        colorIdentifier = outputSwimlanes.find(node => node.id === historyItem.parentIds[index])?.color;
        if (!colorIdentifier) {
          colorIdentifier = historyItems
            .find(item => item.id === historyItem.parentIds[index])
            ?.references
            .map(ref => colorMap.get(ref.id))
            .find(color => color !== undefined);
        }
      }

      if (!colorIdentifier) {
        colorIndex = (colorIndex + 1) % colorRegistry.length;
        colorIdentifier = colorRegistry[colorIndex];
      }

      outputSwimlanes.push({ id: historyItem.parentIds[index], color: colorIdentifier });
    }

    viewModels.push({
      historyItem,
      kind,
      inputSwimlanes,
      outputSwimlanes
    });
  }

  return viewModels;
}
