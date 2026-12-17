import { version } from '../../package.json';
import config from '../config/config';

const swaggerDefinition = {
  openapi: '3.0.0',
  info: {
    title: 'node-express-ts-starter API documentation',
    version,
    license: {
      name: 'MIT',
      url: 'https://github.com/vmundhra/node-express-ts-starter/blob/main/LICENSE',
    },
  },
  servers: [
    {
      url: `http://localhost:${String(config.port)}/v1`,
    },
  ],
};

export default swaggerDefinition;
