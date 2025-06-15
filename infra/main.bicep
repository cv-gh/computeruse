targetScope = 'subscription'

@minLength(1)
@maxLength(64)
@description('Name of the the environment which is used to generate a short unique hash used in all resources.')
param name string

@minLength(1)
@description('Primary location for all resources')
param location string

var existingKeyVaultName = 'kv-cv01' 
var existingKeyVaultResourceGroup = 'RG-TFState' 
var vmAdminPasswordSecretName = 'vmadmin'
var openAiApiKeySecretName = 'openai-cua'

var resourceToken = toLower(uniqueString(subscription().id, name, location))
var tags = { 'azd-env-name': name }

resource resourceGroup 'Microsoft.Resources/resourceGroups@2021-04-01' = {
  name: 'RG-${name}'
  location: location
  tags: tags
}

// Reference the existing KeyVault
resource existingKeyVaultRg 'Microsoft.Resources/resourceGroups@2021-04-01' existing = {
  name: existingKeyVaultResourceGroup
}

resource existingKeyVault 'Microsoft.KeyVault/vaults@2022-07-01' existing = {
  name: existingKeyVaultName
  scope: existingKeyVaultRg
}

// 1. Deploy networking resources
module networkModule 'modules/network.bicep' = {
  name: 'networkDeploy'
  scope: resourceGroup
  params: {
    location: location
    resourceToken: resourceToken
    tags: tags
  }
}

// 2. Deploy Storage Account
module storageModule 'modules/storage.bicep' = {
  name: 'storageDeploy'
  scope: resourceGroup
  params: {
    location: location
    resourceToken: resourceToken
    tags: tags
    privateEndpointSubnetId: networkModule.outputs.privateEndpointSubnetId
    tableStoragePrivateDnsZoneId: networkModule.outputs.tableStoragePrivateDnsZoneId
  }
}

// 4. Deploy App Services
module appServiceModule 'modules/appservice.bicep' = {
  name: 'appServiceDeploy'
  scope: resourceGroup
  params: {
    location: location
    resourceToken: resourceToken
    tags: tags
    appServiceOutboundSubnetId: networkModule.outputs.appServiceOutboundSubnetId
    privateEndpointSubnetId: networkModule.outputs.privateEndpointSubnetId
    azureWebsitesPrivateDnsZoneId: networkModule.outputs.azureWebsitesPrivateDnsZoneId
    storageAccountName: storageModule.outputs.storageTableEndpoint
    keyVaultName: existingKeyVault.name
    // openAiApiKeySecretUri:  existingKeyVault.getSecret(openAiApiKeySecretName)
    openAiApiKeySecretUri: 'Key1'
  }
}

// 5. Deploy Virtual Machines
module vmModule 'modules/virtualmachines.bicep' = {
  name: 'vmDeploy'
  scope: resourceGroup
  params: {
    location: location
    resourceToken: resourceToken
    tags: tags
    workerDesktopSubnetId: networkModule.outputs.workerDesktopSubnetId
    userDesktopSubnetId: networkModule.outputs.userDesktopSubnetId
    workerVmNsgId: networkModule.outputs.workerVmNsgId
    // Pass the actual password value
    // vmAdminPassword: existingKeyVault.getSecret(vmAdminPasswordSecretName)
    vmAdminPassword: '@AmazingW0rld'
  }
}

// 6. Add role assignment for API app's managed identity - Table Contributor role
module roleAssignmentModule 'modules/roleAssignment.bicep' = {
  name: 'roleAssignmentDeploy'
  scope: resourceGroup
  params: {
    storageAccountName: storageModule.outputs.storageAccountName
    principalId: appServiceModule.outputs.apiAppPrincipalId
    roleDefinitionId: 'ba92f5b4-2d11-453d-a403-e96b0029c9fe' // Table Contributor role ID
  }
  dependsOn: [
    storageModule
    appServiceModule
  ]
}

// Outputs
output WEB_URI string = appServiceModule.outputs.webUri
output APP_URI string = appServiceModule.outputs.apiUri
output STORAGE_ACCOUNT_NAME string = storageModule.outputs.storageAccountName
output VNET_ID string = networkModule.outputs.vnetId
output KEY_VAULT_NAME string = existingKeyVault.name
output KEY_VAULT_URI string = existingKeyVault.properties.vaultUri
output storageAccountName string = storageModule.outputs.storageAccountName
output storageTableEndpoint string = storageModule.outputs.storageTableEndpoint
