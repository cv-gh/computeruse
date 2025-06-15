param location string
param resourceToken string
param tags object

// Dependencies
@secure()
param vmAdminPassword string = '${uniqueString(resourceGroup().id)}Passw0rd!'

@secure()
param openAiApiKey string = ''

// Key Vault for secure secrets
resource keyVault 'Microsoft.KeyVault/vaults@2022-07-01' = {
  name: 'kvs-${resourceToken}'
  location: location
  tags: tags
  properties: {
    enabledForDeployment: true
    enabledForDiskEncryption: true
    enabledForTemplateDeployment: true
    tenantId: subscription().tenantId
    enableSoftDelete: true
    softDeleteRetentionInDays: 90
    sku: {
      name: 'standard'
      family: 'A'
    }
    accessPolicies: [
      {
        tenantId: subscription().tenantId
        objectId: 'f8daea97-62e7-4026-becf-13c2ea98e8b4' // This is just placeholder - replace with actual ObjectId if needed
        permissions: {
          secrets: [
            'get'
            'list'
            'set'
            'delete'
          ]
        }
      }
    ]
  }
}

// VM Admin Password Secret
resource vmAdminPasswordSecret 'Microsoft.KeyVault/vaults/secrets@2022-07-01' = {
  name: 'vm-admin-password'
  parent: keyVault
  properties: {
    value: vmAdminPassword
  }
}

// OpenAI API Key Secret (if provided)
resource openAiApiKeySecret 'Microsoft.KeyVault/vaults/secrets@2022-07-01' = if (!empty(openAiApiKey)) {
  name: 'openai-api-key'
  parent: keyVault
  properties: {
    value: openAiApiKey
  }
}

// Storage Account Key Secret (to be set in main.bicep after storage is created)
resource storageKeySecret 'Microsoft.KeyVault/vaults/secrets@2022-07-01' = {
  name: 'storage-key'
  parent: keyVault
  properties: {
    value: 'placeholder'  // Will be updated in main.bicep after storage account is created
  }
}

// Outputs
output keyVaultName string = keyVault.name
output keyVaultUri string = keyVault.properties.vaultUri
output vmAdminPasswordSecretUri string = vmAdminPasswordSecret.properties.secretUri
output openAiApiKeySecretUri string = !empty(openAiApiKey) ? openAiApiKeySecret.properties.secretUri : ''
output storageKeySecretName string = storageKeySecret.name
