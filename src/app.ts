import express, { type Request, type Response, type NextFunction } from 'express';
import helmet from 'helmet';
import mongoSanitize from 'express-mongo-sanitize';
import compression from 'compression';
import cors, { type CorsOptions } from 'cors';
import httpStatus from 'http-status';

import config from './config/config';
import { successHandler, errorHandler as morganErrorHandler } from './config/morgan';
import { authLimiter } from './middlewares/rateLimiter';
import { xssMiddleware } from './middlewares/xss';
import routes from './routes/v1';
import { errorConverter, errorHandler } from './middlewares/error';
import ApiError from './utils/ApiError';

const app = express();
const corsOptions: CorsOptions = {
  origin(origin, callback) {
    callback(null, !origin || config.cors.allowedOrigins.includes(origin));
  },
};

if (config.env !== 'test') {
  app.use(successHandler);
  app.use(morganErrorHandler);
}

// set security HTTP headers
app.use(helmet());

// parse json request body
app.use(express.json());

// parse urlencoded request body
app.use(express.urlencoded({ extended: true }));

// sanitize request data
app.use(xssMiddleware);
app.use(mongoSanitize());

// gzip compression
app.use(compression());

// enable cors
app.use(cors(corsOptions));
app.options('/*splat', cors(corsOptions));

// limit repeated failed requests to auth endpoints
if (config.env === 'production') {
  app.use('/v1/auth', authLimiter);
}

// v1 api routes
app.use('/v1', routes);

// send back a 404 error for any unknown api request
app.use((_req: Request, _res: Response, next: NextFunction) => {
  next(new ApiError(httpStatus.NOT_FOUND, 'Not found'));
});

// convert error to ApiError, if needed
app.use(errorConverter);

// handle error
app.use(errorHandler);

export default app;
