from fastapi import APIRouter, HTTPException, Depends
from typing import List, Dict, Any
from models.virtualmachine import VM, UpdateInUseRequest
from services.vm_service import get_all_vms, update_vm_in_use, get_vm_by_name, create_vm, delete_vm_by_name

router = APIRouter()

@router.get("/", response_model=List[VM])
async def list_vms():
    """Get list of all VMs"""
    return await get_all_vms()

@router.get("/{vm_name}", response_model=VM)
async def get_vm(vm_name: str):
    """Get a VM by name"""
    vm = await get_vm_by_name(vm_name)
    if not vm:
        raise HTTPException(status_code=404, detail="VM not found")
    return vm

@router.patch("/use/{vm_name}/{username}", response_model=VM)
async def set_vm_in_use(vm_name: str, username: str = None):
    updated_vm = await update_vm_in_use(vm_name, True, username)
    if not updated_vm:
        raise HTTPException(status_code=404, detail="VM not found")
    return updated_vm

@router.patch("/release/{vm_name}", response_model=VM)
async def release_vm(vm_name: str):
    updated_vm = await update_vm_in_use(vm_name, False)
    if not updated_vm:
        raise HTTPException(status_code=404, detail="VM not found")
    return updated_vm

@router.post("/", response_model=VM)
async def create(vm: VM):
    created_vm = await create_vm(vm)
    if not created_vm:
        raise HTTPException(status_code=400, detail="Failed to create VM")
    return created_vm

@router.delete("/{vm_name}", response_model=Dict[str, str])
async def delete_vm(vm_name: str):
    deleted_vm = await delete_vm_by_name(vm_name)
    if not deleted_vm:
        raise HTTPException(status_code=404, detail="VM not found")
    return {"detail": "VM deleted successfully"}