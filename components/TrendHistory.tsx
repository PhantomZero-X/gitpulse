import { dateLabel, fmt, fmtFull } from "@/lib/format";
import { dayKey, streakOf, type RepoHistory } from "@/lib/history-core";

const shortDay = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const shortTime = (sec: number) =>
  new Date(sec * 1000).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) + " UTC";

function StarChart({ pts, label, from, to }: { pts: { x: number; v: number }[]; label: string; from: string; to: string }) {
  const W = 640;
  const H = 180;
  const L = 8;
  const R = 8;
  const T = 14;
  const B = 14;
  const xs = pts.map((p) => p.x);
  const vs = pts.map((p) => p.v);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const min = Math.min(...vs);
  const max = Math.max(...vs);
  const span = max - min || 1;
  const X = (x: number) => L + ((x - x0) / (x1 - x0 || 1)) * (W - L - R);
  const Y = (v: number) => T + (1 - (v - min) / span) * (H - T - B);
  const line = pts.map((p) => `${X(p.x).toFixed(1)},${Y(p.v).toFixed(1)}`).join(" ");
  const area = `M${X(x0).toFixed(1)},${H - B} L${line.replace(/ /g, " L")} L${X(x1).toFixed(1)},${H - B} Z`;
  const last = pts[pts.length - 1];
  return (
    <figure className="chart">
      <div className="chart__scale" aria-hidden="true">
        <span>{fmt(max)}</span>
        <span>{fmt(min)}</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={label} className="chart__svg">
        <title>{label}</title>
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1={L} x2={W - R} y1={T + f * (H - T - B)} y2={T + f * (H - T - B)} className="chart__grid" />
        ))}
        <path d={area} className="chart__area" />
        <polyline points={line} className="chart__line" fill="none" vectorEffect="non-scaling-stroke" />
      </svg>
      <span className="chart__dot" style={{ left: `calc(44px + (100% - 44px) * ${(X(last.x) / W).toFixed(4)})`, top: `calc(var(--ch) * ${(Y(last.v) / H).toFixed(4)})` }} aria-hidden="true" />
      <figcaption className="chart__axis">
        <span>{from}</span>
        <span>{to}</span>
      </figcaption>
    </figure>
  );
}

export default function TrendHistory({ rec, updatedAt }: { rec: RepoHistory; updatedAt: string }) {
  const nowMs = Date.parse(updatedAt);
  const today = dayKey(nowMs);
  const daily = rec.d;
  const snaps = rec.i;
  const useDays = daily.length >= 3 || (daily.length === 2 && snaps.length < 3);
  const useSnaps = !useDays && snaps.length >= 3 && snaps[snaps.length - 1][0] - snaps[0][0] >= 1800;
  if (!useDays && !useSnaps) return null;

  const streak = streakOf(rec, today);
  const onDaily = daily.filter((p) => p.b !== undefined).length;

  const pts = useDays ? daily.map((p) => ({ x: Date.parse(`${p.t}T00:00:00Z`), v: p.s })) : snaps.map((s) => ({ x: s[0] * 1000, v: s[2] }));
  const gain = pts[pts.length - 1].v - pts[0].v;
  const from = useDays ? shortDay(daily[0].t) : shortTime(snaps[0][0]);
  const to = useDays ? "Today" : "Now";
  const chartLabel = `Total stars ${useDays ? `per day since ${shortDay(daily[0].t)}` : "over the last 48 hours"}: ${fmtFull(pts[0].v)} to ${fmtFull(
    pts[pts.length - 1].v,
  )} (${gain >= 0 ? "+" : ""}${fmtFull(gain)}).`;

  // 30-day rank strip, oldest first.
  const byDay = new Map(daily.map((p) => [p.t, p]));
  const days = Array.from({ length: 30 }, (_, k) => dayKey(nowMs - (29 - k) * 864e5));
  const stripLabel = `On GitHub's daily trending list ${onDaily} of the last 30 days${rec.pk ? `, best rank #${rec.pk}` : ""}.`;

  return (
    <section className="history" aria-labelledby="history-title">
      <div className="history__head">
        <h2 id="history-title" className="section-title">
          Trend history
        </h2>
        <span className="history__gain">
          {gain >= 0 ? "+" : ""}
          {fmtFull(gain)} stars {useDays ? `in ${daily.length} days` : "in 48h"}
        </span>
      </div>

      <dl className="history__facts">
        <div>
          <dt>Peak rank</dt>
          <dd>{rec.pk ? <>#{rec.pk}</> : "–"}</dd>
          {rec.pkd && <small>{shortDay(rec.pkd)}</small>}
        </div>
        <div>
          <dt>Streak</dt>
          <dd>{streak ? `${streak} day${streak > 1 ? "s" : ""}` : "–"}</dd>
          <small>on daily trending</small>
        </div>
        <div>
          <dt>Days trending</dt>
          <dd>{onDaily}</dd>
          <small>of the last 30</small>
        </div>
        <div>
          <dt>First seen</dt>
          <dd>{shortDay(rec.f)}</dd>
          <small>{dateLabel(`${rec.f}T00:00:00Z`).split(" ").pop()}</small>
        </div>
      </dl>

      <StarChart pts={pts} label={chartLabel} from={from} to={to} />

      <div className="strip" role="img" aria-label={stripLabel}>
        <div className="strip__cells">
          {days.map((d) => {
            const p = byDay.get(d);
            const r = p?.b;
            const level = r === undefined ? (p ? "w" : "0") : r <= 3 ? "4" : r <= 7 ? "3" : r <= 12 ? "2" : "1";
            const tip = `${shortDay(d)}: ${r !== undefined ? `#${r} on daily trending` : p ? "on the weekly/monthly list" : "not trending"}`;
            return (
              <span key={d} className={`strip__cell strip__cell--${level}`} title={tip}>
                {r !== undefined && r <= 9 ? r : ""}
              </span>
            );
          })}
        </div>
        <div className="strip__axis" aria-hidden="true">
          <span>{shortDay(days[0])}</span>
          <span>Daily rank, last 30 days</span>
          <span>Today</span>
        </div>
      </div>
    </section>
  );
}
