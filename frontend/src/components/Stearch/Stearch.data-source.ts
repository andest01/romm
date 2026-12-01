import type romApi from "@/services/api/rom";

/** Where roms and filter values come from: the real API in the app, a fake in
 *  stories and tests. Typed from `romApi`, so a fake must match the real shape. */
export interface StearchSource {
  readonly getRoms: (
    params: Parameters<typeof romApi.getRoms>[0],
  ) => Promise<Pick<Awaited<ReturnType<typeof romApi.getRoms>>, "data">>;
  readonly getFilterValues: (
    params: Parameters<typeof romApi.getFilterValues>[0],
  ) => Promise<
    Pick<Awaited<ReturnType<typeof romApi.getFilterValues>>, "data">
  >;
}
