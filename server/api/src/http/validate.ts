import type { Context } from 'hono'
import type { z } from 'zod'
import { ApiError } from './context'

/** The request body, checked against a schema. Bad JSON and a bad shape get the same plain answer. */
export async function body<S extends z.ZodType>(c: Context, schema: S): Promise<z.output<S>> {
  const r = schema.safeParse(await c.req.json().catch(() => undefined))
  if (!r.success) throw new ApiError(400, 'bad_input')
  return r.data
}
