// @ts-check
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import postcss from "postcss";

const SRC_ROOT = fileURLToPath(new URL("../../src/", import.meta.url));

/**
 * @typedef {{ root: import("postcss").Root, start: number, tag?: [number, number] }} StyleRoot
 * @typedef {{ key: { name: string | { name: string } }, value: { value: string } | null }} SfcAttribute
 * @typedef {{ type: string, name?: string, range: [number, number], children?: SfcNode[], startTag?: { attributes: SfcAttribute[] } }} SfcNode
 */

/**
 * @param {SfcNode} node
 * @returns {string | null}
 */
export function styleSrc(node) {
  const attribute = node.startTag?.attributes.find(
    (candidate) => candidate.key.name === "src",
  );
  return attribute?.value?.value ?? null;
}

/**
 * @param {import("eslint").Rule.RuleContext} context
 * @param {string} src
 * @returns {string}
 */
function resolveSrc(context, src) {
  return src.startsWith("@/")
    ? resolve(SRC_ROOT, src.slice(2))
    : resolve(dirname(context.filename), src);
}

/**
 * @param {import("eslint").Rule.RuleContext} context
 * @param {SfcNode} node
 * @returns {StyleRoot | null}
 */
function partnerRoot(context, node) {
  const src = styleSrc(node);
  if (src === null) return null;
  try {
    return {
      root: postcss.parse(readFileSync(resolveSrc(context, src), "utf8")),
      start: 0,
      tag: node.range,
    };
  } catch {
    return null;
  }
}

/** @type {WeakMap<import("eslint").SourceCode, StyleRoot[]>} */
const parsed = new WeakMap();

/**
 * The SFC document fragment, or null for files that are not SFCs.
 * @param {import("eslint").Rule.RuleContext} context
 * @returns {SfcNode | null}
 */
export function sfcFragment(context) {
  const services =
    /** @type {{ getDocumentFragment?: () => SfcNode | null }} */ (
      context.sourceCode.parserServices ?? {}
    );
  return services.getDocumentFragment?.() ?? null;
}

/**
 * Each `<style>` block of an SFC parsed once per file, with its source offset.
 * @param {import("eslint").Rule.RuleContext} context
 * @returns {StyleRoot[]}
 */
export function sfcStyleRoots(context) {
  const { sourceCode } = context;
  const cached = parsed.get(sourceCode);
  if (cached) return cached;

  /** @type {StyleRoot[]} */
  const roots = [];
  for (const node of sfcFragment(context)?.children ?? []) {
    if (node.type !== "VElement" || node.name !== "style") continue;
    const partner = partnerRoot(context, node);
    if (partner) {
      roots.push(partner);
      continue;
    }
    const body = node.children?.[0];
    if (!body) continue;
    const [start, end] = body.range;
    try {
      roots.push({
        root: postcss.parse(sourceCode.text.slice(start, end)),
        start,
      });
    } catch {
      // Vite reports CSS it cannot parse, so the lint rules skip the block.
    }
  }
  parsed.set(sourceCode, roots);
  return roots;
}

/**
 * Absolute source range of a node inside a parsed style block.
 * @param {StyleRoot} block
 * @param {import("postcss").AnyNode} node
 * @returns {[number, number]}
 */
export function rangeOf(block, node) {
  if (block.tag) return [block.tag[0], block.tag[0]];
  return [
    block.start + (node.source?.start?.offset ?? 0),
    block.start + (node.source?.end?.offset ?? 0),
  ];
}
