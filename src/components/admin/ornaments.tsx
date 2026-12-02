/** Medalion bintang untuk banner angka besar (§10.4), dengan satu kata Arab di tengah. */
export function Medallion({ word }: { word: string }) {
  return (
    <svg className="banner__mark" viewBox="0 0 100 100" aria-hidden="true">
      <g fill="#e9cf98">
        <rect x="17" y="17" width="66" height="66" rx="3" />
        <rect x="17" y="17" width="66" height="66" rx="3" transform="rotate(45 50 50)" />
      </g>
      <circle cx="50" cy="50" r="33" fill="#fffaf0" />
      <circle cx="50" cy="50" r="29" fill="none" stroke="#c9a66b" strokeWidth="1.2" />
      <text
        x="50"
        y="57"
        textAnchor="middle"
        style={{ fontFamily: "var(--font-ar)" }}
        fontSize={word.length > 5 ? 17 : 22}
        fontWeight="700"
        fill="#7a5726"
      >
        {word}
      </text>
    </svg>
  );
}
