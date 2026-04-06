'use client'

import { useState, useCallback } from 'react'
import Cropper from 'react-easy-crop'
import { X, ZoomIn, ZoomOut, RotateCw } from 'lucide-react'

export default function ImageCropper({ imageSrc, onCropDone, onCancel }) {
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [rotation, setRotation] = useState(0)
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null)
  const [saving, setSaving] = useState(false)

  const onCropComplete = useCallback((_, croppedPixels) => {
    setCroppedAreaPixels(croppedPixels)
  }, [])

  async function handleDone() {
    if (!croppedAreaPixels) return
    setSaving(true)
    try {
      const croppedBlob = await getCroppedImage(imageSrc, croppedAreaPixels, rotation)
      onCropDone(croppedBlob)
    } catch {
      // fallback
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="relative w-full max-w-md rounded-2xl bg-[var(--card-bg)] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--card-border)] px-4 py-3">
          <h3 className="text-sm font-semibold text-[var(--foreground)]">Crop Profile Picture</h3>
          <button onClick={onCancel} className="rounded p-1 text-[var(--gray-500)] hover:text-[var(--foreground)] dark:hover:text-[var(--foreground)]">
            <X size={18} />
          </button>
        </div>

        {/* Crop Area */}
        <div className="relative h-72 bg-zinc-950">
          <Cropper
            image={imageSrc}
            crop={crop}
            zoom={zoom}
            rotation={rotation}
            aspect={1}
            cropShape="round"
            showGrid={false}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={onCropComplete}
          />
        </div>

        {/* Controls */}
        <div className="border-t border-[var(--card-border)] px-4 py-3 space-y-3">
          {/* Zoom */}
          <div className="flex items-center gap-3">
            <ZoomOut size={14} className="text-[var(--gray-500)]" />
            <input
              type="range"
              min={1}
              max={3}
              step={0.05}
              value={zoom}
              onChange={e => setZoom(Number(e.target.value))}
              className="flex-1 accent-zinc-900 dark:accent-zinc-100"
            />
            <ZoomIn size={14} className="text-[var(--gray-500)]" />
            <button
              onClick={() => setRotation((r) => (r + 90) % 360)}
              className="rounded p-1.5 text-[var(--gray-500)] hover:bg-[var(--background)] dark:hover:bg-[var(--card-bg)] hover:text-[var(--foreground)] dark:hover:text-[var(--foreground)]"
              title="Rotate 90°"
            >
              <RotateCw size={14} />
            </button>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2">
            <button
              onClick={onCancel}
              className="rounded-lg bg-[var(--background)] px-4 py-2 text-sm font-medium text-[var(--gray-500)] hover:bg-[var(--gray-100)] dark:hover:bg-[var(--primary-light)]"
            >
              Cancel
            </button>
            <button
              onClick={handleDone}
              disabled={saving}
              className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-medium text-white dark:text-[var(--foreground)] hover:bg-[var(--card-bg)] dark:hover:bg-[var(--gray-100)] disabled:opacity-50"
            >
              {saving ? 'Processing...' : 'Save'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// Canvas-based crop utility
function getCroppedImage(imageSrc, pixelCrop, rotation = 0) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.onload = () => {
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')

      const rotRad = (rotation * Math.PI) / 180

      // Get bounding box of rotated image
      const sin = Math.abs(Math.sin(rotRad))
      const cos = Math.abs(Math.cos(rotRad))
      const bBoxWidth = image.width * cos + image.height * sin
      const bBoxHeight = image.width * sin + image.height * cos

      // Set canvas to bounding box size
      canvas.width = bBoxWidth
      canvas.height = bBoxHeight

      // Rotate around center
      ctx.translate(bBoxWidth / 2, bBoxHeight / 2)
      ctx.rotate(rotRad)
      ctx.translate(-image.width / 2, -image.height / 2)
      ctx.drawImage(image, 0, 0)

      // Extract cropped area
      const data = ctx.getImageData(pixelCrop.x, pixelCrop.y, pixelCrop.width, pixelCrop.height)
      canvas.width = pixelCrop.width
      canvas.height = pixelCrop.height
      ctx.putImageData(data, 0, 0)

      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob)
          else reject(new Error('Canvas toBlob failed'))
        },
        'image/jpeg',
        0.92
      )
    }
    image.onerror = reject
    image.src = imageSrc
  })
}
