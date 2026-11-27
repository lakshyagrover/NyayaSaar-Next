export async function onRequestError(error, request, context) {
  console.error('[Server error]', {
    message: error.message,
    method: request.method,
    path: request.path,
    route: context.routePath,
    type: context.routeType,
  })
}
