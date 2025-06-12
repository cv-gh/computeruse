#!/bin/bash
set -e

# Get the API URL from `azd show` output
# APP_URI=$(azd output --json | jq -r '.APP_URI')
APP_URI=$(azd env get-value API_URL)
# Path to Angular environment.prod.ts
ENV_FILE="./src/environments/environment.prod.ts"

# Write the updated file
cat <<EOF > $ENV_FILE
export const environment = {
  production: true,
  apiUrl: "$APP_URI"
};
EOF

echo "✅ environment.prod.ts updated with API_URL: $API_URL"
