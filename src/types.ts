// StageFlow - Type Definitions

export interface Member {
  id: string;
  name: string;
}

// How a team's piece starts (display only; not used by auto-sort)
// 'otosaki' = 音先 (music starts first), 'itatsuki' = 板付 (dancers are in position before the music)
export type EntryStyle = 'otosaki' | 'itatsuki';

export interface Performance {
  id: string;
  type: 'team' | 'break';
  title: string;
  durationSec: number; // length in seconds (default: 300). Older data used `duration` in minutes
  memberIds: string[]; // empty for breaks (unless explicitly assigned)
  order: number;
  preferredBlock: string; // 'A', 'B', 'C', ... or '' for unspecified
  entryStyle?: EntryStyle; // teams only; undefined = 未設定 (also for data saved before this field existed)
}

export interface Block {
  id: string;
  name: string; // 'ブロックA', 'ブロックB', etc.
  order: number;
}

export interface Event {
  id: string;
  name: string;
  members: Member[];
  performances: Performance[];
  blocks: Block[];
  createdAt: number;
  updatedAt: number;
}

// The same member performs in two adjacent team performances (shown on the second one)
export interface ConsecutiveWarning {
  kind: 'consecutive';
  performanceId: string;
  memberId: string;
  memberName: string;
  previousPerformanceId: string;
}

export type Warning = ConsecutiveWarning;

export interface AppState {
  events: Event[];
  currentEventId: string | null;
  isSetupComplete: boolean;
  currentTab: 'teams' | 'timetable' | 'members'; // active tab
}

// Computed types
export interface PerformanceWithTime extends Performance {
  startSec: number; // seconds from the start of the event
  endSec: number;   // seconds from the start of the event
  warnings: Warning[];
}

// Member timeline view
export interface MemberTimeline {
  memberId: string;
  memberName: string;
  appearances: {
    performanceId: string;
    performanceTitle: string;
    startSec: number;
    endSec: number;
    restBeforeSec: number; // rest time before this appearance (seconds)
    isConsecutive: boolean; // performs right after their previous appearance (no break between)
  }[];
  totalAppearances: number;
}
