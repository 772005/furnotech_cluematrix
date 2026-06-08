import { create } from 'zustand'

interface CalcStore {
  isCustomNameMode: boolean
  setCustomNameMode: (val: boolean) => void
  importedProductData: Record<string, unknown> | null
  setImportedProductData: (data: Record<string, unknown> | null) => void
}

export const useCalcStore = create<CalcStore>((set) => ({
  isCustomNameMode: false,
  setCustomNameMode: (val) => set({ isCustomNameMode: val }),
  importedProductData: null,
  setImportedProductData: (data) => set({ importedProductData: data }),
}))
