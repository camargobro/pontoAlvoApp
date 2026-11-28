# Quasar App (quasar-project)

A Quasar Project

## API configuration
Set `VITE_API_URL` in `.env.development` to the local API URL for development, and configure it in the frontend build environment for production. The app will stop with an explicit error if the variable is missing; it will not fall back to the production API.

This only controls which API the frontend calls. To keep local tests away from the production database, also ensure the API's `MONGO_URI` points to a separate test database.

## Install the dependencies
```bash
yarn
# or
npm install
```

### Start the app in development mode (hot-code reloading, error reporting, etc.)
```bash
quasar dev
```


### Lint the files
```bash
yarn lint
# or
npm run lint
```


### Format the files
```bash
yarn format
# or
npm run format
```


### Build the app for production
```bash
quasar build
```

### Customize the configuration
See [Configuring quasar.config.js](https://v2.quasar.dev/quasar-cli-vite/quasar-config-js).
