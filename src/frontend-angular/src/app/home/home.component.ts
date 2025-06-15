import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { NgIf, NgFor, NgClass } from '@angular/common';
import { environment } from '../../environments/environment';
import { HttpClient } from '@angular/common/http';
import { VirtualMachine } from '../models/virtualmachine';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [NgIf, NgFor, NgClass, ReactiveFormsModule, FormsModule],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})

export class HomeComponent implements OnInit {
  loading = false;
  error: string | null = null;
  virtualMachines: VirtualMachine[] = [];
  selectedVM: VirtualMachine | null = null;
  
  // Add VM Modal
  showAddVmModal = false;
  vmForm: FormGroup;
  submitting = false;

  currentUser: string = '';

  constructor(
    private router: Router, 
    private http: HttpClient,
    private fb: FormBuilder,
    private authService: AuthService
  ) {
    this.vmForm = this.fb.group({
      name: ['', [Validators.required]],
      ip_address: ['', [Validators.required, Validators.pattern('^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$')]],
      port: [null, [Validators.required, Validators.min(1), Validators.max(65535)]],
      in_use: [false],
      desc: ['']
    });
    
    // Replace direct window access with proper AuthService usage
    this.getUserInfo();
  }

  async getUserInfo(): Promise<void> {
    try {
      const userInfo = await this.authService.getUserInfo();
      this.currentUser = userInfo.username;
      console.log('Current user set from AuthService:', this.currentUser);
    } catch (error) {
      console.error('Error getting user info:', error);
      this.currentUser = '';
    }
  }

  ngOnInit(): void {
    this.loadVirtualMachines();
  }

  loadVirtualMachines(): void {
    const baseUrl = environment.apiUrl;
    this.loading = true;
    this.http.get<VirtualMachine[]>(`${baseUrl}api/v1/vm/`)
      .subscribe({
        next: (data) => {
          this.virtualMachines = data;
          this.loading = false;
        },
        error: (err) => {
          this.error = 'Failed to load virtual machines';
          this.loading = false;
          console.error('Error loading VMs:', err);
        }
      });
  }

  selectVM(vm: VirtualMachine): void {
    this.selectedVM = vm;
  }

  // Updated method to update VM in_use property and navigate to landingpage
  connectToVM(vm?: VirtualMachine): void {
    const vmToConnect = vm || this.selectedVM;
    
    if (vmToConnect) {
      const baseUrl = environment.apiUrl;
      
  
      // Update the VM's in_use property via API
      this.http.patch<VirtualMachine>(`${baseUrl}api/v1/vm/use/${vmToConnect.name}/${this.currentUser}`, {}, { responseType: 'json' })
        .subscribe({
          next: (updatedVMData) => {
            // Update the local copy of the VM
            const vmIndex = this.virtualMachines.findIndex(v => v.name === vmToConnect.name);
            if (vmIndex !== -1) {
              this.virtualMachines[vmIndex] = updatedVMData;
            }
            
            // Navigate to landing page with VM information
            this.router.navigate(['/landingpage'], { 
              state: { vm: updatedVMData }
            });
          },
          error: (err) => {
            console.error('Error updating VM in_use status:', err);
            alert('Failed to connect to the workstation. Please try again.');
          }
        });
    }
  }

  // Delete VM method
  deleteVM(vm: VirtualMachine): void {
    if (!vm) return;

    if (confirm(`Are you sure you want to delete ${vm.name}?`)) {
      const baseUrl = environment.apiUrl;
      this.http.delete(`${baseUrl}api/v1/vm/${vm.name}`)
        .subscribe({
          next: () => {
            // Remove VM from the list and clear selection if it was selected
            this.virtualMachines = this.virtualMachines.filter(v => v.name !== vm.name);
            if (this.selectedVM && this.selectedVM.name === vm.name) {
              this.selectedVM = null;
            }
          },
          error: (err) => {
            console.error('Error deleting VM:', err);
            alert('Failed to delete the workstation. Please try again.');
          }
        });
    }
  }

  // Delete Selected VM method
  deleteSelectedVM(): void {
    if (!this.selectedVM) return;

    if (confirm(`Are you sure you want to delete ${this.selectedVM.name}?`)) {
      const baseUrl = environment.apiUrl;
      this.http.delete(`${baseUrl}api/v1/vm/${this.selectedVM.name}`)
        .subscribe({
          next: () => {
            // Remove VM from the list and clear selection
            this.virtualMachines = this.virtualMachines.filter(v => v.name !== this.selectedVM!.name);
            this.selectedVM = null;
          },
          error: (err) => {
            console.error('Error deleting VM:', err);
            alert('Failed to delete the workstation. Please try again.');
          }
        });
    }
  }

  // Modal and form methods
  openAddVmModal(): void {
    console.log('Opening modal');
    this.vmForm.reset({
      name: '',
      ip_address: '',
      port: null,
      in_use: false,
      desc: ''
    });
    this.showAddVmModal = true;
  }

  closeAddVmModal(): void {
    this.showAddVmModal = false;
  }

  onSubmit(): void {
    if (this.vmForm.valid && !this.submitting) {
      this.submitting = true;
      
      // Convert the form data to match the API expectations
      const formValue = this.vmForm.value;
      const payload = {
        name: formValue.name,
        ip_address: formValue.ip_address,
        port: formValue.port,
        in_use: formValue.in_use ? 'True' : 'False', // Convert boolean to string 'True'/'False'
        desc: formValue.desc || null
      };
      
      const baseUrl = environment.apiUrl;
      this.http.post<VirtualMachine>(`${baseUrl}api/v1/vm/`, payload)
        .subscribe({
          next: (response) => {
            this.submitting = false;
            this.closeAddVmModal();
            this.loadVirtualMachines(); // Refresh the list after successful creation
          },
          error: (err) => {
            this.submitting = false;
            console.error('Error adding VM:', err);
          }
        });
    }
  }
}
