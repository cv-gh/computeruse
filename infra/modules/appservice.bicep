param location string
param resourceToken string
param tags object

// Dependencies
param appServiceOutboundSubnetId string
param privateEndpointSubnetId string
param azureWebsitesPrivateDnsZoneId string
param storageAccountName string
param keyVaultName string

@secure()
param openAiApiKeySecretUri string

// App Service Plan
resource appServicePlan 'Microsoft.Web/serverfarms@2022-03-01' = {
  name: 'plan-${resourceToken}'
  location: location
  tags: tags
  sku: {
    name: 'S2'
  }
  kind: 'linux'
  properties: {
    reserved: true
  }
}

// API App
resource apiapp 'Microsoft.Web/sites@2022-03-01' = {
  name: 'api-${resourceToken}'
  location: location
  tags: union(tags, { 'azd-service-name': 'backend-api' })
  kind: 'app,linux'
  properties: {
    serverFarmId: appServicePlan.id
    virtualNetworkSubnetId: appServiceOutboundSubnetId
    publicNetworkAccess: 'Enabled'
    vnetRouteAllEnabled: true
    httpsOnly: true
    siteConfig: {
      linuxFxVersion: 'PYTHON|3.12'
      ftpsState: 'Disabled'
      appCommandLine: 'python -m gunicorn main:myapp -k uvicorn.workers.UvicornWorker --bind 0.0.0.0'
      cors: {
        allowedOrigins: [
          'https://${frontendapp.properties.defaultHostName}'
        ]
        supportCredentials: true
      }
      vnetPrivatePortsCount: 2
      alwaysOn: true
    }
  }
  identity: {
    type: 'SystemAssigned'
  }
  resource appSettings 'config' = {
    name: 'appsettings'
    properties: {
      SCM_DO_BUILD_DURING_DEPLOYMENT: '1'
      AZURE_STORAGE_CONNECTION_STRING: storageAccountName // Note: This is using Managed Identity, not account keys
      AZURE_OPENAI_ENDPOINT: 'https://pw-aoai-eastus2.openai.azure.com/'
      AZURE_OPENAI_API_KEY: 'Microsoft.KeyVault(SecretUri={openAiApiKeySecret.properties.secretUri})'
      AZURE_OPENAI_API_VERSION: '2025-03-01-preview'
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

// Frontend App
resource frontendapp 'Microsoft.Web/sites@2022-03-01' = {
  name: 'frontend-${resourceToken}'
  location: location
  tags: union(tags, { 'azd-service-name': 'frontend-angular' })
  kind: 'app,linux'
  properties: {
    serverFarmId: appServicePlan.id
    virtualNetworkSubnetId: appServiceOutboundSubnetId
    vnetRouteAllEnabled: true
    publicNetworkAccess: 'Enabled'
    httpsOnly: true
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
// Private Endpoints for API and Web Apps
resource apiPrivateEndpoint 'Microsoft.Network/privateEndpoints@2022-07-01' = {
  name: 'pe-api-${resourceToken}'
  location: location
  tags: tags
  properties: {
    subnet: {
      id: privateEndpointSubnetId
    }
    privateLinkServiceConnections: [
      {
        name: 'plsc-api-${resourceToken}'
        properties: {
          privateLinkServiceId: apiapp.id
          groupIds: [
            'sites'
          ]
        }
      }
    ]
  }
}

resource webPrivateEndpoint 'Microsoft.Network/privateEndpoints@2022-07-01' = {
  name: 'pe-web-${resourceToken}'
  location: location
  tags: tags
  properties: {
    subnet: {
      id: privateEndpointSubnetId
    }
    privateLinkServiceConnections: [
      {
        name: 'plsc-web-${resourceToken}'
        properties: {
          privateLinkServiceId: frontendapp.id
          groupIds: [
            'sites'
          ]
        }
      }
    ]
  }
}

resource apiPrivateEndpointDnsGroup 'Microsoft.Network/privateEndpoints/privateDnsZoneGroups@2022-07-01' = {
  name: '${apiPrivateEndpoint.name}/default'
  properties: {
    privateDnsZoneConfigs: [
      {
        name: 'privatelink-azurewebsites-net'
        properties: {
          privateDnsZoneId: azureWebsitesPrivateDnsZoneId
        }
      }
    ]
  }
}

resource webPrivateEndpointDnsGroup 'Microsoft.Network/privateEndpoints/privateDnsZoneGroups@2022-07-01' = {
  name: '${webPrivateEndpoint.name}/default'
  properties: {
    privateDnsZoneConfigs: [
      {
        name: 'privatelink-azurewebsites-net'
        properties: {
          privateDnsZoneId: azureWebsitesPrivateDnsZoneId
        }
      }
    ]
  }
}

// Outputs
output webUri string = 'https://${frontendapp.properties.defaultHostName}'
output apiUri string = 'https://${apiapp.properties.defaultHostName}'
output appServicePlanId string = appServicePlan.id
output apiAppId string = apiapp.id
output frontendAppId string = frontendapp.id
output apiAppPrincipalId string = apiapp.identity.principalId // Add this output
