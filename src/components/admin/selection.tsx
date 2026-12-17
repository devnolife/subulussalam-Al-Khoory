"use client";

import { useState } from "react";
import { ListChecks, Trash2 } from "lucide-react";
import { Button } from "./ui";

/** Mode "Pilih" untuk menghapus beberapa baris sekaligus. */
export function useSelection() {
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<Set<number>>(() => new Set());
  const toggle = (id: number) =>
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  return {
    selecting,
    selected,
    start: () => setSelecting(true),
    stop: () => {
      setSelecting(false);
      setSelected(new Set());
    },
    toggle,
    /** Pilih semua `ids` (mis. baris yang sedang tampil), atau lepas semuanya bila sudah terpilih semua. */
    toggleAll: (ids: number[]) => setSelected((s) => (ids.length > 0 && ids.every((id) => s.has(id)) ? new Set() : new Set(ids))),
  };
}

export type Selection = ReturnType<typeof useSelection>;

export function SelectButton({ selection }: { selection: Selection }) {
  if (selection.selecting) return null;
  return (
    <Button variant="ghost" onClick={selection.start}>
      <ListChecks className="size-[18px]" strokeWidth={1.8} aria-hidden="true" /> Pilih
    </Button>
  );
}

/** Bilah aksi mode "Pilih": pilih semua baris `ids`, jumlah terpilih, hapus, dan selesai. */
export function SelectBar<T extends { id: number }>({
  selection,
  items,
  onDelete,
}: {
  selection: Selection;
  /** Baris yang sedang tampil; "Pilih semua" dan hapus hanya berlaku untuk baris ini. */
  items: T[];
  onDelete: (items: T[]) => void;
}) {
  if (!selection.selecting) return null;
  const picked = items.filter((i) => selection.selected.has(i.id));
  const all = items.length > 0 && picked.length === items.length;
  return (
    <div className="crud-select" role="region" aria-label="Pilihan data">
      <Button variant="ghost" size="sm" onClick={() => selection.toggleAll(items.map((i) => i.id))}>
        {all ? "Lepas semua" : "Pilih semua"}
      </Button>
      <span className="muted" role="status">
        {picked.length} dipilih
      </span>
      <Button
        variant="danger"
        size="sm"
        disabled={!picked.length}
        onClick={() => {
          onDelete(picked);
          selection.stop();
        }}
      >
        <Trash2 className="size-4" strokeWidth={1.8} aria-hidden="true" /> Hapus {picked.length || ""}
      </Button>
      <Button variant="ghost" size="sm" onClick={selection.stop}>
        Selesai
      </Button>
    </div>
  );
}

export function SelectCheck({ selection, id, label }: { selection: Selection; id: number; label: string }) {
  if (!selection.selecting) return null;
  return (
    <input
      type="checkbox"
      className="item__check"
      checked={selection.selected.has(id)}
      onChange={() => selection.toggle(id)}
      aria-label={`Pilih ${label}`}
    />
  );
}
