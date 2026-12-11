import type { MetadataRoute } from "next";
import { FLOW_IDS, FLOWS, SITE, stateSlug } from "@/lib/fretgone/open/guides";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE}/` },
    { url: `${SITE}/open` },
    ...FLOW_IDS.flatMap((flow) => [
      { url: `${SITE}/open/${flow}` },
      ...FLOWS[flow].states.map((s) => ({
        url: `${SITE}/open/${flow}/${stateSlug(s)}`,
      })),
    ]),
  ];
}
