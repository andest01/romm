import eslintComments from "@eslint-community/eslint-plugin-eslint-comments";
import eslint from "@eslint/js";
import { vueTsConfigs, withVueTs } from "@vue/eslint-config-typescript";
import prettierConfig from "eslint-config-prettier/flat";
import { createTypeScriptImportResolver } from "eslint-import-resolver-typescript";
import functional from "eslint-plugin-functional";
import importX from "eslint-plugin-import-x";
import sonarjs from "eslint-plugin-sonarjs";
import vue from "eslint-plugin-vue";
import vuea11y from "eslint-plugin-vuejs-accessibility";
import globals from "globals";
import romm from "./eslint-plugin-romm/index.js";
import e2eConfig from "./eslint.e2e.config.js";

// Heavy modules that belong in a lazy chunk; add the next one here.
const heavyImports = [
  {
    group: ["md-editor-v3", "md-editor-v3/**"],
    allowTypeImports: true,
    message:
      "md-editor-v3 is heavy; render it through @/components/shared/asyncMarkdown.",
  },
  {
    group: [
      "**/markdownPreview",
      "**/markdownEditor",
      "**/MarkdownViewer.vue",
      "**/mdeditor",
    ],
    allowTypeImports: true,
    message:
      "This module bundles md-editor-v3; import it only from a lazy chunk.",
  },
];

const romCastRule = {
  selector:
    "TSAsExpression:matches([typeAnnotation.typeName.name=/^(SimpleRom|DetailedRom|SimpleRomSchema|DetailedRomSchema|RomFileSchema|RomUserSchema|RomMetadataSchema)$/], [typeAnnotation.elementType.typeName.name=/^(SimpleRom|DetailedRom|SimpleRomSchema|DetailedRomSchema|RomFileSchema)$/], [typeAnnotation.objectType.typeName.name=/^(SimpleRom|DetailedRom|SimpleRomSchema|DetailedRomSchema)$/])",
  message:
    "Build ROM fixtures with romFixture or detailedRomFixture from @/utils/rom.fixtures instead of a cast.",
};

const platformCastRule = {
  selector:
    "TSAsExpression[typeAnnotation.typeName.name=/^(Platform|PlatformSchema)$/]",
  message:
    "Build platform fixtures with platformFixture from @/utils/platform.fixtures instead of a cast.",
};

// Only object literals: reading a value back as one of these types is fine.
const modelCastRule = {
  selector:
    ":matches(TSAsExpression[expression.type='ObjectExpression'], TSAsExpression[expression.expression.type='ObjectExpression'])[typeAnnotation.typeName.name=/^(User|UserSchema|Collection|CollectionSchema|SaveSchema|StateSchema|AuditEventSchema)$/]",
  message:
    "Build users, collections, saves, states and audit events with their fixtures (userFixture, collectionFixture, saveFixture, stateFixture, makeAuditEvent) instead of casting an object literal.",
};

const opinionatedDirs = ["src/views/Gallery/Search2", "src/waypoints"];
/** @param {string} pattern */
const opinionatedFiles = (pattern) =>
  opinionatedDirs.map((dir) => `${dir}/**/${pattern}`);
const opinionatedSupport = [
  ...["*.test.ts", "*.stories.ts", "*.story.vue", "*.fixtures.ts"].flatMap(
    opinionatedFiles,
  ),
  "src/waypoints/tutorial/**",
];

/**
 * @param {"strictTypeChecked" | "stylisticTypeChecked"} name
 * @returns {import("eslint").Linter.RulesRecord}
 */
const typedRulesNamed = (name) =>
  Object.fromEntries(
    Object.entries(
      [vueTsConfigs[name]]
        .flat()
        .reduce((rules, config) => ({ ...rules, ...config.rules }), {}),
    ).filter(
      ([name]) =>
        name !== "@typescript-eslint/no-redundant-type-constituents" &&
        name !== "@typescript-eslint/no-unnecessary-type-assertion",
    ),
  );

