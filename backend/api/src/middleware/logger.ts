import { Request, Response, NextFunction } from 'express'
import { v4 as uuidv4 } from 'uuid'

declare global {
  namespace Express {
    interface Request {
      requestId?: string
    }
  }
}

export function requestLogger(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  // Generate request ID
  req.requestId = uuidv4()
  res.setHeader('X-Request-ID', req.requestId)
  
  const start = Date.now()
  
  res.on('finish', () => {
    const duration = Date.now() - start
    const logData = {
      requestId: req.requestId,
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      userAgent: req.get('user-agent'),
      ip: req.ip,
      userId: req.user?.id,
    }
    
    if (res.statusCode >= 400) {
      console.warn('Request completed with error:', logData)
    } else {
      console.log('Request completed:', logData)
    }
  })
  
  next()
}
