module.exports = {
    apps: [
        {
            name: 'cork-admin-api',
            script: './server/server.js',
            cwd: './',
            env: {
                NODE_ENV: 'development',
                PORT: 5000
            },
            env_production: {
                NODE_ENV: 'production',
                PORT: 5000
            },
            watch: false,
            instances: 'max',
            exec_mode: 'cluster',
            autorestart: true,
            max_restarts: 10,
            error_file: './logs/api-error.log',
            out_file: './logs/api-out.log',
            merge_logs: true,
            time: true
        }
    ]
};
