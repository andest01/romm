// @ts-check

const STATEMENT_CALLEE = /^(define[A-Z]\w*|withDefaults|use[A-Z]\w*|provide)$/;
const TYPE_DECLARATIONS = new Set([
  "TSInterfaceDeclaration",
  "TSTypeAliasDeclaration",
]);

/**
 * @typedef {import("estree").Node | import("estree").SpreadElement | import("estree").PrivateIdentifier | null | undefined} Part
 */

/**
 * @param {Part} node
 * @param {boolean} inArrow
 * @returns {import("estree").Node | null}
 */
function firstLogic(node, inArrow) {
  if (!node) return null;
  /** @type {any} */
  const n = node;
  switch (n.type) {
    case "Identifier":
    case "Literal":
    case "PrivateIdentifier":
    case "ThisExpression":
      return null;
    case "TemplateLiteral":
      return firstOf(n.expressions, inArrow);
    case "MemberExpression":
      return (
        firstLogic(n.object, inArrow) ??
        (n.computed ? firstLogic(n.property, inArrow) : null)
      );
    case "ChainExpression":
    case "SpreadElement":
    case "TSSatisfiesExpression":
    case "TSInstantiationExpression":
      return firstLogic(n.expression ?? n.argument, inArrow);
    case "CallExpression":
    case "NewExpression":
      return firstLogic(n.callee, inArrow) ?? firstOf(n.arguments, inArrow);
    case "ArrayExpression":
      return firstOf(n.elements, inArrow);
    case "ObjectExpression":
      return firstOf(n.properties, inArrow);
    case "Property":
      return (
        (n.computed ? firstLogic(n.key, inArrow) : null) ??
        firstLogic(n.value, inArrow)
      );
    case "ArrowFunctionExpression":
      return inArrow || n.body.type === "BlockStatement"
        ? n
        : firstLogic(n.body, true);
    default:
      return n;
  }
}

/**
 * @param {readonly Part[]} nodes
 * @param {boolean} inArrow
 * @returns {import("estree").Node | null}
 */
function firstOf(nodes, inArrow) {
  for (const node of nodes) {
    const found = firstLogic(node, inArrow);
    if (found) return found;
  }
  return null;
}

/**
 * @param {any} statement
 * @returns {boolean}
 */
function isMacroCall(statement) {
  return (
    statement.type === "ExpressionStatement" &&
    statement.expression.type === "CallExpression" &&
    statement.expression.callee.type === "Identifier" &&
    STATEMENT_CALLEE.test(statement.expression.callee.name)
  );
}

/**
 * @param {any} statement
 * @returns {boolean}
 */
function isTypeOnly(statement) {
  if (TYPE_DECLARATIONS.has(statement.type)) return true;
  if (statement.type !== "ExportNamedDeclaration") return false;
  return statement.declaration
    ? TYPE_DECLARATIONS.has(statement.declaration.type)
    : statement.exportKind === "type";
}

/** @type {import("eslint").Rule.RuleModule} */
export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Keep a view to bindings: imports, macros, composables and `const x = computed(() => helper(...))`; logic lives in a tested .ts module.",
    },
    schema: [],
    messages: {
      statement:
        "A view only imports, declares types, calls macros or composables, and binds consts. Move this {{type}} into a .ts helper.",
      logic:
        "A view binds values; it does not decide them. Move this {{type}} into a .ts helper and bind its result.",
      mutable: "Bind with const; a view keeps no local variables.",
    },
  },
  create(context) {
    if (!context.filename.endsWith(".vue")) return {};

    /** @param {import("estree").Node | null} found */
    const reportLogic = (found) => {
      if (found) {
        context.report({
          node: found,
          messageId: "logic",
          data: { type: found.type },
        });
      }
    };

    /** @param {any} container */
    const checkTemplate = (container) => {
      const expression = container.expression;
      if (!expression) return;
      if (expression.type === "VForExpression") {
        reportLogic(firstLogic(expression.right, true));
        return;
      }
      if (expression.type === "VOnExpression") {
        for (const statement of expression.body) {
          if (statement.type === "ExpressionStatement") {
            reportLogic(firstLogic(statement.expression, true));
          } else {
            context.report({
              node: statement,
              messageId: "statement",
              data: { type: statement.type },
            });
          }
        }
        return;
      }
      if (
        expression.type === "VSlotScopeExpression" ||
        expression.type === "VGenericExpression"
      ) {
        return;
      }
      reportLogic(firstLogic(expression, true));
    };

    const scriptVisitor = {
      /** @param {import("estree").Program} program */
      Program(program) {
        for (const statement of program.body) {
          if (statement.type === "ImportDeclaration" || isTypeOnly(statement)) {
            continue;
          }
          if (isMacroCall(statement)) {
            /** @type {any} */
            const call = statement;
            reportLogic(firstOf(call.expression.arguments, false));
            continue;
          }
          if (statement.type === "VariableDeclaration") {
            if (statement.kind !== "const") {
              context.report({ node: statement, messageId: "mutable" });
              continue;
            }
            for (const declarator of statement.declarations) {
              reportLogic(firstLogic(declarator.init, false));
            }
            continue;
          }
          context.report({
            node: statement,
            messageId: "statement",
            data: { type: statement.type },
          });
        }
      },
    };

    const services = context.sourceCode.parserServices;
    if (!services?.defineTemplateBodyVisitor) return scriptVisitor;
    return services.defineTemplateBodyVisitor(
      { VExpressionContainer: checkTemplate },
      scriptVisitor,
    );
  },
};
