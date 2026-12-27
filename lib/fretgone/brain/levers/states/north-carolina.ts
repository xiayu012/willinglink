// North Carolina。做法见 /mnt/project-files/levers/state-reading.md。空表 = 还没读，rows 原样不动。
import type { Read, StateRead } from "./index";

const table: Record<string, Read | null> = {};

export default { state: "North Carolina", table } satisfies StateRead;
