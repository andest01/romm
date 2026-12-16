import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { WAYPOINTS_TUTORIAL_GLOSSARY } from "./tutorial.glossary";
import {
  WAYPOINTS_TUTORIAL_KEY,
  WAYPOINTS_TUTORIAL_KEY_ORDER,
  WAYPOINTS_TUTORIAL_KEY_STYLES,
} from "./tutorial.key";
import { WAYPOINTS_TUTORIAL_GLOBALS } from "./tutorial.stage";

const WAYPOINTS_TUTORIAL_GLOSSARY_STYLES = `
  ${WAYPOINTS_TUTORIAL_KEY_STYLES}
  .tutorial-glossary { box-sizing: border-box; min-height: 100vh; padding: var(--r-space-5) var(--r-space-6); color: var(--r-color-fg); background: var(--r-color-bg); font-size: 16px; }
  .tutorial-glossary h1 { margin: 0 0 var(--r-space-1); font-size: 32px; }
  .tutorial-glossary__lede { margin: 0 0 var(--r-space-5); max-width: 60ch; color: var(--r-color-fg-secondary); }
  .tutorial-glossary__key { margin: 0 0 var(--r-space-5); padding: var(--r-space-4); border: 1px solid var(--r-color-border); border-radius: var(--r-radius-md); background: var(--r-color-surface); }
  .tutorial-glossary__key h2, .tutorial-glossary__group h2 { margin: 0 0 var(--r-space-3); font-size: 14px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--r-color-fg-secondary); }
  .tutorial-glossary__key ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: var(--r-space-3) var(--r-space-5); margin: 0; padding: 0; list-style: none; }
  .tutorial-glossary__key li { display: grid; grid-template-columns: auto 1fr; gap: 2px var(--r-space-3); align-items: center; padding-inline-start: var(--r-space-3); border-inline-start: 4px solid var(--key); }
  .tutorial-glossary__key li .tutorial-swatch { grid-row: span 2; width: 32px; height: 24px; }
  .tutorial-glossary__key strong { font-size: 15px; }
  .tutorial-glossary__key small { font-size: 13px; color: var(--r-color-fg-secondary); }
  .tutorial-glossary__groups { display: grid; grid-template-columns: repeat(auto-fill, minmax(360px, 1fr)); gap: var(--r-space-4); }
  .tutorial-glossary__group { padding: var(--r-space-4); border: 1px solid var(--r-color-border); border-radius: var(--r-radius-md); background: var(--r-color-surface); }
  .tutorial-glossary dl { display: grid; gap: var(--r-space-3); margin: 0; }
  .tutorial-glossary dl > div[data-tutorial-key] { margin-inline-start: calc(-1 * var(--r-space-2)); padding-inline-start: var(--r-space-2); border-inline-start: 4px solid var(--key); }
  .tutorial-glossary dt { display: flex; flex-wrap: wrap; align-items: center; gap: var(--r-space-2); font-weight: 700; }
  .tutorial-glossary dd { margin: 2px 0 0; }
  .tutorial-glossary__alias, .tutorial-glossary__where { font-size: 12px; font-weight: 400; color: var(--r-color-fg-secondary); }
  .tutorial-glossary__where { font-family: var(--r-font-mono, monospace); }
`;

const meta: Meta = {
  title: "Waypoints/Glossary",
  globals: WAYPOINTS_TUTORIAL_GLOBALS,
  parameters: { layout: "fullscreen" },
};

export default meta;

export const Glossary: StoryObj = {
  render: () => ({
    setup() {
      return {
        groups: WAYPOINTS_TUTORIAL_GLOSSARY,
        key: WAYPOINTS_TUTORIAL_KEY,
        keyOrder: WAYPOINTS_TUTORIAL_KEY_ORDER,
        styles: WAYPOINTS_TUTORIAL_GLOSSARY_STYLES,
      };
    },
    template: `
      <div class="tutorial-glossary">
        <component is="style">{{ styles }}</component>
        <h1>Glossary</h1>
        <p class="tutorial-glossary__lede">One word per idea. Where the code says something different, the code's word is listed beside it, and so is the attribute or constant where the idea lives. A coloured edge means the idea has a colour: the same colour marks it on the page, in the matrix and in the log.</p>
        <section class="tutorial-glossary__key" aria-labelledby="tutorial-glossary-key">
          <h2 id="tutorial-glossary-key">Colour key</h2>
          <ul>
            <li v-for="name in keyOrder" :key="name" :data-tutorial-key="name">
              <span class="tutorial-swatch" :data-tutorial-key="name" aria-hidden="true"></span>
              <strong>{{ key[name].label }}</strong>
              <small>{{ key[name].meaning }} Drawn as {{ key[name].drawn }}.</small>
            </li>
          </ul>
        </section>
        <div class="tutorial-glossary__groups">
          <section v-for="group in groups" :key="group.title" class="tutorial-glossary__group">
            <h2>{{ group.title }}</h2>
            <dl>
              <div v-for="item in group.terms" :key="item.term" :data-tutorial-key="item.key">
                <dt>
                  <span v-if="item.key" class="tutorial-swatch" :data-tutorial-key="item.key" aria-hidden="true"></span>
                  {{ item.term }}
                  <span v-if="item.alias" class="tutorial-glossary__alias">also: {{ item.alias }}</span>
                  <span v-if="item.where" class="tutorial-glossary__where">{{ item.where }}</span>
                </dt>
                <dd>{{ item.meaning }}</dd>
              </div>
            </dl>
          </section>
        </div>
      </div>`,
  }),
};
