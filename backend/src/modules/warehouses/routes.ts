import type { FastifyInstance } from 'fastify'
import { handleRouteError, requireAuth } from '../../plugins/context.js'
import * as warehouseService from '../warehouses/service.js'

export async function registerWarehouseRoutes(app: FastifyInstance) {
  app.get('/warehouses', { preHandler: requireAuth }, async (request, reply) => {
    try {
      return await warehouseService.listWarehouses(request.ctx.db, request.userId!)
    } catch (error) {
      return handleRouteError(error, reply)
    }
  })

  app.post<{ Body: { name: string; type: 'shelves' | 'boxes'; zoneNames?: string[] } }>(
    '/warehouses',
    { preHandler: requireAuth },
    async (request, reply) => {
      try {
        return await warehouseService.createWarehouse(request.ctx.db, request.userId!, request.body)
      } catch (error) {
        return handleRouteError(error, reply)
      }
    },
  )

  app.get<{ Params: { id: string } }>(
    '/warehouses/:id',
    { preHandler: requireAuth },
    async (request, reply) => {
      try {
        return await warehouseService.getWarehouse(request.ctx.db, request.userId!, request.params.id)
      } catch (error) {
        return handleRouteError(error, reply)
      }
    },
  )

  app.patch<{ Params: { id: string }; Body: { name?: string } }>(
    '/warehouses/:id',
    { preHandler: requireAuth },
    async (request, reply) => {
      try {
        return await warehouseService.updateWarehouse(
          request.ctx.db,
          request.userId!,
          request.params.id,
          request.body,
        )
      } catch (error) {
        return handleRouteError(error, reply)
      }
    },
  )

  app.delete<{ Params: { id: string } }>(
    '/warehouses/:id',
    { preHandler: requireAuth },
    async (request, reply) => {
      try {
        await warehouseService.deleteWarehouse(
          request.ctx.db,
          request.ctx.s3,
          request.ctx.env,
          request.userId!,
          request.params.id,
        )
        return reply.status(204).send()
      } catch (error) {
        return handleRouteError(error, reply)
      }
    },
  )

  app.get<{ Params: { id: string } }>(
    '/warehouses/:id/stats',
    { preHandler: requireAuth },
    async (request, reply) => {
      try {
        return await warehouseService.getWarehouseStats(
          request.ctx.db,
          request.userId!,
          request.params.id,
        )
      } catch (error) {
        return handleRouteError(error, reply)
      }
    },
  )

  app.get<{ Params: { id: string } }>(
    '/warehouses/:id/export',
    { preHandler: requireAuth },
    async (request, reply) => {
      try {
        const data = await warehouseService.exportWarehouseData(
          request.ctx.db,
          request.userId!,
          request.params.id,
        )
        if (!data) {
          return reply.status(404).send({ error: 'Warehouse not found' })
        }
        return data
      } catch (error) {
        return handleRouteError(error, reply)
      }
    },
  )

  app.get<{ Params: { warehouseId: string } }>(
    '/warehouses/:warehouseId/zones',
    { preHandler: requireAuth },
    async (request, reply) => {
      try {
        return await warehouseService.listZones(
          request.ctx.db,
          request.userId!,
          request.params.warehouseId,
        )
      } catch (error) {
        return handleRouteError(error, reply)
      }
    },
  )

  app.post<{ Params: { warehouseId: string }; Body: { name: string } }>(
    '/warehouses/:warehouseId/zones',
    { preHandler: requireAuth },
    async (request, reply) => {
      try {
        return await warehouseService.createZone(
          request.ctx.db,
          request.userId!,
          request.params.warehouseId,
          request.body.name,
        )
      } catch (error) {
        return handleRouteError(error, reply)
      }
    },
  )

  app.get<{ Params: { id: string } }>(
    '/zones/:id',
    { preHandler: requireAuth },
    async (request, reply) => {
      try {
        return await warehouseService.getZoneById(request.ctx.db, request.userId!, request.params.id)
      } catch (error) {
        return handleRouteError(error, reply)
      }
    },
  )

  app.delete<{ Params: { id: string } }>(
    '/zones/:id',
    { preHandler: requireAuth },
    async (request, reply) => {
      try {
        await warehouseService.deleteZone(
          request.ctx.db,
          request.ctx.s3,
          request.ctx.env,
          request.userId!,
          request.params.id,
        )
        return reply.status(204).send()
      } catch (error) {
        return handleRouteError(error, reply)
      }
    },
  )

  app.get<{ Params: { zoneId: string } }>(
    '/zones/:zoneId/shelves',
    { preHandler: requireAuth },
    async (request, reply) => {
      try {
        return await warehouseService.listShelvesByZone(
          request.ctx.db,
          request.userId!,
          request.params.zoneId,
        )
      } catch (error) {
        return handleRouteError(error, reply)
      }
    },
  )

  app.get<{ Params: { zoneId: string } }>(
    '/zones/:zoneId/boxes',
    { preHandler: requireAuth },
    async (request, reply) => {
      try {
        return await warehouseService.listBoxesByZone(
          request.ctx.db,
          request.userId!,
          request.params.zoneId,
        )
      } catch (error) {
        return handleRouteError(error, reply)
      }
    },
  )

  app.get<{ Params: { id: string } }>(
    '/shelves/:id',
    { preHandler: requireAuth },
    async (request, reply) => {
      try {
        return await warehouseService.getShelf(request.ctx.db, request.userId!, request.params.id)
      } catch (error) {
        return handleRouteError(error, reply)
      }
    },
  )

  app.get<{ Params: { id: string } }>(
    '/boxes/:id',
    { preHandler: requireAuth },
    async (request, reply) => {
      try {
        return await warehouseService.getBox(request.ctx.db, request.userId!, request.params.id)
      } catch (error) {
        return handleRouteError(error, reply)
      }
    },
  )

  app.post<{ Params: { zoneId: string }; Body: { name: string } }>(
    '/zones/:zoneId/shelves',
    { preHandler: requireAuth },
    async (request, reply) => {
      try {
        return await warehouseService.createShelf(
          request.ctx.db,
          request.userId!,
          request.params.zoneId,
          request.body.name,
        )
      } catch (error) {
        return handleRouteError(error, reply)
      }
    },
  )

  app.post<{ Params: { zoneId: string }; Body: { name: string; label?: string } }>(
    '/zones/:zoneId/boxes',
    { preHandler: requireAuth },
    async (request, reply) => {
      try {
        return await warehouseService.createBox(
          request.ctx.db,
          request.userId!,
          request.params.zoneId,
          request.body,
        )
      } catch (error) {
        return handleRouteError(error, reply)
      }
    },
  )

  app.patch<{
    Params: { id: string }
    Body: { name?: string; zoneId?: string; unassignedLabel?: string }
  }>('/shelves/:id', { preHandler: requireAuth }, async (request, reply) => {
    try {
      return await warehouseService.updateShelf(
        request.ctx.db,
        request.userId!,
        request.params.id,
        request.body,
      )
    } catch (error) {
      return handleRouteError(error, reply)
    }
  })

  app.delete<{ Params: { id: string } }>(
    '/shelves/:id',
    { preHandler: requireAuth },
    async (request, reply) => {
      try {
        await warehouseService.deleteShelf(
          request.ctx.db,
          request.ctx.s3,
          request.ctx.env,
          request.userId!,
          request.params.id,
        )
        return reply.status(204).send()
      } catch (error) {
        return handleRouteError(error, reply)
      }
    },
  )

  app.delete<{ Params: { id: string } }>(
    '/boxes/:id',
    { preHandler: requireAuth },
    async (request, reply) => {
      try {
        await warehouseService.deleteBox(
          request.ctx.db,
          request.ctx.s3,
          request.ctx.env,
          request.userId!,
          request.params.id,
        )
        return reply.status(204).send()
      } catch (error) {
        return handleRouteError(error, reply)
      }
    },
  )

  app.get<{ Params: { shelfId: string } }>(
    '/shelves/:shelfId/cells',
    { preHandler: requireAuth },
    async (request, reply) => {
      try {
        return await warehouseService.listCells(
          request.ctx.db,
          request.userId!,
          request.params.shelfId,
        )
      } catch (error) {
        return handleRouteError(error, reply)
      }
    },
  )

  app.get<{ Params: { id: string } }>(
    '/cells/:id',
    { preHandler: requireAuth },
    async (request, reply) => {
      try {
        return await warehouseService.getCell(request.ctx.db, request.userId!, request.params.id)
      } catch (error) {
        return handleRouteError(error, reply)
      }
    },
  )

  app.post<{ Params: { shelfId: string }; Body: { name: string } }>(
    '/shelves/:shelfId/cells',
    { preHandler: requireAuth },
    async (request, reply) => {
      try {
        return await warehouseService.createCell(
          request.ctx.db,
          request.userId!,
          request.params.shelfId,
          request.body.name,
        )
      } catch (error) {
        return handleRouteError(error, reply)
      }
    },
  )

  app.patch<{ Params: { id: string }; Body: { name?: string } }>(
    '/cells/:id',
    { preHandler: requireAuth },
    async (request, reply) => {
      try {
        return await warehouseService.updateCell(
          request.ctx.db,
          request.userId!,
          request.params.id,
          request.body,
        )
      } catch (error) {
        return handleRouteError(error, reply)
      }
    },
  )

  app.delete<{ Params: { id: string } }>(
    '/cells/:id',
    { preHandler: requireAuth },
    async (request, reply) => {
      try {
        await warehouseService.deleteCell(request.ctx.db, request.userId!, request.params.id)
        return reply.status(204).send()
      } catch (error) {
        return handleRouteError(error, reply)
      }
    },
  )

  app.get<{ Params: { parentId: string }; Querystring: { parentType: 'shelf' | 'box' } }>(
    '/containers/:parentId/items',
    { preHandler: requireAuth },
    async (request, reply) => {
      try {
        return await warehouseService.listItemsByParent(
          request.ctx.db,
          request.userId!,
          request.params.parentId,
          request.query.parentType,
        )
      } catch (error) {
        return handleRouteError(error, reply)
      }
    },
  )

  app.post<{
    Params: { parentId: string }
    Body: {
      parentType: 'shelf' | 'box'
      cellId?: string
      name: string
      article?: string
      quantity: number
      unit?: string
      photo?: string
      notes?: string
      tags?: string[]
      lowStockThreshold?: number
    }
  }>('/containers/:parentId/items', { preHandler: requireAuth }, async (request, reply) => {
    try {
      return await warehouseService.createItem(request.ctx.db, request.userId!, {
        parentId: request.params.parentId,
        ...request.body,
      })
    } catch (error) {
      return handleRouteError(error, reply)
    }
  })

  app.get<{ Params: { id: string } }>(
    '/items/:id',
    { preHandler: requireAuth },
    async (request, reply) => {
      try {
        return await warehouseService.getItem(request.ctx.db, request.userId!, request.params.id)
      } catch (error) {
        return handleRouteError(error, reply)
      }
    },
  )

  app.patch<{
    Params: { id: string }
    Body: Partial<{
      cellId?: string
      name: string
      article?: string
      quantity: number
      unit?: string
      photo?: string
      notes?: string
      tags?: string[]
      lowStockThreshold?: number
    }>
  }>('/items/:id', { preHandler: requireAuth }, async (request, reply) => {
    try {
      return await warehouseService.updateItem(
        request.ctx.db,
        request.ctx.s3,
        request.ctx.env,
        request.userId!,
        request.params.id,
        request.body,
      )
    } catch (error) {
      return handleRouteError(error, reply)
    }
  })

  app.delete<{ Params: { id: string } }>(
    '/items/:id',
    { preHandler: requireAuth },
    async (request, reply) => {
      try {
        await warehouseService.deleteItem(
          request.ctx.db,
          request.ctx.s3,
          request.ctx.env,
          request.userId!,
          request.params.id,
        )
        return reply.status(204).send()
      } catch (error) {
        return handleRouteError(error, reply)
      }
    },
  )

  app.get<{ Params: { warehouseId: string } }>(
    '/warehouses/:warehouseId/items',
    { preHandler: requireAuth },
    async (request, reply) => {
      try {
        return await warehouseService.listItemsByWarehouse(
          request.ctx.db,
          request.userId!,
          request.params.warehouseId,
        )
      } catch (error) {
        return handleRouteError(error, reply)
      }
    },
  )

  app.post<{ Body: { parentIds: string[] } }>(
    '/items/counts',
    { preHandler: requireAuth },
    async (request, reply) => {
      try {
        return await warehouseService.getItemCountsByParentIds(
          request.ctx.db,
          request.userId!,
          request.body.parentIds,
        )
      } catch (error) {
        return handleRouteError(error, reply)
      }
    },
  )
}
