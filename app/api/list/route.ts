import { S3Client, ListObjectsV2Command } from '@aws-sdk/client-s3'

export async function GET() {
  try {
    const client = new S3Client({ region: process.env.AWS_REGION })
    
    const command = new ListObjectsV2Command({
      Bucket: process.env.AWS_BUCKET_NAME,
    })

    const response = await client.send(command)

    const bucketName = process.env.AWS_BUCKET_NAME
    const region = process.env.AWS_REGION

    const files = response.Contents?.map(file => {
      // Construir la URL pública del archivo
      const url = `https://${bucketName}.s3.${region}.amazonaws.com/${file.Key}`
      
      return {
        key: file.Key,
        size: file.Size,
        lastModified: file.LastModified,
        url: url,
      }
    }) || []

    return Response.json({ files })
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 })
  }
}

