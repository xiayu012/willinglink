import type { FeatureManifest } from "../types";
import { equalEnforcement } from "./equal-enforcement";
import { streetParking } from "./street-parking";
import { unauthorizedWork } from "./unauthorized-work";

// 全部说明书。加一个功能：在这个文件夹里加一个文件，再在这里加一行。漏了这一行，registry.test.ts 会报错。
export const MANIFESTS: FeatureManifest[] = [streetParking, equalEnforcement, unauthorizedWork];
