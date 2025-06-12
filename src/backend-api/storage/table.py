from core.config import settings
from azure.data.tables import TableServiceClient
from azure.identity import DefaultAzureCredential

from models.virtualmachine import VM


class AzureTableClient:
    def __init__(self):
        self.service_client = TableServiceClient(endpoint="https://azstoragevms.table.core.windows.net/", credential=DefaultAzureCredential())
        self.service_client = TableServiceClient.from_connection_string(settings.azure_storage_connection_string)
        self.table_client = self.service_client.get_table_client(table_name=settings.azure_table_name)

    def list_vms(self):
        entities = self.table_client.list_entities()
        return [e for e in entities]

    def add_vms(self, vm: VM):
        my_entity = {
            u'PartitionKey': vm.name,
            u'RowKey': vm.name,
            u'name': vm.name,
            u'ip_address': vm.ip_address,
            u'port': vm.port,
            u'in_use': False
        }
        self.table_client.create_entity(entity=my_entity)
        return vm

    def get_vm(self, name: str):
        try:
            entity = self.table_client.get_entity(partition_key=name, row_key=name)
            return entity
        except Exception:
            return None

    def update_vm_usage(self, name: str, in_use: bool):
        entity = self.get_vm(name)
        if not entity:
            return None
        entity["in_use"] = in_use
        self.table_client.update_entity(entity, mode="Merge")
        return entity
