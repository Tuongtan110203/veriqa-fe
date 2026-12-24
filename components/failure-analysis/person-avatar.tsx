import { Avatar } from "@/components/shared/primitives";
import type { WorkspaceMember } from "@/lib/api/workspaces.api";

/** A teammate with the photo or colour they chose; initials once they have left the workspace. */
export function PersonAvatar({ id, name, members }: { id: string; name: string; members: WorkspaceMember[] }) {
  const member = members.find((m) => m.userId === id);
  return <Avatar name={name} src={member?.avatarUrl} color={member?.color} size={18} className="ring-0" />;
}
