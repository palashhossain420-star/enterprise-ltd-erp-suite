import { createApp } from './app';
import { env } from './config/env';

const app = createApp();

app.listen(env.port, () => {
  console.log(
    `[ENTERPRISE-ERP-API] Running on http://localhost:${env.port}/api/v1 (${env.nodeEnv})`
  );
});
