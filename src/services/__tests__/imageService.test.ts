import { describe, it, expect, vi, beforeEach } from 'vitest'
import { imageService, ImageServiceError } from '../imageService'
import { supabase } from '../../lib/supabaseClient'

// Mocking Supabase client
const mockUpload = vi.fn()
const mockRemove = vi.fn()
const mockGetPublicUrl = vi.fn()

vi.mock('../../lib/supabaseClient', () => ({
  supabase: {
    storage: {
      from: vi.fn(() => ({
        upload: mockUpload,
        remove: mockRemove,
        getPublicUrl: mockGetPublicUrl,
      })),
    },
  },
}))

// Mocking global Image and URL objects
const mockImage = {
  _src: '',
  set src(val: string) {
    this._src = val
    if (this.onload) {
      setTimeout(() => this.onload?.(), 0)
    }
  },
  get src() { return this._src },
  onload: null as any,
  onerror: null as any,
  width: 1000,
  height: 1000,
}
vi.stubGlobal('Image', vi.fn(() => mockImage))
vi.stubGlobal('URL', {
  createObjectURL: vi.fn(() => 'blob:http://localhost/mock-object-url'),
  revokeObjectURL: vi.fn(),
})

// Mocking HTMLCanvasElement and CanvasRenderingContext2D
const mockCtx = {
  drawImage: vi.fn(),
}

const mockCanvas = {
  width: 0,
  height: 0,
  getContext: vi.fn(() => mockCtx),
  toBlob: vi.fn((cb: any) => cb(new Blob(['mock-blob'], { type: 'image/png' }))),
}
vi.stubGlobal('document', {
  createElement: vi.fn((tag) => {
    if (tag === 'canvas') {
      return mockCanvas
    }
    return {}
  }),
})

