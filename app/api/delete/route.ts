import { S3Client, DeleteObjectCommand } from '@aws-sdk/client-s3'

export async function DELETE(request: Request) {
  try {
    const { key } = await request.json()

    if (!key) {
      return Response.json({ error: 'Key is required' }, { status: 400 })
    }

    const client = new S3Client({ region: process.env.AWS_REGION })
    
    const command = new DeleteObjectCommand({
      Bucket: process.env.AWS_BUCKET_NAME,
      Key: key,
    })

    await client.send(command)

    return Response.json({ success: true, message: 'File deleted successfully' })
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 })
  }
}

