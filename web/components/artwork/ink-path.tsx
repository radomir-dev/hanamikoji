import { useId } from "react";

const MONO = "0.3 0.59 0.11 0 0  0.3 0.59 0.11 0 0  0.3 0.59 0.11 0 0  0 0 0 1 0";

export interface InkShape {
  width: number;
  height: number;
  fill: string;
  path: string;
}

interface InkPathProps {
  shape: InkShape;
  mono?: boolean;
  glow?: boolean;
  transform?: string;
}

export const InkPath = ({ shape, mono = false, glow = false, transform }: InkPathProps) => {
  const id = useId().replaceAll(":", "");
  return (
    <g transform={transform}>
      <defs>
        <filter id={`${id}-mono`} colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values={MONO} />
        </filter>
        <filter id={`${id}-glow`} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>
      {glow ? (
        <path
          d={shape.path}
          fill="#fff"
          stroke="#fff"
          strokeWidth="10"
          strokeLinejoin="round"
          filter={`url(#${id}-glow)`}
        />
      ) : null}
      <path d={shape.path} fill={shape.fill} filter={mono ? `url(#${id}-mono)` : undefined} />
    </g>
  );
};
