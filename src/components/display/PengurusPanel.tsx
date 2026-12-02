"use client";

import type { BoardMember, DisplayState } from "@/lib/types";
import { BOARD_PAGE_SIZE, balancedPages } from "@/lib/layouts";
import { FitText, Frame, SlideTitle } from "./ornaments";
import { initials, usePager } from "./ui";

/** Halaman pengurus menurut layout; bagan menampilkan pengurus pertama di setiap halaman. */
function boardChunks(state: DisplayState): { head: BoardMember | null; pages: BoardMember[][] } {
  const layout = state.display.layouts.pengurus;
  const size = BOARD_PAGE_SIZE[layout];
  if (layout === "bagan") {
    const [head, ...rest] = state.board;
    return { head: head ?? null, pages: rest.length ? balancedPages(rest, size) : [[]] };
  }
  const pages: BoardMember[][] = [];
  for (let i = 0; i < state.board.length; i += size) pages.push(state.board.slice(i, i + size));
  return { head: null, pages };
}

export function boardPages(state: DisplayState): number {
  return Math.max(1, boardChunks(state).pages.length);
}

/** "Dr. Ahmad, M.Ag." → nama utama dan gelar di belakang koma. */
function splitTitle(name: string): { main: string; degree: string } {
  const comma = name.indexOf(",");
  return comma < 0 ? { main: name, degree: "" } : { main: name.slice(0, comma).trim(), degree: name.slice(comma + 1).trim() };
}

const nameSize = (name: string) =>
  name.length <= 16 ? "pengurus__nama--l" : name.length <= 26 ? "pengurus__nama--m" : "pengurus__nama--s";

/** Foto bulat, atau inisial di atas emas bila belum ada foto. */
function Avatar({ m, size }: { m: BoardMember; size: number }) {
  return (
    <span className="board-avatar" style={{ width: size, height: size }}>
      {m.photo ? (
        // eslint-disable-next-line @next/next/no-img-element -- Foto unggahan pengurus.
        <img src={m.photo} alt="" />
      ) : (
        <span className="board-avatar__initials" style={{ fontSize: Math.round(size * 0.36) }} aria-hidden="true">
          {initials(m.name) || "?"}
        </span>
      )}
    </span>
  );
}

function Hexagons({ members }: { members: BoardMember[] }) {
  return (
    <div className="pengurus__grid">
      {members.map((m) => {
        const { main, degree } = splitTitle(m.name);
        return (
          <figure key={m.id} className="pengurus__item">
            <div className="hex">
              <div className="hex__gap">
                {m.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element -- Foto unggahan pengurus.
                  <img className="hex__photo" src={m.photo} alt="" />
                ) : (
                  <div className="hex__photo hex__photo--empty" aria-hidden="true">
                    {initials(m.name) || "?"}
                  </div>
                )}
              </div>
            </div>
            <figcaption>
              <strong className={`gold-text pengurus__nama ${nameSize(main)}`}>{main}</strong>
              {degree && <small className="pengurus__gelar">{degree}</small>}
              {m.position && <span className="pengurus__jabatan">{m.position}</span>}
            </figcaption>
          </figure>
        );
      })}
    </div>
  );
}

/** Kartu krem dua kolom: foto bulat, nama, gelar, dan jabatan. */
function Cards({ members }: { members: BoardMember[] }) {
  return (
    <ul className={`board-cards${members.length <= 4 ? " board-cards--lega" : ""}`}>
      {members.map((m) => {
        const { main, degree } = splitTitle(m.name);
        return (
          <li key={m.id} className="board-card tv-card">
            <Avatar m={m} size={members.length <= 4 ? 132 : 104} />
            <span className="board-card__text">
              <strong className="board-card__nama clamp-2">{main}</strong>
              {degree && <small className="pengurus__gelar">{degree}</small>}
              {m.position && <span className="board-card__jabatan">{m.position}</span>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** Bagan: pengurus pertama (biasanya ketua) di bingkai emas, lainnya di bawahnya dengan garis penghubung. */
function Chart({ head, members }: { head: BoardMember; members: BoardMember[] }) {
  const { main, degree } = splitTitle(head.name);
  return (
    <div className="board-chart">
      <Frame width={900} height={150} radius={24} spike={24} border={8} active className="board-chart__head">
        <div className="board-chart__lead">
          <Avatar m={head} size={104} />
          <span className="board-chart__lead-text">
            <span className="board-chart__lead-jabatan">{head.position || "Pengurus"}</span>
            <FitText className="board-chart__lead-nama" text={main} max={46} min={30} />
            {degree && <small>{degree}</small>}
          </span>
        </div>
      </Frame>
      {members.length > 0 && (
        <>
          <span className="board-chart__stem" aria-hidden="true" />
          <ul className="board-chart__grid" style={{ gridTemplateColumns: `repeat(${Math.min(4, members.length)}, 290px)` }}>
            {members.map((m) => {
              const name = splitTitle(m.name);
              return (
                <li key={m.id} className="board-chart__item tv-card">
                  <Avatar m={m} size={72} />
                  <strong className="board-chart__nama clamp-2">{name.main}</strong>
                  {m.position && <span className="board-chart__jabatan clamp-2">{m.position}</span>}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}

/** Susunan pengurus masjid; isi yang tidak muat satu halaman tampil bergantian per halaman. */
export function PengurusPanel({ state, perPageSec }: { state: DisplayState; perPageSec: number }) {
  const layout = state.display.layouts.pengurus;
  const { head, pages } = boardChunks(state);
  const page = usePager(boardPages(state), perPageSec);
  const shown = pages[page % Math.max(1, pages.length)] ?? [];
  if (!head && !shown.length) return null;

  return (
    <div className={`pengurus pengurus--${layout}`}>
      <SlideTitle title="Pengurus Masjid" />
      <div key={page} className="pengurus__page page-in">
        {layout === "bagan" && head && <Chart head={head} members={shown} />}
        {layout === "kartu" && <Cards members={shown} />}
        {layout === "heksagon" && <Hexagons members={shown} />}
      </div>
    </div>
  );
}
