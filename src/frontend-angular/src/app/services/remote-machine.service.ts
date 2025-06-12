import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { catchError, delay, retryWhen, take, tap } from 'rxjs/operators';

export interface RemoteMachineInfo {
  exists: boolean;
  ipAddress?: string;
  port?: number;
  password?: string;
  status?: 'available' | 'creating' | 'error';
  id?: string;
}

@Injectable({
  providedIn: 'root'
})
export class RemoteMachineService {
  private apiUrl = '/api/remote-machine'; // Adjust this URL to your backend API

  constructor(private http: HttpClient) { }

  /**
   * Check if the remote machine exists and get connection info
   */
  getRemoteMachineInfo(): Observable<RemoteMachineInfo> {
    return this.http.get<RemoteMachineInfo>('/api/remote-machine/info')
      .pipe(
        catchError(error => {
          console.error('Error fetching machine info:', error);
          return throwError(() => new Error('Failed to retrieve remote machine information'));
        })
      );
  }

  /**
   * Create a new remote machine instance
   */
  createRemoteMachine(): Observable<RemoteMachineInfo> {
    return this.http.post<RemoteMachineInfo>(`${this.apiUrl}/create`, {}).pipe(
      catchError(error => {
        console.error('Error creating remote machine:', error);
        return throwError(() => new Error('Failed to create remote machine'));
      })
    );
  }

  /**
   * Poll for remote machine status until it becomes available
   */
  waitForRemoteMachine(pollIntervalMs: number = 5000, maxAttempts: number = 60): Observable<RemoteMachineInfo> {
    return this.getRemoteMachineInfo().pipe(
      tap(info => {
        if (!info.exists || info.status !== 'available') {
          throw new Error('Machine not ready yet');
        }
      }),
      retryWhen(errors => 
        errors.pipe(
          delay(pollIntervalMs),
          take(maxAttempts)
        )
      )
    );
  }
}
