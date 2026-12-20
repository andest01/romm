import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";
import type { LetterRange } from "@/composables/useGalleryVirtualItems";
import SectionTransport from "./SectionTransport.vue";

vi.mock("vue-i18n");

const RANGES: LetterRange[] = [
  { letter: "1994", start: 0, end: 212 },
  { letter: "1995", start: 212, end: 300 },
  { letter: "1996", start: 300, end: 310 },
];

function mountTransport(current: string) {
  return mount(SectionTransport, {
    props: {
      ranges: RANGES,
      current,
      label: (section: string) => `label:${section}`,
    },
    attachTo: document.body,
  });
}

type Wrapper = ReturnType<typeof mountTransport>;

function picks(wrapper: Wrapper) {
  return (wrapper.emitted("pick") ?? []).map(([section]) => section);
}

function previousButton(wrapper: Wrapper) {
  return wrapper.get("[aria-label='gallery.previous-section']");
}

function nextButton(wrapper: Wrapper) {
  return wrapper.get("[aria-label='gallery.next-section']");
}

let wrapper: Wrapper | undefined;

afterEach(() => {
  wrapper?.unmount();
  wrapper = undefined;
  document.body.innerHTML = "";
});

describe("SectionTransport", () => {
  it("steps to the neighbouring sections", async () => {
    wrapper = mountTransport("1995");

    await previousButton(wrapper).trigger("click");
    await nextButton(wrapper).trigger("click");

    expect(picks(wrapper)).toEqual(["1994", "1996"]);
  });

  it("disables back at the first section and forward at the last", async () => {
    wrapper = mountTransport("1994");
    expect(previousButton(wrapper).attributes("disabled")).toBeDefined();
    expect(nextButton(wrapper).attributes("disabled")).toBeUndefined();

    await wrapper.setProps({ current: "1996" });
    expect(previousButton(wrapper).attributes("disabled")).toBeUndefined();
    expect(nextButton(wrapper).attributes("disabled")).toBeDefined();
  });

  it("moves forward to the first section when none is on screen", async () => {
    wrapper = mountTransport("");

    expect(previousButton(wrapper).attributes("disabled")).toBeDefined();
    await nextButton(wrapper).trigger("click");

    expect(picks(wrapper)).toEqual(["1994"]);
  });

  it("shows the current section and its game count", () => {
    wrapper = mountTransport("1994");

    const selection = wrapper.get(".section-transport__selection");
    expect(selection.get(".section-transport__name").text()).toBe("label:1994");
    expect(selection.get(".section-transport__count").text()).toBe("212");
  });

  it("lists every section with its count and picks the chosen one", async () => {
    wrapper = mountTransport("1994");

    await wrapper.get(".r-select__field").trigger("click");
    await nextTick();

    const rows = Array.from(
      document.querySelectorAll<HTMLElement>(".section-transport__row"),
    );
    expect(
      rows.map((row) => [
        row.querySelector(".r-select__item-title")?.textContent,
        row.querySelector(".section-transport__count")?.textContent?.trim(),
      ]),
    ).toEqual([
      ["label:1994", "212"],
      ["label:1995", "88"],
      ["label:1996", "10"],
    ]);

    rows[2]!.click();

    expect(picks(wrapper)).toEqual(["1996"]);
  });
});
