import { useState } from 'react';
import { Check, X, MessageSquare, Send } from 'lucide-react';
import type { Connection, Crew, Message, TravelPass } from '../../types/hackstation';

interface CommunityViewProps {
  currentUser: TravelPass | null;
  profiles: TravelPass[];
  crews: Crew[];
  connections: Connection[];
  messages: Message[];
  onOpenProfile: (p: TravelPass) => void;
  onConnect: (userId: string) => void;
  onRespondConnection: (connectionId: string, status: 'accepted' | 'declined') => void;
  onSendCrewMessage: (crewId: string, body: string) => void;
  onOpenAuth: () => void;
}

export function CommunityView({
  currentUser,
  profiles,
  crews,
  connections,
  messages,
  onOpenProfile,
  onConnect,
  onRespondConnection,
  onSendCrewMessage,
  onOpenAuth,
}: CommunityViewProps) {
  const [selectedCrew, setSelectedCrew] = useState<string>('');
  const [draft, setDraft] = useState('');

  const myCrews = currentUser ? crews.filter((c) => c.memberIds.includes(currentUser.id)) : [];
  const activeCrewId = selectedCrew || myCrews[0]?.id || '';
  const crewMessages = messages.filter((m) => m.crewId === activeCrewId);
  const pendingConnections = currentUser
    ? connections.filter((c) => c.receiverId === currentUser.id && c.status === 'pending')
    : [];

  return (
    <div className="station-container py-10 space-y-10">
      <div className="border-b-2 border-[#2f2f2f] pb-5">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#8a8a8a]">Station Concourse</p>
        <h1 className="font-display text-[32px] font-bold uppercase text-white sm:text-[40px]">Community</h1>
      </div>

      {/* Pending Connection Requests */}
      {pendingConnections.length > 0 && (
        <section>
          <h2 className="font-display text-[18px] font-bold uppercase border-b-2 border-[#2f2f2f] pb-2">
            Connection Requests ({pendingConnections.length})
          </h2>
          <div className="mt-3 space-y-2">
            {pendingConnections.map((conn) => {
              const sender = profiles.find((p) => p.id === conn.requesterId);
              return (
                <div key={conn.id} className="flex items-center justify-between gap-3 border-2 border-[#2f2f2f] bg-[#141414] p-4 text-white">
                  <span className="font-display font-bold">{sender?.name || 'Builder'}</span>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => onRespondConnection(conn.id, 'accepted')} className="inline-flex h-8 items-center gap-1 border-2 border-[#2f2f2f] bg-[#FFD400] text-[#0a0a0a] px-3 text-[11px] font-bold uppercase text-[#0a0a0a] cursor-pointer">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" /> Accept
                    </button>
                    <button type="button" onClick={() => onRespondConnection(conn.id, 'declined')} className="inline-flex h-8 items-center gap-1 border-2 border-[#2f2f2f] bg-[#2a2a2a] px-3 text-[11px] font-bold uppercase text-white cursor-pointer">
                      <X className="h-3.5 w-3.5" aria-hidden="true" /> Decline
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Crew Discussions */}
      <section>
        <h2 className="font-display text-[18px] font-bold uppercase border-b-2 border-[#2f2f2f] pb-2">
          Crew Discussions
        </h2>
        {!currentUser ? (
          <div className="mt-3 border-2 border-[#2f2f2f] bg-[#141414] p-6 flex items-center justify-between gap-4 text-white">
            <p className="text-[13px] text-[#a3a3a3]">Sign in to participate in your crews&apos; private discussion channels.</p>
            <button type="button" onClick={onOpenAuth} className="rail-btn-primary px-4 py-2 text-[12px] uppercase cursor-pointer">Sign In</button>
          </div>
        ) : myCrews.length === 0 ? (
          <div className="mt-3 border-2 border-[#2f2f2f] bg-[#141414] p-6 text-[13px] text-[#a3a3a3]">
            Join or create a crew in Find Your Crew to unlock its private discussion channel.
          </div>
        ) : (
          <div className="mt-3 border-2 border-[#2f2f2f] bg-[#141414] text-white">
            <div className="flex flex-wrap gap-1 border-b-2 border-[#2f2f2f] bg-[#1c1c1c] p-2">
              {myCrews.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedCrew(c.id)}
                  className={`px-3 py-1.5 font-display text-[11px] font-bold uppercase cursor-pointer ${
                    activeCrewId === c.id ? 'bg-[#FFD400] text-[#0a0a0a]' : 'text-white hover:text-[#FFD400]'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
            <div className="max-h-64 overflow-y-auto p-4 space-y-2 thin-scroll">
              {crewMessages.length === 0 ? (
                <p className="text-[12px] text-[#8a8a8a]">No messages yet — say hello to your crew.</p>
              ) : (
                crewMessages.map((m) => {
                  const sender = profiles.find((p) => p.id === m.senderId);
                  return (
                    <div key={m.id} className="border-l-4 border-[#FFD400] bg-[#0a0a0a] px-3 py-2 text-[13px]">
                      <p className="text-[11px] font-bold uppercase text-[#a3a3a3]">{sender?.name || 'Builder'}</p>
                      <p>{m.body}</p>
                    </div>
                  );
                })
              )}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!draft.trim() || !activeCrewId) return;
                onSendCrewMessage(activeCrewId, draft.trim());
                setDraft('');
              }}
              className="flex border-t-2 border-[#2f2f2f]"
            >
              <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Message your crew…" className="h-11 flex-1 px-3 text-[13px] focus:outline-none" />
              <button type="submit" className="rail-btn-primary inline-flex items-center gap-1.5 px-5 text-[12px] uppercase cursor-pointer">
                <Send className="h-3.5 w-3.5" aria-hidden="true" /> Send
              </button>
            </form>
          </div>
        )}
      </section>

      {/* Participant Directory */}
      <section>
        <h2 className="font-display text-[18px] font-bold uppercase border-b-2 border-[#2f2f2f] pb-2">
          Participant Directory ({profiles.length})
        </h2>
        {profiles.length === 0 ? (
          <div className="mt-3 border-2 border-[#2f2f2f] bg-[#141414] p-8 text-center text-[13px] text-[#a3a3a3]">
            No Travel Passes issued yet. Real participants appear here as they sign up.
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {profiles.map((p) => (
              <div key={p.id} className="border-2 border-[#2f2f2f] bg-[#141414] p-4 text-white">
                <p className="font-display text-[16px] font-bold">{p.name}</p>
                <p className="text-[12px] text-[#a3a3a3]">{p.college || p.location || p.experienceLevel}</p>
                <div className="mt-3 flex gap-2">
                  <button type="button" onClick={() => onOpenProfile(p)} className="rail-btn-ghost flex-1 py-1.5 text-[11px] uppercase cursor-pointer">View Pass</button>
                  {currentUser && currentUser.id !== p.id && (
                    <button type="button" onClick={() => onConnect(p.id)} className="rail-btn-primary inline-flex flex-1 items-center justify-center gap-1 py-1.5 text-[11px] uppercase cursor-pointer">
                      <MessageSquare className="h-3 w-3" aria-hidden="true" /> Connect
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
