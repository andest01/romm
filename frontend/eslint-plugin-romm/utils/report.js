// @ts-check

/**
 * Report a problem over `length` characters starting at a source offset.
 * @param {import("eslint").Rule.RuleContext} context
 * @param {number} index
 * @param {number} length
 * @param {string} messageId
 * @param {Record<string, string>} [data]
 */
export function reportAt(context, index, length, messageId, data) {
  const { sourceCode } = context;
  const last = sourceCode.text.length;
  context.report({
    loc: {
      start: sourceCode.getLocFromIndex(Math.min(index, last)),
      end: sourceCode.getLocFromIndex(Math.min(index + length, last)),
    },
    messageId,
    data,
  });
}
