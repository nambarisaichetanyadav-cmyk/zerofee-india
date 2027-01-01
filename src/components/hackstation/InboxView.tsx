import { useEffect, useMemo, useState } from 'react';
import { Lock, Send } from 'lucide-react';
import { canMessageUser } from '../../lib/hackstationStore';
import type { Connection, Crew, Message, TravelPass } from '../../types/hackstation';

interface InboxViewProps {
  currentUser: TravelPass | null;
  profiles: TravelPass[];
  connections: Connection[];
  crews: Crew[];
  messages: Message[];
  initialRecipientId?: string | null;
  onSendDM: (recipientId: string, body: string) => void;
  onOpenAuth: () => void;
}

export function InboxView({
  currentUser,
  profiles,
  connections,
  crews,
  messages,
  initialRecipientId,
  onSendDM,
  onOpenAuth,
}: InboxViewProps) {
  const allowedContacts = useMemo(() => {
    if (!currentUser) return [];
    return profiles.filter(
      (p) => p.id !== currentUser.id && canMessageUser(currentUser.id, p.id, connections, crews)
    );
  }, [currentUser, profiles, connections, crews]);

  const [selectedId, setSelectedId] = useState<string>(initialRecipientId || '');

  useEffect(() => {
    if (initialRecipientId) setSelectedId(initialRecipientId);
  }, [initialRecipientId]);
  const activeId = selectedId || allowedContacts[0]?.id || '';
  const [draft, setDraft] = useState('');

  if (!currentUser) {
    return (
      <div className="station-container py-16 text-center">
        <div className="mx-auto max-w-md border-2 border-[#2f2f2f] bg-[#141414] p-8 text-white">
          <Lock className="mx-auto h-6 w-6" aria-hidden="true" />
          <h1 className="mt-3 font-display text-[22px] font-bold uppercase">Private Inbox</h1>
          <p className="mt-2 text-[13px] text-[#a3a3a3]">
            Sign in with your Travel Pass to view private messages. Messaging is restricted to accepted connections and shared crews.
          </p>
          <button type="button" onClick={onOpenAuth} className="rail-btn-primary mt-5 px-5 py-2.5 text-[12px] uppercase cursor-pointer">
            Sign In
          </button>
        </div>
      </div>
    );
  }

  const thread = messages.filter(
    (m) =>
      m.crewId === null &&
      ((m.senderId === currentUser.id && m.recipientId === activeId) ||
        (m.senderId === activeId && m.recipientId === currentUser.id))
  );

  return (
    <div className="station-container py-10">
      <div className="border-b-2 border-[#2f2f2f] pb-5">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#8a8a8a]">
          Encrypted &amp; Permission-Gated Messaging
        </p>
        <h1 className="font-display text-[32px] font-bold uppercase text-white">Inbox</h1>
      </div>

      {allowedContacts.length === 0 ? (
        <div className="mt-6 border-2 border-[#2f2f2f] bg-[#141414] p-10 text-center">
          <Lock className="mx-auto h-6 w-6 text-[#8a8a8a]" aria-hidden="true" />
          <p className="mt-2 font-display text-[16px] font-bold uppercase">No permitted contacts yet</p>
          <p className="mt-1 text-[13px] text-[#a3a3a3]">
            Connect with a builder or join the same crew first — private messaging unlocks automatically per privacy rules.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 border-2 border-[#2f2f2f] bg-[#141414] md:grid-cols-12 text-white">
          <aside className="border-b-2 border-[#2f2f2f] md:col-span-4 md:border-b-0 md:border-r-2">
            {allowedContacts.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedId(p.id)}
                className={`block w-full border-b border-[#e5decb] px-4 py-3 text-left cursor-pointer ${
                  activeId === p.id ? 'bg-[#FFD400] text-[#0a0a0a]' : 'hover:bg-[#0a0a0a]'
                }`}
              >
                <p className="font-display font-bold">{p.name}</p>
                <p className="text-[11px] text-[#a3a3a3]">{p.college || p.location}</p>
              </button>
            ))}
          </aside>

          <div className="flex min-h-[340px] flex-col md:col-span-8">
            <div className="flex-1 overflow-y-auto p-4 space-y-2 thin-scroll">
              {thread.length === 0 ? (
                <p className="text-[13px] text-[#8a8a8a]">Start the conversation.</p>
              ) : (
                thread.map((m) => (
                  <div
                    key={m.id}
                    className={`max-w-[80%] border-2 border-[#2f2f2f] px-3 py-2 text-[13px] ${
                      m.senderId === currentUser.id
                        ? 'ml-auto bg-[#1c1c1c] text-white'
                        : 'bg-[#0a0a0a] text-white'
                    }`}
                  >
                    {m.body}
                  </div>
                ))
              )}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!draft.trim() || !activeId) return;
                onSendDM(activeId, draft.trim());
                setDraft('');
              }}
              className="flex border-t-2 border-[#2f2f2f]"
            >
              <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Write a private message…" className="h-11 flex-1 px-3 text-[13px] focus:outline-none" />
              <button type="submit" className="rail-btn-primary inline-flex items-center gap-1.5 px-5 text-[12px] uppercase cursor-pointer">
                <Send className="h-3.5 w-3.5" aria-hidden="true" /> Send
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
