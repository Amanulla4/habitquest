import { createContext, useContext } from 'react'


export const CloudContext = createContext(null)


export function useCloud() {
  const context = useContext(CloudContext)

  if (!context) {
    throw new Error('useCloud must be used inside CloudProvider')
  }

  return context
}
