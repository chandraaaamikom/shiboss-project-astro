import type { ItemModifier, MenuItem, MenuOptionGroup, SelectedOption } from '../types';

export type OptionSelectionState = Record<string, string[]>;

/**
 * True only when the database `option_groups` actually offer at least one
 * selectable option. Items whose option_groups are empty (or contain only
 * empty groups) are added straight to the cart without the customize modal.
 */
export function hasCustomization(item: Pick<MenuItem, 'optionGroups'>): boolean {
  return (item.optionGroups ?? []).some((group) => group.options.length > 0);
}

export function defaultOptionSelection(item: MenuItem): OptionSelectionState {
  const state: OptionSelectionState = {};
  for (const group of item.optionGroups ?? []) {
    if (group.selection === 'single' && group.required && group.options.length > 0) {
      state[group.id] = [group.options[0].id];
    } else {
      state[group.id] = [];
    }
  }
  return state;
}

export function toggleOption(
  group: MenuOptionGroup,
  state: OptionSelectionState,
  optionId: string,
): OptionSelectionState {
  if (group.selection === 'single') {
    return { ...state, [group.id]: [optionId] };
  }
  const current = state[group.id] ?? [];
  return {
    ...state,
    [group.id]: current.includes(optionId)
      ? current.filter((id) => id !== optionId)
      : [...current, optionId],
  };
}

export function isOptionStateValid(item: MenuItem, state: OptionSelectionState): boolean {
  return (item.optionGroups ?? []).every(
    (group) => !group.required || (state[group.id]?.length ?? 0) > 0,
  );
}

export function optionStatePrice(item: MenuItem, state: OptionSelectionState): number {
  let total = item.price;
  for (const group of item.optionGroups ?? []) {
    for (const optionId of state[group.id] ?? []) {
      const option = group.options.find((candidate) => candidate.id === optionId);
      if (option) total += option.priceDelta;
    }
  }
  return total;
}

export function buildModifier(item: MenuItem, state: OptionSelectionState): ItemModifier {
  const selections: SelectedOption[] = [];
  for (const group of item.optionGroups ?? []) {
    for (const optionId of state[group.id] ?? []) {
      const option = group.options.find((candidate) => candidate.id === optionId);
      if (!option) continue;
      selections.push({
        groupId: group.id,
        groupName: group.name,
        optionId: option.id,
        optionName: option.name,
        priceDelta: option.priceDelta,
      });
    }
  }
  return { selections };
}

export function modifierKey(modifier?: ItemModifier): string {
  if (!modifier || modifier.selections.length === 0) return 'default';
  return modifier.selections
    .map((selection) => `${selection.groupId}:${selection.optionId}`)
    .sort()
    .join('|');
}

export function modifierLabels(modifier?: ItemModifier): string[] {
  return (modifier?.selections ?? []).map((selection) => selection.optionName);
}

export function modifierSummary(modifier?: ItemModifier): string {
  return modifierLabels(modifier).join(', ');
}

export function modifierPriceDelta(modifier?: ItemModifier): number {
  return (modifier?.selections ?? []).reduce((total, selection) => total + selection.priceDelta, 0);
}
