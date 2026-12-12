export type Plant = {
  id: string
  name: string
  note: string
  photo: string | null
  intervalDays: number
  lastWateredAt: string
}

export type PlantFormValues = Omit<Plant, 'id'>

export type AuthUser = {
  id: string
  email: string
  passwordHash: string
  salt: string
  iterations: number
  createdAt: string
  /** 'local' | 'google' — how the user authenticated */
  provider?: 'local' | 'google'
}

export type WateringEvent = {
  id: string
  plantId: string
  wateredAt: string
}