/** @type {import("eslint").Linter.Config[]} */
const opinionatedConfig = [
  {
    files: [...opinionatedFiles("*.ts"), ...opinionatedFiles("*.vue")],
    linterOptions: { reportUnusedDisableDirectives: "error" },
    plugins: { "@eslint-community/eslint-comments": eslintComments },
    rules: {
      ...typedRulesNamed("strictTypeChecked"),
      ...typedRulesNamed("stylisticTypeChecked"),
      "@eslint-community/eslint-comments/require-description": "error",
      "@eslint-community/eslint-comments/no-unlimited-disable": "error",
      "@typescript-eslint/max-params": ["error", { max: 3 }],
      "@typescript-eslint/explicit-module-boundary-types": "error",
      "@typescript-eslint/switch-exhaustiveness-check": "error",
      "@typescript-eslint/consistent-type-assertions": [
        "error",
        { assertionStyle: "never" },
      ],
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { fixStyle: "inline-type-imports" },
      ],
      "@typescript-eslint/prefer-readonly": "error",
      "@typescript-eslint/no-confusing-void-expression": [
        "error",
        { ignoreArrowShorthand: true },
      ],
      "@typescript-eslint/restrict-template-expressions": [
        "error",
        { allowNumber: true },
      ],
      "@typescript-eslint/no-meaningless-void-operator": "off",
      "@typescript-eslint/consistent-indexed-object-style": "off",
      "@typescript-eslint/prefer-optional-chain": "off",
      "@typescript-eslint/no-unnecessary-condition": "off",
      "@typescript-eslint/strict-boolean-expressions": "off",
      "no-param-reassign": ["error", { props: true }],
      "prefer-const": "error",
      "no-var": "error",
      "no-nested-ternary": "error",
      "no-else-return": "error",
      "func-style": ["error", "declaration", { allowArrowFunctions: true }],
      "import-x/no-mutable-exports": "error",
    },
  },
  {
    files: opinionatedFiles("*.ts"),
    rules: {
      "@typescript-eslint/no-unnecessary-condition": "error",
      "@typescript-eslint/strict-boolean-expressions": "error",
    },
  },
  {
    files: opinionatedSupport,
    rules: {
      "@typescript-eslint/consistent-type-assertions": [
        "error",
        { assertionStyle: "as", objectLiteralTypeAssertions: "never" },
      ],
      "vue/one-component-per-file": "off",
    },
  },
  {
    files: opinionatedFiles("*.ts"),
    ignores: opinionatedSupport,
    plugins: { functional, sonarjs },
    rules: {
      "functional/no-let": "error",
      "functional/immutable-data": [
        "error",
        { ignoreClasses: true, ignoreAccessorPattern: ["**.value"] },
      ],
      "sonarjs/cognitive-complexity": ["error", 8],
      "max-depth": ["error", { max: 2 }],
      "max-lines-per-function": [
        "error",
        { max: 30, skipBlankLines: true, skipComments: true },
      ],
      "max-nested-callbacks": ["error", { max: 3 }],
      "max-lines": [
        "error",
        { max: 200, skipBlankLines: true, skipComments: true },
      ],
      "import-x/max-dependencies": [
        "error",
        { max: 10, ignoreTypeImports: true },
      ],
    },
  },
  {
    files: opinionatedFiles("*.vue"),
    plugins: { romm },
    rules: {
      "romm/view-binds-only": "error",
      "romm/style-in-partner-file": "error",
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "vue",
              importNames: [
                "ref",
                "reactive",
                "shallowRef",
                "shallowReactive",
                "customRef",
              ],
              message:
                "A view keeps no state: take it from props, a store or a composable.",
            },
          ],
          patterns: heavyImports,
        },
      ],
      "max-lines": ["error", { max: 400 }],
      "vue/max-lines-per-block": [
        "error",
        { script: 80, template: 150, style: 300, skipBlankLines: true },
      ],
      "vue/max-props": ["error", { maxProps: 6 }],
      "vue/max-template-depth": ["error", { maxDepth: 6 }],
      "vue/no-unused-properties": "error",
      "vue/no-unused-refs": "error",
      "vue/require-typed-ref": "error",
      "vue/no-ref-object-reactivity-loss": "error",
      "vue/no-setup-props-reactivity-loss": "error",
      "vue/require-explicit-slots": "error",
      "vue/define-macros-order": "error",
      "vue/prefer-true-attribute-shorthand": "error",
      "vue/no-root-v-if": "error",
      "vue/prefer-use-template-ref": "error",
    },
  },
  {
    files: opinionatedFiles("*.story.vue"),
    rules: {
      "romm/view-binds-only": "off",
      "@typescript-eslint/no-restricted-imports": [
        "error",
        { patterns: heavyImports },
      ],
    },
  },
];

