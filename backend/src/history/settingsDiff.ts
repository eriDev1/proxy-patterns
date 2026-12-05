import { SettingsChange } from './HistoryRecords';

type SettingsSnapshot = Record<string, string | number | null>;

export function settingsDiff(source: string, before: SettingsSnapshot, after: SettingsSnapshot): SettingsChange[] {
  return Object.keys(after)
    .filter((field) => before[field] !== after[field])
    .map((field) => ({ source, field, oldValue: String(before[field]), newValue: String(after[field]) }));
}
