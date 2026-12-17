import type { StoryObj } from "@storybook/vue3-vite";
import { onMounted, shallowRef, useTemplateRef } from "vue";
import * as Playground from "@/views/Gallery/Search2/Search2.layout.playground.stories";
import { WAYPOINTS_ENGINE_REGISTRY } from "@/waypoints/engine/registry/registry";
import { WaypointsTutorialHud } from "@/waypoints/tutorial/tutorial.hud";
import { WAYPOINTS_TUTORIAL_STYLES } from "@/waypoints/tutorial/tutorial.stage";
import type { Waypoints } from "@/waypoints/waypoints.engine";

const meta: typeof Playground.default = {
  ...Playground.default,
  title: "Search2/Search2.layout.hud",
  parameters: {
    ...Playground.default.parameters,
    docs: {
      description: {
        component:
          "The Search2.layout Playground, unchanged, with the tutorial's HUD beside it. The HUD finds the layout's engine from the page and reads only what the engine reports, so the same debugger works on any layout built on useWaypoints.",
      },
    },
  },
  render: (args, context) => {
    const render = Playground.default.render;
    if (!render) throw new Error("The Playground story has no render");
    const playground = render(args, context);
    return {
      components: { Playground: playground, WaypointsTutorialHud },
      setup() {
        const host = useTemplateRef<HTMLElement>("host");
        const waypoints = shallowRef<Waypoints<string> | null>(null);
        onMounted(() => {
          waypoints.value = WAYPOINTS_ENGINE_REGISTRY.find(host.value);
        });
        return { waypoints, styles: WAYPOINTS_TUTORIAL_STYLES };
      },
      template: `
        <div class="tutorial-room">
          <component is="style">{{ styles }}</component>
          <div ref="host" class="tutorial-real"><Playground /></div>
          <WaypointsTutorialHud :waypoints="waypoints" />
        </div>`,
    };
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const RealLayout: Story = { name: "Real layout" };

export const BothPanelsOpen: Story = {
  args: { advancedSearchStatus: "revealed", detailsStatus: "revealed" },
};
