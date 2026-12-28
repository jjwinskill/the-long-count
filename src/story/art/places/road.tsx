import type { ReactNode } from 'react';
import { Glow, Wash } from './bits.tsx';
import type { Place } from './place.ts';

const DARK = '#140a1c';
const SUN = '#ffe08a';
const ROSE = '#ff8f6b';

function JoshuaTree({ x, y, size }: { x: number; y: number; size: number }) {
  const tuft = (tx: number, ty: number) =>
    Array.from({ length: 9 }, (_, spike) => {
      const turn = Math.PI * (1.12 + spike * 0.095);
      return `M${tx},${ty}L${tx + Math.cos(turn) * 34},${ty + Math.sin(turn) * 34}`;
    }).join('');
  return (
    <g
      transform={`translate(${x} ${y}) scale(${size})`}
      stroke={DARK}
      fill="none"
      strokeLinecap="round"
    >
      <path
        d="M0,0V-110M0,-60Q-44,-74 -52,-124M0,-90Q46,-100 50,-156M0,-110Q-8,-150 -4,-176"
        strokeWidth={15}
      />
      <path d={tuft(-52, -126) + tuft(50, -158) + tuft(-4, -178)} strokeWidth={6} />
    </g>
  );
}

/** Drawn twice, side by side, so that it can go past for ever. */
function Passing({ children, className }: { children: ReactNode; className: string }) {
  return (
    <g className={className}>
      {[-2000, 0, 2000].map((x) => (
        <g key={x} transform={`translate(${x} 0)`}>
          {children}
        </g>
      ))}
    </g>
  );
}

function Back() {
  return (
    <>
      <Wash
        colors={[
          [0, '#1c1240'],
          [0.22, '#4a2160'],
          [0.42, '#b5406a'],
          [0.56, '#ff7d55'],
          [0.67, '#ffc56a'],
          [0.7, '#ffdf94'],
          [1, '#ffdf94'],
        ]}
      />
      {[
        [90, 40, 2.4],
        [260, 96, 1.8],
        [420, 30, 2.2],
        [610, 74, 1.6],
        [180, 150, 1.5],
      ].map(([x, y, r]) => (
        <circle key={x} cx={x} cy={y} r={r} fill="#ffeccf" />
      ))}
      <Glow
        x={1190}
        y={432}
        r={620}
        tall={0.7}
        colors={[
          [0, '#fff4c4', 1],
          [0.3, '#ffd27a', 0.6],
          [1, '#ff7d55', 0],
        ]}
      />
      <circle cx={1190} cy={418} r={98} fill="#fffbe0" />
      {[
        [300, 250, 340],
        [820, 208, 260],
        [1330, 268, 380],
        [560, 312, 220],
      ].map(([x, y, w]) => (
        <path
          key={x}
          d={`M${x! - w! / 2},${y}q${w! * 0.25},-15 ${w! / 2},-7t${w! / 2},7q${-w! * 0.3},9 ${-w! / 2},5t${-w! / 2},-5z`}
          fill={ROSE}
          opacity={0.75}
        />
      ))}
      {/* Las Vegas, getting smaller behind. */}
      <Glow
        x={70}
        y={446}
        r={260}
        tall={0.42}
        colors={[
          [0, '#ff6f9c', 0.75],
          [1, '#ff6f9c', 0],
        ]}
      />
      <path
        d="M-80,470V440h26v-14h16v14h24v-44h9v44h30v-22h14v22h26v-60h7v60h34v-16h20v16h30v-26h10v26h60v40z"
        fill="#3a1748"
      />
      {[-40, -8, 26, 52, 78, 98, 130, 168, 200].map((x, index) => (
        <circle
          key={x}
          cx={x}
          cy={452 - (index % 3) * 9}
          r={2.8}
          fill={index % 2 ? '#ffd889' : '#ff7fae'}
        />
      ))}
      <path
        d="M-200,476L-40,452H190L300,420H420L450,386H610L636,430 800,458 960,440 1010,404H1120L1146,446 1300,460 1420,430 1470,372H1660L1800,420V600H-200Z"
        fill="#8a3a63"
      />
      <path d="M-200,506Q100,470 420,496T1000,488T1800,500V900H-200Z" fill="#44193f" />
      <path d="M-200,540Q300,516 800,530T1800,526V900H-200Z" fill="#22102a" />
      {/* The other lane. */}
      <path d="M-200,560H1800V640H-200Z" fill="#3a2340" />
      <Passing className="life-pass">
        {[0, 250, 500, 750, 1000, 1250, 1500, 1750].map((x) => (
          <path key={x} d={`M${x},574h130`} stroke={SUN} strokeWidth={6} opacity={0.8} />
        ))}
      </Passing>
      <Passing className="life-pass-slow">
        <JoshuaTree x={240} y={548} size={0.7} />
        <JoshuaTree x={900} y={544} size={0.56} />
        <JoshuaTree x={1480} y={550} size={0.8} />
      </Passing>
      <Passing className="life-pass">
        {[120, 1120].map((x) => (
          <g key={x}>
            <path d={`M${x},620V96`} stroke={DARK} strokeWidth={15} />
            <path
              d={`M${x - 74},142H${x + 74}M${x - 56},184H${x + 56}`}
              stroke={DARK}
              strokeWidth={10}
            />
            <path d={`M${x + 6},620V100`} stroke={SUN} strokeWidth={3} opacity={0.8} />
            <path
              d={`M${x - 66},134Q${x + 434},230 ${x + 934},134M${x + 66},134Q${x + 566},226 ${x + 1066},134M${x},178Q${x + 500},268 ${x + 1000},178`}
              fill="none"
              stroke={DARK}
              strokeWidth={3}
            />
          </g>
        ))}
      </Passing>
    </>
  );
}

