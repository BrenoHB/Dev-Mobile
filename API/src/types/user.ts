export type User = {
  id: number
  name: string
  email: string
  createdAt: string
}

export type CreateUserInput = {
  name: string
  email: string
  password: string
}

export type SignInInput = {
  email: string
  password: string
}

export type Session = {
  token: string
  user: User
}
