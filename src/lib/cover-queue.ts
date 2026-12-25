const MAX_ACTIVE = 4;

let active = 0;
const waiting: Array<() => void> = [];

export function acquireCoverSlot(): Promise<() => void> {
  return new Promise((resolve) => {
    const grant = () => {
      active += 1;
      let released = false;
      resolve(() => {
        if (released) return;
        released = true;
        active -= 1;
        const next = waiting.shift();
        if (next) next();
      });
    };
    if (active < MAX_ACTIVE) grant();
    else waiting.push(grant);
  });
}
