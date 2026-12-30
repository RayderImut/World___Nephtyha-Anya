/// <reference types="vite/client" />

declare module 'virtual:public-assets' {
  export const existingAssets: string[]
  export const existingAssetSet: Set<string>
}