describe('imageService', () => {
  const mockFile = new File(['hello'], 'test.png', { type: 'image/png' })
  const mockJpegFile = new File(['hello'], 'test.jpeg', { type: 'image/jpeg' })
  const mockWebpFile = new File(['hello'], 'test.webp', { type: 'image/webp' })
  const mockLargeFile = new File([new ArrayBuffer(6 * 1024 * 1024)], 'large.png', { type: 'image/png' })
  const mockPdfFile = new File(['hello'], 'doc.pdf', { type: 'application/pdf' })

  beforeEach(() => {
    vi.clearAllMocks()
    mockImage.onload = null
    mockImage.onerror = null
    mockImage.width = 1000
    mockImage.height = 1000
    mockCtx.drawImage.mockClear()
    mockCanvas.getContext.mockClear()
    mockCanvas.toBlob.mockClear()
    mockCanvas.toBlob.mockImplementation((cb: any) => cb(new Blob(['mock-blob'], { type: 'image/png' })))
  })

  describe('validateImageFile', () => {
    it('should return isValid: true for allowed image types and size', async () => {
      const result = await imageService.validateImageFile(mockFile)
      expect(result.isValid).toBe(true)
      expect(result.error).toBeUndefined()
    })

    it('should return isValid: true for JPEG image type', async () => {
      const result = await imageService.validateImageFile(mockJpegFile)
      expect(result.isValid).toBe(true)
    })

    it('should return isValid: true for WebP image type', async () => {
      const result = await imageService.validateImageFile(mockWebpFile)
      expect(result.isValid).toBe(true)
    })

    it('should return isValid: false for disallowed file types', async () => {
      const result = await imageService.validateImageFile(mockPdfFile)
      expect(result.isValid).toBe(false)
      expect(result.error).toContain('Tipo de arquivo não permitido')
    })

    it('should return isValid: false for files exceeding max size', async () => {
      const result = await imageService.validateImageFile(mockLargeFile)
      expect(result.isValid).toBe(false)
      expect(result.error).toContain('Arquivo muito grande')
    })
  })

  describe('compressImage', () => {
    it('should compress image and return a new File', async () => {
      const compressedFile = await imageService.compressImage(mockFile)
      expect(compressedFile).toBeInstanceOf(File)
      expect(mockCanvas.getContext).toHaveBeenCalledWith('2d')
    })

    it('should handle image loading errors', async () => {
      Object.defineProperty(mockImage, 'src', {
        set(val) {
          if (this.onerror) setTimeout(() => this.onerror(), 0)
        },
        configurable: true
      })

      await expect(imageService.compressImage(mockFile)).rejects.toThrow(ImageServiceError)

      // restore
      Object.defineProperty(mockImage, 'src', {
        set(val) {
          if (this.onload) setTimeout(() => this.onload(), 0)
        },
        configurable: true
      })
    })

    it('should resize image if dimensions exceed maxWidth/maxHeight', async () => {
      mockImage.width = 2000
      mockImage.height = 1500
      await imageService.compressImage(mockFile, { maxWidth: 1000, maxHeight: 1000 })
      expect(mockCtx.drawImage).toHaveBeenCalledWith(mockImage, 0, 0, 1000, 750)
    })

    it('should not resize if dimensions are within limits', async () => {
      mockImage.width = 800
      mockImage.height = 600
      await imageService.compressImage(mockFile, { maxWidth: 1000, maxHeight: 1000 })
      expect(mockCtx.drawImage).toHaveBeenCalledWith(mockImage, 0, 0, 800, 600)
    })
  })

  describe('uploadImage', () => {
    it('should upload a valid image and return public URL', async () => {
      mockUpload.mockResolvedValueOnce({ data: { path: 'uploads/test.png' }, error: null })
      mockGetPublicUrl.mockReturnValueOnce({ data: { publicUrl: 'http://mock.url/uploads/test.png' } })

      const result = await imageService.uploadImage(mockFile, 'uploads')

      expect(result.success).toBe(true)
      expect(result.data?.url).toBe('http://mock.url/uploads/test.png')
      expect(mockUpload).toHaveBeenCalled()
      expect(mockGetPublicUrl).toHaveBeenCalled()
    })

    it('should return error if file validation fails', async () => {
      const result = await imageService.uploadImage(mockPdfFile, 'uploads')
      expect(result.success).toBe(false)
      expect(result.error).toContain('Tipo de arquivo não permitido')
    })

    it('should return error if upload to Supabase fails', async () => {
      mockUpload.mockResolvedValueOnce({ data: null, error: new Error('Upload failed') })

      const result = await imageService.uploadImage(mockFile, 'uploads')
      expect(result.success).toBe(false)
      expect(result.error).toContain('Erro no upload: Upload failed')
    })

    it('should skip compression if compress option is false', async () => {
      mockUpload.mockResolvedValueOnce({ data: { path: 'uploads/test.png' }, error: null })
      mockGetPublicUrl.mockReturnValueOnce({ data: { publicUrl: 'http://mock.url/uploads/test.png' } })
      
      const compressImageSpy = vi.spyOn(imageService, 'compressImage')

      await imageService.uploadImage(mockFile, 'uploads', { compress: false })
      expect(compressImageSpy).not.toHaveBeenCalled()
    })
  })

  describe('deleteImage', () => {
    it('should delete an image successfully', async () => {
      mockRemove.mockResolvedValueOnce({ data: {}, error: null })

      const result = await imageService.deleteImage('uploads/test.png')
      expect(result.success).toBe(true)
      expect(mockRemove).toHaveBeenCalledWith(['uploads/test.png'])
    })

    it('should return error if delete fails', async () => {
      mockRemove.mockResolvedValueOnce({ data: null, error: new Error('Delete failed') })

      const result = await imageService.deleteImage('uploads/test.png')
      expect(result.success).toBe(false)
      expect(result.error).toContain('Erro ao deletar imagem: Delete failed')
    })
  })

  describe('updateImage', () => {
    it('should delete old image and upload new one', async () => {
      const deleteImageSpy = vi.spyOn(imageService, 'deleteImage')
      const uploadImageSpy = vi.spyOn(imageService, 'uploadImage')

      deleteImageSpy.mockResolvedValueOnce({ success: true })
      uploadImageSpy.mockResolvedValueOnce({ success: true, data: { url: 'new-url', path: 'new-path', fileName: 'new.png', size: 100, mimeType: 'image/png' } })

      const result = await imageService.updateImage('old/path.png', mockFile, 'uploads')
      expect(deleteImageSpy).toHaveBeenCalledWith('old/path.png')
      expect(uploadImageSpy).toHaveBeenCalledWith(mockFile, 'uploads', {})
      expect(result.success).toBe(true)
      expect(result.data?.url).toBe('new-url')
    })

    it('should still attempt upload if old image deletion fails', async () => {
      const deleteImageSpy = vi.spyOn(imageService, 'deleteImage')
      const uploadImageSpy = vi.spyOn(imageService, 'uploadImage')

      deleteImageSpy.mockResolvedValueOnce({ success: false, error: 'Old delete failed' })
      uploadImageSpy.mockResolvedValueOnce({ success: true, data: { url: 'new-url', path: 'new-path', fileName: 'new.png', size: 100, mimeType: 'image/png' } })

      const result = await imageService.updateImage('old/path.png', mockFile, 'uploads')
      expect(deleteImageSpy).toHaveBeenCalledWith('old/path.png')
      expect(uploadImageSpy).toHaveBeenCalledWith(mockFile, 'uploads', {})
      expect(result.success).toBe(true)
    })
  })

  describe('getImageUrl', () => {
    it('should return public URL for a given path', async () => {
      mockGetPublicUrl.mockReturnValueOnce({ data: { publicUrl: 'http://mock.url/path/to/image.png' } })

      const url = await imageService.getImageUrl('path/to/image.png')
      expect(url).toBe('http://mock.url/path/to/image.png')
      expect(mockGetPublicUrl).toHaveBeenCalledWith('path/to/image.png')
    })
  })

  describe('batchUpload', () => {
    it('should upload multiple files and return results', async () => {
      const uploadImageSpy = vi.spyOn(imageService, 'uploadImage')
      uploadImageSpy.mockResolvedValueOnce({ success: true, data: { url: 'url1', path: 'path1', fileName: 'file1.png', size: 100, mimeType: 'image/png' } })
      uploadImageSpy.mockResolvedValueOnce({ success: false, error: 'Failed upload' })
      uploadImageSpy.mockResolvedValueOnce({ success: true, data: { url: 'url2', path: 'path2', fileName: 'file2.png', size: 100, mimeType: 'image/png' } })

      const files = [mockFile, mockFile, mockFile]
      const result = await imageService.batchUpload(files, 'batch')

      expect(uploadImageSpy).toHaveBeenCalledTimes(3)
      expect(result.results.length).toBe(3)
      expect(result.successful).toBe(2)
      expect(result.failed).toBe(1)
    })
  })
})