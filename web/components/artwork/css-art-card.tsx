import { useEffect, useRef } from "react";
import type { CSSProperties, RefObject } from "react";

const FIT = `
.wrap{position:relative;overflow:hidden;aspect-ratio:2/3;container-type:inline-size;border-radius:6%/4%}
.wrap .stage{--s:tan(atan2(100cqw,1000px))}
`;
const PAGE = ".page{min-height:0;background:none;color:#3a2a22}";
const TOKEN =
  ".tok{position:relative;aspect-ratio:1;container-type:inline-size}.tok .token{left:50%;top:50%;--t:tan(atan2(100cqw,1000px))}";
const FREEZE = "*{animation:none!important}";

const TILE = ".tile-art{container-type:inline-size;pointer-events:none}.tile-art .tile{--k:tan(atan2(100cqw,1000px))}";

type ArtKind = "card" | "page" | "token" | "tile";

interface ArtOptions {
  animated: boolean;
  kind: ArtKind;
  tile?: number;
  checked?: boolean;
}

const KIND_STYLE: Record<ArtKind, string> = { card: FIT, page: PAGE, token: TOKEN, tile: TILE };

const tileMarkup = (doc: Document, { tile = 0, checked = false }: ArtOptions): string => {
  const label = doc.querySelectorAll("label.tile")[tile];
  label?.querySelector("input")?.toggleAttribute("checked", checked);
  return `<div class="tile-art ${tile < 4 ? "day" : "night"}">${label?.outerHTML ?? ""}</div>`;
};

const bodyMarkup = (doc: Document, options: ArtOptions): string => {
  const { kind } = options;
  if (kind === "tile") {
    return tileMarkup(doc, options);
  }
  const inner = kind === "token" ? (doc.querySelector(".big .token")?.outerHTML ?? "") : doc.body.innerHTML;
  const wrapper = { card: "wrap", page: "page", token: "tok" }[kind];
  return `<div class="${wrapper}">${inner}</div>`;
};

const parseArt = (html: string, options: ArtOptions): string => {
  const { animated, kind } = options;
  const doc = new DOMParser().parseFromString(html, "text/html");
  const css = [...doc.querySelectorAll("style")]
    .map((style) =>
      style.textContent.replaceAll(":root", ":host").replaceAll(/(?<before>^|[\s}])body\s*\{/gu, "$<before>.page{")
    )
    .join("\n");
  return `<style>${css}${KIND_STYLE[kind]}${animated ? "" : FREEZE}</style>${bodyMarkup(doc, options)}`;
};

const sources = new Map<string, Promise<string>>();

const readSource = async (name: string): Promise<string> => {
  const response = await fetch(`${import.meta.env.BASE_URL}css-art/${name}_css_art.html`);
  return await response.text();
};

const fetchSource = async (name: string): Promise<string> => {
  const request = sources.get(name) ?? readSource(name);
  sources.set(name, request);
  return await request;
};

const load = async (name: string, options: ArtOptions): Promise<string> => parseArt(await fetchSource(name), options);

const useCssArt = (name: string, options: ArtOptions): RefObject<HTMLElement | null> => {
  const host = useRef<HTMLElement>(null);
  useEffect(() => {
    let active = true;
    load(name, options)
      .then((markup) => {
        const element = host.current;
        if (active && element !== null) {
          (element.shadowRoot ?? element.attachShadow({ mode: "open" })).innerHTML = markup;
        }
        return markup;
      })
      .catch(() => {
        if (host.current !== null) {
          host.current.dataset.failed = "true";
        }
      });
    return () => {
      active = false;
    };
  }, [name, options.animated, options.kind, options.tile]);
  useEffect(() => {
    const input = host.current?.shadowRoot?.querySelector("input");
    if (input && options.checked !== undefined) {
      input.checked = options.checked;
    }
  }, [options.checked]);
  return host;
};

interface CssArtProps {
  name: string;
  label: string;
  animated?: boolean;
  tile?: number;
  checked?: boolean;
}

interface ArtLayout {
  kind: ArtKind;
  className?: string;
  style?: CSSProperties;
}

const CssArt = ({ name, label, animated = false, kind, tile, checked, className, style }: CssArtProps & ArtLayout) => (
  <section
    ref={useCssArt(name, { animated, kind, tile, checked })}
    aria-label={label}
    className={className}
    style={style}
  />
);

export const CssArtCard = (props: CssArtProps) => (
  <CssArt {...props} kind="card" className="m-0" style={{ aspectRatio: "2/3" }} />
);

export const CssArtPage = (props: CssArtProps) => <CssArt {...props} kind="page" className="m-0" />;

export const CssArtToken = (props: CssArtProps) => (
  <CssArt {...props} kind="token" className="m-0" style={{ aspectRatio: "1" }} />
);

export const CssArtTile = (props: CssArtProps) => (
  <CssArt {...props} kind="tile" className="m-0" style={{ aspectRatio: "1" }} />
);
