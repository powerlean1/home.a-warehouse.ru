import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import type { Env } from '../config/env.js'
import { isS3Configured } from '../config/env.js'

export function createS3Client(env: Env): S3Client | null {
  if (!isS3Configured(env)) {
    return null
  }

  return new S3Client({
    endpoint: env.S3_ENDPOINT!,
    region: env.S3_REGION,
    credentials: {
      accessKeyId: env.S3_ACCESS_KEY!,
      secretAccessKey: env.S3_SECRET_KEY!,
    },
    forcePathStyle: env.S3_FORCE_PATH_STYLE ?? false,
  })
}

export async function uploadPhoto(
  client: S3Client,
  env: Env,
  key: string,
  body: Buffer,
  mimeType: string,
): Promise<void> {
  await client.send(
    new PutObjectCommand({
      Bucket: env.S3_BUCKET,
      Key: key,
      Body: body,
      ContentType: mimeType,
    }),
  )
}

export async function deletePhoto(client: S3Client, env: Env, key: string): Promise<void> {
  await client.send(
    new DeleteObjectCommand({
      Bucket: env.S3_BUCKET,
      Key: key,
    }),
  )
}

export async function getPhotoPresignedUrl(
  client: S3Client,
  env: Env,
  key: string,
  expiresIn = 3600,
): Promise<string> {
  return getSignedUrl(
    client,
    new GetObjectCommand({
      Bucket: env.S3_BUCKET,
      Key: key,
    }),
    { expiresIn },
  )
}

export async function getPhotoObject(
  client: S3Client,
  env: Env,
  key: string,
): Promise<{ body: Buffer; mimeType: string }> {
  const response = await client.send(
    new GetObjectCommand({
      Bucket: env.S3_BUCKET,
      Key: key,
    }),
  )

  const bytes = await response.Body?.transformToByteArray()
  if (!bytes) {
    throw new Error('Empty photo object')
  }

  return {
    body: Buffer.from(bytes),
    mimeType: response.ContentType ?? 'application/octet-stream',
  }
}
