import { XMLParser } from "fast-xml-parser";

type XmlNode = Record<string, unknown>;

const parser = new XMLParser({
  preserveOrder: true,
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  textNodeName: "#text",
  trimValues: false,
});

const SKIP_TAGS = new Set(["ut", "Ut", "UT"]); // formatting/placeholder tags

function nodeChildren(node: XmlNode, key: string): XmlNode[] {
  const val = node[key];
  return Array.isArray(val) ? (val as XmlNode[]) : [];
}

/** Pull running text from a list of preserve-order nodes, skipping <ut> tags. */
function extractText(nodes: XmlNode[]): string {
  let out = "";
  for (const node of nodes) {
    for (const key of Object.keys(node)) {
      if (key === ":@") continue;
      if (key === "#text") {
        out += String(node[key] ?? "");
        continue;
      }
      if (SKIP_TAGS.has(key)) continue;
      out += extractText(nodeChildren(node, key));
    }
  }
  return out;
}

/** From a <Tu>, prefer the translated (last) <Tuv>; fall back to source. */
function extractTu(tuChildren: XmlNode[]): string {
  const tuvs = tuChildren.filter((n) => "Tuv" in n);
  if (tuvs.length === 0) return extractText(tuChildren);
  const chosen = tuvs[tuvs.length - 1];
  const sourceText =
    tuvs.length > 1 ? extractText(nodeChildren(tuvs[0], "Tuv")).trim() : "";
  const targetText = extractText(nodeChildren(chosen, "Tuv")).trim();
  return targetText || sourceText;
}

function walk(nodes: XmlNode[], segments: string[]) {
  for (const node of nodes) {
    for (const key of Object.keys(node)) {
      if (key === ":@" || key === "#text") {
        if (key === "#text") {
          const t = String(node[key] ?? "").trim();
          if (t) segments.push(t);
        }
        continue;
      }
      if (SKIP_TAGS.has(key)) continue;
      if (key === "Tu") {
        const t = extractTu(nodeChildren(node, key)).trim();
        if (t) segments.push(t);
      } else {
        walk(nodeChildren(node, key), segments);
      }
    }
  }
}

/**
 * Parse an SDL Trados TTX (TagEditor) file and extract the readable text,
 * preferring translated segments and discarding inline formatting tags.
 */
export function parseTtx(xml: string): string {
  const tree = parser.parse(xml) as XmlNode[];
  const segments: string[] = [];
  walk(tree, segments);

  const text = segments
    .join("\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  // Fallback: if structured walk found nothing, strip tags crudely.
  if (!text) {
    return xml
      .replace(/<ut\b[^>]*>[\s\S]*?<\/ut>/gi, "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }
  return text;
}