export default withVueTs(
  eslint.configs.recommended,
  vueTsConfigs.recommendedTypeChecked,
  ...vue.configs["flat/recommended"],
  ...vuea11y.configs["flat/recommended"],
  importX.flatConfigs.recommended,
  importX.flatConfigs.typescript,
  {
    // Only the cycle rule below earns its keep; the rest of the preset
    // re-reports what vue-tsc already catches, at a module graph per rule.
    rules: {
      "import-x/no-unresolved": "off",
      "import-x/named": "off",
      "import-x/namespace": "off",
      "import-x/default": "off",
      "import-x/export": "off",
      "import-x/no-named-as-default": "off",
      "import-x/no-named-as-default-member": "off",
    },
  },
  // Global ignore (object with only `ignores` = applies everywhere).
  {
    ignores: [
      "src/__generated__/**",
      // Build and coverage output: generated, so nothing here is fixable in
      // source. These only take effect in an `ignores`-only config object.
      "dist/**",
      "dist-ssr/**",
      "dev-dist/**",
      "storybook-static/**",
      "coverage/**",
      "e2e/.output/**",
    ],
  },
  {
    ignores: [
      "logs",
      "*.log",
      "npm-debug.log*",
      "yarn-debug.log*",
      "yarn-error.log*",
      "pnpm-debug.log*",
      "lerna-debug.log*",
      "node_modules",
      ".DS_Store",
      "*.local",
      "*.config.js",
      "src/plugins/*.d.ts",
    ],
    languageOptions: {
      globals: {
        ...globals.browser,
      },
    },
    rules: {
      "vue/multi-word-component-names": "off",
      "vue/valid-v-slot": "off",
      "vue/no-use-v-if-with-v-for": "off",
      "vue/component-name-in-template-casing": [
        "error",
        "PascalCase",
        {
          registeredComponentsOnly: true,
        },
      ],
      "vue/prop-name-casing": ["error", "camelCase"],
      "vue/attribute-hyphenation": ["error", "always"],
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
    },
  },
  {
    files: [
      "src/islands/music/utils/gmeAudioWorklet.js",
      "src/utils/pico8AudioWorklet.js",
    ],
    languageOptions: { globals: globals.audioWorklet },
  },
  // Import cycles. The resolver has to be the one that reads tsconfig `paths`,
  // or `@/*` goes unresolved and the rule silently passes.
  {
    files: ["src/**/*.ts", "src/**/*.vue"],
    settings: {
      "import-x/resolver-next": [
        createTypeScriptImportResolver({
          project: "./tsconfig.app.json",
          extensions: [".ts", ".d.ts", ".tsx", ".vue", ".js", ".mjs", ".json"],
        }),
      ],
    },
    rules: {
      // Lazy route components make the router reachable from the views it
      // renders; that edge is resolved at runtime, so it is not a real cycle.
      "import-x/no-cycle": [
        "error",
        {
          maxDepth: 15,
          allowUnsafeDynamicCyclicDependency: true,
          ignoreExternal: true,
        },
      ],
    },
  },
  // The md-editor config (raw HTML, XSS filter) runs from the module the bare
  // `md-editor-v3` alias points at; a deep import would skip it.
  {
    files: ["src/**/*.ts", "src/**/*.vue"],
    ignores: ["src/plugins/mdeditor.ts", "src/plugins/mdeditor-dist.d.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              // Any subpath except a stylesheet.
              regex: "^md-editor-v3/(?!.*\\.css$)",
              message:
                "Import from md-editor-v3 so the config in src/plugins/mdeditor.ts applies.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/**/*.ts", "src/**/*.vue"],
    ignores: [
      // The lazy-loaded md-editor modules, the editor's global config, and the
      // view that reaches md-editor only through an async chunk.
      "src/plugins/mdeditor*.ts",
      "src/components/shared/markdown*.ts",
      "src/components/GameDetails/MarkdownViewer.vue",
    ],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        { patterns: heavyImports },
      ],
    },
  },
  // v2 primitives: no stores, services, i18n, emitter, or product domain.
  {
    files: ["src/lib/**/*.ts", "src/lib/**/*.vue"],
    ignores: ["**/*.stories.ts", "**/*.test.ts", "**/*.spec.ts"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          paths: [
            { name: "pinia", message: "Primitives take state via props." },
            {
              name: "vue-i18n",
              message:
                "Primitives take text via props, slots, or useChromeLabels().",
            },
            { name: "axios", message: "Primitives do not fetch." },
            {
              name: "vue-router",
              importNames: ["useRouter", "useRoute"],
              message: "Primitives accept a RouterLink `to`, not the router.",
            },
          ],
          // Rule options replace, not merge, across blocks, so repeat the heavy list.
          patterns: heavyImports,
        },
      ],
      // Matches resolved files, so every alias and relative spelling is covered.
      "import-x/no-restricted-paths": [
        "error",
        {
          zones: [
            {
              from: ["./src/services", "./src/stores"],
              message:
                "Primitives do not use services or stores; move this to a shared or feature composite.",
            },
            {
              from: "./src/__generated__",
              message:
                "Backend types are product domain; primitives take generic props.",
            },
            {
              from: "./src/types/emitter.d.ts",
              message: "Primitives do not use the emitter.",
            },
            {
              from: "./src/locales",
              message:
                "Primitives take text via props, slots, or useChromeLabels().",
            },
            {
              from: "./src/plugins/router.ts",
              message: "Primitives accept a RouterLink `to`, not the router.",
            },
            {
              from: [
                "./src/components",
                "./src/composables/usePlatformIconCache",
              ],
              message:
                "Primitives cannot depend on composites or domain composables.",
            },
          ].map((zone) => ({ target: "./src/lib", ...zone })),
        },
      ],
    },
  },
  // v2 SFC shape, from the frontend-components skill.
  {
    files: ["src/**/*.vue"],
    rules: {
      "vue/block-lang": ["error", { script: { lang: "ts" } }],
      "vue/component-api-style": ["error", ["script-setup"]],
      "vue/block-order": [
        "error",
        {
          order: ["script", "template", "style[scoped]", "style:not([scoped])"],
        },
      ],
      "vue/define-props-declaration": ["error", "type-based"],
      "vue/define-emits-declaration": ["error", "type-based"],
    },
  },
  // Repo rules without a stock equivalent live in ./eslint-plugin-romm.
  {
    files: ["src/**/*.ts", "src/**/*.vue"],
    plugins: { romm },
    rules: {
      "romm/no-color-literal": "error",
      "romm/no-dynamic-mdi-name": "error",
      "romm/no-layout-media-query": "error",
      "romm/no-safe-area-env": "error",
    },
  },
  // Stored preferences follow the signed-in user.
  {
    files: ["src/**/*.ts", "src/**/*.vue"],
    ignores: [
      "**/*.stories.ts",
      "**/*.test.ts",
      "src/composables/useUserLocalStorage.ts",
    ],
    plugins: { romm },
    rules: { "romm/no-unscoped-local-storage": "error" },
  },
  // The app's vitest project resets mocks, stubs and envs before every test.
  {
    files: ["src/**/*.test.ts"],
    plugins: { romm },
    rules: { "romm/no-redundant-mock-reset": "error" },
  },
  {
    files: ["src/**/*.ts", "src/**/*.vue"],
    ignores: ["**/*.stories.ts", "**/*.test.ts", "src/utils/autofocus.ts"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "CallExpression[callee.property.name='focus']",
          message:
            "Focus through focusFromInput from @/utils/autofocus, so keyboard and gamepad moves show the focus ring.",
        },
        {
          selector:
            "CallExpression[callee.object.name='emitter'][callee.property.name='on']",
          message:
            "Subscribe with useEmitterEvent from @/composables/useEmitterEvent, which unsubscribes when the component unmounts.",
        },
      ],
    },
  },
  {
    files: ["src/**/*.test.ts"],
    rules: {
      "no-restricted-syntax": [
        "error",
        romCastRule,
        platformCastRule,
        modelCastRule,
      ],
    },
  },
  {
    files: ["src/**/*.stories.ts"],
    rules: {
      "no-restricted-syntax": [
        "error",
        romCastRule,
        platformCastRule,
        modelCastRule,
      ],
    },
  },
  // Typed lint cannot resolve SFC imports or `<script setup generic>`, so
  // component types reach it as `any`: unions with one look redundant and
  // assertions to one look unnecessary, though vue-tsc needs both.
  {
    rules: {
      "@typescript-eslint/no-redundant-type-constituents": "off",
      "@typescript-eslint/no-unnecessary-type-assertion": "off",
    },
  },
  {
    // `expect(obj.method)` reads a spy without calling it.
    files: ["**/*.test.ts"],
    rules: { "@typescript-eslint/unbound-method": "off" },
  },
  // These files read raw `localStorage` keys that hold users' saved settings.
  {
    files: [
      "src/components/Player/EmulatorJSPlayer.vue",
      "src/views/Player/emulatorJSRuntime.ts",
      "src/views/Player/emulatorJSRuntime.test.ts",
    ],
    rules: {
      "@typescript-eslint/no-base-to-string": "off",
      "@typescript-eslint/no-misused-promises": "off",
      "@typescript-eslint/require-await": "off",
      "@typescript-eslint/restrict-template-expressions": "off",
      "@typescript-eslint/unbound-method": "off",
      "no-restricted-syntax": "off",
      "romm/no-unscoped-local-storage": "off",
    },
  },
  ...opinionatedConfig,
  // After the base configs, so its exceptions win.
  ...e2eConfig,
  // Keep last: Prettier owns formatting, so this switches off every
  // stylistic rule the two tools would otherwise fight over.
  prettierConfig,
);
