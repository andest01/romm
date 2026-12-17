// @ts-check
import { sfcFragment, styleSrc } from "../utils/sfcStyles.js";

/** @type {import("eslint").Rule.RuleModule} */
export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Require every SFC <style> block to load a partner .css file through src.",
    },
    schema: [],
    messages: {
      inline:
        'Move this CSS into a partner file next to the view and load it with <style scoped src="@/…/name.css">.',
    },
  },
  create(context) {
    return {
      Program() {
        for (const node of sfcFragment(context)?.children ?? []) {
          if (node.type !== "VElement" || node.name !== "style") continue;
          if (styleSrc(node) !== null) continue;
          const [start, end] = node.range;
          context.report({
            loc: {
              start: context.sourceCode.getLocFromIndex(start),
              end: context.sourceCode.getLocFromIndex(end),
            },
            messageId: "inline",
          });
        }
      },
    };
  },
};
