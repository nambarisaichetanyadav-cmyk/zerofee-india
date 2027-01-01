import type {
  Connection,
  Crew,
  CrewRequest,
  Destination,
  EventSubmission,
  Message,
  StationView,
  TravelPass,
} from '../../types/hackstation';
import { TicketCard } from './TicketCard';
import { ChooMascot } from './ChooMascot';

interface MyTicketsViewProps {
  currentUser: TravelPass | null;
  destinations: Destination[];
  savedIds: Set<string>;
  registeredIds: Set<string>;
  crews: Crew[];
  requests: CrewRequest[];
  connections: Connection[];
  messages: Message[];
  submissions: EventSubmission[];
  onToggleSave: (id: string) => void;
  onOpenDetail: (d: Destination) => void;
  onNavigate: (view: StationView) => void;
  onOpenAuth: () => void;
}

export function MyTicketsView({
  currentUser,
  destinations,
  savedIds,
  registeredIds,
  crews,
  requests,
  connections,
  messages,
  submissions,
  onToggleSave,
  onOpenDetail,
  onNavigate,
  onOpenAuth,
}: MyTicketsViewProps) {
  const savedDests = destinations.filter((d) => savedIds.has(d.id));
  const registeredDests = destinations.filter((d) => registeredIds.has(d.id));
  const myCrews = currentUser ? crews.filter((c) => c.memberIds.includes(currentUser.id)) : [];
  const pendingOutgoing = currentUser
    ? requests.filter((r) => r.senderId === currentUser.id && r.status === 'pending')
    : [];
  const incomingInvites = currentUser
    ? requests.filter((r) => r.receiverId === currentUser.id && r.kind === 'invite' && r.status === 'pending')
    : [];
  const acceptedConnections = currentUser
    ? connections.filter((c) => c.status === 'accepted' && (c.requesterId === currentUser.id || c.receiverId === currentUser.id))
    : [];
  const recentMessages = currentUser
    ? messages.filter((m) => m.recipientId === currentUser.id || m.senderId === currentUser.id).slice(-5)
    : [];
  const mySubmissions = currentUser
    ? submissions.filter((s) => s.submittedBy === currentUser.id)
    : [];

  return (
    <div className="station-container py-10 space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-[#2f2f2f] pb-5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#8a8a8a]">
            Personal Railway Travel Dashboard
          </p>
          <h1 className="font-display text-[32px] font-bold uppercase text-white sm:text-[40px]">
            My Tickets
          </h1>
        </div>
        {!currentUser && (
          <button type="button" onClick={onOpenAuth} className="rail-btn-primary px-5 py-2.5 text-[12px] uppercase cursor-pointer">
            Issue Travel Pass
          </button>
        )}
      </div>

      {/* KPI Ticket Stub */}
      <div className="grid grid-cols-2 border-2 border-[#2f2f2f] bg-[#141414] sm:grid-cols-3 lg:grid-cols-6 divide-y-2 sm:divide-y-0 sm:divide-x-2 divide-[#262626] text-white">
        {[
          { label: 'Registered', value: registeredDests.length },
          { label: 'Saved', value: savedDests.length },
          { label: 'Active Crews', value: myCrews.length },
          { label: 'Invites', value: incomingInvites.length },
          { label: 'Pending Req', value: pendingOutgoing.length },
          { label: 'Connections', value: acceptedConnections.length },
        ].map((s) => (
          <div key={s.label} className="p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#8a8a8a]">{s.label}</p>
            <p className="mt-1 font-display text-[28px] font-bold leading-none tabular-nums">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Registered */}
      <section>
        <h2 className="font-display text-[20px] font-bold uppercase border-b-2 border-[#2f2f2f] pb-2">
          Registered Hackathons &amp; Events ({registeredDests.length})
        </h2>
        {registeredDests.length === 0 ? (
          <div className="mt-4 border-2 border-[#2f2f2f] bg-[#141414] p-6 text-[13px] text-[#a3a3a3]">
            No booked tickets yet. Open any hackathon and click <strong>Mark Registered</strong> after applying.
          </div>
        ) : (
          <div className="mt-4 flex flex-col gap-3.5">
            {registeredDests.map((d) => (
              <TicketCard key={d.id} destination={d} saved={savedIds.has(d.id)} registered onToggleSave={onToggleSave} onOpenDetail={onOpenDetail} />
            ))}
          </div>
        )}
      </section>

      {/* Saved */}
      <section>
        <h2 className="font-display text-[20px] font-bold uppercase border-b-2 border-[#2f2f2f] pb-2">
          Saved Destinations ({savedDests.length})
        </h2>
        {savedDests.length === 0 ? (
          <div className="mt-4 rounded-xl border border-[#2a2a2a] bg-[#141414] p-6 flex flex-wrap items-center justify-between gap-4 text-white">
            <div className="flex items-center gap-3.5">
              <ChooMascot size={56} mood="ticket" className="hs-bob" />
              <p className="text-[13px] text-[#a3a3a3]">Bookmark hackathons or events and Choo will keep your tickets punched and ready.</p>
            </div>
            <button type="button" onClick={() => onNavigate('hackathons')} className="rail-btn-primary px-4 py-2 text-[12px] uppercase cursor-pointer">
              Explore
            </button>
          </div>
        ) : (
          <div className="mt-4 flex flex-col gap-3.5">
            {savedDests.map((d) => (
              <TicketCard key={d.id} destination={d} saved registered={registeredIds.has(d.id)} onToggleSave={onToggleSave} onOpenDetail={onOpenDetail} />
            ))}
          </div>
        )}
      </section>

      {/* Active Crews & Messages & Submissions */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="border-2 border-[#2f2f2f] bg-[#141414] p-4 text-white">
          <h3 className="font-display text-[14px] font-bold uppercase border-b-2 border-[#2f2f2f] pb-2">
            Active Crews ({myCrews.length})
          </h3>
          {myCrews.length === 0 ? (
            <p className="mt-3 text-[12px] text-[#a3a3a3]">No active crews yet.</p>
          ) : (
            <ul className="mt-2 divide-y divide-[#242424] text-[13px]">
              {myCrews.map((c) => (
                <li key={c.id} className="flex items-center justify-between py-2">
                  <span className="font-bold">{c.name}</span>
                  <span className="tabular-nums text-[11px]">{c.memberIds.length}/{c.maxSize}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="border-2 border-[#2f2f2f] bg-[#141414] p-4 text-white">
          <h3 className="font-display text-[14px] font-bold uppercase border-b-2 border-[#2f2f2f] pb-2">
            Recent Messages ({recentMessages.length})
          </h3>
          {recentMessages.length === 0 ? (
            <p className="mt-3 text-[12px] text-[#a3a3a3]">Inbox is quiet.</p>
          ) : (
            <ul className="mt-2 divide-y divide-[#242424] text-[12px]">
              {recentMessages.map((m) => (
                <li key={m.id} className="truncate py-2">{m.body}</li>
              ))}
            </ul>
          )}
        </div>

        <div className="border-2 border-[#2f2f2f] bg-[#141414] p-4 text-white">
          <h3 className="font-display text-[14px] font-bold uppercase border-b-2 border-[#2f2f2f] pb-2">
            My Event Submissions ({mySubmissions.length})
          </h3>
          {mySubmissions.length === 0 ? (
            <p className="mt-3 text-[12px] text-[#a3a3a3]">No organizer submissions yet.</p>
          ) : (
            <ul className="mt-2 divide-y divide-[#242424] text-[12px]">
              {mySubmissions.map((s) => (
                <li key={s.id} className="flex items-center justify-between py-2">
                  <span className="truncate font-semibold">{s.title}</span>
                  <span className="bg-[#FFD400] px-1.5 py-0.5 text-[10px] font-bold uppercase">{s.status}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
