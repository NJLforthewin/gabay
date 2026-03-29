declare const dbConfig: {
    host: string;
    user: string;
    password: string;
    database: string;
    port: number;
    ssl: boolean | { rejectUnauthorized: boolean };
    connectionTimeoutMillis: number;
    idleTimeoutMillis: number;
    max: number;
    allowExitOnIdle: boolean;
};
export = dbConfig;
