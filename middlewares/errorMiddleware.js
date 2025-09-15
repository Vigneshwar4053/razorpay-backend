// middlewares/errorMiddleware.js
const errorHandler = (err, req, res, next) => {
    console.error(err.stack || err.message);
    const status = err.statusCode || 500;
    res.status(status).json({
      success: false,
      message: err.message || 'Server Error',
      stack: process.env.NODE_ENV === 'production' ? undefined : err.stack,
    });
  };
  
  module.exports = errorHandler;
  