/** The car, from the seat beside the driver: the far door, and the driver's seat. */
function Seat() {
  return (
    <>
      <path d="M-200,600Q200,584 620,588T1240,592L1300,900H-200Z" fill={DARK} />
      <path d="M-200,600Q200,584 620,588T1210,592" fill="none" stroke={SUN} strokeWidth={5} />
      <path d="M560,900V396Q560,344 616,344H706Q752,344 760,398L812,900Z" fill="#0c0612" />
      <path
        d="M561,640V396Q561,345 616,345H706Q740,345 754,374"
        fill="none"
        stroke={SUN}
        strokeWidth={4}
        opacity={0.75}
      />
      <path
        d="M616,372V900M664,368V900M712,372L752,900"
        stroke={ROSE}
        strokeWidth={3}
        opacity={0.22}
      />
    </>
  );
}

/** Over the driver's hands: the wheel, the dash and the windshield. */
function Dash() {
  return (
    <>
      {/* The windshield, and a mirror with nothing in it worth going back for. */}
      <path d="M1206,566L1392,150" stroke={DARK} strokeWidth={26} strokeLinecap="round" />
      <path d="M1195,560L1380,146" stroke={SUN} strokeWidth={5} strokeLinecap="round" />
      <path d="M1380,146Q1560,120 1800,126" fill="none" stroke={DARK} strokeWidth={20} />
      <path d="M1384,138Q1560,112 1800,118" fill="none" stroke={SUN} strokeWidth={4} />
      <path d="M1466,140v40" stroke={DARK} strokeWidth={8} />
      <path d="M1412,180h112q10,0 10,12v22q0,12 -10,12h-112q-12,-22 0,-46z" fill={DARK} />
      <path d="M1420,188h100v28h-100q-7,-14 0,-28z" fill="#ff8fa8" opacity={0.75} />
      {/* The dashboard, all in one piece. */}
      <path d="M1096,900Q1104,600 1206,566Q1420,528 1800,534V900Z" fill={DARK} />
      <path
        d="M1097,860Q1106,600 1206,566Q1420,528 1800,534"
        fill="none"
        stroke={SUN}
        strokeWidth={5}
      />
      {/* The wheel, seen from the side. */}
      <path d="M990,520L1190,610" stroke={DARK} strokeWidth={18} />
      <ellipse
        cx={984}
        cy={506}
        rx={44}
        ry={164}
        transform="rotate(24 984 506)"
        fill="none"
        stroke={DARK}
        strokeWidth={21}
      />
      <ellipse
        cx={978}
        cy={503}
        rx={44}
        ry={164}
        transform="rotate(24 978 503)"
        fill="none"
        stroke={SUN}
        strokeWidth={4}
        opacity={0.85}
      />
    </>
  );
}

export const road: Place = {
  name: 'The road out of town',
  light: {
    ink: '#12081a',
    rim: '#ffd88a',
    paper: '#fff0c9',
    shade: '#8a3f5f',
    accent: '#e8344e',
    from: 1,
  },
  haze: '#7a2f5e',
  floor: 862,
  size: 0.86,
  back: Back,
  near: Seat,
  front: Dash,
  crowd: [],
};
