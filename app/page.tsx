'use client'

import { useState, useEffect } from 'react'

interface S3File {
  key: string
  size: number
  lastModified: Date
  url: string
}

export default function Page() {
  const [file, setFile] = useState<File | null>(null)
  const [folder, setFolder] = useState<string>('')
  const [uploading, setUploading] = useState(false)
  const [files, setFiles] = useState<S3File[]>([])
  const [loading, setLoading] = useState(false)

  const loadFiles = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/list')
      if (response.ok) {
        const data = await response.json()
        console.log('Archivos recuperados del bucket:', data.files)
        setFiles(data.files)
      } else {
        alert('Error al cargar archivos.')
      }
    } catch (error) {
      console.error('Error:', error)
      alert('Error al cargar archivos.')
    }
    setLoading(false)
  }

  useEffect(() => {
    loadFiles()
  }, [])

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    if (!file) {
      alert('Por favor selecciona un archivo para subir.')
      return
    }

    setUploading(true)

    const response = await fetch(
      process.env.NEXT_PUBLIC_BASE_URL + '/api/upload',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ filename: file.name, contentType: file.type, folder: folder.trim() }),
      }
    )

    if (response.ok) {
      const { url, fields } = await response.json()

      const formData = new FormData()
      Object.entries(fields).forEach(([key, value]) => {
        formData.append(key, value as string)
      })
      formData.append('file', file)

      const uploadResponse = await fetch(url, {
        method: 'POST',
        body: formData,
      })

      if (uploadResponse.ok) {
        alert('¡Archivo subido exitosamente!')
        setFile(null)
        setFolder('')
        // Recargar lista de archivos
        loadFiles()
      } else {
        console.error('S3 Upload Error:', uploadResponse)
        alert('Error al subir archivo.')
      }
    } else {
      alert('Error al obtener URL prefirmada.')
    }

    setUploading(false)
  }

  const handleDelete = async (key: string) => {
    if (!confirm('¿Estás seguro de que deseas eliminar este archivo?')) {
      return
    }

    try {
      const response = await fetch('/api/delete', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ key }),
      })

      if (response.ok) {
        alert('¡Archivo eliminado exitosamente!')
        // Recargar lista de archivos
        loadFiles()
      } else {
        alert('Error al eliminar archivo.')
      }
    } catch (error) {
      console.error('Error:', error)
      alert('Error al eliminar archivo.')
    }
  }

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i]
  }

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleString('es-ES')
  }

  const getFileInfo = (key: string) => {
    const parts = key.split('/')
    if (parts.length > 1) {
      const folder = parts.slice(0, -1).join('/')
      const filename = parts[parts.length - 1]
      return { folder, filename, fullPath: key }
    }
    return { folder: '', filename: key, fullPath: key }
  }

  return (
    <main style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
      <h1>Administrador de Archivos S3</h1>
      
      <section style={{ marginBottom: '2rem', padding: '1rem', border: '1px solid #ddd', borderRadius: '8px' }}>
        <h2>Subir Archivo</h2>
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '1rem' }}>
            <label htmlFor="folder" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
              Carpeta (opcional):
            </label>
            <input
              id="folder"
              type="text"
              value={folder}
              onChange={(e) => setFolder(e.target.value)}
              placeholder="Nombre de la carpeta (ej: imagenes, documentos)"
              style={{
                padding: '0.5rem',
                width: '100%',
                maxWidth: '400px',
                border: '1px solid #ddd',
                borderRadius: '4px'
              }}
            />
            <small style={{ display: 'block', marginTop: '0.25rem', color: '#666' }}>
              Si no existe, se creará automáticamente
            </small>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <input
              id="file"
              type="file"
              onChange={(e) => {
                const files = e.target.files
                if (files) {
                  setFile(files[0])
                }
              }}
              accept="image/png, image/jpeg"
            />
            <button 
              type="submit" 
              disabled={uploading}
              style={{
                padding: '0.5rem 1rem',
                backgroundColor: uploading ? '#ccc' : '#0070f3',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: uploading ? 'not-allowed' : 'pointer'
              }}
            >
              {uploading ? 'Subiendo...' : 'Subir'}
            </button>
          </div>
        </form>
      </section>

      <section>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2>Archivos en el Bucket</h2>
          <button 
            onClick={loadFiles}
            disabled={loading}
            style={{
              padding: '0.5rem 1rem',
              backgroundColor: '#0070f3',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: loading ? 'not-allowed' : 'pointer'
            }}
          >
            {loading ? 'Cargando...' : 'Actualizar'}
          </button>
        </div>

        {loading ? (
          <p>Cargando archivos...</p>
        ) : files.length === 0 ? (
          <p>No hay archivos en el bucket.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#f5f5f5' }}>
                  <th style={{ padding: '0.75rem', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Carpeta</th>
                  <th style={{ padding: '0.75rem', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Archivo</th>
                  <th style={{ padding: '0.75rem', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Tamaño</th>
                  <th style={{ padding: '0.75rem', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Última Modificación</th>
                  <th style={{ padding: '0.75rem', textAlign: 'center', borderBottom: '2px solid #ddd' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {files.map((file) => {
                  const fileInfo = getFileInfo(file.key!)
                  return (
                    <tr key={file.key} style={{ borderBottom: '1px solid #eee' }}>
                      <td style={{ padding: '0.75rem' }}>
                        {fileInfo.folder ? (
                          <span style={{ 
                            backgroundColor: '#e3f2fd', 
                            padding: '0.25rem 0.5rem', 
                            borderRadius: '4px',
                            fontSize: '0.875rem',
                            color: '#1976d2',
                            fontWeight: '500'
                          }}>
                            📁 {fileInfo.folder}
                          </span>
                        ) : (
                          <span style={{ color: '#999', fontSize: '0.875rem' }}>Raíz</span>
                        )}
                      </td>
                      <td style={{ padding: '0.75rem', fontWeight: '500' }}>{fileInfo.filename}</td>
                      <td style={{ padding: '0.75rem' }}>{formatBytes(file.size)}</td>
                      <td style={{ padding: '0.75rem' }}>{formatDate(file.lastModified)}</td>
                      <td style={{ padding: '0.75rem', textAlign: 'center' }}>
                        <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                          <button 
                            onClick={() => {
                              navigator.clipboard.writeText(file.url)
                              alert('URL copiada al portapapeles')
                            }}
                            style={{
                              padding: '0.5rem 1rem',
                              backgroundColor: '#28a745',
                              color: 'white',
                              border: 'none',
                              borderRadius: '4px',
                              cursor: 'pointer',
                              transition: 'background-color 0.2s'
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#218838'}
                            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#28a745'}
                          >
                            Copiar URL
                          </button>
                          <button 
                            onClick={() => window.open(file.url, '_blank')}
                            style={{
                              padding: '0.5rem 1rem',
                              backgroundColor: '#0070f3',
                              color: 'white',
                              border: 'none',
                              borderRadius: '4px',
                              cursor: 'pointer',
                              transition: 'background-color 0.2s'
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#0051cc'}
                            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#0070f3'}
                          >
                            Abrir
                          </button>
                          <button 
                            onClick={() => handleDelete(file.key!)}
                            style={{
                              padding: '0.5rem 1rem',
                              backgroundColor: '#dc3545',
                              color: 'white',
                              border: 'none',
                              borderRadius: '4px',
                              cursor: 'pointer',
                              transition: 'background-color 0.2s'
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#c82333'}
                            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#dc3545'}
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  )
}
