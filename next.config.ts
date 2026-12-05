import type { NextConfig } from 'next'

const config: NextConfig = {
  devIndicators: false,
  allowedDevOrigins: ['127.0.0.1', '*.preview.chatgpt.site']
}

export default config
