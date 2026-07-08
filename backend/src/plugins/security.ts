import type { FastifyReply, FastifyRequest } from 'fastify'
import type { Env } from '../config/env.js'

interface IpRecord {
  violations: number
  windowStart: number
  bannedUntil: number
}

const ipRecords = new Map<string, IpRecord>()

const SCANNER_UA =
  /sqlmap|nikto|nmap|masscan|dirbuster|gobuster|zgrab|havij|acunetix|wpscan|nessus/i

const INJECTION_PATTERNS =
  /union\s+select|<script|javascript:|or\s+1\s*=\s*1|';\s*drop\s|\/etc\/passwd|eval\s*\(/i

const PROBE_PATH =
  /^\/(\.env|\.git|wp-admin|wp-login|phpmyadmin|admin|cgi-bin|xmlrpc\.php|\.aws|server-status)/i

const BLOCKED_METHODS = new Set(['TRACE', 'CONNECT'])

function getUrlPath(request: FastifyRequest): string {
  const url = request.url.split('?')[0] ?? request.url
  return decodeURIComponent(url)
}

function cleanupIpRecords(now: number, windowMs: number) {
  if (ipRecords.size < 10_000) return

  for (const [ip, record] of ipRecords) {
    const expiredBan = record.bannedUntil > 0 && record.bannedUntil <= now
    const expiredWindow = now - record.windowStart > windowMs && record.bannedUntil === 0
    if (expiredBan || expiredWindow) {
      ipRecords.delete(ip)
    }
  }
}

function isIpBanned(ip: string, now: number): boolean {
  const record = ipRecords.get(ip)
  return Boolean(record && record.bannedUntil > now)
}

function recordViolation(env: Env, ip: string, now: number) {
  let record = ipRecords.get(ip)
  if (!record || now - record.windowStart > env.IP_BAN_WINDOW_MS) {
    record = { violations: 0, windowStart: now, bannedUntil: 0 }
  }

  record.violations += 1
  if (record.violations >= env.IP_BAN_THRESHOLD) {
    record.bannedUntil = now + env.IP_BAN_DURATION_MS
    record.violations = 0
  }

  ipRecords.set(ip, record)
  cleanupIpRecords(now, env.IP_BAN_WINDOW_MS)
}

function resetViolations(ip: string) {
  const record = ipRecords.get(ip)
  if (record && record.bannedUntil === 0) {
    record.violations = 0
    record.windowStart = Date.now()
  }
}

function blockRequest(
  request: FastifyRequest,
  reply: FastifyReply,
  statusCode: number,
  reason: string,
) {
  request.log.warn({ ip: request.ip, path: request.url, reason }, 'Security block')
  return reply.status(statusCode).send({ error: reason })
}

export function securityFilter(env: Env) {
  return async function securityFilterHook(request: FastifyRequest, reply: FastifyReply) {
    if (!env.SECURITY_ENABLED) return

    const now = Date.now()
    if (isIpBanned(request.ip, now)) {
      return blockRequest(request, reply, 403, 'Forbidden')
    }

    const userAgent = request.headers['user-agent'] ?? ''
    if (!userAgent || SCANNER_UA.test(userAgent)) {
      return blockRequest(request, reply, 403, 'Forbidden')
    }

    const method = request.method.toUpperCase()
    if (BLOCKED_METHODS.has(method)) {
      return blockRequest(request, reply, 405, 'Method Not Allowed')
    }

    const path = getUrlPath(request)
    const fullUrl = request.url

    if (path.includes('..') || /%2e%2e/i.test(fullUrl)) {
      return blockRequest(request, reply, 400, 'Bad Request')
    }

    if (INJECTION_PATTERNS.test(fullUrl)) {
      return blockRequest(request, reply, 403, 'Forbidden')
    }

    if (PROBE_PATH.test(path)) {
      return blockRequest(request, reply, 404, 'Not Found')
    }
  }
}

export function trackSuspiciousResponses(env: Env) {
  return async function trackSuspiciousResponsesHook(
    request: FastifyRequest,
    reply: FastifyReply,
  ) {
    if (!env.SECURITY_ENABLED) return

    const status = reply.statusCode
    const now = Date.now()

    if (status >= 200 && status < 300) {
      resetViolations(request.ip)
      return
    }

    if (status === 404 || status === 401) {
      recordViolation(env, request.ip, now)
    }
  }
}

/** @internal test helper */
export function clearSecurityState() {
  ipRecords.clear()
}
