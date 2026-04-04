export const notFound = (req, res, next) => {
  const error = new Error(`Not Found - ${req.originalUrl}`)
  res.status(404)
  next(error)
}

export const errorHandler = (err, req, res, next) => {
  let statusCode = res.statusCode === 200 ? 500 : res.statusCode
  let message = err.message
  let errors = null

  // Catch MongoDB native validation errors
  if (err.name === 'MongoServerError' && err.code === 121) {
    statusCode = 400
    message = 'MongoDB Schema Validation Failed'
    errors = err.errInfo?.details?.schemaRulesNotSatisfied || err.errInfo
  }

  res.status(statusCode).json({
    success: false,
    message,
    errors,
    stack: process.env.NODE_ENV === 'production' ? null : err.stack,
  })
}
