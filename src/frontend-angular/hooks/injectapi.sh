#!/bin/bash
set -e

# Get the API URL from `azd show` output
APP_URI=$(azd env get-value APP_URI)
WEB_URI=$(azd env get-value WEB_URI)
ENV_FILE="./src/environments/environment.ts"

# Write the updated file
cat <<EOF > $ENV_FILE
import { Environment } from "./environment.interface";

export const environment: Environment = {
  production: true,
  azureClientId: '47282e52-ab98-4595-a1a9-00b563864a2c',
  azureTenantId: '243c893d-58da-4062-bdca-dd415b432731',
  azureRedirectUri: "$WEB_URI",
  apiUrl: "$APP_URI/"
};
EOF

echo "✅ environment.prod.ts updated with API_URL: $APP_URI"
echo "✅ environment.prod.ts updated with WEB_URL: $WEB_URI"
