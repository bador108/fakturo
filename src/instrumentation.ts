import type { Instrumentation } from 'next'
import { logRuntimeError, runtimeArea } from '@/lib/runtime-log'

// Next 15 invokes this for uncaught server rendering, route and server action errors.
// The error and request contain business data, URLs and credentials, so neither is serialized.
export const onRequestError: Instrumentation.onRequestError = (_error, request, context) => {
  logRuntimeError({ source: 'request', area: runtimeArea(context.routePath), method: request.method, status: 500 })
}
