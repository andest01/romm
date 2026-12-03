import { flushPromises, mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { defineComponent } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";
import storeGalleryFilter from "@/stores/galleryFilter";
import storePlatforms from "@/stores/platforms";
import { platformFixture } from "@/utils/platform.fixtures";
import { useGalleryFilterUrl } from "./index";

async function mountAt(path: string) {
  storePlatforms().set([platformFixture({ id: 3 })]);
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: "/search", component: { render: () => null } }],
  });
  await router.push(path);
  mount(
    defineComponent({
      setup() {
        useGalleryFilterUrl();
        return () => null;
      },
    }),
    { global: { plugins: [router] } },
  );
  await flushPromises();
  return router;
}

describe("useGalleryFilterUrl release year", () => {
  it("reads the year range from the URL", async () => {
    await mountAt("/search?yearMin=1997&yearMax=2003");

    expect(storeGalleryFilter().selectedReleaseYearMin).toBe(1997);
    expect(storeGalleryFilter().selectedReleaseYearMax).toBe(2003);
  });

  it("ignores a year the API would reject", async () => {
    await mountAt("/search?yearMin=0&yearMax=10000");

    expect(storeGalleryFilter().selectedReleaseYearMin).toBeNull();
    expect(storeGalleryFilter().selectedReleaseYearMax).toBeNull();
  });

  it("writes the range back to the URL", async () => {
    const router = await mountAt("/search");

    storeGalleryFilter().setSelectedFilterReleaseYears(1997, null);
    await new Promise((resolve) => setTimeout(resolve, 300));
    await flushPromises();

    expect(router.currentRoute.value.query.yearMin).toBe("1997");
    expect(router.currentRoute.value.query).not.toHaveProperty("yearMax");
  });
});

describe("useGalleryFilterUrl platforms logic", () => {
  it("reads an exclusion from the URL", async () => {
    await mountAt("/search?platforms=3&platformsLogic=none");

    expect(storeGalleryFilter().platformsLogic).toBe("none");
  });

  it("includes the platforms of a link that names no logic", async () => {
    const router = await mountAt("/search?platforms=3&platformsLogic=none");

    await router.push("/search?platforms=3");
    await flushPromises();

    expect(storeGalleryFilter().platformsLogic).toBe("any");
  });

  it("keeps a toggle picked before any platform", async () => {
    const router = await mountAt("/search");
    storeGalleryFilter().setPlatformsLogic("none");

    await router.push("/search?search=mario");
    await flushPromises();

    expect(storeGalleryFilter().platformsLogic).toBe("none");
  });
});
