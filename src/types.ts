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
  duration: number; // minutes (default: 5)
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
  interval: number; // minimum rest time in minutes (5, 10, or 15)
  members: Member[];
  performances: Performance[];
  blocks: Block[];
  createdAt: number;
  updatedAt: number;
}

export interface Warning {
  performanceId: string;
  memberId: string;
  memberName: string;
  gap: number; // actual gap (negative means insufficient)
}

export interface AppState {
  events: Event[];
  currentEventId: string | null;
  isSetupComplete: boolean;
  currentTab: 'teams' | 'timetable' | 'members'; // active tab
}

// Computed types
export interface PerformanceWithTime extends Performance {
  startTime: number; // minutes from start
  endTime: number;   // minutes from start
  warnings: Warning[];
}

// Member timeline view
export interface MemberTimeline {
  memberId: string;
  memberName: string;
  appearances: {
    performanceId: string;
    performanceTitle: string;
    startTime: number;
    endTime: number;
    restBefore: number; // rest time before this appearance
  }[];
  totalAppearances: number;
}
