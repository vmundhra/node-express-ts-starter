# Node Express TypeScript REST API Starter

[![CI](https://github.com/vmundhra/node-express-ts-starter/actions/workflows/ci.yml/badge.svg)](https://github.com/vmundhra/node-express-ts-starter/actions/workflows/ci.yml)
[![Coverage Status](https://coveralls.io/repos/github/vmundhra/node-express-ts-starter/badge.svg?branch=main)](https://coveralls.io/github/vmundhra/node-express-ts-starter?branch=main)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg?style=flat-square)](http://makeapullrequest.com)

A starter project for quickly building RESTful APIs using Node.js, Express, Typescript, and Mongoose.

By running a single command, you will get a production-ready Node.js app installed and fully configured on your machine. The app comes with many built-in features, such as authentication using JWT, request validation, unit and integration tests, continuous integration, docker support, API documentation, pagination, etc. For more details, check the features list below.

## Quick Start

To create a project, simply run:

```bash
npx @vmundhra/create-nodejs-app <project-name>
```

Or

```bash
npm init @vmundhra/nodejs-app <project-name>
```

## Manual Installation

If you would still prefer to do the installation manually, follow these steps:

Clone the repo:

```bash
git clone --depth 1 https://github.com/vmundhra/node-express-ts-starter.git
cd node-express-ts-starter
npx rimraf ./.git
```

Install the dependencies:

```bash
pnpm install
```

Set the environment variables:

```bash
cp .env.example .env

# open .env and modify the environment variables (if needed)
```

## Table of Contents

- [Features](#features)
- [Commands](#commands)
- [Environment Variables](#environment-variables)
- [Project Structure](#project-structure)
- [API Documentation](#api-documentation)
- [Error Handling](#error-handling)
- [Validation](#validation)
- [Authentication](#authentication)
- [Authorization](#authorization)
- [Logging](#logging)
- [Custom Mongoose Plugins](#custom-mongoose-plugins)
- [Linting](#linting)
- [Contributing](#contributing)

## Features

- **NoSQL database**: [MongoDB](https://www.mongodb.com) object data modeling using [Mongoose](https://mongoosejs.com)
- **Authentication and authorization**: using [Jose](https://github.com/panva/jose)
- **Validation**: request data validation using [Zod](https://zod.dev)
- **Logging**: using [winston](https://github.com/winstonjs/winston) and [morgan](https://github.com/expressjs/morgan)
- **Testing**: unit and integration tests using [Jest](https://jestjs.io)
- **Error handling**: centralized error handling mechanism
- **API documentation**: with [swagger-jsdoc](https://github.com/Surnet/swagger-jsdoc) and [swagger-ui-express](https://github.com/scottie1984/swagger-ui-express)
- **Process management**: advanced production process management using [PM2](https://pm2.keymetrics.io)
- **Dependency management**: with [pnpm](https://pnpm.io)
- **Environment variables**: using [dotenv](https://github.com/motdotla/dotenv) and [cross-env](https://github.com/kentcdodds/cross-env#readme)
- **Security**: set security HTTP headers using [helmet](https://helmetjs.github.io)
- **Santizing**: sanitize request data against xss and query injection
- **CORS**: Cross-Origin Resource-Sharing enabled using [cors](https://github.com/expressjs/cors)
- **Compression**: gzip compression with [compression](https://github.com/expressjs/compression)
- **CI**: continuous integration with [Github Actions](https://github.com/features/actions)
- **Docker support**
- **Code coverage**: using [coveralls](https://coveralls.io)
- **Git hooks**: with [lefthook](https://github.com/evilmartians/lefthook)
- **Linting**: with [ESLint/typescript-eslint](https://typescript-eslint.io/) and [Prettier](https://prettier.io)
- **Editor config**: consistent editor configuration using [EditorConfig](https://editorconfig.org)

## Commands

Running locally:

```bash
pnpm dev
```

Running in production:

```bash
pnpm start
```

Testing:

```bash
# run all tests
pnpm test

# run all tests in watch mode
pnpm test:watch

# run test coverage
pnpm coverage
```

Coverage must remain at 100% for statements, branches, functions, and lines
in the files Jest includes in its coverage report. `pnpm coverage` fails if a
threshold drops below 100%.

Docker:

```bash
# run docker container in development mode
pnpm docker:dev

# run docker container in production mode
pnpm docker:prod

# run all tests in a docker container
pnpm docker:test
```

Linting:

```bash
# run ESLint
pnpm lint

# fix ESLint errors
pnpm lint:fix

# run prettier
pnpm prettier

# fix prettier errors
pnpm prettier:fix
```

`pnpm lint` also fails on warnings, so the quality gate is warning-free.

## Environment Variables

The environment variables can be found and modified in the `.env` file. They come with these default values:

```bash
# Port number
PORT=3000

# Runtime environment
NODE_ENV=development

# URL of the Mongo DB
MONGODB_URL=mongodb://127.0.0.1:27017/node-starter

# JWT
# Replace with a random secret. Production requires at least 32 characters.
JWT_SECRET=replace-this-with-a-random-secret-at-least-32-characters
# Number of minutes after which an access token expires
JWT_ACCESS_EXPIRATION_MINUTES=30
# Number of days after which a refresh token expires
JWT_REFRESH_EXPIRATION_DAYS=30

# SMTP configuration options for the email service
# For testing, you can use a fake SMTP service like Ethereal: https://ethereal.email/create
SMTP_HOST=email-server
SMTP_PORT=587
SMTP_USERNAME=email-server-username
SMTP_PASSWORD=email-server-password
EMAIL_FROM=support@yourapp.com

# Frontend URL used to construct password reset and email verification links
FRONTEND_URL=http://localhost:3000

# Comma-separated browser origins allowed by CORS
CORS_ORIGINS=http://localhost:3000,http://localhost:5173
```

In production, set `CORS_ORIGINS` to explicit HTTP(S) origins (wildcards are rejected),
set `FRONTEND_URL` to an HTTPS address, use a JWT secret of at least 32 characters,
and provide all SMTP settings. Missing or invalid production settings prevent startup.
SMTP credentials and production secrets must be set in the deployment environment, not
committed to source control.

## Project Structure

```
src\
 |--config\         # Environment variables and configuration related things
 |--controllers\    # Route controllers (controller layer)
 |--docs\           # Swagger files
 |--middlewares\    # Custom express middlewares
 |--models\         # Mongoose models (data layer)
 |--routes\         # Routes
 |--services\       # Business logic (service layer)
 |--utils\          # Utility classes and functions
 |--validations\    # Request data validation schemas
 |--app.ts          # Express app
 |--index.ts        # App entry point
```

## API Documentation

To view the list of available APIs and their specifications, run the server and go to `http://localhost:3000/v1/docs` in your browser. This documentation page is automatically generated using the [swagger](https://swagger.io/) definitions written as comments in the route files.

### API Endpoints

List of available routes:

**Auth routes**:\
`POST /v1/auth/register` - register\
`POST /v1/auth/login` - login\
`POST /v1/auth/refresh-tokens` - refresh auth tokens\
`POST /v1/auth/forgot-password` - send reset password email\
`POST /v1/auth/reset-password` - reset password\
`POST /v1/auth/send-verification-email` - send verification email\
`POST /v1/auth/verify-email` - verify email

**User routes**:\
`POST /v1/users` - create a user\
`GET /v1/users` - get all users\
`GET /v1/users/:userId` - get user\
`PATCH /v1/users/:userId` - update user\
`DELETE /v1/users/:userId` - delete user

## Error Handling

The app has a centralized error handling mechanism.

Express 5 natively catches rejected promises and async throws. If an asynchronous route handler throws an error or returns a promise that rejects, Express 5 automatically forwards it directly to our global error-handling middleware.

```javascript
const controller = async (req, res) => {
  // this error will be forwarded to the error handling middleware
  throw new Error('Something wrong happened');
};
```

The error handling middleware sends an error response, which has the following format:

```json
{
  "code": 404,
  "message": "Not found"
}
```

When running in development mode, the error response also contains the error stack.

The app has two utility ApiError and ServiceError classes to which you can attach a response code and a message, and then throw it from anywhere (Express 5 will natively catch it). We use ServiceError for application/business concern and ApiError for http. Thus, services throw ServiceError without knowledge of underlying transport mechanism, while controllers and middlewares throw/convert to ApiError.

For example, if you are trying to get a user from the DB who is not found, and you want to send a 404 error, the code should look something like:

```javascript
import ServiceError from '../utils/ServiceError';
import { User } from '../models';
import { errorTypes } from '../config/errors';

const getUser = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new ServiceError(errorTypes.NOT_FOUND, 'User not found');
  }
};
```

## Validation

Request data is validated using [Zod](https://zod.dev/). Check the [documentation](https://zod.dev/api/) for more details on how to write Zod validation schemas.

The validation schemas are defined in the `src/validations` directory and are used in the routes by providing them as parameters to the `validate` middleware.

```javascript
import { Router } from 'express';
import validate from '../../middlewares/validate';
import * as userValidation from '../../validations/user.validation';
import { userController } from '../../controllers/user.controller';

const router = Router();

router.post('/users', validate(userValidation.createUser), userController.createUser);
```

## Authentication

To require authentication for certain routes, you can use the `auth` middleware.

```javascript
import { Router } from 'express';
import auth from '../../middlewares/auth';
import { userController } from '../../controllers/user.controller';

const router = Router();

router.post('/users', auth(), userController.createUser);
```

These routes require a valid JWT access token in the Authorization request header using the Bearer schema. If the request does not contain a valid access token, an Unauthorized (401) error is thrown.

**Generating Access Tokens**:

An access token can be generated by making a successful call to the register (`POST /v1/auth/register`) or login (`POST /v1/auth/login`) endpoints. The response of these endpoints also contains refresh tokens (explained below).

An access token is valid for 30 minutes. You can modify this expiration time by changing the `JWT_ACCESS_EXPIRATION_MINUTES` environment variable in the .env file.

**Refreshing Access Tokens**:

After the access token expires, a new access token can be generated, by making a call to the refresh token endpoint (`POST /v1/auth/refresh-tokens`) and sending along a valid refresh token in the request body. This call returns a new access token and a new refresh token.

A refresh token is valid for 30 days. You can modify this expiration time by changing the `JWT_REFRESH_EXPIRATION_DAYS` environment variable in the .env file.

## Authorization

The `auth` middleware can also be used to require certain rights/permissions to access a route.

```javascript
import { Router } from 'express';
import auth from '../../middlewares/auth';
import { userController } from '../../controllers/user.controller';

const router = Router();

router.post('/users', auth('manageUsers'), userController.createUser);
```

In the example above, an authenticated user can access this route only if that user has the `manageUsers` permission.

The permissions are role-based. You can view the permissions/rights of each role in the `src/config/roles.ts` file.

If the user making the request does not have the required permissions to access this route, a Forbidden (403) error is thrown.

## Logging

Import the logger from `src/config/logger.ts`. It uses the [Winston](https://github.com/winstonjs/winston) logging library.

Logging should be done according to the following severity levels (ascending order from most important to least important):

```javascript
import logger from '<path to src>/config/logger';

logger.error('message'); // level 0
logger.warn('message'); // level 1
logger.info('message'); // level 2
logger.http('message'); // level 3
logger.verbose('message'); // level 4
logger.debug('message'); // level 5
```

In development mode, log messages of all severity levels will be printed to the console.

In production mode, only `info`, `warn`, and `error` logs will be printed to the console.\
It is up to the server (or process manager) to actually read them from the console and store them in log files.\
This app uses pm2 in production mode, which is already configured to store the logs in log files.

Note: API request information (request url, response code, timestamp, etc.) are also automatically logged (using [morgan](https://github.com/expressjs/morgan)).

## Custom Mongoose Plugins

The app also contains 2 custom mongoose plugins that you can attach to any mongoose model schema. You can find the plugins in `src/models/plugins`.

```javascript
import mongoose from 'mongoose';
import { toJSON, paginate } from './plugins';

const userSchema = mongoose.Schema({/* schema definition here */}, { timestamps: true });

userSchema.plugin(toJSON);
userSchema.plugin(paginate);

const User = mongoose.model('User', userSchema);
```

### toJSON

The toJSON plugin applies the following changes in the toJSON transform call:

- removes \_\_v, createdAt, updatedAt, and any schema path that has private: true
- replaces \_id with id

### paginate

The paginate plugin adds the `paginate` static method to the mongoose schema.

Adding this plugin to the `User` model schema will allow you to do the following:

```javascript
const queryUsers = async (filter, options) => {
  const users = await User.paginate(filter, options);
  return users;
};
```

The `filter` param is a regular mongo filter.

The `options` param can have the following (optional) fields:

```javascript
const options = {
  sortBy: 'name:desc', // sort order
  limit: 5, // maximum items per page
  page: 2, // page number
};
```

The plugin also supports sorting by multiple criteria (separated by a comma): `sortBy: name:desc,role:asc`

The `paginate` method returns a Promise, which fulfills with an object having the following properties:

```json
{
  "items": [],
  "page": 2,
  "limit": 5,
  "totalPages": 10,
  "totalItems": 48
}
```

## Linting

Linting is done using [ESLint/typescript-eslint](https://typescript-eslint.io/) and [Prettier](https://prettier.io).

In this app, ESLint is configured to follow the [typescript-eslint recommended type-checked rules](https://typescript-eslint.io/users/configs) with some modifications. It also extends [eslint-config-prettier](https://github.com/prettier/eslint-config-prettier) to turn off all rules that are unnecessary or might conflict with Prettier.

To modify the ESLint configuration, update the `eslint.config.mjs` file. To modify the Prettier configuration, update the `.prettierrc.json` file.

To prevent a certain file or directory from being linted, add it to `ignores` list in eslint config and `.prettierignore`.

To maintain a consistent coding style across different IDEs, the project contains `.editorconfig`

## Contributing

Contributions are more than welcome! Please check out the [contributing guide](CONTRIBUTING.md).

## Inspirations

- [hagopj13/node-express-boilerplate](https://github.com/hagopj13/node-express-boilerplate)
- [danielfsousa/express-rest-es2017-boilerplate](https://github.com/danielfsousa/express-rest-es2017-boilerplate)
- [madhums/node-express-mongoose](https://github.com/madhums/node-express-mongoose)
- [kunalkapadia/express-mongoose-es6-rest-api](https://github.com/kunalkapadia/express-mongoose-es6-rest-api)

## License

[MIT](LICENSE)
