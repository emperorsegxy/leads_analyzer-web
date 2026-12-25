import type { RequestEvent } from 'nuxt/server'
import { createError, defineHandler, readBody } from 'nuxt/server'
import type { ZodType } from 'zod'
import type { Me, Permission } from '#shared/contract'
import { can } from '#shared/contract'
import type { Backend } from './backend'

interface Context { event: RequestEvent, backend: Backend, me: Me }

/** Every API route goes through here: signed in, allowed, and with rules turned into clear errors. */
export function defineMemberHandler<T>(permission: Permission, run: (context: Context) => Promise<T>) {
  return defineHandler(async (event) => {
    const { user } = await requireUserSession(event)
    const backend = useBackend()
    const me = await backend.me(user.id)
    if (!me) {
      await clearUserSession(event)
      throw createError({ status: 401, message: 'You’ve been signed out.' })
    }
    // Read the role fresh each time, so a change takes effect straight away.
    if (!can(me.member.role, permission)) throw createError({ status: 403, message: 'Your role doesn’t allow that.' })
    try {
      return await run({ event, backend, me })
    }
    catch (error) {
      if (error instanceof RuleError) throw createError({ status: error.status, message: error.message })
      throw error
    }
  })
}

export async function readInput<T>(event: RequestEvent, schema: ZodType<T>): Promise<T> {
  const result = schema.safeParse(await readBody(event))
  if (!result.success) throw createError({ status: 422, message: result.error.issues[0]?.message ?? 'Check what you entered.' })
  return result.data
}
