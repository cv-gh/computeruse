import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { VM } from '../models/vm.model';

@Injectable({
  providedIn: 'root'
})
export class VmService {
  private apiUrl = '/api/v1/vms';

  constructor(private http: HttpClient) { }

  getAllVMs(): Observable<VM[]> {
    return this.http.get<VM[]>(this.apiUrl);
  }

  getVMByName(name: string): Observable<VM> {
    return this.http.get<VM>(`${this.apiUrl}/${name}`);
  }

  useVM(name: string, username: string): Observable<VM> {
    return this.http.patch<VM>(`${this.apiUrl}/use/${name}?username=${username}`, {});
  }

  releaseVM(name: string): Observable<VM> {
    return this.http.patch<VM>(`${this.apiUrl}/release/${name}`, {});
  }

  createVM(vm: VM): Observable<VM> {
    return this.http.post<VM>(this.apiUrl, vm);
  }

  deleteVM(name: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${name}`);
  }
}