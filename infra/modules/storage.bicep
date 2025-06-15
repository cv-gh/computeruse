param location string
param resourceToken string
param tags object

// Dependencies
param privateEndpointSubnetId string
param tableStoragePrivateDnsZoneId string
// param apiAppPrincipalId string // Add this parameter to receive the API app's principal ID

// Storage Account for application data
resource storageAccount 'Microsoft.Storage/storageAccounts@2022-09-01' = {
  name: 'st${replace(resourceToken, '-', '')}' // Storage account name cannot have hyphens
  location: location
  tags: tags
  kind: 'StorageV2'
  sku: {
    name: 'Standard_LRS'
  }
  properties: {
    supportsHttpsTrafficOnly: true
    allowBlobPublicAccess: false
    minimumTlsVersion: 'TLS1_2'
    networkAcls: {
      bypass: 'AzureServices'
      virtualNetworkRules: []
      ipRules: []
      defaultAction: 'Allow' // Initially Allow for setup, consider changing to Deny for production
    }
  }
}

// Table Service and Table
resource tableService 'Microsoft.Storage/storageAccounts/tableServices@2022-09-01' = {
  name: 'default'
  parent: storageAccount
}

resource virtualmachines_table 'Microsoft.Storage/storageAccounts/tableServices/tables@2022-09-01' = {
  name: 'virtualmachines'
  parent: tableService
}

// Private Endpoint for the Storage Account
resource storagePrivateEndpoint 'Microsoft.Network/privateEndpoints@2022-07-01' = {
  name: 'pe-storage-${resourceToken}'
  location: location
  tags: tags
  properties: {
    subnet: {
      id: privateEndpointSubnetId
    }
    privateLinkServiceConnections: [
      {
        name: 'plsc-storage-${resourceToken}'
        properties: {
          privateLinkServiceId: storageAccount.id
          groupIds: [
            'table'
          ]
        }
      }
    ]
  }
}

resource storagePrivateEndpointDnsGroup 'Microsoft.Network/privateEndpoints/privateDnsZoneGroups@2022-07-01' = {
  name: '${storagePrivateEndpoint.name}/default'
  properties: {
    privateDnsZoneConfigs: [
      {
        name: 'privatelink-table-core-windows-net'
        properties: {
          privateDnsZoneId: tableStoragePrivateDnsZoneId
        }
      }
    ]
  }
}

// Role assignment for API app's managed identity - Table Contributor role
// resource roleAssignment 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
//   name: guid(storageAccount.id, apiAppPrincipalId, 'ba92f5b4-2d11-453d-a403-e96b0029c9fe')
//   scope: storageAccount
//   properties: {
//     roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', 'ba92f5b4-2d11-453d-a403-e96b0029c9fe') // Table Contributor role ID
//     principalId: apiAppPrincipalId
//     principalType: 'ServicePrincipal'
//   }
// }

// Outputs
output storageAccountName string = storageAccount.name
output storageAccountKey string = storageAccount.listKeys().keys[0].value
output storageTableEndpoint string = storageAccount.properties.primaryEndpoints.table
