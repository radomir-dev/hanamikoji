export interface DigitGlyphData {
  path: string;
  box: readonly [number, number, number, number];
}

export const DigitGlyph = ({ glyph, aspect }: { glyph: DigitGlyphData; aspect: string }) => {
  const [x, y, width, height] = glyph.box;
  return (
    <svg
      viewBox={`${x} ${y} ${width} ${height}`}
      preserveAspectRatio="none"
      className="block w-full"
      style={{ aspectRatio: aspect }}
      role="img"
      aria-label="Cyfra"
    >
      <path d={glyph.path} transform="scale(1 -1)" fill="#000" />
    </svg>
  );
};

export const DigitInk = ({
  glyph,
  fill,
  cx,
  cy,
  height,
}: {
  glyph: DigitGlyphData;
  fill: string;
  cx: number;
  cy: number;
  height: number;
}) => {
  const [x, y, width, glyphHeight] = glyph.box;
  const boxWidth = (height * width) / glyphHeight;
  return (
    <svg
      x={cx - boxWidth / 2}
      y={cy - height / 2}
      width={boxWidth}
      height={height}
      viewBox={`${x} ${y} ${width} ${glyphHeight}`}
    >
      <path d={glyph.path} transform="scale(1 -1)" fill={fill} />
    </svg>
  );
};
