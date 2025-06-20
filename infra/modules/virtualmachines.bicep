param location string
param resourceToken string
param tags object

// Network dependencies
param workerDesktopSubnetId string
param userDesktopSubnetId string
param workerVmNsgId string

// Instead of passing the URI, pass the actual password
@secure()
param vmAdminPassword string

// VM NICs
resource workerVm1Nic 'Microsoft.Network/networkInterfaces@2023-05-01' = {
  name: 'nic-worker-vm1-${resourceToken}'
  location: location
  tags: tags
  properties: {
    ipConfigurations: [
      {
        name: 'ipconfig1'
        properties: {
          subnet: {
            id: workerDesktopSubnetId
          }
          privateIPAllocationMethod: 'Dynamic'
        }
      }
    ]
    networkSecurityGroup: {
      id: workerVmNsgId
    }
  }
}

resource workerVm2Nic 'Microsoft.Network/networkInterfaces@2023-05-01' = {
  name: 'nic-worker-vm2-${resourceToken}'
  location: location
  tags: tags
  properties: {
    ipConfigurations: [
      {
        name: 'ipconfig1'
        properties: {
          subnet: {
            id: workerDesktopSubnetId
          }
          privateIPAllocationMethod: 'Dynamic'
        }
      }
    ]
    networkSecurityGroup: {
      id: workerVmNsgId
    }
  }
}

// User Desktop NICs
// resource userDesktopVm1Nic 'Microsoft.Network/networkInterfaces@2023-05-01' = {
//   name: 'nic-userdesktop-vm1-${resourceToken}'
//   location: location
//   tags: tags
//   properties: {
//     ipConfigurations: [
//       {
//         name: 'ipconfig1'
//         properties: {
//           subnet: {
//             id: userDesktopSubnetId
//           }
//           privateIPAllocationMethod: 'Dynamic'
//         }
//       }
//     ]
//     networkSecurityGroup: {
//       id: workerVmNsgId
//     }
//   }
// }

// resource userDesktopVm2Nic 'Microsoft.Network/networkInterfaces@2023-05-01' = {
//   name: 'nic-userdesktop-vm2-${resourceToken}'
//   location: location
//   tags: tags
//   properties: {
//     ipConfigurations: [
//       {
//         name: 'ipconfig1'
//         properties: {
//           subnet: {
//             id: userDesktopSubnetId
//           }
//           privateIPAllocationMethod: 'Dynamic'
//         }
//       }
//     ]
//     networkSecurityGroup: {
//       id: workerVmNsgId
//     }
//   }
// }

// Windows 11 VMs for Worker Desktop
resource workerVm1 'Microsoft.Compute/virtualMachines@2023-07-01' = {
  name: 'vm-worker1-${resourceToken}'
  location: location
  tags: tags
  properties: {
    hardwareProfile: {
      vmSize: 'Standard_B2s'
    }
    osProfile: {
      computerName: 'worker1vm'
      adminUsername: 'vmadmin'
      adminPassword: vmAdminPassword
    }
    storageProfile: {
      imageReference: {
        publisher: 'MicrosoftWindowsDesktop'
        offer: 'windows-11'
        sku: 'win11-24h2-entn'
        version: 'latest'
      }
      osDisk: {
        name: 'osdisk-worker1-${resourceToken}'
        createOption: 'FromImage'
        managedDisk: {
          storageAccountType: 'Premium_LRS'
        }
      }
    }
    networkProfile: {
      networkInterfaces: [
        {
          id: workerVm1Nic.id
        }
      ]
    }
  }
}

resource workerVm2 'Microsoft.Compute/virtualMachines@2023-07-01' = {
  name: 'vm-worker2-${resourceToken}'
  location: location
  tags: tags
  properties: {
    hardwareProfile: {
      vmSize: 'Standard_B2s'
    }
    osProfile: {
      computerName: 'worker2vm'
      adminUsername: 'vmadmin'
      adminPassword: vmAdminPassword
    }
    storageProfile: {
      imageReference: {
        publisher: 'MicrosoftWindowsDesktop'
        offer: 'windows-11'
        sku: 'win11-24h2-entn'
        version: 'latest'
      }
      osDisk: {
        name: 'osdisk-worker2-${resourceToken}'
        createOption: 'FromImage'
        managedDisk: {
          storageAccountType: 'Premium_LRS'
        }
      }
    }
    networkProfile: {
      networkInterfaces: [
        {
          id: workerVm2Nic.id
        }
      ]
    }
  }
}

// Windows 11 VMs for User Desktop
// resource userDesktopVm1 'Microsoft.Compute/virtualMachines@2023-07-01' = {
//   name: 'vm-userdesktop1-${resourceToken}'
//   location: location
//   tags: tags
//   properties: {
//     hardwareProfile: {
//       vmSize: 'Standard_B2s'
//     }
//     osProfile: {
//       computerName: 'userdesk1vm'
//       adminUsername: 'vmadmin'
//       adminPassword: vmAdminPassword
//     }
//     storageProfile: {
//       imageReference: {
//         publisher: 'MicrosoftWindowsDesktop'
//         offer: 'windows-11'
//         sku: 'win11-24h2-entn'
//         version: 'latest'
//       }
//       osDisk: {
//         name: 'osdisk-userdesktop1-${resourceToken}'
//         createOption: 'FromImage'
//         managedDisk: {
//           storageAccountType: 'Premium_LRS'
//         }
//       }
//     }
//     networkProfile: {
//       networkInterfaces: [
//         {
//           id: userDesktopVm1Nic.id
//         }
//       ]
//     }
//   }
// }

// resource userDesktopVm2 'Microsoft.Compute/virtualMachines@2023-07-01' = {
//   name: 'vm-userdesktop2-${resourceToken}'
//   location: location
//   tags: tags
//   properties: {
//     hardwareProfile: {
//       vmSize: 'Standard_B2s'
//     }
//     osProfile: {
//       computerName: 'userdesk2vm'
//       adminUsername: 'vmadmin'
//       adminPassword: vmAdminPassword
//     }
//     storageProfile: {
//       imageReference: {
//         publisher: 'MicrosoftWindowsDesktop'
//         offer: 'windows-11'
//         sku: 'win11-24h2-entn'
//         version: 'latest'
//       }
//       osDisk: {
//         name: 'osdisk-userdesktop2-${resourceToken}'
//         createOption: 'FromImage'
//         managedDisk: {
//           storageAccountType: 'Premium_LRS'
//         }
//       }
//     }
//     networkProfile: {
//       networkInterfaces: [
//         {
//           id: userDesktopVm2Nic.id
//         }
//       ]
//     }
//   }
// }

// Output VM IDs
output workerVm1Id string = workerVm1.id
output workerVm2Id string = workerVm2.id
// output userDesktopVm1Id string = userDesktopVm1.id
// output userDesktopVm2Id string = userDesktopVm2.id
