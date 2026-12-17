import rule from "./style-in-partner-file.js";
import { ruleTester, sfc, sfcTemplate } from "./testing";

const inline = { messageId: "inline" };

function partner(src: string) {
  return {
    code: `<script setup lang="ts"></script>\n<template><div /></template>\n<style scoped src="${src}"></style>\n`,
    filename: "A.vue",
  };
}

ruleTester.run("style-in-partner-file", rule, {
  valid: [
    sfcTemplate("<div />"),
    partner("@/views/Gallery/Search2/Search2.layout.css"),
    partner("./A.css"),
    { code: "const a = 1;", filename: "a.ts" },
  ],
  invalid: [
    { ...sfc(".a { color: red; }"), errors: [inline] },
    {
      code: `<script setup lang="ts"></script>\n<template><div /></template>\n<style scoped src="./A.css"></style>\n<style>\n.b {}\n</style>\n`,
      filename: "A.vue",
      errors: [inline],
    },
  ],
});
