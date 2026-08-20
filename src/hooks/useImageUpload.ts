import { useState, useCallback } from 'react'
import { imageService, type UploadResult, type ImageUploadOptions } from '../services/imageService'

export interface UseImageUploadOptions {
  onSuccess?: (result: UploadResult) => void
  onError?: (error: string) => void
  compress?: boolean
  maxWidth?: number
  maxHeight?: number
  quality?: number
}

export function useImageUpload(options: UseImageUploadOptions = {}) {
  const [isUploading, setIsUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const upload = useCallback(async (file: File, folder: string = 'uploads') => {
    setIsUploading(true)
    setError(null)
    setProgress(0)

    try {
      const uploadOptions: ImageUploadOptions = {
        compress: options.compress,
        maxWidth: options.maxWidth,
        maxHeight: options.maxHeight,
        quality: options.quality
      }

      const result = await imageService.uploadImage(file, folder, uploadOptions)

      if (result.success) {
        options.onSuccess?.(result)
      } else {
        setError(result.error || 'Erro desconhecido no upload')
        options.onError?.(result.error || 'Erro desconhecido no upload')
      }

      return result
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erro desconhecido'
      setError(errorMessage)
      options.onError?.(errorMessage)
      return { success: false, error: errorMessage }
    } finally {
      setIsUploading(false)
      setProgress(100)
    }
  }, [options])

  const reset = useCallback(() => {
    setError(null)
    setProgress(0)
  }, [])

  return {
    upload,
    isUploading,
    progress,
    error,
    reset,
    hasError: error !== null
  }
}

export function useImageDelete() {
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const deleteImage = useCallback(async (path: string) => {
    setIsDeleting(true)
    setError(null)

    try {
      const result = await imageService.deleteImage(path)
      
      if (!result.success) {
        setError(result.error || 'Erro desconhecido ao deletar')
      }

      return result
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erro desconhecido'
      setError(errorMessage)
      return { success: false, error: errorMessage }
    } finally {
      setIsDeleting(false)
    }
  }, [])

  return {
    deleteImage,
    isDeleting,
    error,
    hasError: error !== null
  }
}

export function useImageUpdate() {
  const [isUpdating, setIsUpdating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const updateImage = useCallback(async (
    oldPath: string, 
    newFile: File, 
    folder: string = 'uploads',
    options: ImageUploadOptions = {}
  ) => {
    setIsUpdating(true)
    setError(null)

    try {
      const result = await imageService.updateImage(oldPath, newFile, folder, options)
      
      if (!result.success) {
        setError(result.error || 'Erro desconhecido na atualização')
      }

      return result
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erro desconhecido'
      setError(errorMessage)
      return { success: false, error: errorMessage }
    } finally {
      setIsUpdating(false)
    }
  }, [])

  return {
    updateImage,
    isUpdating,
    error,
    hasError: error !== null
  }
}