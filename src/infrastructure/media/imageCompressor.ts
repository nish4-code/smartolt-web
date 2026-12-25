export async function compressFieldPhoto(
  file: File,
  maxSide = 1280,
  quality = 0.75,
): Promise<File> {
  const imageUrl = URL.createObjectURL(file)
  try {
    const img = await loadImage(imageUrl)
    const longest = Math.max(img.naturalWidth, img.naturalHeight)
    const scale = longest > maxSide ? maxSide / longest : 1
    const targetWidth = Math.max(1, Math.round(img.naturalWidth * scale))
    const targetHeight = Math.max(1, Math.round(img.naturalHeight * scale))

    const canvas = document.createElement('canvas')
    canvas.width = targetWidth
    canvas.height = targetHeight

    const ctx = canvas.getContext('2d')
    if (!ctx) {
      return file
    }

    ctx.drawImage(img, 0, 0, targetWidth, targetHeight)

    const webpBlob = await canvasToBlob(canvas, 'image/webp', quality)
    if (webpBlob && webpBlob.type === 'image/webp') {
      const baseName = file.name.replace(/\.[^.]+$/, '') || 'foto'
      return new File([webpBlob], `${baseName}.webp`, { type: 'image/webp' })
    }

    const jpegBlob = await canvasToBlob(canvas, 'image/jpeg', quality)
    if (jpegBlob) {
      const baseName = file.name.replace(/\.[^.]+$/, '') || 'foto'
      return new File([jpegBlob], `${baseName}.jpg`, { type: 'image/jpeg' })
    }

    return file
  } finally {
    URL.revokeObjectURL(imageUrl)
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('No se pudo leer la imagen seleccionada.'))
    img.src = src
  })
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality)
  })
}
