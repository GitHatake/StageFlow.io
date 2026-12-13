// StageFlow - Type Definitions

export interface Member {
  id: string;
  name: string;
}

// How a team's piece starts (display only; not used by auto-sort)
// 'otosaki' = 音先 (music starts first), 'itatsuki' = 板付 (dancers are in position before the music)
export type EntryStyle = 'otosaki' | 'itatsuki';

// Backstage roles needed for each team's performance (each can have several members)
export type StaffRole = 'sound' | 'camera' | 'mc';
export type StaffAssignments = Partial<Record<StaffRole, string[]>>; // role -> member IDs

export interface Performance {
  id: string;
  type: 'team' | 'break';
  title: string;
  durationSec: number; // length in seconds (default: 300). Older data used `duration` in minutes
  memberIds: string[]; // empty for breaks (unless explicitly assigned)
  order: number;
  preferredBlock: string; // 'A', 'B', 'C', ... or '' for unspecified
  entryStyle?: EntryStyle; // teams only; undefined = 未設定 (also for data saved before this field existed)
  staff?: StaffAssignments; // teams only; members doing 音響 / カメラ / MC for this performance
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

// A member has a role on a performance right before / right after / during their own performance
// (shown on the performance with the role)
export interface StaffWarning {
  kind: 'staff';
  performanceId: string;
  memberId: string;
  memberName: string;
  role: StaffRole;
  timing: 'before' | 'after' | 'same'; // role is right before their own performance / right after it / during it
  ownPerformanceId: string;
}

export type Warning = ConsecutiveWarning | StaffWarning;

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
export interface MemberScheduleEntry {
  performanceId: string;
  performanceTitle: string;
  startSec: number;
  endSec: number;
  kind: 'perform' | StaffRole; // performing on stage, or doing a backstage role
  warnings: Warning[]; // warnings about this member for this entry
}

export interface MemberTimeline {
  memberId: string;
  memberName: string;
  entries: MemberScheduleEntry[]; // in timetable order
  totalAppearances: number;
  totalRoles: number;
}
