import { tsRuleTester } from "./testing";
import rule from "./view-binds-only.js";

function view(script: string, template = "<div />") {
  return {
    code: `<script setup lang="ts">\n${script}\n</script>\n<template>${template}</template>\n`,
    filename: "A.vue",
  };
}

const logic = (type: string) => ({ messageId: "logic", data: { type } });
const statement = (type: string) => ({
  messageId: "statement",
  data: { type },
});

tsRuleTester.run("view-binds-only", rule, {
  valid: [
    view('import { computed } from "vue";'),
    view("defineOptions({ inheritAttrs: false });"),
    view("const props = withDefaults(defineProps<P>(), { current: false });"),
    view("const emit = defineEmits<E>();"),
    view("const { t } = useI18n();"),
    view('const root = useTemplateRef<HTMLElement>("root");'),
    view("useWaypointsFeel(root);"),
    view("const items = computed(() => search2GamesDisplayItems(props));"),
    view("const title = computed(() => props.rom.name);"),
    view("const attrs = computed(() => ({ ...a, ...b.value.root }));"),
    view('const close = () => emit("close");'),
    view("const label = helper;"),
    view("interface Local { a: string }"),
    view("export type Shared = { a: string };"),
    view(
      "const x = 1;",
      '<button :class="[`a-${status}`, cls]" @click="emit(\'open\', rom.id)">{{ t("x") }}</button>',
    ),
    view("", '<li v-for="item in items" :key="item.rom.id" v-bind="item" />'),
    view("", '<C><template #a="{ item }">{{ item }}</template></C>'),
    { code: "if (a) b();", filename: "a.ts" },
  ],
  invalid: [
    {
      ...view("const shown = computed(() => a.value && !b.value);"),
      errors: [logic("LogicalExpression")],
    },
    {
      ...view(
        'const cover = computed(() => { if (a) return "x"; return "y"; });',
      ),
      errors: [logic("ArrowFunctionExpression")],
    },
    {
      ...view('const status = (s: boolean) => (s ? "on" : "off");'),
      errors: [logic("ConditionalExpression")],
    },
    {
      ...view("function attrs() { return {}; }"),
      errors: [statement("FunctionDeclaration")],
    },
    {
      ...view("if (a) b();"),
      errors: [statement("IfStatement")],
    },
    {
      ...view("onMounted(() => start());"),
      errors: [statement("ExpressionStatement")],
    },
    {
      ...view("let count = 0;"),
      errors: [{ messageId: "mutable" }],
    },
    {
      ...view("const rom = value as Rom;"),
      errors: [logic("TSAsExpression")],
    },
    {
      ...view("useThing({ home: () => (a === b ? c : d) });"),
      errors: [logic("ConditionalExpression")],
    },
    {
      ...view("", '<div :hidden="!shown" />'),
      errors: [logic("UnaryExpression")],
    },
    {
      ...view("", '<div :hidden="view !== selected" />'),
      errors: [logic("BinaryExpression")],
    },
    {
      ...view("", '<div v-if="a || b" />'),
      errors: [logic("LogicalExpression")],
    },
    {
      ...view("", '<button @click="open = true" />'),
      errors: [logic("AssignmentExpression")],
    },
    {
      ...view(
        "",
        '<li v-for="item in items.filter((i) => i.on)" :key="item" />',
      ),
      errors: [logic("ArrowFunctionExpression")],
    },
    {
      ...view("const on = computed(() => items.value.filter((i) => i.on));"),
      errors: [logic("ArrowFunctionExpression")],
    },
  ],
});
