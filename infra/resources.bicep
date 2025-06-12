param location string
param resourceToken string
param tags object

resource apiapp 'Microsoft.Web/sites@2022-03-01' = {
  name: 'web-${resourceToken}-api'
  location: location
  tags: union(tags, { 'azd-service-name': 'backend-api' })
  kind: 'app,linux'
  properties: {
    serverFarmId: appServicePlan.id
    siteConfig: {
      linuxFxVersion: 'PYTHON|3.13'
      ftpsState: 'Disabled'
      appCommandLine: 'python -m gunicorn main:myapp -k uvicorn.workers.UvicornWorker --bind 0.0.0.0'
    }
    httpsOnly: true
  }
  identity: {
    type: 'SystemAssigned'
  }
   resource appSettings 'config' = {
    name: 'appsettings'
    properties: {
      SCM_DO_BUILD_DURING_DEPLOYMENT: '1'
    }
}
}

resource frontendapp 'Microsoft.Web/sites@2022-03-01' = {
  name: 'web-${resourceToken}-frontend'
  location: location
  tags: union(tags, { 'azd-service-name': 'frontend-angular' })
  kind: 'app,linux'
  properties: {
    serverFarmId: appServicePlan.id
    siteConfig: {
      linuxFxVersion: 'NODE|22-lts'
      ftpsState: 'Disabled'
      appCommandLine: 'pm2 serve /home/site/wwwroot --no-daemon --spa'
      appSettings: [
        {
          name: 'WEBSITE_NODE_DEFAULT_VERSION'
          value: '~22'
        }
        {
          name: 'WEBSITE_RUN_FROM_PACKAGE'
          value: '0'
        }
      ]
    }
    httpsOnly: true
  }
  identity: {
    type: 'SystemAssigned'
  }

  resource appSettings 'config' = {
    name: 'appsettings'
    properties: {
      SCM_DO_BUILD_DURING_DEPLOYMENT: 'false'
    }
  }

  resource logs 'config' = {
    name: 'logs'
    properties: {
      applicationLogs: {
        fileSystem: {
          level: 'Verbose'
        }
      }
      detailedErrorMessages: {
        enabled: true
      }
      failedRequestsTracing: {
        enabled: true
      }
      httpLogs: {
        fileSystem: {
          enabled: true
          retentionInDays: 1
          retentionInMb: 35
        }
      }
    }
  }
}

resource appServicePlan 'Microsoft.Web/serverfarms@2022-03-01' = {
  name: 'app-${resourceToken}'
  location: location
  sku: {
    name: 'S1'
  }
  kind: 'linux'
  properties: {
    reserved: true
  }
}

output WEB_URI string = 'https://${frontendapp.properties.defaultHostName}'
output APP_URI string = 'https://${apiapp.properties.defaultHostName}'
