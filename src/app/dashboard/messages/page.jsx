"use client";

import { authClient } from "@/lib/auth-client";
import ChatBox from "@/components/chat/ChatBox";

export default function StudentMessagesPage() {
  const { data: session, isPending } = authClient.useSession();
  if (isPending) return <div className="p-6 text-slate-400">Loading chat...</div>;
  if (!session?.user) return null;

  return (
    <div className="p-6 space-y-4">
      <h1 className="text-2xl font-bold text-white">Messages</h1>
      <ChatBox currentUser={session.user} />
    </div>
  );
}