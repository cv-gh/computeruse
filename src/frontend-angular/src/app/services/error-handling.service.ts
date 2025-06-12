import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface ErrorMessage {
  message: string;
  type: 'error' | 'warning' | 'info';
  timestamp: Date;
}

@Injectable({
  providedIn: 'root'
})
export class ErrorHandlingService {
  private readonly MAX_ERRORS = 10;
  private errorsSubject = new BehaviorSubject<ErrorMessage[]>([]);
  public errors$: Observable<ErrorMessage[]> = this.errorsSubject.asObservable();
  
  // Latest error for immediate display
  private latestErrorSubject = new BehaviorSubject<ErrorMessage | null>(null);
  public latestError$: Observable<ErrorMessage | null> = this.latestErrorSubject.asObservable();

  constructor() { }

  // Handle a new error
  public handleError(error: any, context?: string): void {
    let errorMessage: string;

    // Extract error message based on error type
    if (typeof error === 'string') {
      errorMessage = error;
    } else if (error instanceof Error) {
      errorMessage = error.message;
    } else if (error && error.error && error.error.message) {
      // HTTP error with details
      errorMessage = error.error.message;
    } else if (error && error.status) {
      // HTTP error with status
      errorMessage = `HTTP Error ${error.status}: ${error.statusText || 'Unknown error'}`;
    } else {
      errorMessage = 'An unknown error occurred';
    }

    // Add context if provided
    if (context) {
      errorMessage = `${context}: ${errorMessage}`;
    }

    // Log to console for debugging
    console.error('Error:', errorMessage);

    // Create error object
    const errorObj: ErrorMessage = {
      message: errorMessage,
      type: 'error',
      timestamp: new Date()
    };

    // Update the latest error
    this.latestErrorSubject.next(errorObj);

    // Add to error history, maintaining maximum size
    const currentErrors = this.errorsSubject.getValue();
    const updatedErrors = [errorObj, ...currentErrors].slice(0, this.MAX_ERRORS);
    this.errorsSubject.next(updatedErrors);
  }

  // Clear the latest error (e.g., after displaying to user)
  public clearLatestError(): void {
    this.latestErrorSubject.next(null);
  }

  // Clear all errors
  public clearAllErrors(): void {
    this.errorsSubject.next([]);
    this.latestErrorSubject.next(null);
  }
}
