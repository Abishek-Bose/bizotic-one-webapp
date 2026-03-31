'use client'

import { useEffect, useState } from 'react'
import Lottie from 'lottie-react'

export default function LoginLottie() {
  const [animationData, setAnimationData] = useState(null)

  useEffect(() => {
    fetch('/office-teamwork.json')
      .then(r => r.ok ? r.json() : null)
      .then(data => setAnimationData(data))
      .catch(() => {})
  }, [])

  if (!animationData) return null

  return (
    <div className="w-full max-w-2xl mt-6">
      <Lottie
        animationData={animationData}
        loop
        autoplay
        style={{ width: '100%', height: 'auto', maxHeight: '450px' }}
      />
    </div>
  )
}
