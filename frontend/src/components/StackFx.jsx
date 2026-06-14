import {
  BoxIcon,
  CodeIcon,
  ServerIcon,
  DatabaseIcon,
  ShieldIcon,
  LayersIcon,
} from './icons.jsx';
import '../pages/stack-fx.css';

const INNER = [
  { icon: CodeIcon, name: 'React' },
  { icon: ServerIcon, name: 'FastAPI' },
  { icon: DatabaseIcon, name: 'PostgreSQL' },
];
const OUTER = [
  { icon: BoxIcon, name: 'Docker' },
  { icon: LayersIcon, name: 'SQLAlchemy' },
  { icon: ShieldIcon, name: 'Pydantic' },
];

/**
 * StackFx — an animated "tech constellation": a pulsing core with tech chips
 * orbiting on two counter-rotating rings (chips counter-spin to stay upright),
 * rotating dashed orbit paths, radar pulses, and satellite dots. Pure CSS,
 * responsive (sizes off a single --orbit length), decorative (aria-hidden).
 */
export default function StackFx() {
  return (
    <div className="lp-orbit" aria-hidden="true">
      <span className="lp-orbit__pulse" />
      <span className="lp-orbit__pulse" style={{ animationDelay: '1s' }} />
      <span className="lp-orbit__pulse" style={{ animationDelay: '2s' }} />

      <span className="lp-orbit__ring lp-orbit__ring--inner" />
      <span className="lp-orbit__ring lp-orbit__ring--outer" />

      <span className="lp-orbit__core">
        <BoxIcon size={26} />
      </span>

      <div className="lp-orbit__group lp-orbit__group--inner">
        {INNER.map((t, i) => (
          <span className={`lp-orbit__node lp-orbit__node--i${i}`} key={t.name}>
            <span className="lp-orbit__chip lp-orbit__chip--inner">
              <t.icon size={14} /> {t.name}
            </span>
          </span>
        ))}
        <span className="lp-orbit__sat lp-orbit__sat--i0" />
        <span className="lp-orbit__sat lp-orbit__sat--i1" />
      </div>

      <div className="lp-orbit__group lp-orbit__group--outer">
        {OUTER.map((t, i) => (
          <span className={`lp-orbit__node lp-orbit__node--o${i}`} key={t.name}>
            <span className="lp-orbit__chip lp-orbit__chip--outer">
              <t.icon size={14} /> {t.name}
            </span>
          </span>
        ))}
        <span className="lp-orbit__sat lp-orbit__sat--o0" />
        <span className="lp-orbit__sat lp-orbit__sat--o1" />
      </div>
    </div>
  );
}
