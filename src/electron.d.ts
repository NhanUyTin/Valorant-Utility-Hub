type ApplyResolutionResult = {
  ok: boolean
  code?: number
  message: string
}

type DisplayMode = {
  width: number
  height: number
  refreshRate: number
  label: string
}

type DisplayModesResult = {
  ok: boolean
  modes: DisplayMode[]
  message: string
}

declare global {
  interface Window {
    valorantHub?: {
      applyResolution: (
        width: number,
        height: number,
      ) => Promise<ApplyResolutionResult>
      getDisplayModes: () => Promise<DisplayModesResult>
    }
  }
}

export {}
