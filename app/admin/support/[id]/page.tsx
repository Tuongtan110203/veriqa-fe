"use client";

import { useParams } from "next/navigation";
import { SupportConversation } from "@/components/admin/support-conversation";

export default function AdminSupportConversation() {
  const { id } = useParams<{ id: string }>();
  return <SupportConversation id={id} />;
}
