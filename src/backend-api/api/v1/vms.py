from fastapi import APIRouter, HTTPException, Depends
from typing import List
from models.virtualmachine import VM, UpdateInUseRequest
from services.vm_service import get_all_vms, update_vm_in_use, get_vm_by_name, create_vm

router = APIRouter()

@router.get("/", response_model=List[VM])
async def list_vms():
    """Get list of all VMs"""
    return await get_all_vms()

@router.get("/vms", response_model=List[VM])
def list_vms():
    vms = get_all_vms()
    return vms

@router.get("/{vm_name}", response_model=VM)
async def get_vm(vm_name: str):
    """Get a VM by name"""
    vm = await get_vm_by_name(vm_name)
    if not vm:
        raise HTTPException(status_code=404, detail="VM not found")
    return vm

@router.patch("/{vm_name}/in_use", response_model=VM)
async def set_vm_in_use(vm_name: str, update: UpdateInUseRequest):
    """Update in_use flag for a VM"""
    updated_vm = await update_vm_in_use(vm_name, update.In_Use)
    if not updated_vm:
        raise HTTPException(status_code=404, detail="VM not found")
    return updated_vm

@router.post("/", response_model=VM)
async def create(vm: VM):
    created_vm = await create_vm(vm)
    return created_vm