import React, { useCallback, useState, useRef } from 'react'
import { Upload, X, Image, AlertCircle, CheckCircle } from 'lucide-react'
import { useImageUpload } from '../hooks/useImageUpload'
import { imageService } from '../services/imageService'
import { clsx } from 'clsx'

interface ImageUploadProps {
  onUploadSuccess: (result: { url: string; path: string }) => void
  onUploadError?: (error: string) => void
  folder?: string
  compress?: boolean
  maxWidth?: number
  maxHeight?: number
  quality?: number
  className?: string
  disabled?: boolean
  multiple?: boolean
}

export function ImageUpload({
  onUploadSuccess,
  onUploadError,
  folder = 'uploads',
  compress = true,
  maxWidth = 1200,
  maxHeight = 1200,
  quality = 0.8,
  className,
  disabled = false,
  multiple = false
}: ImageUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [dragOver, setDragOver] = useState(false)
  const [preview, setPreview] = useState<string | null>(null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  
  const { upload, isUploading, error, reset } = useImageUpload({
    onSuccess: (result) => {
      if (result.success && result.data) {
        onUploadSuccess({
          url: result.data.url,
          path: result.data.path
        })
        setPreview(null)
        setSelectedFile(null)
      }
    },
    onError: onUploadError,
    compress,
    maxWidth,
    maxHeight,
    quality
  })

  const handleFileSelect = useCallback(async (file: File) => {
    const validation = await imageService.validateImageFile(file)
    
    if (!validation.isValid) {
      onUploadError?.(validation.error || 'Arquivo inválido')
      return
    }

    setSelectedFile(file)
    
    // Create preview
    const reader = new FileReader()
    reader.onload = (e) => {
      setPreview(e.target?.result as string)
    }
    reader.readAsDataURL(file)
  }, [onUploadError])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    
    if (disabled) return
    
    const files = Array.from(e.dataTransfer.files)
    if (files.length > 0) {
      handleFileSelect(files[0])
    }
  }, [disabled, handleFileSelect])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    if (!disabled) {
      setDragOver(true)
    }
  }, [disabled])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
  }, [])

  const handleFileInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      handleFileSelect(files[0])
    }
  }, [handleFileSelect])

  const handleUpload = useCallback(async () => {
    if (selectedFile) {
      await upload(selectedFile, folder)
    }
  }, [selectedFile, upload, folder])

  const handleCancel = useCallback(() => {
    setSelectedFile(null)
    setPreview(null)
    reset()
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }, [reset])

  const handleClickArea = useCallback(() => {
    if (!selectedFile && !disabled) {
      fileInputRef.current?.click()
    }
  }, [selectedFile, disabled])

  return (
    <div className={clsx('space-y-4', className)}>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileInputChange}
        className="hidden"
        disabled={disabled || isUploading}
        multiple={multiple}
      />

      {!selectedFile ? (
        <div
          onClick={handleClickArea}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          className={clsx(
            'border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors',
            dragOver && !disabled 
              ? 'border-primary bg-primary/10' 
              : 'border-gray-300 hover:border-gray-400',
            disabled && 'opacity-50 cursor-not-allowed'
          )}
        >
          <div className="flex flex-col items-center justify-center space-y-3">
            <Image size={48} className="text-gray-400" />
            <div>
              <p className="font-medium text-gray-900">
                Arraste e solte uma imagem aqui
              </p>
              <p className="text-sm text-gray-500">
                ou clique para selecionar
              </p>
            </div>
            <p className="text-xs text-gray-400">
              JPEG, PNG, WebP (máx. 5MB)
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Preview */}
          <div className="relative">
            <img
              src={preview || ''}
              alt="Preview"
              className="w-full h-48 object-cover rounded-lg"
            />
            <button
              onClick={handleCancel}
              className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
              disabled={isUploading}
            >
              <X size={16} />
            </button>
          </div>

          {/* File Info */}
          <div className="text-sm text-gray-600">
            <p>Arquivo: {selectedFile.name}</p>
            <p>Tamanho: {(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
            <p>Tipo: {selectedFile.type}</p>
          </div>

          {/* Upload Controls */}
          <div className="flex gap-2">
            <button
              onClick={handleUpload}
              disabled={isUploading || disabled}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isUploading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Enviando...
                </>
              ) : (
                <>
                  <Upload size={16} />
                  Enviar Imagem
                </>
              )}
            </button>

            <button
              onClick={handleCancel}
              disabled={isUploading}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="flex items-center gap-2 p-3 bg-red-50 text-red-700 rounded-lg">
          <AlertCircle size={16} />
          <span className="text-sm">{error}</span>
        </div>
      )}

      {/* Success Message */}
      {!error && !isUploading && !selectedFile && (
        <div className="flex items-center gap-2 p-3 bg-green-50 text-green-700 rounded-lg">
          <CheckCircle size={16} />
          <span className="text-sm">Pronto para enviar</span>
        </div>
      )}
    </div>
  )
}