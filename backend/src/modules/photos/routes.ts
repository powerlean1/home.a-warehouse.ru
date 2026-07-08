import type { FastifyInstance } from 'fastify'
import { handleRouteError, requireAuth } from '../../plugins/context.js'
import * as photoService from './service.js'

export async function registerPhotoRoutes(app: FastifyInstance) {
  app.post('/photos', { preHandler: requireAuth }, async (request, reply) => {
    try {
      const file = await request.file()
      if (!file) {
        return reply.status(400).send({ error: 'File is required' })
      }

      const buffer = await file.toBuffer()
      const photoId = await photoService.uploadItemPhoto(
        request.ctx.db,
        request.ctx.s3,
        request.ctx.env,
        request.userId!,
        buffer,
        file.mimetype,
      )

      return { id: photoId }
    } catch (error) {
      return handleRouteError(error, reply)
    }
  })

  app.get<{ Params: { id: string } }>(
    '/photos/:id',
    { preHandler: requireAuth },
    async (request, reply) => {
      try {
        const photo = await photoService.getPhotoForUser(
          request.ctx.db,
          request.ctx.s3,
          request.ctx.env,
          request.userId!,
          request.params.id,
        )
        return reply
          .header('Content-Type', photo.mimeType)
          .header('Cache-Control', 'private, max-age=3600')
          .send(photo.body)
      } catch (error) {
        return handleRouteError(error, reply)
      }
    },
  )

  app.post<{ Body: { photoIds: string[] } }>(
    '/export/photos/tokens',
    { preHandler: requireAuth },
    async (request, reply) => {
      try {
        const urls = await photoService.createExportPhotoTokens(
          request.ctx.db,
          request.ctx.env,
          request.userId!,
          request.sessionId!,
          request.body.photoIds,
          request.ctx.env.FRONTEND_URL,
        )
        return { urls }
      } catch (error) {
        return handleRouteError(error, reply)
      }
    },
  )

  app.get<{ Params: { token: string } }>('/export/photos/:token', async (request, reply) => {
    try {
      const result = await photoService.resolveExportPhoto(
        request.ctx.db,
        request.ctx.s3,
        request.ctx.env,
        request.params.token,
      )

      if ('reason' in result) {
        const status = result.reason === 'expired' ? 410 : 404
        return reply.status(status).send({ error: result.reason })
      }

      return reply
        .header('Content-Type', result.mimeType)
        .header('Cache-Control', 'private, max-age=3600')
        .send(result.body)
    } catch (error) {
      return handleRouteError(error, reply)
    }
  })
}
