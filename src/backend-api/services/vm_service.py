from typing import List, Optional
from models.virtualmachine import VM
from storage.table import AzureTableClient
import os

AZURE_STORAGE_CONNECTION_STRING = os.getenv("AZURE_STORAGE_CONNECTION_STRING", "DefaultEndpointsProtocol=...;...")
TABLE_NAME = "virtualmachines"

table = AzureTableClient()

async def get_all_vms() -> List[VM]:
    entities = table.list_vms()
    # Remove 'PartitionKey' and 'RowKey' from each entity before creating VM instances
    cleaned_entities = [
        {k: v for k, v in e.items() if k not in ("PartitionKey", "RowKey")}
        for e in entities
    ]
    return [VM(**e) for e in cleaned_entities]

async def get_vm_by_name(name: str) -> Optional[VM]:
    entity = table.get_vm(name)
    return VM(**entity) if entity else None

async def update_vm_in_use(name: str, in_use: bool, username: str = None) -> Optional[VM]:
    entity = table.update_vm_usage(name, in_use, username)
    return VM(**entity) if entity else None

async def create_vm(vm: VM):
    entity = table.add_vms(vm)
    if isinstance(entity, VM):
        return entity
    elif isinstance(entity, dict):
        return VM(**entity)
    return None

async def delete_vm_by_name(name: str):
    try:
        entity = table.delete(name)
        return entity
    except Exception as e:
        return None
