param location string
param resourceToken string
param tags object

// VNet CIDR blocks
param vnetAddressPrefix string = '10.0.0.0/16'
param privateEndpointSubnetAddressPrefix string = '10.0.0.0/24'
param userDesktopSubnetAddressPrefix string = '10.0.1.0/24'
param appServiceOutboundSubnetAddressPrefix string = '10.0.2.0/24'
param workerDesktopSubnetAddressPrefix string = '10.0.3.0/24'
param azureBastionSubnetAddressPrefix string = '10.0.4.0/26'

// Virtual Network and Subnets
resource vnet 'Microsoft.Network/virtualNetworks@2023-05-01' = {
  name: 'vnet-${resourceToken}'
  location: location
  tags: tags
  properties: {
    addressSpace: {
      addressPrefixes: [
        vnetAddressPrefix
      ]
    }
    subnets: [
      {
        name: 'PrivateEndpointSubnet'
        properties: {
          addressPrefix: privateEndpointSubnetAddressPrefix
          privateEndpointNetworkPolicies: 'Disabled'
        }
      }
      {
        name: 'UserDesktopSubnet'
        properties: {
          addressPrefix: userDesktopSubnetAddressPrefix
        }
      }
      {
        name: 'AppServiceOutboundSubnet'
        properties: {
          addressPrefix: appServiceOutboundSubnetAddressPrefix
          delegations: [
            {
              name: 'Microsoft.Web.serverFarms'
              properties: {
                serviceName: 'Microsoft.Web/serverFarms'
              }
            }
          ]
        }
      }
      {
        name: 'WorkerDesktopSubnet'
        properties: {
          addressPrefix: workerDesktopSubnetAddressPrefix
        }
      }
      {
        name: 'AzureBastionSubnet'
        properties: {
          addressPrefix: azureBastionSubnetAddressPrefix
        }
      }
    ]
  }
}

resource privateEndpointSubnet 'Microsoft.Network/virtualNetworks/subnets@2023-05-01' existing = {
  name: '${vnet.name}/PrivateEndpointSubnet'
}

resource userDesktopSubnet 'Microsoft.Network/virtualNetworks/subnets@2023-05-01' existing = {
  name: '${vnet.name}/UserDesktopSubnet'
}

resource appServiceOutboundSubnet 'Microsoft.Network/virtualNetworks/subnets@2023-05-01' existing = {
  name: '${vnet.name}/AppServiceOutboundSubnet'
}

resource workerDesktopSubnet 'Microsoft.Network/virtualNetworks/subnets@2023-05-01' existing = {
  name: '${vnet.name}/WorkerDesktopSubnet'
}

resource bastionSubnet 'Microsoft.Network/virtualNetworks/subnets@2023-05-01' existing = {
  name: '${vnet.name}/AzureBastionSubnet'
}

// Private DNS Zones for Private Endpoints
resource tableStoragePrivateDnsZone 'Microsoft.Network/privateDnsZones@2020-06-01' = {
  name: 'privatelink.table.${environment().suffixes.storage}'
  location: 'global'
  tags: tags
}

resource tableStorageDnsZoneVnetLink 'Microsoft.Network/privateDnsZones/virtualNetworkLinks@2020-06-01' = {
  parent: tableStoragePrivateDnsZone
  name: 'link-to-${vnet.name}'
  location: 'global'
  tags: tags
  properties: {
    registrationEnabled: false
    virtualNetwork: {
      id: vnet.id
    }
  }
}

resource azureWebsitesPrivateDnsZone 'Microsoft.Network/privateDnsZones@2020-06-01' = {
  name: 'privatelink.azurewebsites.net'
  location: 'global'
  tags: tags
}

resource azureWebsitesDnsZoneVnetLink 'Microsoft.Network/privateDnsZones/virtualNetworkLinks@2020-06-01' = {
  parent: azureWebsitesPrivateDnsZone
  name: 'link-to-${vnet.name}'
  location: 'global'
  tags: tags
  properties: {
    registrationEnabled: false
    virtualNetwork: {
      id: vnet.id
    }
  }
}

// Bastion Host
resource bastionPublicIP 'Microsoft.Network/publicIPAddresses@2023-05-01' = {
  name: 'pip-bastion-${resourceToken}'
  location: location
  tags: tags
  sku: {
    name: 'Standard'
  }
  properties: {
    publicIPAllocationMethod: 'Static'
  }
}

resource bastionHost 'Microsoft.Network/bastionHosts@2023-05-01' = {
  name: 'bastion-${resourceToken}'
  location: location
  tags: tags
  sku: {
    name: 'Basic'
  }
  properties: {
    ipConfigurations: [
      {
        name: 'IpConf'
        properties: {
          subnet: {
            id: bastionSubnet.id
          }
          publicIPAddress: {
            id: bastionPublicIP.id
          }
        }
      }
    ]
  }
}

// Network Security Group for VMs
resource workerVmNsg 'Microsoft.Network/networkSecurityGroups@2023-05-01' = {
  name: 'nsg-workervms-${resourceToken}'
  location: location
  tags: tags
  properties: {
    securityRules: [
      {
        name: 'AllowRDP'
        properties: {
          priority: 100
          access: 'Allow'
          direction: 'Inbound'
          protocol: 'Tcp'
          sourceAddressPrefix: '*'
          sourcePortRange: '*'
          destinationAddressPrefix: '*'
          destinationPortRange: '3389'
        }
      }
    ]
  }
}

// Output the network resource IDs
output vnetId string = vnet.id
output privateEndpointSubnetId string = privateEndpointSubnet.id
output userDesktopSubnetId string = userDesktopSubnet.id
output appServiceOutboundSubnetId string = appServiceOutboundSubnet.id
output workerDesktopSubnetId string = workerDesktopSubnet.id
output bastionSubnetId string = bastionSubnet.id
output workerVmNsgId string = workerVmNsg.id
output tableStoragePrivateDnsZoneId string = tableStoragePrivateDnsZone.id
output azureWebsitesPrivateDnsZoneId string = azureWebsitesPrivateDnsZone.id
