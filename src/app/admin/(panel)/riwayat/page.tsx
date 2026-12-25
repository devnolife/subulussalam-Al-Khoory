"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "@/components/admin/api";
import { describeAudit } from "@/components/admin/audit-label";
import { Button, Card, EmptyState, PageHeader, Skeleton } from "@/components/admin/ui";
import type { AuditEntry } from "@/lib/users";

const dayKey = (iso: string) => new Date(iso).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const timeOf = (iso: string) => new Date(iso).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });

type Page = { items: AuditEntry[]; nextBefore: number | null };

export default function RiwayatPage() {
  const [items, setItems] = useState<AuditEntry[] | null>(null);
  const [next, setNext] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchPage = useCallback(
    (before: number | null) =>
      api<Page>(`/api/admin/audit${before ? `?before=${before}` : ""}`).then((page) => {
        setItems((prev) => (before && prev ? [...prev, ...page.items] : page.items));
        setNext(page.nextBefore);
      }),
    [],
  );

  useEffect(() => {
    fetchPage(null).catch((e) => toast.error(e.message));
  }, [fetchPage]);

  const loadMore = async () => {
    setLoading(true);
    try {
      await fetchPage(next);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const groups: [string, AuditEntry[]][] = [];
  for (const e of items ?? []) {
    const key = dayKey(e.at);
    const last = groups[groups.length - 1];
    if (last?.[0] === key) last[1].push(e);
    else groups.push([key, [e]]);
  }

  return (
    <div className="max-w-4xl">
      <PageHeader title="Riwayat aktivitas" description="Siapa mengubah apa dan kapan. Disimpan selama 1 tahun." />
      {!items ? (
        <div className="stack">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-28 rounded-[22px]" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState className="border-gold-light/35 text-on-navy">Belum ada aktivitas tercatat.</EmptyState>
      ) : (
        <div className="stack">
          {groups.map(([day, entries]) => (
            <Card key={day} title={day} aside={<span className="muted">{entries.length} aktivitas</span>}>
              <ul className="rows">
                {entries.map((e) => (
                  <li key={e.id} className="flex gap-3.5">
                    <time dateTime={e.at} className="w-12 shrink-0 pt-0.5 font-display text-base font-semibold text-gold-dark tabular-nums">
                      {timeOf(e.at)}
                    </time>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{describeAudit(e)}</p>
                      {e.detail && <p className="mt-0.5 text-sm break-words text-ink-soft">{e.detail}</p>}
                      <p className="mt-1 text-[13px] text-ink-muted">
                        {e.name ? `${e.name} · ` : ""}@{e.username || "?"}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
          {next && (
            <Button variant="ghost" block loading={loading} onClick={loadMore}>
              Muat lebih banyak
            </Button>
          )}
        </div>
      )}
    </div>
  );
}