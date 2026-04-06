import 'dotenv/config';
import * as env from 'env-var';

export const envs = {
    NATS_SERVERS: env.get('NATS_SERVERS').required().asArray(','),
    AUTHDB_URL: env.get('AUTHDB_URL').required().asUrlString(),
    JWT_SECRET: env.get('JWT_SECRET').required().asString(),
}
