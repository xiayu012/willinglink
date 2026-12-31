import type { MetadataRoute } from "next";
import { ANSWERS } from "@/lib/fretgone/open/answers";
import { FLOW_IDS, FLOWS, SITE, stateSlug } from "@/lib/fretgone/open/guides";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE}/` },
    { url: `${SITE}/open` },
    ...ANSWERS.map((a) => ({ url: `${SITE}/answers/${a.slug}` })),
    ...FLOW_IDS.flatMap((flow) => [
      { url: `${SITE}/open/${flow}` },
      ...FLOWS[flow].states.map((s) => ({
        url: `${SITE}/open/${flow}/${stateSlug(s)}`,
      })),
    ]),
  ];
}
