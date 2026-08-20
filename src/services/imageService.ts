import { supabase } from '../lib/supabaseClient'

const BUCKET_NAME = 'imagens'
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB

export interface ImageUploadOptions {
  compress?: boolean
  maxWidth?: number
  maxHeight?: number
  quality?: number
}

export interface UploadResult {
  success: boolean
  data?: {
    url: string
    path: string
    fileName: string
    size: number
    mimeType: string
  }
  error?: string
}

export class ImageServiceError extends Error {
  constructor(message: string, public code: string = 'IMAGE_SERVICE_ERROR') {
    super(message)
    this.name = 'ImageServiceError'
  }
}

export const imageService = {
  async validateImageFile(file: File): Promise<{ isValid: boolean; error?: string }> {
    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      return {
        isValid: false,
        error: `Tipo de arquivo não permitido. Use: ${ALLOWED_MIME_TYPES.join(', ')}`
      }
    }

    if (file.size > MAX_FILE_SIZE) {
      return {
        isValid: false,
        error: `Arquivo muito grande. Tamanho máximo: ${MAX_FILE_SIZE / 1024 / 1024}MB`
      }
    }

    return { isValid: true }
  },

  async compressImage(
    file: File, 
    options: { maxWidth?: number; maxHeight?: number; quality?: number } = {}
  ): Promise<File> {
    return new Promise((resolve, reject) => {
      const img = new Image()
      const url = URL.createObjectURL(file)
      
      img.onload = () => {
        URL.revokeObjectURL(url)
        
        const canvas = document.createElement('canvas')
        const ctx = canvas.getContext('2d')
        
        if (!ctx) {
          reject(new ImageServiceError('Não foi possível criar contexto de canvas'))
          return
        }

        let { width, height } = img
        const { maxWidth = 1200, maxHeight = 1200, quality = 0.8 } = options

        // Calculate new dimensions while maintaining aspect ratio
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height)
          width *= ratio
          height *= ratio
        }

        canvas.width = width
        canvas.height = height
        
        ctx.drawImage(img, 0, 0, width, height)
        
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new ImageServiceError('Falha ao comprimir imagem'))
              return
            }
            
            const compressedFile = new File(
              [blob], 
              file.name, 
              { type: file.type, lastModified: Date.now() }
            )
            
            resolve(compressedFile)
          },
          file.type,
          quality
        )
      }

      img.onerror = () => {
        URL.revokeObjectURL(url)
        reject(new ImageServiceError('Falha ao carregar imagem para compressão'))
      }

      img.src = url
    })
  },

  async uploadImage(
    file: File, 
    folder: string = 'uploads',
    options: ImageUploadOptions = {}
  ): Promise<UploadResult> {
    try {
      // Validate file
      const validation = await this.validateImageFile(file)
      if (!validation.isValid) {
        return { success: false, error: validation.error }
      }

      let processedFile = file
      
      // Compress if requested
      if (options.compress !== false) {
        try {
          processedFile = await this.compressImage(file, {
            maxWidth: options.maxWidth,
            maxHeight: options.maxHeight,
            quality: options.quality
          })
        } catch (error) {
          console.warn('Falha na compressão da imagem, usando arquivo original:', error)
        }
      }

      // Generate unique filename
      const timestamp = Date.now()
      const extension = processedFile.name.split('.').pop()
      const fileName = `${folder}/${timestamp}_${Math.random().toString(36).substring(2, 15)}.${extension}`

      // Upload to Supabase Storage
      const { data, error } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(fileName, processedFile, {
          cacheControl: '3600',
          upsert: false
        })

      if (error) {
        throw new ImageServiceError(`Erro no upload: ${error.message}`, 'UPLOAD_ERROR')
      }

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from(BUCKET_NAME)
        .getPublicUrl(fileName)

      return {
        success: true,
        data: {
          url: publicUrl,
          path: data.path,
          fileName: processedFile.name,
          size: processedFile.size,
          mimeType: processedFile.type
        }
      }

    } catch (error) {
      const errorMessage = error instanceof ImageServiceError 
        ? error.message 
        : 'Erro desconhecido durante o upload'
      
      return { success: false, error: errorMessage }
    }
  },

  async deleteImage(path: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase.storage
        .from(BUCKET_NAME)
        .remove([path])

      if (error) {
        throw new ImageServiceError(`Erro ao deletar imagem: ${error.message}`, 'DELETE_ERROR')
      }

      return { success: true }
    } catch (error) {
      const errorMessage = error instanceof ImageServiceError 
        ? error.message 
        : 'Erro desconhecido ao deletar imagem'
      
      return { success: false, error: errorMessage }
    }
  },

  async updateImage(
    oldPath: string, 
    newFile: File, 
    folder: string = 'uploads',
    options: ImageUploadOptions = {}
  ): Promise<UploadResult> {
    try {
      // Delete old image
      const deleteResult = await this.deleteImage(oldPath)
      if (!deleteResult.success) {
        console.warn('Não foi possível deletar imagem antiga:', deleteResult.error)
      }

      // Upload new image
      return await this.uploadImage(newFile, folder, options)
    } catch (error) {
      const errorMessage = error instanceof ImageServiceError 
        ? error.message 
        : 'Erro desconhecido durante atualização'
      
      return { success: false, error: errorMessage }
    }
  },

  async getImageUrl(path: string): Promise<string> {
    const { data: { publicUrl } } = supabase.storage
      .from(BUCKET_NAME)
      .getPublicUrl(path)
    
    return publicUrl
  },

  async batchUpload(
    files: File[], 
    folder: string = 'uploads',
    options: ImageUploadOptions = {}
  ): Promise<{ results: UploadResult[]; successful: number; failed: number }> {
    const results: UploadResult[] = []
    
    for (const file of files) {
      const result = await this.uploadImage(file, folder, options)
      results.push(result)
    }

    const successful = results.filter(r => r.success).length
    const failed = results.filter(r => !r.success).length

    return { results, successful, failed }
  }
}