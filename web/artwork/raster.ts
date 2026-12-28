const SVG_NS = "http://www.w3.org/2000/svg";

export const drawOnWhite = (source: CanvasImageSource, width: number, height: number): ImageData => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (context === null) {
    throw new Error("Brak kontekstu canvas.");
  }
  context.fillStyle = "#fff";
  context.fillRect(0, 0, width, height);
  context.drawImage(source, 0, 0, width, height);
  return context.getImageData(0, 0, width, height);
};

export const loadReference = async (url: string, width: number, height: number): Promise<ImageData> => {
  const image = new Image();
  image.src = url;
  await image.decode();
  return drawOnWhite(image, width, height);
};

const inlineStyles = (source: Element, target: Element): void => {
  if (target instanceof SVGElement && target.parentElement instanceof SVGElement) {
    return;
  }
  const computed = getComputedStyle(source);
  for (const name of computed) {
    if (target instanceof HTMLElement || target instanceof SVGElement) {
      target.style.setProperty(name, computed.getPropertyValue(name));
    }
  }
  for (const [index, child] of [...source.children].entries()) {
    const twin = target.children.item(index);
    if (twin !== null) {
      inlineStyles(child, twin);
    }
  }
};

export const rasterize = async (element: HTMLElement, width: number, height: number): Promise<ImageData> => {
  const clone = element.cloneNode(true);
  if (!(clone instanceof HTMLElement)) {
    throw new TypeError("Nie udało się sklonować elementu.");
  }
  inlineStyles(element, clone);
  const xml = new XMLSerializer().serializeToString(clone);
  const { offsetWidth, offsetHeight } = element;
  const svg = `<svg xmlns="${SVG_NS}" width="${offsetWidth}" height="${offsetHeight}"><foreignObject width="100%" height="100%">${xml}</foreignObject></svg>`;
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await image.decode();
  return drawOnWhite(image, width, height);
};
