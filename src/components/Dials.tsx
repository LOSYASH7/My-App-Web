const C = 110; // centre of the 220×220 dial

const polar = (r: number, deg: number): [number, number] => {
  const rad = ((deg - 90) * Math.PI) / 180;
  return [C + r * Math.cos(rad), C + r * Math.sin(rad)];
};

function Knurling({ r }: { r: number }) {
  return (
    <g className="dial__knurl">
      {Array.from({ length: 90 }, (_, i) => {
        const [x1, y1] = polar(r - 7, i * 4);
        const [x2, y2] = polar(r, i * 4);
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />;
      })}
    </g>
  );
}

interface ShutterProps {
  seconds: number;
  total: number;
  running: boolean;
  label: string;
  unit: string;
  display: string;
}

/** Round timer drawn as a shutter-speed dial: the scale turns so the seconds left sit under the index. */
export function ShutterDial({ seconds, total, running, label, unit, display }: ShutterProps) {
  const step = 360 / total;
  const turn = running ? -(total - seconds) * step : 0;
  const low = running && seconds <= 3;

  return (
    <figure className={`dial dial--shutter ${low ? 'dial--low' : ''}`}>
      <svg viewBox="0 0 220 220" role="img" aria-label={`${label}: ${display}`}>
        <Knurling r={108} />
        <circle cx={C} cy={C} r={100} className="dial__face" />
        <g className="dial__scale" style={{ transform: `rotate(${turn}deg)` }}>
          {Array.from({ length: total * 5 }, (_, i) => {
            const major = i % 5 === 0;
            const [x1, y1] = polar(major ? 84 : 88, i * (step / 5));
            const [x2, y2] = polar(94, i * (step / 5));
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                className={major ? 'dial__tick dial__tick--major' : 'dial__tick'}
              />
            );
          })}
          {Array.from({ length: total }, (_, i) => {
            const value = total - i;
            const [x, y] = polar(70, i * step);
            return (
              <text
                key={value}
                x={x}
                y={y}
                className="dial__number"
                transform={`rotate(${i * step} ${x} ${y})`}
              >
                {value}
              </text>
            );
          })}
        </g>
        <path d={`M${C} 4 l-7 -0 l7 12 l7 -12 z`} className="dial__index" />
        <circle cx={C} cy={C} r={50} className="dial__hub" />
        <text x={C} y={C - 4} className="dial__value">
          {display}
        </text>
        <text x={C} y={C + 32} className="dial__unit">
          {running ? unit : ''}
        </text>
      </svg>
      <figcaption>{label}</figcaption>
    </figure>
  );
}

interface ApertureProps {
  value: number;
  max: number;
  label: string;
}

/** Score drawn as an aperture ring: one lit stop per matched pose. */
export function ApertureDial({ value, max, label }: ApertureProps) {
  const from = -135;
  const span = 270;
  const at = (n: number) => from + (span * n) / max;
  const [nx, ny] = polar(62, at(value));

  return (
    <figure className="dial dial--aperture">
      <svg viewBox="0 0 220 220" role="img" aria-label={`${label}: ${value}`}>
        <Knurling r={108} />
        <circle cx={C} cy={C} r={100} className="dial__face" />
        {Array.from({ length: max + 1 }, (_, n) => {
          const [x1, y1] = polar(80, at(n));
          const [x2, y2] = polar(93, at(n));
          const [tx, ty] = polar(70, at(n));
          return (
            <g key={n} className={n <= value && value > 0 ? 'dial__stop is-lit' : 'dial__stop'}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} />
              {n % 2 === 0 && (
                <text x={tx} y={ty} className="dial__number dial__number--small">
                  {n}
                </text>
              )}
            </g>
          );
        })}
        <line x1={C} y1={C} x2={nx} y2={ny} className="dial__needle" />
        <circle cx={C} cy={C} r={44} className="dial__hub" />
        <text x={C} y={C - 5} className="dial__value dial__value--small">
          {value}
        </text>
        <text x={C} y={C + 27} className="dial__unit">
          / {max}
        </text>
      </svg>
      <figcaption>{label}</figcaption>
    </figure>
  );
}
