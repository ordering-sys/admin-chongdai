import { Suspense } from "react";
import { Card, PageHeader, Loading } from "@/components/ui";
import { requireAdmin } from "@/lib/auth/admin";
import { cn } from "@/lib/format";
import { AddSong } from "@/modules/music/components/AddSong";
import { trackColumns } from "@/modules/music/components/columns";
import { TrackRow } from "@/modules/music/components/TrackRow";
import { listTracks } from "@/modules/music/server/music";

async function MusicContent() {
  await requireAdmin();
  const tracks = await listTracks();
  if (tracks.length === 0) {
    return (
      <Card className="flex flex-col items-center gap-2 px-6 py-16 text-center">
        <span aria-hidden="true" className="mb-2 flex size-16 items-center justify-center rounded-[20px] bg-gradient-to-br from-maroon to-maroon-dark text-gold-light">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></svg>
        </span>
        <h2 className="text-lg font-semibold">No songs yet</h2>
        <p className="text-muted">Use “Add song” to upload the first one.</p>
      </Card>
    );
  }

  const visible = tracks.filter((t) => t.active).length;
  const defaultId = tracks.find((t) => t.active)?.id;
  return (
    <Card className="overflow-hidden">
      <div className="@container">
        <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1 px-4 py-4 @4xl:px-5">
          <h2 className="text-lg font-semibold">
            {tracks.length} song{tracks.length === 1 ? "" : "s"}
            <span className="ml-2 text-[13px] font-normal text-muted">{visible} visible, {tracks.length - visible} hidden</span>
          </h2>
          <p className="text-[13px] text-muted @4xl:ml-auto">Hosts see visible songs in this order.</p>
        </div>
        <div aria-hidden="true" className={cn("hidden gap-x-4 border-t border-line bg-sand-light px-5 py-2 text-xs font-semibold text-muted @4xl:grid", trackColumns)}>
          <span>Order</span>
          <span>Song</span>
          <span>Style</span>
          <span className="text-right">Length</span>
          <span className="text-right">Used by</span>
          <span className="text-right">In editor</span>
          <span />
        </div>
        <ul>
          {tracks.map((t, i) => <TrackRow key={t.id} track={t} index={i} total={tracks.length} isDefault={t.id === defaultId} />)}
        </ul>
        <div className="flex flex-col gap-1 border-t border-line bg-sand-light px-4 py-3 text-[13px] text-muted @4xl:px-5">
          <p>New drafts start with the default song, which is the first visible one. Hiding a song only removes it from the editor: invitations that already use it keep playing it.</p>
          {tracks.some((t) => !t.playUrl) && <p>Songs without a play button need NEXT_PUBLIC_GUEST_SITE_URL to be set.</p>}
        </div>
      </div>
    </Card>
  );
}

export default function MusicPage() {
  return (
    <>
      <PageHeader title="Music library" subtitle="Built-in songs hosts can pick for their invitation.">
        <AddSong />
      </PageHeader>
      <Suspense fallback={<Loading />}>
        <MusicContent />
      </Suspense>
    </>
  );
}
