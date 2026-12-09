declare global {
  namespace Express {
    interface Request {
      // Preenchido pelo middleware ensureAuthenticated
      userId?: number
    }
  }
}

export {}
