import { Suspense } from "react";
import { Card, PageHeader, Loading } from "@/components/ui";
import { requireAdmin } from "@/lib/auth/admin";
import { AddSong } from "@/modules/music/components/AddSong";
import { TrackRow } from "@/modules/music/components/TrackRow";
import { listTracks } from "@/modules/music/server/music";

async function MusicContent() {
  await requireAdmin();
  const tracks = await listTracks();
  return (
    <>
      <Card>
        {tracks.length === 0 ? (
          <p className="p-10 text-center text-muted">No songs yet. Add the first one.</p>
        ) : (
          <ul>
            {tracks.map((t, i) => <TrackRow key={t.id} track={t} index={i} total={tracks.length} />)}
          </ul>
        )}
      </Card>
      <p className="flex items-start gap-2 rounded-[10px] bg-sand-light px-4 py-3 text-[13px] text-muted">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="mt-0.5 shrink-0"><circle cx="12" cy="12" r="10" /><path d="M12 16v-4M12 8h.01" /></svg>
        <span>
        Hosts see visible songs in this order, and new drafts start with the first visible one. Hiding a song only removes it
        from the editor: invitations that already use it keep playing it.</span>
      </p>
    </>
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
