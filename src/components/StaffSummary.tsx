import { Camera, Headphones, Mic } from 'lucide-react';
import { STAFF_ROLES, staffMembers } from '../utils/staffRoles';
import type { Member, StaffAssignments, StaffRole } from '../types';

const ROLE_ICONS = { sound: Headphones, camera: Camera, mc: Mic } as const;

export function StaffRoleIcon({ role, size = 14 }: { role: StaffRole; size?: number }) {
    const Icon = ROLE_ICONS[role];
    return <Icon size={size} aria-hidden="true" style={{ flexShrink: 0 }} />;
}

interface StaffSummaryProps {
    staff: StaffAssignments | undefined;
    members: Member[];
}

/** カードに表示する役割の担当者一覧（担当者がいる役割だけ表示） */
export function StaffSummary({ staff, members }: StaffSummaryProps) {
    const rows = STAFF_ROLES.map(({ role, label }) => ({
        role,
        label,
        names: staffMembers(staff, role)
            .map((id) => members.find((m) => m.id === id)?.name)
            .filter((name): name is string => !!name),
    })).filter((row) => row.names.length > 0);

    if (rows.length === 0) return null;

    return (
        <div className="perf-card-staff">
            {rows.map(({ role, label, names }) => (
                <div key={role} className="perf-card-staff-row">
                    <StaffRoleIcon role={role} />
                    <span className="perf-card-staff-label">{label}</span>
                    <span>{names.join(', ')}</span>
                </div>
            ))}
        </div>
    );
}
