/** Unit shapes, each filling a 1 × 1 × 1 box centred on the origin (a dome sits on y = 0). `eyes:*` and `mouth:*` are drawn face planes. */
export type Shape = 'rbox' | 'box' | 'sphere' | 'dome' | 'capsule' | 'cone' | 'cylinder' | 'hex' | 'flare' | 'ring' | 'arc' | 'octa' | `eyes:${string}` | `mouth:${string}`
